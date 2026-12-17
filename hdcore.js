/* hdcore.js — محرك «صافي HD»: يفحص ملف MP4/MOV ويجهّزه لرفع تيك توك بجودته الأصلية.
 *
 * كل الشغل داخل الجهاز: نقرأ «الفهرس» (moov) فقط، ولا نلمس الصورة ولا الصوت.
 *
 * الطريقتان (مُتحقَّق منهما على ملفات خدمها تيك توك فعلاً، ١٦ ديسمبر ٢٠٢٦):
 *  - tail  («جودة أصلية»): آخر ٤ قطع صوت AAC تُوجَّه لـ٤ إطارات ثابتة حجم كلٍّ ١٥ بايت في mdat صغير
 *          بآخر الملف، وأرقام bitrate المعلنة: الحد الأعلى = المعدل. الفهرس القديم يصير 'free' بمكانه،
 *          والفهرس الجديد يُلحق بالنهاية — فمواضع الصورة والصوت الأصلية لا تتحرك أبداً.
 *          نفس بصمة ملف TikQuick (4K60 HEVC 10-bit HLG) ومايكل بلس.
 *  - timing («نعومة ١٢٠»): مقياس الوقت في mvhd/mdhd يُقسم على (fps/30) فيُقرأ ٣٠ فريم وتبقى كل الفريمات.
 *          عيبه المعروف: المدة المعروضة تطلع أطول.
 *
 * يعمل بالمتصفح (window.HDCore) وبـ Node (module.exports) للاختبار.
 */
(function (root) {
  'use strict';

  const CONTAINERS = new Set(['moov', 'trak', 'mdia', 'minf', 'stbl', 'edts', 'dinf', 'mvex']);
  const RATES = [96000, 88200, 64000, 48000, 44100, 32000, 24000, 22050, 16000, 12000, 11025, 8000, 7350];
  const TAIL_N = 4;
  const TAIL_SIZE = 15;
  // إطار AAC من ١٥ بايت (program_config_element). البايت الثاني يحمل رقم معدل العينة.
  const tailFrame = sfi => Uint8Array.from([0xa0, 0x80 | ((sfi & 15) << 3), 0x00, 0x40, 0x01, 0x28, 0x00, 0x64, 0x00, 0x00, 0x03, 0x50, 0x00, 0x00, 0x38]);
  const MAX_MOOV = 256 * 1024 * 1024;

  // نص جاي من الملف ممكن يكون عدائي — ينظّف قبل ما يدخل أي رسالة HTML
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  class HDError extends Error {
    constructor(code, message) { super(message); this.code = code; }
  }

  /* ---------- أدوات بايتات ---------- */
  const fourcc = (b, o) => String.fromCharCode(b[o], b[o + 1], b[o + 2], b[o + 3]);
  function cat(parts) {
    let n = 0; for (const p of parts) n += p.length;
    const out = new Uint8Array(n); let i = 0;
    for (const p of parts) { out.set(p, i); i += p.length; }
    return out;
  }
  function boxBytes(type, body) {
    const out = new Uint8Array(8 + body.length);
    new DataView(out.buffer).setUint32(0, out.length);
    for (let i = 0; i < 4; i++) out[4 + i] = type.charCodeAt(i);
    out.set(body, 8);
    return out;
  }
  const dvOf = b => new DataView(b.buffer, b.byteOffset, b.byteLength);

  /* ---------- قراءة صناديق المستوى الأعلى من ملف (بدون تحميله كامل) ---------- */
  async function readTop(file) {
    const tops = []; let off = 0;
    while (off + 8 <= file.size) {
      const h = dvOf(new Uint8Array(await file.slice(off, Math.min(off + 16, file.size)).arrayBuffer()));
      let size = h.getUint32(0); let hdr = 8;
      const type = String.fromCharCode(h.getUint8(4), h.getUint8(5), h.getUint8(6), h.getUint8(7));
      if (size === 1) {
        if (h.byteLength < 16) throw new HDError('broken', 'الملف ناقص أو تالف');
        size = Number(h.getBigUint64(8)); hdr = 16;
      } else if (size === 0) size = file.size - off;
      if (size < hdr || off + size > file.size) {
        // بقايا صغيرة بآخر الملف (بعض الأدوات تتركها) — نتوقف ولا نرفض.
        if (tops.some(t => t.type === 'moov') && tops.some(t => t.type === 'mdat')) { tops.trailing = file.size - off; break; }
        throw new HDError('broken', 'الملف ناقص أو تالف — صدّره من جديد');
      }
      tops.push({ type, start: off, end: off + size, hdr, sizeZero: h.getUint32(0) === 0 });
      off += size;
    }
    return tops;
  }

  /* ---------- شجرة صناديق داخل الفهرس ---------- */
  function tree(b, start, end) {
    const dv = dvOf(b); const out = []; let o = start;
    while (o + 8 <= end) {
      let size = dv.getUint32(o); const type = fourcc(b, o + 4); let hdr = 8;
      if (size === 1) { size = Number(dv.getBigUint64(o + 8)); hdr = 16; } else if (size === 0) size = end - o;
      if (size < hdr || o + size > end) break;
      const n = { type, hdr, start: o, end: o + size };
      if (CONTAINERS.has(type)) n.kids = tree(b, o + hdr, o + size);
      out.push(n); o += size;
    }
    return out;
  }
  const find = (kids, t) => (kids || []).find(k => k.type === t);
  const findAll = (kids, t) => (kids || []).filter(k => k.type === t);
  function emit(b, n, swap) {
    if (swap.has(n)) return swap.get(n);
    if (!n.kids) return b.subarray(n.start, n.end);
    const parts = n.kids.map(k => emit(b, k, swap));
    const lastEnd = n.kids.length ? n.kids[n.kids.length - 1].end : n.start + n.hdr;
    if (lastEnd < n.end) parts.push(b.subarray(lastEnd, n.end));
    return boxBytes(n.type, cat(parts));
  }
  const body = n => n.start + n.hdr;

  /* ---------- قراءة جداول العينات ---------- */
  function readStsz(b, n) {
    const dv = dvOf(b), o = body(n);
    const constSize = dv.getUint32(o + 4), count = dv.getUint32(o + 8);
    const sizes = new Uint32Array(count);
    if (constSize) sizes.fill(constSize);
    else for (let i = 0; i < count; i++) sizes[i] = dv.getUint32(o + 12 + i * 4);
    return sizes;
  }
  function readStsc(b, n) {
    const dv = dvOf(b), o = body(n), c = dv.getUint32(o + 4), out = [];
    for (let i = 0; i < c; i++) out.push([dv.getUint32(o + 8 + i * 12), dv.getUint32(o + 12 + i * 12), dv.getUint32(o + 16 + i * 12)]);
    return out;
  }
  function readOffsets(b, n) {
    const dv = dvOf(b), o = body(n), c = dv.getUint32(o + 4), out = new Array(c);
    for (let i = 0; i < c; i++) out[i] = n.type === 'co64' ? Number(dv.getBigUint64(o + 8 + i * 8)) : dv.getUint32(o + 8 + i * 4);
    return out;
  }
  function readStts(b, n) {
    const dv = dvOf(b), o = body(n), c = dv.getUint32(o + 4);
    let count = 0, sum = 0; const deltas = new Set();
    for (let i = 0; i < c; i++) {
      const sc = dv.getUint32(o + 8 + i * 8), d = dv.getUint32(o + 12 + i * 8);
      count += sc; sum += sc * d; if (sc) deltas.add(d);
    }
    return { count, sum, deltas: deltas.size, entries: c };
  }
  function readHeaderTime(b, n) { // mvhd / mdhd
    const dv = dvOf(b), o = body(n), v = b[o];
    const tsOff = o + (v === 1 ? 20 : 12);
    const raw = v === 1 ? dv.getBigUint64(tsOff + 4) : BigInt(dv.getUint32(tsOff + 4));
    // مدة «غير معروفة» = كل البتات ١ (بعض برامج التصدير تكتبها كذا)
    const unknown = raw === 0n || (v === 1 ? raw === 0xffffffffffffffffn : raw === 0xffffffffn);
    return { v, tsOff, durOff: tsOff + 4, ts: dv.getUint32(tsOff), dur: unknown ? null : Number(raw) };
  }

  /* ---------- وصف الترميز (stsd) ---------- */
  function scanFor(b, start, end, type) {
    for (let o = start; o + 8 <= end; o++) {
      if (b[o + 4] === type.charCodeAt(0) && b[o + 5] === type.charCodeAt(1) && b[o + 6] === type.charCodeAt(2) && b[o + 7] === type.charCodeAt(3)) {
        const s = dvOf(b).getUint32(o);
        if (s >= 8 && o + s <= end) return { start: o, end: o + s };
      }
    }
    return null;
  }
  function describeVideo(b, stsd) {
    const dv = dvOf(b), e = body(stsd) + 8; // أول sample entry
    const codec = fourcc(b, e + 4);
    const out = { codec, width: dv.getUint16(e + 32), height: dv.getUint16(e + 34), bitDepth: 8, hdr: null, dolby: false, profile: null };
    const end = stsd.end;
    const colr = scanFor(b, e + 86, end, 'colr');
    if (colr && fourcc(b, colr.start + 8) === 'nclx') {
      out.primaries = dv.getUint16(colr.start + 12);
      out.transfer = dv.getUint16(colr.start + 14);
      out.matrix = dv.getUint16(colr.start + 16);
      out.fullRange = !!(b[colr.start + 18] & 0x80);
      if (out.transfer === 18) out.hdr = 'HLG';
      else if (out.transfer === 16) out.hdr = 'PQ';
    }
    const hv = scanFor(b, e + 86, end, 'hvcC');
    if (hv) { const o = hv.start + 8; out.profile = b[o + 1] & 31; out.bitDepth = (b[o + 17] & 7) + 8; }
    const av = scanFor(b, e + 86, end, 'avcC');
    if (av) { const p = b[av.start + 9]; out.profile = p; if (p === 110 || p === 122 || p === 244) out.bitDepth = 10; }
    if (scanFor(b, e + 86, end, 'dvcC') || scanFor(b, e + 86, end, 'dvvC')) out.dolby = true;
    return out;
  }
  function describeAudio(b, stsd) {
    const dv = dvOf(b), e = body(stsd) + 8;
    const codec = fourcc(b, e + 4);
    const out = { codec, channels: dv.getUint16(e + 24), sampleRate: dv.getUint32(e + 32) >>> 16, sfi: null, aot: null };
    if (codec === 'mp4a') {
      const esds = scanFor(b, e + 36, stsd.end, 'esds');
      if (esds) {
        const asc = parseEsds(b, esds);
        if (asc) { out.aot = asc.aot; out.sfi = asc.sfi; }
      }
    }
    return out;
  }
  // يرجع موضع DecoderConfigDescriptor والـ AudioSpecificConfig
  function parseEsds(b, esds) {
    let p = esds.start + 12; const end = esds.end;
    const len = () => { let n = 0; for (let k = 0; k < 4 && p < end; k++) { const c = b[p++]; n = (n << 7) | (c & 127); if (!(c & 128)) break; } return n; };
    if (b[p] !== 0x03) return null; p++; len(); p += 2; const fl = b[p++];
    if (fl & 0x80) p += 2; if (fl & 0x40) p += 1 + b[p]; if (fl & 0x20) p += 2;
    if (b[p] !== 0x04) return null; p++; len();
    const dcd = p; p += 13;
    const res = { dcd, maxOff: dcd + 5, avgOff: dcd + 9, aot: null, sfi: null };
    if (p < end && b[p] === 0x05) {
      p++; len();
      if (p + 1 < end) {
        const aot = b[p] >> 3; res.aot = aot;
        if (aot !== 31) { const f = ((b[p] & 7) << 1) | (b[p + 1] >> 7); if (f < 13) res.sfi = f; }
      }
    }
    return res;
  }

  /* ---------- قراءة الفهرس وتحليل المقطع ---------- */
  async function load(file) {
    const tops = await readTop(file);
    const moovs = tops.filter(t => t.type === 'moov');
    if (!moovs.length) throw new HDError('nomoov', 'هذا مو ملف فيديو MP4/MOV سليم');
    if (moovs.length > 1) throw new HDError('multimoov', 'الملف فيه أكثر من فهرس — صدّره من جديد');
    if (tops.some(t => t.type === 'moof')) throw new HDError('fragmented', 'الملف «مجزّأ» (fragmented) — صدّره بشكل عادي من برنامج المونتاج');
    const mt = moovs[0];
    if (mt.end - mt.start > MAX_MOOV) throw new HDError('bigmoov', 'فهرس الملف كبير بشكل غير طبيعي');
    const b = new Uint8Array(await file.slice(mt.start, mt.end).arrayBuffer());
    const moov = tree(b, mt.hdr, b.length);
    return { file, tops, mt, b, moov, info: analyze(b, moov, file.size, tops) };
  }

  function tracksOf(b, moov) {
    return findAll(moov, 'trak').map(trak => {
      const mdia = find(trak.kids, 'mdia'), minf = find(mdia && mdia.kids, 'minf'), stbl = find(minf && minf.kids, 'stbl');
      const hdlr = find(mdia && mdia.kids, 'hdlr');
      const handler = hdlr ? fourcc(b, body(hdlr) + 8) : '';
      const mdhd = find(mdia && mdia.kids, 'mdhd');
      return { trak, mdia, minf, stbl, handler, mdhd, k: n => find(stbl && stbl.kids, n) };
    }).filter(t => t.stbl);
  }

  function analyze(b, moov, fileSize, tops) {
    const tr = tracksOf(b, moov);
    const vt = tr.find(t => t.handler === 'vide');
    if (!vt) throw new HDError('novideo', 'ما لقيت مسار فيديو داخل الملف');
    const vtime = readHeaderTime(b, vt.mdhd);
    const stts = readStts(b, vt.k('stts'));
    const realDur = vtime.ts ? stts.sum / vtime.ts : 0;
    const mvhd = readHeaderTime(b, find(moov, 'mvhd'));
    const declDur = mvhd.ts && mvhd.dur != null ? mvhd.dur / mvhd.ts : realDur;
    const v = describeVideo(b, vt.k('stsd'));
    // الأبعاد الظاهرة من tkhd (بعد الدوران)
    const tkhd = find(vt.trak.kids, 'tkhd'); const tv = b[body(tkhd)];
    const tko = body(tkhd) + (tv === 1 ? 88 : 76); const tdv = dvOf(b);
    let dispW = tdv.getUint32(tko) / 65536, dispH = tdv.getUint32(tko + 4) / 65536;
    // مصفوفة العرض: لو فيها دوران ٩٠° أو ٢٧٠° (b≠0)، العرض والطول ينقلبون (فيديو الآيفون الطولي كذا)
    const mo = body(tkhd) + (tv === 1 ? 52 : 40);
    const rotB = tdv.getInt32(mo + 4) / 65536, rotA = tdv.getInt32(mo) / 65536;
    const rotation = Math.round(((Math.atan2(rotB, rotA) * 180 / Math.PI) % 360 + 360) % 360);
    if (rotation === 90 || rotation === 270) [dispW, dispH] = [dispH, dispW];
    const at = tr.find(t => t.handler === 'soun');
    let audio = null;
    if (at) {
      audio = describeAudio(b, at.k('stsd'));
      const sz = readStsz(b, at.k('stsz'));
      audio.samples = sz.length;
      audio.tailPatched = sz.length > TAIL_N && Array.from(sz.slice(-TAIL_N)).every(x => x === TAIL_SIZE);
      if (audio.sfi == null && at.mdhd) { const r = readHeaderTime(b, at.mdhd).ts; const i = RATES.indexOf(r); if (i >= 0) audio.sfi = i; }
    }
    const moovTop = tops.find(t => t.type === 'moov'), mdatTop = tops.find(t => t.type === 'mdat');
    const fps = realDur > 0 ? stts.count / realDur : 0;
    // بصمة «القطع الفاضية» (٨ بايت أو أقل بكثرة بآخر مسار) = أداة ثانية جهّزته قبلنا
    // الفرق عن الصوت الصامت الحقيقي (قطعه صغيرة بعد): القطع الفاضية كلها تشير لنفس البايتات بالملف.
    const nullPatched = tr.some(t => {
      if (!t.k('stsz') || !t.k('stsc') || !(t.k('stco') || t.k('co64'))) return false;
      const m = sampleMap(b, t), n = m.size.length; if (n < 20) return false;
      let tiny = 0; const seen = new Map();
      for (let i = n - 20; i < n; i++) { if (m.size[i] <= 8) tiny++; seen.set(m.off[i], (seen.get(m.off[i]) || 0) + 1); }
      if (tiny < 20) return false;
      if (Math.max(...seen.values()) >= 10) return true;           // كلها تشير لنفس البايتات
      // أو مدتها خيالية: أقصر من عُشر مدة أول قطعة بالمسار (الصامت الحقيقي مدته طبيعية).
      // ما نستخدم المتوسط: الوهمية ممكن تكون أكثر من الحقيقية (ملف Compressbase: ٥٣١٩ وهمية مقابل ٥٩٠).
      const d = sttsDeltas(b, t.k('stts'), n); if (!d || !d[0]) return false;
      let short = 0; for (let i = n - 20; i < n; i++) if (d[i] * 10 < d[0]) short++;
      return short === 20;
    });
    return {
      // ٢ = «غير محدد» — نفس حكم الناقص
      nullPatched, colrMissing: (v.codec === 'hvc1' || v.codec === 'hev1') && v.bitDepth > 8 && (v.transfer == null || v.transfer === 2),
      ...v, rotation, dispW: Math.round(dispW) || v.width, dispH: Math.round(dispH) || v.height,
      fps, frames: stts.count, vfr: stts.deltas > 2, realDur, declDur,
      bitrate: declDur > 0 ? fileSize * 8 / declDur : 0, fileSize,
      audio, tracks: tr.length,
      faststart: !!(moovTop && mdatTop && moovTop.start < mdatTop.start),
      timingPatched: realDur > declDur * 1.5 && realDur - declDur > 0.5,
    };
  }

  /* ---------- الفحص: هل الملف جاهز؟ نصائح بالعربي ---------- */
  function check(info) {
    const list = []; // {level: ok|warn|bad, text}
    const add = (level, id, v, text) => list.push({ level, id, v, text }); // id + v للترجمة بالواجهة
    const known = { avc1: 'H.264', avc3: 'H.264', hvc1: 'HEVC', hev1: 'HEVC', av01: 'AV1', vp09: 'VP9', apch: 'ProRes', apcn: 'ProRes', mp4v: 'MPEG-4' };
    const cname = known[info.codec] || esc(info.codec);
    if (!['avc1', 'avc3', 'hvc1', 'hev1'].includes(info.codec)) add('bad', 'codecBad', { c: cname }, `الترميز <b>${cname}</b> غير مدعوم — صدّره H.264 أو HEVC`);
    else add('ok', 'codecOk', { c: cname, d: info.bitDepth }, `الترميز <b>${cname}</b>${info.bitDepth > 8 ? ' ' + info.bitDepth + '-bit' : ''}`);
    if (!info.audio) add('bad', 'noAudio', {}, 'المقطع <b>بدون صوت</b> — الطريقة تحتاج صوت. صدّره مع أي صوت ولو خفيف جداً');
    else if (info.audio.codec !== 'mp4a') add('bad', 'audioCodec', { c: esc(info.audio.codec) }, `الصوت بصيغة <b>${esc(info.audio.codec)}</b> — لازم AAC`);
    else if (info.audio.samples <= TAIL_N + 2) add('bad', 'audioShort', {}, 'الصوت قصير جداً');
    else if (info.audio.sfi == null) add('warn', 'audioRate', {}, 'ما قدرت أقرأ معدل عينة الصوت — بستخدم 48000');
    else add('ok', 'audioOk', { k: RATES[info.audio.sfi] / 1000 }, `صوت AAC ${RATES[info.audio.sfi] / 1000} كيلوهرتز`);
    if (info.audio && info.audio.tailPatched) add('bad', 'tailDone', {}, 'هذا الملف <b>مجهّز من قبل</b> — ارفعه مباشرة');
    if (info.timingPatched) add('bad', 'timingDone', {}, 'هذا الملف معدّل توقيته من قبل (طريقة ١٢٠) — استخدم الأصلي');
    if (info.nullPatched) add('bad', 'nullDone', {}, 'هذا الملف <b>مجهّز من قبل بأداة ثانية</b> (قطع فاضية بآخره) — استخدم ملفك الأصلي من برنامج المونتاج');
    if (info.colrMissing) add('warn', 'colrMissing', {}, 'فيديو <bdi>10-bit</bdi> <b>بدون وسم ألوان</b> — لو مقطعك HDR اختر نوعه تحت، وأنا أضيف الوسم (المقاطع الناجحة فيها هالوسم)');
    const long = Math.max(info.dispW, info.dispH), short = Math.min(info.dispW, info.dispH);
    if (short >= 2100) add('ok', 'res4k', { w: info.dispW, h: info.dispH }, `دقة <b>4K</b> (${info.dispW}×${info.dispH})`);
    else if (short >= 1080) add('ok', 'res1080', { w: info.dispW, h: info.dispH }, `دقة <b>1080p</b> (${info.dispW}×${info.dispH})`);
    else add('warn', 'resLow', { w: info.dispW, h: info.dispH }, `الدقة ${info.dispW}×${info.dispH} أقل من 1080p — الأفضل تصدّره 1080×1920 أو أعلى`);
    if (info.dispW > info.dispH) add('warn', 'landscape', {}, 'المقطع <b>بالعرض</b> — تيك توك يفضّل الطولي 9:16');
    if (long / short > 2.05 || long / short < 1.7) add('warn', 'aspect', { r: (long / short).toFixed(2) }, `نسبة الأبعاد غير معتادة (${(long / short).toFixed(2)}) — المعتاد 9:16`);
    const f = Math.round(info.fps);
    if (info.vfr) add('warn', 'vfr', {}, 'الفريمات <b>متغيرة</b> (طبيعي بتصوير الجوال) — الأضمن تصدير بفريمات ثابتة');
    if (f >= 50) add('ok', 'fpsOk', { f }, `<b>${f} فريم</b>`);
    else add('warn', 'fpsLow', { f }, `${f} فريم — للنعومة صدّره 60 أو 120`);
    if (info.hdr === 'HLG') add('ok', 'hlg', { d: info.bitDepth }, `<b>HDR حقيقي</b> (HLG${info.bitDepth > 8 ? '، ' + info.bitDepth + '-bit' : ''}) — نفس اللي جرّبناه على تيك توك`);
    else if (info.hdr === 'PQ') add('warn', 'pq', {}, '<b>HDR10 (PQ)</b> — المُجرَّب على تيك توك هو HLG. الأضمن تصدّره HLG');
    else if (!info.colrMissing) add('ok', 'sdr', {}, 'ألوان عادية (SDR)');
    if (info.hdr && info.bitDepth < 10) add('warn', 'hdr8', {}, 'HDR لكن 8-bit — HDR الصحيح 10-bit (HEVC Main10)');
    if (info.dolby) add('warn', 'dolby', {}, 'فيه <b>Dolby Vision</b> (غالباً آيفون) — ما جرّبناه بعد؛ الأضمن HLG عادي');
    const mb = info.bitrate / 1e6;
    if (mb > 90) add('warn', 'brHigh', { m: mb.toFixed(0) }, `البيانات <b>${mb.toFixed(0)} ميقابت</b> — عالية جداً؛ المقاطع الناجحة اللي فحصناها بين 38 و65`);
    else if (mb < 12) add('warn', 'brLow', { m: mb.toFixed(1) }, `البيانات <b>${mb.toFixed(1)} ميقابت</b> — قليلة؛ للجودة العالية صدّر 40–60`);
    else add('ok', 'brOk', { m: mb.toFixed(0) }, `البيانات <b>${mb.toFixed(0)} ميقابت</b> بالثانية`);
    const blocking = list.some(x => x.level === 'bad');
    return { list, blocking };
  }

  /* ---------- طريقة «جودة أصلية» (نهاية الصوت) ---------- */
  function patchBitratesInto(b, stsdNode) {
    // يعدّل نسخة: btrt (bufferSizeDB=0, max=avg)، و esds (max=avg)
    const copy = b.slice(stsdNode.start, stsdNode.end); const dv = dvOf(copy); let n = 0;
    for (let o = 16; o + 8 <= copy.length; o++) {
      const t = fourcc(copy, o + 4), size = dv.getUint32(o);
      if (t === 'btrt' && size === 20 && o + 20 <= copy.length) {
        dv.setUint32(o + 8, 0); dv.setUint32(o + 12, dv.getUint32(o + 16)); n++; o += 19;
      } else if (t === 'esds' && size >= 20 && o + size <= copy.length && copy[o + 8] === 0) {
        const r = parseEsds(copy, { start: o, end: o + size });
        if (r && r.avgOff + 4 <= o + size) { dv.setUint32(r.maxOff, dv.getUint32(r.avgOff)); n++; }
        o += size - 1;
      }
    }
    return { bytes: copy, n };
  }

  // يضيف وسم ألوان (colr nclx) لأول sample entry بنسخة stsd. kind: 'HLG' | 'PQ' | 'SDR'
  const COLR = { HLG: [9, 18, 9], PQ: [9, 16, 9], SDR: [1, 1, 1] };
  function addColr(stsdBytes, kind) {
    const c = COLR[kind]; if (!c) throw new HDError('colr', 'نوع ألوان غير معروف');
    const dv = dvOf(stsdBytes);
    if (dv.getUint32(0) !== stsdBytes.length || dv.getUint32(12) !== 1) throw new HDError('colr', 'وصف الفيديو بصيغة نادرة — ما أقدر أضيف الوسم');
    const eSize = dv.getUint32(16);
    if (16 + eSize !== stsdBytes.length) throw new HDError('colr', 'وصف الفيديو بصيغة نادرة — ما أقدر أضيف الوسم');
    const old = scanFor(stsdBytes, 16 + 86, stsdBytes.length, 'colr');
    if (old) { // وسم موجود بقيم «غير محددة» — نكتب فوقه بنفس الحجم
      if (fourcc(stsdBytes, old.start + 8) !== 'nclx' || old.end - old.start < 18) throw new HDError('colr', 'وسم الألوان بصيغة نادرة — ما أقدر أعدّله');
      const out = stsdBytes.slice(0); const o = dvOf(out);
      o.setUint16(old.start + 12, c[0]); o.setUint16(old.start + 14, c[1]); o.setUint16(old.start + 16, c[2]);
      return out;
    }
    const colr = boxBytes('colr', Uint8Array.from([0x6e, 0x63, 0x6c, 0x78, 0, c[0], 0, c[1], 0, c[2], 0x00])); // nclx + نطاق محدود
    const out = cat([stsdBytes, colr]); const o = dvOf(out);
    o.setUint32(0, out.length); o.setUint32(16, eSize + colr.length);
    return out;
  }

  function u32(n) { const o = new Uint8Array(4); dvOf(o).setUint32(0, n); return o; }
  function fullBox(type, payloadParts) { return boxBytes(type, cat([new Uint8Array(4), ...payloadParts])); } // version/flags = 0

  async function buildTail(state, opts = {}) {
    const { file, tops, mt, b, moov, info } = state;
    const tr = tracksOf(b, moov);
    const at = tr.find(t => t.handler === 'soun' && fourcc(b, body(t.k('stsd')) + 12) === 'mp4a');
    if (!at) throw new HDError('noaac', 'ما لقيت صوت AAC — الطريقة تحتاجه');
    if (at.k('stz2')) throw new HDError('stz2', 'جدول الصوت بصيغة نادرة (stz2) — صدّره من جديد');
    const stszN = at.k('stsz'), stscN = at.k('stsc'), offN = at.k('stco') || at.k('co64');
    if (!stszN || !stscN || !offN) throw new HDError('tables', 'جداول الصوت ناقصة');
    const sizes = readStsz(b, stszN), n = sizes.length;
    if (n <= TAIL_N + 2) throw new HDError('short', 'الصوت قصير جداً');
    const offs = readOffsets(b, offN), stsc = readStsc(b, stscN);
    // نفك stsc لعدد عينات كل قطعة
    const C = offs.length, per = new Array(C), sdi = new Array(C);
    for (let e = 0; e < stsc.length; e++) {
      const from = stsc[e][0] - 1, to = e + 1 < stsc.length ? stsc[e + 1][0] - 1 : C;
      for (let c = from; c < to && c < C; c++) { per[c] = stsc[e][1]; sdi[c] = stsc[e][2]; }
    }
    let total = 0; for (let c = 0; c < C; c++) { if (per[c] == null) throw new HDError('tables', 'جدول قطع الصوت غير متسق'); total += per[c]; }
    if (total !== n) throw new HDError('tables', 'عدد عينات الصوت غير متسق');
    // نقص آخر ٤ عينات من قطعها، ونضيف قطعة جديدة تشير لآخر الملف
    const cut = n - TAIL_N; const newPer = [], newOff = [], newSdi = []; let acc = 0;
    for (let c = 0; c < C; c++) {
      if (acc >= cut) break;
      const take = Math.min(per[c], cut - acc);
      newPer.push(take); newOff.push(offs[c]); newSdi.push(sdi[c]); acc += take;
    }
    let lastSdi = sdi[C - 1];
    const sfi = at && info.audio && info.audio.sfi != null ? info.audio.sfi : 3; // 3 = 48000
    // مكان الـ mdat الصغير: بعد نهاية الملف الأصلي (أو بعد آخر صندوق سليم)
    const origEnd = tops[tops.length - 1].end;
    const tailDataOff = origEnd + 8;
    newPer.push(TAIL_N); newOff.push(tailDataOff); newSdi.push(lastSdi);
    // stsc مضغوط
    const runs = [];
    for (let c = 0; c < newPer.length; c++) {
      const last = runs[runs.length - 1];
      if (!last || last[1] !== newPer[c] || last[2] !== newSdi[c]) runs.push([c + 1, newPer[c], newSdi[c]]);
    }
    const stscBytes = fullBox('stsc', [u32(runs.length), ...runs.map(r => cat([u32(r[0]), u32(r[1]), u32(r[2])]))]);
    const newSizes = Uint32Array.from(sizes); for (let i = cut; i < n; i++) newSizes[i] = TAIL_SIZE;
    const szTab = new Uint8Array(newSizes.length * 4); const sdv = dvOf(szTab); newSizes.forEach((s, i) => sdv.setUint32(i * 4, s));
    const stszBytes = fullBox('stsz', [u32(0), u32(n), szTab]);
    const need64 = newOff.some(o => o > 0xffffffff) || offN.type === 'co64';
    let offBytes;
    if (need64) { const t = new Uint8Array(newOff.length * 8); const d = dvOf(t); newOff.forEach((o, i) => d.setBigUint64(i * 8, BigInt(o))); offBytes = fullBox('co64', [u32(newOff.length), t]); }
    else { const t = new Uint8Array(newOff.length * 4); const d = dvOf(t); newOff.forEach((o, i) => d.setUint32(i * 4, o)); offBytes = fullBox('stco', [u32(newOff.length), t]); }
    const swap = new Map([[stszN, stszBytes], [stscN, stscBytes], [offN, offBytes]]);
    let bitratePatches = 0;
    for (const t of tr) { const s = t.k('stsd'); if (!s) continue; const r = patchBitratesInto(b, s); if (r.n) { swap.set(s, r.bytes); bitratePatches += r.n; } }
    let colrAdded = null;
    if (opts.colr) {
      if (!info.colrMissing) throw new HDError('colr', 'إضافة وسم الألوان متاحة بس لفيديو HEVC 10-bit بدون وسم');
      const vs = tr.find(t => t.handler === 'vide').k('stsd');
      swap.set(vs, addColr(swap.get(vs) || b.slice(vs.start, vs.end), opts.colr)); colrAdded = opts.colr;
    }
    const newMoov = boxBytes('moov', cat(moov.map(k => emit(b, k, swap))));
    // الفهرس القديم يصير 'free' بمكانه — نفس الحجم، فلا شيء يتحرك
    const freeHdr = b.slice(0, mt.hdr); freeHdr.set([0x66, 0x72, 0x65, 0x65], 4);
    const tailMdat = boxBytes('mdat', cat(Array.from({ length: TAIL_N }, () => tailFrame(sfi))));
    const parts = [];
    let cursor = 0;
    for (const t of tops) {
      if (t === mt) { parts.push(file.slice(cursor, t.start), freeHdr, file.slice(t.start + t.hdr, t.end)); cursor = t.end; }
      else if (t.sizeZero) { // صندوق حجمه «حتى نهاية الملف» — نكتب حجمه الحقيقي لأننا نضيف بعده
        if (t.end - t.start > 0xffffffff) throw new HDError('size0', 'الملف كبير بصيغة نادرة — صدّره من جديد');
        const h = new Uint8Array(await file.slice(t.start, t.start + 8).arrayBuffer()); dvOf(h).setUint32(0, t.end - t.start);
        parts.push(file.slice(cursor, t.start), h); cursor = t.start + 8;
      }
    }
    parts.push(file.slice(cursor, origEnd), tailMdat, newMoov);
    const blob = new Blob(parts, { type: 'video/mp4' });
    return { blob, report: { method: 'tail', colrAdded, bitratePatches, sampleRate: RATES[sfi], chunks: newPer.length, co64: need64, trailingDropped: tops.trailing || 0 } };
  }

  /* ---------- طريقة «نعومة ١٢٠» (التوقيت) ---------- */
  async function buildTiming(state) {
    const { file, mt, b, moov, info } = state;
    const div = Math.max(2, Math.round(info.fps / 30));
    if (info.fps < 45) throw new HDError('lowfps', 'هذي الطريقة للمقاطع 60 أو 120 فريم');
    const copy = b.slice(0); const dv = dvOf(copy); let n = 0;
    // fallback: المدة الحقيقية بوحدات نفس الصندوق، لو كانت مكتوبة «غير معروفة»
    const fix = (node, fallbackUnits) => {
      if (!node) return; const h = readHeaderTime(copy, node);
      const dur = h.dur != null ? h.dur : fallbackUnits(h.ts);
      if (!Number.isFinite(dur) || dur < 0) throw new HDError('dur', 'مدة المقطع غير مفهومة');
      dv.setUint32(h.tsOff, Math.max(1, Math.floor(h.ts / div)));
      if (h.v === 1) dv.setBigUint64(h.durOff, BigInt(Math.floor(dur / div)));
      else { const d = Math.floor(dur / div); if (d > 0xffffffff) throw new HDError('dur', 'المقطع طويل بصيغة نادرة'); dv.setUint32(h.durOff, d); }
      n++;
    };
    fix(find(moov, 'mvhd'), ts => Math.round(info.realDur * ts));
    for (const t of tracksOf(copy, moov)) fix(t.mdhd, () => readStts(copy, t.k('stts')).sum);
    const blob = new Blob([file.slice(0, mt.start), copy, file.slice(mt.end)], { type: 'video/mp4' });
    return { blob, report: { method: 'timing', div, headers: n } };
  }

  // مدة كل عينة من stts (null لو الجدول مو متسق مع عدد العينات)
  function sttsDeltas(b, n, count) {
    if (!n) return null;
    const dv = dvOf(b), o = body(n), c = dv.getUint32(o + 4), out = new Uint32Array(count); let k = 0;
    for (let i = 0; i < c && k < count; i++) {
      const sc = dv.getUint32(o + 8 + i * 8), d = dv.getUint32(o + 12 + i * 8);
      for (let j = 0; j < sc && k < count; j++) out[k++] = d;
    }
    return k === count ? out : null;
  }

  // موضع وحجم كل عينة بالملف (من stsc + stco + stsz)
  function sampleMap(b, t) {
    const size = readStsz(b, t.k('stsz')), offs = readOffsets(b, t.k('stco') || t.k('co64')), stsc = readStsc(b, t.k('stsc'));
    const off = new Float64Array(size.length); let s = 0, declared = 0;
    for (let e = 0; e < stsc.length; e++) {
      const from = stsc[e][0] - 1, to = e + 1 < stsc.length ? stsc[e + 1][0] - 1 : offs.length;
      for (let c = from; c < to && c < offs.length; c++) {
        let o = offs[c]; declared += stsc[e][1];
        for (let k = 0; k < stsc[e][1] && s < size.length; k++) { off[s] = o; o += size[s++]; }
      }
    }
    return { off, size, consistent: declared === size.length };
  }

  /* ---------- التحقق من الناتج ---------- */
  async function verify(before, outBlob, method, opts = {}) {
    const after = await load(outBlob);
    const a = after.info, o = before.info, errs = [];
    if (a.frames !== o.frames) errs.push('عدد الفريمات تغيّر');
    if (a.codec !== o.codec || a.width !== o.width || a.height !== o.height) errs.push('وصف الفيديو تغيّر');
    const wantHdr = opts.colr ? (opts.colr === 'SDR' ? null : opts.colr) : o.hdr;
    if (a.hdr !== wantHdr) errs.push('معلومات الألوان مو مثل المطلوب');
    if (method === 'tail') {
      if (Math.abs(a.realDur - o.realDur) > 0.001) errs.push('مدة الفيديو تغيّرت');
      if (!a.audio || a.audio.samples !== o.audio.samples) errs.push('عدد عينات الصوت تغيّر');
      if (!a.audio || !a.audio.tailPatched) errs.push('نهاية الصوت ما تعدّلت');
      // كل مواضع الفيديو لازم تبقى كما هي
      const vb = tracksOf(before.b, before.moov).find(t => t.handler === 'vide'), va = tracksOf(after.b, after.moov).find(t => t.handler === 'vide');
      const ob = readOffsets(before.b, vb.k('stco') || vb.k('co64')), oa = readOffsets(after.b, va.k('stco') || va.k('co64'));
      if (ob.length !== oa.length || ob.some((x, i) => x !== oa[i])) errs.push('مواضع الفيديو تغيّرت');
      // كل عينة صوت أصلية (غير آخر ٤) لازم تبقى بنفس موضعها وحجمها بالبايت
      const ab = tracksOf(before.b, before.moov).find(t => t.handler === 'soun');
      const at = tracksOf(after.b, after.moov).find(t => t.handler === 'soun');
      const sb = sampleMap(before.b, ab), sa = sampleMap(after.b, at), keep = sb.off.length - TAIL_N;
      if (!sa.consistent) errs.push('جداول الصوت متناقضة');
      for (let i = 0; i < keep; i++) if (sb.off[i] !== sa.off[i] || sb.size[i] !== sa.size[i]) { errs.push('مواضع الصوت الأصلي تغيّرت'); break; }
      const t0 = sa.off[keep];
      for (let k = 0; k < TAIL_N; k++) if (sa.off[keep + k] !== t0 + k * TAIL_SIZE || sa.size[keep + k] !== TAIL_SIZE) { errs.push('عينات النهاية مو متتالية بمكانها'); break; }
      if (t0 < before.tops[before.tops.length - 1].end) errs.push('عينات النهاية تشير لداخل الملف الأصلي');
      // آخر ٤ عينات صوت لازم تشير لإطارات ١٥ بايت فعلاً
      const offs = readOffsets(after.b, at.k('stco') || at.k('co64'));
      const tailOff = offs[offs.length - 1];
      const bytes = new Uint8Array(await outBlob.slice(tailOff, tailOff + TAIL_N * TAIL_SIZE).arrayBuffer());
      if (bytes.length !== TAIL_N * TAIL_SIZE || bytes[0] !== 0xa0) errs.push('إطارات النهاية مو بمكانها');
    } else if (!a.timingPatched) errs.push('التوقيت ما تعدّل');
    return { ok: errs.length === 0, errs, after: a };
  }

  async function prepare(file, method = 'tail', opts = {}) {
    const st = await load(file);
    const c = check(st.info);
    if (c.blocking) { const e = new HDError('notready', 'الملف غير جاهز'); e.check = c; throw e; }
    if (method !== 'tail' && method !== 'timing') throw new HDError('method', 'طريقة غير معروفة');
    const out = method === 'timing' ? await buildTiming(st) : await buildTail(st, opts);
    const v = await verify(st, out.blob, method, method === 'tail' ? opts : {});
    return { ...out, verify: v, info: st.info, check: c };
  }

  // أي خطأ غير متوقع (ملف تالف بشكل غريب) يصير رسالة مفهومة بدل خطأ برمجي خام
  const safe = fn => async (...a) => {
    try { return await fn(...a); } catch (e) {
      if (e instanceof HDError) throw e;
      const w = new HDError('broken', 'الملف تالف أو بصيغة ما أفهمها — صدّره من جديد'); w.cause = e; throw w;
    }
  };
  const api = { load: safe(load), analyze, check, buildTail: safe(buildTail), buildTiming: safe(buildTiming), verify: safe(verify), prepare: safe(prepare), HDError, TAIL_N, TAIL_SIZE, RATES };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.HDCore = api;
})(typeof window !== 'undefined' ? window : globalThis);
