/* صافي — إعادة الترميز داخل المتصفح: رفع الدقة (لـ4K أو 1440p) ورفع الفريمات (×٢ بالمزج).
   الصوت ينقل كما هو بالبايت. يحتاج WebCodecs (كروم/إيدج حديث، سفاري ١٧+). ما يحافظ على HDR (الرسم على canvas عادي). */
(function (root) {
  'use strict';
  const HD = root.HDCore, MX = root.Mp4Muxer;
  const fourcc = (b, o) => String.fromCharCode(b[o], b[o + 1], b[o + 2], b[o + 3]);
  const dvOf = b => new DataView(b.buffer, b.byteOffset, b.byteLength);
  const kid = (n, t) => n && n.kids && n.kids.find(k => k.type === t);
  const body = n => n.start + n.hdr;
  class RecodeError extends Error { constructor(code, msg) { super(msg || code); this.code = code; } }

  // صناديق داخل مدخل stsd (avc1/hvc1/mp4a) — مو حاويات بالمحرك، فنقرأها هنا
  function childBoxes(b, start, end) {
    const dv = dvOf(b), out = []; let o = start;
    while (o + 8 <= end) { const s = dv.getUint32(o); if (s < 8 || o + s > end) break; out.push({ type: fourcc(b, o + 4), start: o, end: o + s, hdr: 8 }); o += s; }
    return out;
  }
  function samplesOf(b, stbl, ts) {
    const dv = dvOf(b), K = t => kid(stbl, t);
    const sz = K('stsz'), o0 = body(sz), cs = dv.getUint32(o0 + 4), n = dv.getUint32(o0 + 8);
    const size = i => cs || dv.getUint32(o0 + 12 + i * 4);
    const co = K('stco') || K('co64'), wide = co.type === 'co64', oc = body(co), nch = dv.getUint32(oc + 4);
    const chunkOff = i => wide ? Number(dv.getBigUint64(oc + 8 + i * 8)) : dv.getUint32(oc + 8 + i * 4);
    const sc = K('stsc'), os = body(sc), nsc = dv.getUint32(os + 4);
    const st = K('stts'), ot = body(st), nst = dv.getUint32(ot + 4);
    const ct = K('ctts'), octs = ct && body(ct), ctv = ct && b[octs];
    const ss = K('stss'), syncs = ss ? new Set(Array.from({ length: dv.getUint32(body(ss) + 4) }, (_, i) => dv.getUint32(body(ss) + 8 + i * 4) - 1)) : null;
    const out = new Array(n); let s = 0;
    for (let e = 0; e < nsc; e++) {   // جدول القطع: كل مجموعة قطع فيها عدد عينات ثابت
      const first = dv.getUint32(os + 8 + e * 12) - 1, per = dv.getUint32(os + 12 + e * 12);
      const last = e + 1 < nsc ? dv.getUint32(os + 8 + (e + 1) * 12) - 1 : nch;
      for (let c = first; c < last && s < n; c++) { let off = chunkOff(c); for (let k = 0; k < per && s < n; k++, s++) { const z = size(s); out[s] = { off, size: z, key: syncs ? syncs.has(s) : true }; off += z; } }
    }
    let dts = 0, i = 0;
    for (let e = 0; e < nst; e++) { const c = dv.getUint32(ot + 8 + e * 8), d = dv.getUint32(ot + 12 + e * 8); for (let k = 0; k < c && i < n; k++, i++) { out[i].dts = dts; out[i].dur = d; dts += d; } }
    i = 0;
    if (ct) for (let e = 0, m = dv.getUint32(octs + 4); e < m; e++) { const c = dv.getUint32(octs + 8 + e * 8), raw = ctv ? dv.getInt32(octs + 12 + e * 8) : dv.getUint32(octs + 12 + e * 8); for (let k = 0; k < c && i < n; k++, i++) out[i].cto = raw; }
    for (const x of out) { x.cts = x.dts + (x.cto || 0); x.us = Math.round(x.cts * 1e6 / ts); x.durUs = Math.round(x.dur * 1e6 / ts); }
    return out.filter(Boolean);
  }
  const hex = v => v.toString(16).toUpperCase();
  function codecString(b, entry, cfg) {
    const t = fourcc(b, entry.start + 4);
    if (cfg.type === 'avcC') { const o = body(cfg); return 'avc1.' + [b[o + 1], b[o + 2], b[o + 3]].map(x => x.toString(16).padStart(2, '0')).join(''); }
    const o = body(cfg), p = b[o + 1], space = ['', 'A', 'B', 'C'][p >> 6], tier = (p >> 5) & 1 ? 'H' : 'L', prof = p & 31;
    let compat = dvOf(b).getUint32(o + 2), rev = 0; for (let k = 0; k < 32; k++) { rev = (rev << 1) | (compat & 1); compat >>>= 1; }
    const cons = Array.from(b.subarray(o + 6, o + 12)); while (cons.length && cons[cons.length - 1] === 0) cons.pop();
    return [t, space + prof, hex(rev >>> 0), tier + b[o + 12]].concat(cons.map(hex)).join('.');
  }
  function trackParts(st) {
    const b = st.b, traks = st.moov.filter(n => n.type === 'trak'), res = {};
    for (const tr of traks) {
      const mdia = kid(tr, 'mdia'), minf = kid(mdia, 'minf'), stbl = kid(minf, 'stbl'), hdlr = kid(mdia, 'hdlr'), mdhd = kid(mdia, 'mdhd');
      if (!stbl || !hdlr) continue;
      const h = fourcc(b, body(hdlr) + 8), dv = dvOf(b), mo = body(mdhd), ts = dv.getUint32(mo + (b[mo] === 1 ? 20 : 12));
      const stsd = kid(stbl, 'stsd'), entry = { start: body(stsd) + 8, end: body(stsd) + 8 + dv.getUint32(body(stsd) + 8) };
      if (h === 'vide' && !res.v) {
        const kids = childBoxes(b, entry.start + 86, entry.end), cfg = kids.find(k => k.type === 'avcC' || k.type === 'hvcC');
        if (!cfg) throw new RecodeError('codec');
        res.v = { ts, samples: samplesOf(b, stbl, ts), codec: codecString(b, entry, cfg), desc: b.slice(body(cfg), cfg.end) };
      } else if (h === 'soun' && !res.a && fourcc(b, entry.start + 4) === 'mp4a') {
        const ch = dv.getUint16(entry.start + 24), rate = dv.getUint32(entry.start + 32) >>> 16;
        const qv = dv.getUint16(entry.start + 16), extra = qv === 1 ? 16 : qv === 2 ? 36 : 0;   // نسخ صوت QuickTime الأطول
        // آيفون يحط esds داخل صندوق wave، فندوّر عليه بأي عمق داخل المدخل
        let esds = childBoxes(b, entry.start + 36 + extra, entry.end).find(k => k.type === 'esds');
        if (!esds) for (let o = entry.start + 36; o + 8 <= entry.end; o++) if (fourcc(b, o + 4) === 'esds') { const z = dvOf(b).getUint32(o); if (z >= 12 && o + z <= entry.end) { esds = { start: o, end: o + z, hdr: 8 }; break; } }
        let asc = null;
        if (esds) for (let o = body(esds) + 4; o < esds.end - 2; o++) if (b[o] === 0x05) { let o2 = o + 1, len = 0, k = 0; do { len = (len << 7) | (b[o2] & 127); } while (b[o2++] & 128 && ++k < 4); asc = b.slice(o2, o2 + len); break; }
        res.a = { ts, samples: samplesOf(b, stbl, ts), ch, rate, asc };
      }
    }
    if (!res.v) throw new RecodeError('novideo');
    return res;
  }
  async function readSamples(file, list, from, to) {   // نقرأ مجموعة عينات متجاورة بطلب واحد لو أمكن
    const a = list[from].off, last = list[to - 1], end = last.off + last.size;
    if (end - a < 64 * 1048576) { const buf = new Uint8Array(await file.slice(a, end).arrayBuffer()); return list.slice(from, to).map(s => buf.subarray(s.off - a, s.off - a + s.size)); }
    return Promise.all(list.slice(from, to).map(async s => new Uint8Array(await file.slice(s.off, s.off + s.size).arrayBuffer())));
  }

  /** opts: { height: 2160|1440|1080 (الضلع القصير الناتج), fps2: bool, mbps, onProgress(0..1), signal } */
  async function recode(file, opts) {
    if (!('VideoEncoder' in root) || !('VideoDecoder' in root) || !MX) throw new RecodeError('nowebcodecs');
    const st = await HD.load(file), info = st.info, parts = trackParts(st), V = parts.v;
    const rot = info.rotation || 0, srcW = info.dispW, srcH = info.dispH, portrait = srcH >= srcW;
    const short = opts.height || Math.min(srcW, srcH), scale = short / Math.min(srcW, srcH);
    const even = x => Math.max(2, Math.round(x / 2) * 2);
    const vert = !!opts.portrait && srcW > srcH;   // عرضي ← طولي بخلفية مضبّبة
    const outW = vert ? even(short) : even(srcW * scale), outH = vert ? even(short * 16 / 9) : even(srcH * scale);
    // القص: من ثانية إلى ثانية (بالميكروثانية)
    const t0us = Math.max(0, Math.round((opts.start || 0) * 1e6)), t1us = opts.end ? Math.round(opts.end * 1e6) : Infinity;
    const A = parts.a && parts.a.asc ? parts.a : null;
    if (info.audio && !A) throw new RecodeError('audio');   // ما نطلّع ملف ساكت والمقطع الأصلي فيه صوت
    const durOut = Math.max(0.1, (Math.min(t1us, info.realDur * 1e6) - t0us) / 1e6);
    let audioMbps = 0;
    if (A) { let bytes = 0; for (const x of A.samples) if (x.us >= t0us && x.us <= t1us) bytes += x.size; audioMbps = bytes * 8 / durOut / 1e6; }
    const fps = info.fps, outFps = opts.fps2 ? fps * 2 : fps;
    // ضغط لحجم معيّن: نقسم الحجم المطلوب على المدة، ونترك ٦٪ هامش للغلاف وتذبذب الترميز
    if (opts.targetMB && (opts.targetMB * 8 * 0.94 / durOut - audioMbps) < 0.25) throw new RecodeError('toosmall');
    const mbps = opts.targetMB ? Math.max(0.25, opts.targetMB * 8 * 0.94 / durOut - audioMbps) : (opts.mbps || Math.min(60, Math.max(12, outW * outH * outFps / 1e6 * 0.11)));
    let enc = null;
    for (const c of ['avc1.640034', 'avc1.640033', 'avc1.64002A']) {
      const cfg = { codec: c, width: outW, height: outH, bitrate: Math.round(mbps * 1e6), framerate: outFps, avc: { format: 'avc' }, latencyMode: 'quality' };
      // معدّل ثابت أول (يلتزم بالحد اللي نطلبه)، وبعدين متغيّر لو الجهاز ما يدعم الثابت
      for (const mode of ['constant', 'variable']) for (const hw of ['prefer-hardware', 'no-preference']) { if (enc) break; const r = await VideoEncoder.isConfigSupported({ ...cfg, bitrateMode: mode, hardwareAcceleration: hw }).catch(() => ({})); if (r.supported) enc = r.config; }
      if (enc) break;
    }
    if (!enc) throw new RecodeError('encsize');
    const dcfg = { codec: V.codec, description: V.desc, hardwareAcceleration: 'no-preference' };
    if (!(await VideoDecoder.isConfigSupported(dcfg).catch(() => ({}))).supported) throw new RecodeError('decoder');
    const target = new MX.ArrayBufferTarget();
    const muxer = new MX.Muxer({ target, fastStart: 'in-memory', firstTimestampBehavior: 'offset',
      video: { codec: 'avc', width: outW, height: outH, frameRate: outFps },
      audio: A ? { codec: 'aac', numberOfChannels: A.ch, sampleRate: A.rate } : undefined });
    let encErr = null, decErr = null;
    const encoder = new VideoEncoder({ output: (ch, meta) => muxer.addVideoChunk(ch, meta), error: e => { encErr = e; } });
    encoder.configure(enc);
    const cv = new OffscreenCanvas(outW, outH), g = cv.getContext('2d', { alpha: false });
    g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
    const prev = opts.fps2 ? new OffscreenCanvas(outW, outH) : null, pg = prev && prev.getContext('2d', { alpha: false });
    const frameDur = Math.round(1e6 / outFps);
    let outIdx = 0, gotPrev = false, lastTs = 0;
    const put = (vf, dw, dh) => {   // نرسم الإطار بالوسط بحجم معروض dw×dh مع تطبيق الدوران
      g.save(); g.translate(outW / 2, outH / 2); g.rotate(rot * Math.PI / 180);
      const w = rot % 180 ? dh : dw, h = rot % 180 ? dw : dh; g.drawImage(vf, -w / 2, -h / 2, w, h); g.restore();
    };
    const draw = vf => {
      if (!vert) return put(vf, outW, outH);
      const cover = Math.max(outW / srcW, outH / srcH), fit = Math.min(outW / srcW, outH / srcH);
      g.filter = 'blur(' + Math.round(outW / 40) + 'px) brightness(0.65)'; put(vf, srcW * cover * 1.08, srcH * cover * 1.08); g.filter = 'none';
      put(vf, srcW * fit, srcH * fit);
    };
    const emit = (ts) => { const f = new VideoFrame(cv, { timestamp: ts - t0us, duration: frameDur }); encoder.encode(f, { keyFrame: outIdx % Math.round(outFps * 2) === 0 }); f.close(); outIdx++; };
    const pending = [];
    const decoder = new VideoDecoder({ output: vf => pending.push(vf), error: e => { decErr = e; } });
    decoder.configure(dcfg);
    const S = V.samples, total = S.length;
    const flushFrames = async () => {
      while (pending.length) {
        const vf = pending.shift(), ts = vf.timestamp;
        if ((ts <= lastTs && outIdx) || ts < t0us || ts > t1us) { vf.close(); continue; }   // متأخر زمنياً أو برّا القص   // حارس: أي إطار متأخر زمنياً نتجاهله بدل ما نخرّب الملف
        draw(vf); vf.close();
        if (prev) {
          if (gotPrev) {   // إطار وسطي: نصف السابق ونصف الحالي
            pg.globalAlpha = 0.5; pg.drawImage(cv, 0, 0); pg.globalAlpha = 1;
            const tmp = new VideoFrame(prev, { timestamp: Math.round((lastTs + ts) / 2) - t0us, duration: frameDur }); encoder.encode(tmp, { keyFrame: outIdx % Math.round(outFps * 2) === 0 }); tmp.close(); outIdx++;
          }
          emit(ts); pg.globalAlpha = 1; pg.drawImage(cv, 0, 0); gotPrev = true;
        } else emit(ts);
        lastTs = ts;
        while (encoder.encodeQueueSize > 6) await new Promise(r => setTimeout(r, 4));
      }
    };
    const BATCH = 30;
    let i0 = 0; for (let k = 0; k < total; k++) { if (S[k].us > t0us) break; if (S[k].key) i0 = k; }
    let i1 = total; if (isFinite(t1us)) { i1 = S.findIndex(x => x.dts * 1e6 / V.ts > t1us + 2e6); if (i1 < 0) i1 = total; }
    for (let i = i0; i < i1; i += BATCH) {
      if (opts.signal && opts.signal.aborted) throw new RecodeError('aborted');
      if (encErr || decErr) break;
      const bufs = await readSamples(file, S, i, Math.min(i1, i + BATCH));
      bufs.forEach((data, k) => { const s = S[i + k]; decoder.decode(new EncodedVideoChunk({ type: s.key ? 'key' : 'delta', timestamp: s.us, duration: s.durUs, data })); });
      // نستلم الإطارات أثناء الانتظار: الفاك عنده عدد محدود منها، ولو ما استلمناها يوقف للأبد
      while (decoder.decodeQueueSize > 12) { await flushFrames(); await new Promise(r => setTimeout(r, 4)); }
      await flushFrames();   // الفاك يطلع الإطارات بترتيب العرض أصلاً، فنعالجها بنفس ترتيب وصولها
      opts.onProgress && opts.onProgress(Math.min(0.97, (i + BATCH - i0) / Math.max(1, i1 - i0)));
    }
    await decoder.flush(); await flushFrames(); await encoder.flush();
    if (encErr || decErr) throw new RecodeError('codecfail', String(encErr || decErr));
    if (A) {   // الصوت الأصلي كما هو
      const meta = { decoderConfig: { codec: 'mp4a.40.2', numberOfChannels: A.ch, sampleRate: A.rate, description: A.asc } };
      const AS = A.samples.filter(x => x.us >= t0us && x.us <= t1us);
      for (let i = 0; i < AS.length; i += 200) {
        const to = Math.min(AS.length, i + 200), bufs = await readSamples(file, AS, i, to);
        bufs.forEach((d, k) => { const s = AS[i + k]; muxer.addAudioChunkRaw(d, 'key', s.us - t0us, s.durUs, i + k === 0 ? meta : undefined); });
      }
    }
    muxer.finalize(); decoder.close(); encoder.close();
    opts.onProgress && opts.onProgress(1);
    return { blob: new Blob([target.buffer], { type: 'video/mp4' }), width: outW, height: outH, fps: outFps, mbps, frames: outIdx, duration: durOut, hdrLost: !!info.hdr, audio: !!A };
  }
  // ضغط لحجم معيّن: المرمّز ما يلتزم بالمعدّل دايماً، فنقيس الناتج ونعيد بمعدّل مصحّح (٣ محاولات بالأكثر)
  async function recodeToSize(file, opts) {
    const want = opts.targetMB * 1048576; let mbps = null, r = null;
    for (let k = 0; k < 3; k++) {
      r = await recode(file, { ...opts, targetMB: mbps ? undefined : opts.targetMB, mbps: mbps || undefined, onProgress: p => opts.onProgress && opts.onProgress((k + p) / 3) });
      if (r.blob.size <= want) break;
      mbps = Math.max(0.15, r.mbps * (want / r.blob.size) * 0.92);
    }
    opts.onProgress && opts.onProgress(1);
    return { ...r, reached: r.blob.size <= want };
  }
  const api = { recode, recodeToSize, RecodeError, _trackParts: trackParts };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.SafiRecode = api;
})(typeof self !== 'undefined' ? self : this);
