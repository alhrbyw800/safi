/* صافي — أدوات بدون إعادة ترميز: كشف وتنظيف البيانات الخاصة، إزالة الصوت، تحويل MOV إلى MP4.
 * المبدأ: ما نحذف ولا نحرّك أي بايت. نكتب فوق الأماكن الخاصة بنفس حجمها (نحوّلها صناديق 'free' مصفّرة)،
 * فكل مواضع الصورة والصوت تبقى نفسها بالبايت، ونتحقق من الناتج بعدها.
 * يعتمد على HDCore (hdcore.js). يعمل بالمتصفح (window.SafiTools) وبـ Node للاختبار. */
(function (root) {
  'use strict';
  const HD = root.HDCore || (typeof require !== 'undefined' ? require('./hdcore.js') : null);
  const { HDError } = HD;
  const dvOf = b => new DataView(b.buffer, b.byteOffset, b.byteLength);
  const fourcc = (b, o) => String.fromCharCode(b[o], b[o + 1], b[o + 2], b[o + 3]);
  const latin = (b, s, e) => { let r = ''; for (let i = s; i < e; i++) r += String.fromCharCode(b[i]); return r; };
  const utf8 = (b, s, e) => { try { return new TextDecoder('utf-8', { fatal: false }).decode(b.subarray(s, e)); } catch (_) { return latin(b, s, e); } };
  const MAX_SCAN = 8 * 1024 * 1024; // أكبر صندوق علوي نقرأه كامل للفحص

  // صناديق جوّا بعض (بدون القفز للعينات)
  function boxes(b, s, e) {
    const out = [], dv = dvOf(b); let o = s;
    while (o + 8 <= e) {
      let size = dv.getUint32(o), hdr = 8;
      if (size === 1) { if (o + 16 > e) break; size = Number(dv.getBigUint64(o + 8)); hdr = 16; } else if (size === 0) size = e - o;
      if (size < hdr || o + size > e) break;
      out.push({ type: fourcc(b, o + 4), start: o, end: o + size, hdr });
      o += size;
    }
    return out;
  }

  /* ---------- قراءة المعلومات الخاصة ---------- */
  const KEYNAMES = {
    'com.apple.quicktime.location.ISO6709': 'location', 'com.android.location': 'location',
    'com.apple.quicktime.make': 'make', 'com.android.manufacturer': 'make',
    'com.apple.quicktime.model': 'model', 'com.android.model': 'model', 'com.xiaomi.product.marketname': 'device', 'com.samsung.android.model': 'model',
    'com.apple.quicktime.software': 'software', 'com.android.version': 'os',
    'com.apple.quicktime.creationdate': 'date', 'com.apple.quicktime.author': 'author', 'com.apple.quicktime.location.name': 'place',
  };
  const ATOMS = { '\xa9xyz': 'location', '\xa9mak': 'make', '\xa9mod': 'model', '\xa9swr': 'software', '\xa9day': 'date', '\xa9too': 'software', '\xa9ART': 'author', '\xa9nam': 'title', '\xa9cmt': 'comment', 'loci': 'location', 'auth': 'author', 'mcvr': 'thumbnail', 'thmb': 'thumbnail', 'covr': 'thumbnail' };
  const LOC_RE = /([+-]\d{1,2}\.\d{2,})([+-]\d{1,3}\.\d{2,})/;

  // يقرأ داخل udta أو meta ويضيف اللي يلقاه لـ found
  function readUserData(b, s, e, found, where) {
    for (const x of boxes(b, s, e)) {
      const bs = x.start + x.hdr;
      if (x.type === 'meta') {
        // meta بنسخة QuickTime ما لها version/flags، وبنسخة ISO لها. نجرّب الاثنين.
        let kids = boxes(b, bs, x.end);
        if (!kids.some(k => k.type === 'hdlr' || k.type === 'keys')) kids = boxes(b, bs + 4, x.end);
        const keysB = kids.find(k => k.type === 'keys'), ilst = kids.find(k => k.type === 'ilst');
        const names = [];
        if (keysB) {
          const dv = dvOf(b); let o = keysB.start + keysB.hdr + 4; const n = dv.getUint32(o); o += 4;
          for (let i = 0; i < n && o + 8 <= keysB.end; i++) { const sz = dv.getUint32(o); if (sz < 8 || o + sz > keysB.end) break; names.push(latin(b, o + 8, o + sz)); o += sz; }
        }
        if (ilst) for (const it of boxes(b, ilst.start + ilst.hdr, ilst.end)) {
          const idx = dvOf(b).getUint32(it.start + 4);
          const name = names[idx - 1] || it.type;
          const d = boxes(b, it.start + it.hdr, it.end).find(k => k.type === 'data');
          const val = d ? utf8(b, d.start + 16, d.end).replace(/\0+$/, '') : '';
          add(found, KEYNAMES[name] || ATOMS[name] || 'other', val, name, where);
        }
      } else if (ATOMS[x.type]) {
        // ©xxx: طول (2) + لغة (2) + النص
        const val = ['loci', 'auth', 'mcvr', 'thmb', 'covr'].includes(x.type) ? (x.end - x.start > 1024 ? Math.round((x.end - x.start) / 1024) + ' KB' : '') : utf8(b, bs + 4, Math.min(x.end, bs + 4 + dvOf(b).getUint16(bs)));
        add(found, ATOMS[x.type], val, x.type, where);
      } else if (x.type === 'XMP_' || x.type === 'uuid') add(found, 'xmp', '', x.type, where);
    }
  }
  function add(found, kind, value, raw, where) {
    // «أخرى» نعرضها بس لو نص مفهوم (اسم برنامج مثلاً)، مو بايتات عشوائية
    if (kind === 'other' && !/[A-Za-z0-9\u0600-\u06ff]{3}/.test(String(value || '').replace(/[^\x20-\x7e\u0600-\u06ff]/g, ''))) return;
    if (kind === 'location' && value) { const m = value.match(LOC_RE); if (m) value = m[1] + ',' + m[2]; }
    found.push({ kind, value: String(value || '').slice(0, 200), raw: String(raw).replace(/[^\x20-\x7e]/g, '©'), where });
  }

  // تاريخ الصناديق mvhd/tkhd/mdhd (ثواني من ١٩٠٤)
  function headerDates(b, moov) {
    const out = [];
    const walk = kids => { for (const k of kids || []) {
      if (k.type === 'mvhd' || k.type === 'tkhd' || k.type === 'mdhd') {
        const o = k.start + k.hdr, v = b[o], dv = dvOf(b);
        const c = v === 1 ? Number(dv.getBigUint64(o + 4)) : dv.getUint32(o + 4);
        const m = v === 1 ? Number(dv.getBigUint64(o + 12)) : dv.getUint32(o + 8);
        out.push({ node: k, v, created: c, modified: m });
      }
      if (k.kids) walk(k.kids);
    } };
    walk(moov);
    return out;
  }
  const date1904 = s => s ? new Date((s - 2082844800) * 1000) : null;

  async function inspectPrivacy(file) {
    const st = await HD.load(file);
    const { b, moov, mt, tops } = st, found = [], regions = [];
    // داخل الفهرس: udta و meta بأي مستوى (الفهرس نفسه وكل مسار)
    const scan = (kids, depth) => { for (const k of kids || []) {
      if (k.type === 'udta' || k.type === 'meta') {
        const before = found.length;
        // meta نمرّره كامل (الدالة تتعرّف عليه)، وudta نمرّر محتواه
        if (k.type === 'meta') readUserData(b, k.start, k.end, found, 'meta'); else readUserData(b, k.start + k.hdr, k.end, found, 'udta');
        regions.push({ abs: mt.start + k.start, len: k.end - k.start, hdr: k.hdr, kind: k.type, hadData: found.length > before || k.end - k.start > 64 });
      } else if (k.kids && depth < 6) scan(k.kids, depth + 1);
    } };
    scan(moov, 0);
    // خارج الفهرس: صناديق علوية فيها بيانات (free/skip/udta/meta/uuid)
    for (const t of tops) {
      if (!['free', 'skip', 'udta', 'meta', 'uuid', 'wide'].includes(t.type)) continue;
      const len = t.end - t.start; if (len <= t.hdr) continue;
      const scanLen = Math.min(len, MAX_SCAN);
      const tb = new Uint8Array(await file.slice(t.start, t.start + scanLen).arrayBuffer());
      let nonzero = 0; for (let i = t.hdr; i < tb.length; i++) if (tb[i] && tb[i] !== 0x30) { nonzero++; if (nonzero > 16) break; }
      if (!nonzero) continue;
      const before = found.length;
      if (t.type === 'meta') readUserData(tb, 0, tb.length, found, 'top-meta');
      else if (t.type === 'udta') readUserData(tb, t.hdr, tb.length, found, 'top-udta');
      else {
        // نسخ مخفية: نبحث عن موقع أو مفاتيح معروفة كنص
        const txt = latin(tb, t.hdr, tb.length);
        const loc = txt.match(LOC_RE); if (loc) add(found, 'location', loc[0], 'hidden', 'hidden-' + t.type);
        for (const kn of Object.keys(KEYNAMES)) if (txt.includes(kn)) add(found, KEYNAMES[kn], '', kn, 'hidden-' + t.type);
        if (t.type === 'uuid') add(found, 'xmp', '', 'uuid', 'top');
      }
      regions.push({ abs: t.start, len, hdr: t.hdr, kind: 'top-' + t.type, hadData: found.length > before || nonzero > 16 });
    }
    const dates = headerDates(b, moov).filter(d => d.created || d.modified);
    const shot = dates.map(d => d.created).filter(Boolean).sort((x, y) => x - y)[0];
    if (shot) found.push({ kind: 'date', value: date1904(shot).toISOString(), raw: 'mvhd', where: 'header' });
    // تجميع للعرض: نوع واحد = سطر واحد، والموقع المخفي يتعلّم
    const summary = {};
    for (const f of found) {
      const s = summary[f.kind] || (summary[f.kind] = { kind: f.kind, values: [], hidden: false, count: 0 });
      s.count++; if (f.value && !s.values.includes(f.value)) s.values.push(f.value);
      if (String(f.where).startsWith('hidden')) s.hidden = true;
    }
    return { state: st, found, summary: Object.values(summary), regions, dates, clean: !found.length };
  }

  /* ---------- بناء ملف من الأصل + رقع بنفس الحجم ---------- */
  function patched(file, patches) {
    patches.sort((x, y) => x.off - y.off);
    const parts = []; let cur = 0;
    for (const p of patches) {
      if (p.off < cur) throw new HDError('overlap', 'تعارض داخلي بالتعديل');
      parts.push(file.slice(cur, p.off), p.bytes); cur = p.off + p.bytes.length;
    }
    parts.push(file.slice(cur));
    return new Blob(parts, { type: 'video/mp4' });
  }
  // صندوق free مصفّر بنفس الحجم والرأس (٨ أو ١٦ بايت)
  function freeOf(len, hdr) {
    const z = new Uint8Array(len), dv = dvOf(z);
    if (hdr === 16) { dv.setUint32(0, 1); dv.setBigUint64(8, BigInt(len)); } else dv.setUint32(0, len);
    z.set([0x66, 0x72, 0x65, 0x65], 4);
    return z;
  }
  // التاريخ داخل الرأس يتصفّر (ما يأثر على التشغيل)
  function dateZeroPatches(st) {
    const out = [];
    for (const d of headerDates(st.b, st.moov)) {
      if (!d.created && !d.modified) continue;
      const o = d.node.start + d.node.hdr + 4, n = d.v === 1 ? 16 : 8;
      out.push({ off: st.mt.start + o, bytes: new Uint8Array(n) });
    }
    return out;
  }
  // رقع داخل الفهرس لازم ما تتقاطع مع رقع ثانية (udta يحتوي أشياء، فنأخذ الأكبر)
  function dedupe(patches) {
    patches.sort((x, y) => x.off - y.off || y.bytes.length - x.bytes.length);
    const out = []; let end = -1;
    for (const p of patches) { if (p.off >= end) { out.push(p); end = p.off + p.bytes.length; } }
    return out;
  }

  async function cleanPrivacy(file) {
    const r = await inspectPrivacy(file);
    if (r.clean) return { blob: null, before: r, after: r, changed: 0, nothing: true };
    const patches = r.regions.filter(x => x.hadData || x.kind.startsWith('top-') || x.kind === 'udta' || x.kind === 'meta')
      .map(x => ({ off: x.abs, bytes: freeOf(x.len, x.hdr) }));
    // الرقع داخل meta/udta تتقاطع مع رقع التاريخ؟ لا: التواريخ داخل mvhd/tkhd/mdhd فقط
    const all = dedupe(patches.concat(dateZeroPatches(r.state)));
    const blob = patched(file, all);
    const after = await inspectPrivacy(blob);
    const v = await verifySame(r.state, blob, all);
    if (!after.clean || !v.ok) throw Object.assign(new HDError('verify', 'التنظيف ما نجح بالكامل، وما بعطيك ملف ناقص'), { errs: v.errs.concat(after.found.map(f => 'باقي: ' + f.kind)) });
    return { blob, before: r, after, changed: all.length, verify: v };
  }

  // الفيديو والصوت لازم يبقون نفسهم: نفس الفريمات والترميز والأبعاد، وكل بايت خارج الرقع ما تغيّر
  async function verifySame(before, outBlob, patches) {
    const errs = [];
    if (outBlob.size !== before.file.size) errs.push('الحجم تغيّر');
    let a;
    try { a = await HD.load(outBlob); } catch (e) { return { ok: false, errs: ['الناتج ما ينقرأ: ' + e.message] }; }
    const x = before.info, y = a.info;
    for (const k of ['codec', 'width', 'height', 'frames', 'bitDepth', 'hdr']) if (x[k] !== y[k]) errs.push(k + ' تغيّر');
    if ((x.audio && x.audio.samples) !== (y.audio && y.audio.samples)) errs.push('الصوت تغيّر');
    // كل رقعة لازم تكون داخل صندوق free أو تاريخ: نتأكد إن mdat ما انلمس
    const mdats = before.tops.filter(t => t.type === 'mdat');
    for (const p of patches) for (const m of mdats) if (p.off < m.end && p.off + p.bytes.length > m.start) errs.push('رقعة داخل بيانات الصورة');
    return { ok: !errs.length, errs, after: y };
  }

  /* ---------- إزالة الصوت (المسار يصير free بنفس الحجم) ---------- */
  async function removeAudio(file) {
    const st = await HD.load(file);
    const traks = st.moov.filter(k => k.type === 'trak');
    const sound = [];
    for (const t of traks) {
      const mdia = (t.kids || []).find(k => k.type === 'mdia');
      const hdlr = mdia && (mdia.kids || []).find(k => k.type === 'hdlr');
      if (hdlr && fourcc(st.b, hdlr.start + hdlr.hdr + 8) === 'soun') sound.push(t);
    }
    if (!sound.length) throw new HDError('noaudio', 'المقطع ما فيه صوت أصلاً');
    if (sound.length === traks.length) throw new HDError('onlyaudio', 'هذا ملف صوت بس، ما فيه فيديو');
    const patches = sound.map(t => ({ off: st.mt.start + t.start, bytes: freeOf(t.end - t.start, t.hdr) }));
    const blob = patched(file, patches);
    const a = await HD.load(blob);
    const errs = [];
    if (a.info.audio) errs.push('الصوت باقي');
    for (const k of ['codec', 'width', 'height', 'frames']) if (a.info[k] !== st.info[k]) errs.push(k + ' تغيّر');
    if (errs.length) throw Object.assign(new HDError('verify', 'ما قدرت أشيل الصوت بأمان'), { errs });
    return { blob, removed: sound.length, info: a.info };
  }

  /* ---------- MOV إلى MP4 (نغيّر بطاقة النوع بس، والترميز لازم يكون متوافق) ---------- */
  const MP4_VIDEO = ['avc1', 'avc3', 'hvc1', 'hev1', 'av01', 'vp09'];
  async function movToMp4(file) {
    const st = await HD.load(file);
    const ft = st.tops.find(t => t.type === 'ftyp');
    if (!MP4_VIDEO.includes(st.info.codec)) throw new HDError('codec', 'ترميز الفيديو ما يمشي داخل MP4 بدون إعادة ترميز');
    if (st.info.audio && !['mp4a', 'Opus', 'ac-3', 'ec-3', 'alac', 'fLaC'].includes(st.info.audio.codec)) throw new HDError('codec', 'ترميز الصوت ما يمشي داخل MP4 بدون إعادة ترميز');
    const brands = ['isom', 'iso2', 'mp41', 'mp42'];
    let patches;
    if (ft) {
      const len = ft.end - ft.start, n = Math.max(0, (len - ft.hdr - 8) / 4 | 0);
      const head = new Uint8Array(await file.slice(ft.start, ft.end).arrayBuffer());
      const major = latin(head, ft.hdr, ft.hdr + 4);
      if (major !== 'qt  ' && !latin(head, ft.hdr + 8, len).includes('qt  ')) return { blob: file, already: true, info: st.info };
      const out = head.slice(0), dv = dvOf(out);
      out.set([0x69, 0x73, 0x6f, 0x6d], ft.hdr); dv.setUint32(ft.hdr + 4, 0x200);
      for (let i = 0; i < n; i++) for (let j = 0; j < 4; j++) out[ft.hdr + 8 + i * 4 + j] = brands[i % brands.length].charCodeAt(j);
      patches = [{ off: ft.start, bytes: out }];
    } else throw new HDError('noftyp', 'الملف ما فيه بطاقة نوع — صدّره من جديد');
    const blob = patched(file, patches);
    const a = await HD.load(blob);
    if (a.info.frames !== st.info.frames || a.info.codec !== st.info.codec) throw new HDError('verify', 'التحويل ما نجح بأمان');
    return { blob, info: a.info };
  }

  const safe = fn => async (...a) => {
    try { return await fn(...a); } catch (e) {
      if (e instanceof HDError) throw e;
      const w = new HDError('broken', 'الملف تالف أو بصيغة ما أفهمها — صدّره من جديد'); w.cause = e; throw w;
    }
  };
  const api = { inspectPrivacy: safe(inspectPrivacy), cleanPrivacy: safe(cleanPrivacy), removeAudio: safe(removeAudio), movToMp4: safe(movToMp4), date1904 };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.SafiTools = api;
})(typeof window !== 'undefined' ? window : globalThis);
