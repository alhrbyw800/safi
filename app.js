/* صافي — الواجهة: التنقل، اللغتين، الثيمين، وكل الأدوات. يعتمد على HDCore و SafiTools. */
(() => {
'use strict';
const $ = (s, r = document) => r.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const store = { get: k => { try { return localStorage.getItem('safi.' + k); } catch (_) { return null; } }, set: (k, v) => { try { localStorage.setItem('safi.' + k, v); } catch (_) {} } };
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const icon = (id, cls = 'i') => `<svg class="${cls}" aria-hidden="true"><use href="#${id}"/></svg>`;

/* ================= النصوص باللغتين ================= */
const AR = {
  name: 'صافي', sections: 'الأقسام', install: 'ثبّته', dev: 'المطوّر وليد الحربي', rights: 'جميع الحقوق محفوظة', localNote: 'ملفاتك ما تطلع من جهازك',
  nav: { prep: 'جهّز', inspect: 'افحص', clean: 'نظّف', tools: 'أدوات', check: 'الرابط', help: 'مساعدة' },
  navLong: { prep: 'جهّز لتيك توك', inspect: 'افحص الجودة', clean: 'نظّف الخصوصية', tools: 'أدوات', check: 'الرابط', help: 'مساعدة' },
  prepH: 'ارفع مقطعك على تيك توك بجودته الأصلية', prepL: 'صافي يجهّز ملفك بحيث تيك توك يعرضه بدقته وفريماته وألوانه، بدون ما يلمس الصورة. وكل شي يصير داخل جهازك.',
  inspH: 'تقرير جودة لأي مقطع', inspL: 'ارمِ أي مقطع، ويقول لك صافي وش فيه بالضبط، ووش تصلّح قبل النشر.',
  cleanH: 'مقطعك يكشف مكانك؟ نظّفه', cleanL: 'جوالك يحفظ داخل المقطع موقع التصوير ونوع الجهاز والوقت، وأحياناً نسخة مخفية منها. صافي يلقاها كلها ويمسحها، بدون ما يلمس الصورة ولا الصوت.',
  toolsH: 'أدوات سريعة بدون ما تنزل الجودة', toolsL: 'اختر أداة، وارمِ مقطعك. ولا وحدة منها تعيد ترميز الفيديو.',
  chkH: 'حمّل من تيك توك، وتأكد إن جودتك وصلت', chkL: 'الصق رابط أي مقطع عام: تحمّله بدون علامة مائية مع غلافه وصوته، أو تفحص الملف اللي تيك توك يعرضه فعلاً وتعرف هل وصلت جودتك.',
  helpH: 'كيف أستخدم صافي؟',
  dropMain: 'ارمِ مقطعك هنا، أو اضغط واختره', dropMulti: 'تقدر تختار أكثر من مقطع', dropOne: 'مقطع واحد', dropTypes: 'MP4 أو MOV',
  notVideo: 'هذا مو ملف فيديو MP4 أو MOV', reading: 'أقرأ المقطع…', remove: 'إزالة',
  res: 'الدقة', fps: 'فريم', mbps: 'ميقابت', dur: 'المدة', size: 'الحجم', mb: 'م.ب', gb: 'ق.ب', sec: 'ث',
  portrait: 'طولي', land: 'بالعرض', sdr: 'ألوان عادية', audioCh: 'صوت', noAudio: 'بدون صوت',
  mTail: 'جودة أصلية', mTailS: 'الموصى بها: الدقة والفريمات وHDR كما هي', mTime: 'نعومة ١٢٠', mTimeS: 'للمقاطع ٦٠ فريم أو أكثر. المدة تطلع أطول بالملف', mTimeOff: 'يحتاج مقطع ٦٠ فريم أو أكثر',
  colrQ: 'نوع ألوان مقطعك:', colrNo: 'ما أعرف (اتركه)', colrHLG: 'HDR · HLG (أغلب الجوالات)', colrPQ: 'HDR10 · PQ', colrSDR: 'عادي SDR',
  leakT: 'مقطعك يكشف معلومات خاصة', leakAlso: 'نظّفها كمان', go: 'جهّزه لتيك توك', working: 'أجهّز وأتحقق…',
  ready: s => `<b>جاهز</b> ${s}. تحققت منه: نفس الفريمات والصورة والصوت.`, fast: 'بأقل من ثانية', took: s => `بـ${s} ثانية`,
  cleanedToo: n => ` ومسحت ${n} من البيانات الخاصة.`, colrAdded: k => ` وأضفت وسم ألوان ${k}.`,
  save: 'احفظ الملف', share: 'شاركه', studio: 'افتح تيك توك ستوديو', again: 'جرّب من جديد',
  blocked: 'ما أقدر أجهّزه، والسبب فوق.', noAudioHint: 'صدّره من برنامج المونتاج مع أي صوت، ولو موسيقى خفيفة جداً.',
  toPrep: 'جهّزه لتيك توك', toClean: 'نظّف خصوصيته', tech: 'التفاصيل التقنية',
  privacy: 'الخصوصية', privClean: 'ما لقيت بيانات خاصة. مقطعك نظيف.', privFound: n => `لقيت ${n} من البيانات الخاصة`,
  hiddenTag: 'نسخة مخفية', cleanBtn: 'نظّفه الحين', cleaning: 'أنظّف وأتحقق…',
  cleanedOk: (n) => `<b>نظيف.</b> مسحت ${n} مكان، وفحصته من جديد وما بقى شي. الصورة والصوت نفسهم بالبايت.`,
  K: { location: 'موقع التصوير', make: 'الشركة المصنّعة', model: 'موديل الجوال', device: 'اسم الجوال', os: 'نسخة النظام', software: 'البرنامج', date: 'وقت التصوير', author: 'اسم صاحب المقطع', title: 'العنوان', comment: 'ملاحظة', thumbnail: 'صورة مصغّرة من مقطعك', xmp: 'بيانات تحرير (XMP)', place: 'اسم المكان', other: 'بيانات ثانية' },
  locHint: 'دقته تكفي يوصل لبيتك', thumbHint: 'لقطة من المقطع محفوظة داخل الملف', hiddenHint: 'محفوظة بمكان «فاضي» ما تشوفه أغلب الأدوات',
  T: {
    up: ['ارفع الدقة والفريمات', 'حوّل مقطعك لـ4K أو ضاعف فريماته، عشان تيك توك يعطيه جودة أعلى.'],
    vert: ['عرضي يصير طولي', 'مقطعك العرضي يصير ٩:١٦ بخلفية مضبّبة منه، بدل الحواف السودا.'],
    size: ['صغّر الحجم', 'اضغط مقطعك لحجم تختاره، مثل حد واتساب.'],
    trim: ['قص البداية والنهاية', 'اختر من وين لوين، والصوت ينقص معه.'],
    cover: ['صانع الغلاف', 'لقطة من مقطعك بحجم تيك توك، مع عنوان فوقها.'],
    mute: ['شيل الصوت', 'نسخة صامتة من مقطعك، بنفس الجودة.'],
    mov: ['حوّل MOV إلى MP4', 'تغيير نوع الملف بس، بدون ضغط ولا انتظار.'],
    frame: ['صورة من المقطع', 'اختر أي لحظة واحفظها صورة بدقتها الكاملة. تنفع غلاف.'],
    safe: ['المنطقة الآمنة', 'شوف وين أزرار تيك توك والوصف بتغطي مقطعك.'],
  },
  pickTool: 'اختر أداة من فوق.', muteDone: '<b>جاهز.</b> شلت الصوت، والفيديو نفسه بالبايت.', movDone: '<b>جاهز.</b> صار MP4، والفيديو والصوت نفسهم.', movAlready: 'هذا الملف MP4 أصلاً، ما يحتاج تحويل.',
  frameSave: 'احفظ هالصورة', frameAt: 'اللحظة', noPlay: 'متصفحك ما يقدر يعرض ترميز هالمقطع. جرّب كروم أو سفاري الحديث.',
  safeNote: 'هذا الجوال مقاساته تقديرية (تيك توك ما ينشر أرقام رسمية). المقاس الفعلي متوفر لجوال Redmi Note 13 Pro+.', safeExact: 'مقاس فعلي من لقطات شاشة حقيقية لتطبيق تيك توك العربي: الفيديو يملأ الشاشة بدون قص، والأزرار يسار، والوصف تحت الفيديو.', measured: 'مقاس فعلي', appEn: 'تطبيقي بالإنجليزي (الأزرار يمين)', phone: 'جوالك:', longCap: 'وصف طويل', cropped: p => `جوالك يقص ${p}٪ من أطراف مقطعك (المظلل).`, zCrop: '', flip: 'اعكس الجهة', zTop: 'أعلى الشاشة', zSide: 'الأزرار', zBottom: 'الاسم والوصف',
  bmName: 'صافي · فحص', bmDesk: ['اسحب الزر هذا لشريط المفضلة فوق.', 'افتح مقطعك على tiktok.com (صفحة المقطع نفسه).', 'اضغط «صافي · فحص» من المفضلة.'],
  bmMob: ['انسخ الكود تحت.', 'أضف أي صفحة للمفضلة، وعدّلها: سمّها «صافي فحص» والصق الكود مكان الرابط.', 'افتح مقطعك على tiktok.com بالمتصفح (مو التطبيق)، واكتب «صافي فحص» بشريط العنوان واختره.'],
  bmDeskH: 'على الكمبيوتر', bmMobH: 'على الجوال', copy: 'انسخ الكود', copied: 'تم النسخ',
  bmWhat: 'وش يقول لك؟', bmWhatL: 'الدقة والفريمات والترميز والألوان وكمية البيانات اللي تيك توك يعرضها فعلاً، وهل فيه بصمة التجهيز. لو البصمة موجودة، يعني تيك توك عرض ملفك بدون إعادة ضغط.',
  howH: 'بثلاث خطوات', how: ['صدّر مقطعك من برنامج المونتاج بأعلى جودة: 4K أو 1080p، ٦٠ فريم، وصوت AAC.', 'ارمِه بصافي، واقرأ التقرير، واضغط «جهّزه لتيك توك».', 'احفظ الملف، وارفعه من تيك توك ستوديو بالكمبيوتر، أو من التطبيق.'],
  faqH: 'أسئلة شائعة', installH: 'ثبّت صافي كتطبيق',
  installTxt: '<b>أندرويد وكروم بالكمبيوتر:</b> اضغط «ثبّته» فوق، أو من قائمة المتصفح «تثبيت التطبيق». <b>آيفون:</b> افتح صافي بسفاري، اضغط زر المشاركة، ثم «إضافة إلى الشاشة الرئيسية». بعدها يشتغل بدون نت.',
  FAQ: [
    ['هل مقطعي ينرفع لأي مكان؟', 'لا. كل شي يصير داخل متصفحك. حتى لو فصلت النت بعد ما يفتح صافي، يشتغل عادي.'],
    ['وش يسوي صافي بالضبط؟', 'ما يعيد ضغط الصورة أبداً. يعدّل «غلاف» الملف بس (الجداول اللي تقول للمشغّل وين كل فريم)، بطرق جرّبناها على مقاطع منشورة فعلاً بتيك توك. وبعدها يفحص الناتج بنفسه، ولو فيه أي شك ما يعطيك الملف.'],
    ['هل تنجح دايم؟', 'تيك توك يغيّر نظامه من وقت لوقت. الطريقة اشتغلت على مقاطع فحصناها بنفسنا، بس ما نقدر نضمن المستقبل. استخدم «هل نجحت؟» بعد النشر وتعرف بنفسك.'],
    ['وش الفرق بين «جودة أصلية» و«نعومة ١٢٠»؟', '«جودة أصلية» تحافظ على الدقة والفريمات وHDR، وهي الموصى بها. «نعومة ١٢٠» طريقة توقيت للمقاطع ٦٠ فريم وأكثر، وتخلي المدة بالملف أطول.'],
    ['ليش يقول مقطعي بدون صوت ما ينفع؟', 'الطريقة تعتمد على مسار الصوت. صدّر المقطع مع أي صوت، ولو خفيف جداً.'],
    ['وش يعني HDR وHLG؟', 'HDR ألوان وإضاءة أوسع. HLG نوع منه تستخدمه أغلب الجوالات، وهو اللي شفناه ينجح على تيك توك. لو صافي سألك عن نوع ألوان مقطعك وما تعرف، اتركه.'],
    ['هل التنظيف يمسح موقعي فعلاً؟', 'إيه. يلقى الموقع ونوع الجوال والوقت، حتى النسخة المخفية اللي بعض الجوالات تحفظها بمكان «فاضي». يمسحها بنفس حجمها، وبعدين يعيد الفحص ويتأكد إن ما بقى شي.'],
    ['ليش الملف الناتج نفس الحجم تقريباً؟', 'لأن صافي ما يضغط ولا يقص. الصورة نفسها بالبايت.'],
    ['أي متصفح أستخدم؟', 'كروم أو إيدج أو سفاري حديث. أداة «صورة من المقطع» تحتاج متصفح يعرض ترميز مقطعك.'],
    ['مين ورا صافي؟', 'صافي من تطوير وليد الحربي. مجاني، وبدون حساب ولا إعلانات.'],
  ],
  err: { broken: 'الملف تالف أو بصيغة ما أفهمها. صدّره من جديد.', nomoov: 'هذا مو ملف فيديو MP4 أو MOV سليم.', fragmented: 'الملف «مجزّأ». صدّره بشكل عادي من برنامج المونتاج.', multimoov: 'الملف فيه أكثر من فهرس. صدّره من جديد.', bigmoov: 'فهرس الملف كبير بشكل غير طبيعي.', notready: 'الملف مو جاهز، والسبب بالتقرير.', verify: 'التحقق ما نجح، فما أعطيك ملف ممكن يكون خربان.', noaudio: 'المقطع ما فيه صوت أصلاً.', onlyaudio: 'هذا ملف صوت بس.', codec: 'الترميز ما يمشي بدون إعادة ترميز.', noftyp: 'الملف ما فيه بطاقة نوع. صدّره من جديد.' },
  chk: {
    codecBad: v => `الترميز <b>${v.c}</b> غير مدعوم. صدّره H.264 أو HEVC`, codecOk: v => `الترميز <b>${v.c}</b>${v.d > 8 ? ' <bdi>' + v.d + '-bit</bdi>' : ''}`,
    noAudio: () => 'المقطع <b>بدون صوت</b>. الطريقة تحتاج صوت، ولو خفيف جداً', audioCodec: v => `الصوت بصيغة <b><bdi>${v.c}</bdi></b>، لازم <bdi>AAC</bdi>`, audioShort: () => 'الصوت قصير جداً', audioRate: () => 'ما قدرت أقرأ معدل الصوت، بستخدم ٤٨ كيلوهرتز', audioOk: v => `صوت <bdi>AAC</bdi> ${v.k} كيلوهرتز`,
    tailDone: () => 'هذا الملف <b>مجهّز من قبل</b>. ارفعه مباشرة', timingDone: () => 'هذا الملف معدّل توقيته من قبل. استخدم الأصلي', nullDone: () => 'هذا الملف <b>مجهّز من قبل بأداة ثانية</b>. استخدم ملفك الأصلي',
    colrMissing: () => 'فيديو <bdi>10-bit</bdi> <b>بدون وسم ألوان</b>. لو مقطعك HDR اختر نوعه تحت', res4k: v => `دقة <b><bdi>4K</bdi></b> (<bdi>${v.w}×${v.h}</bdi>)`, res1080: v => `دقة <b><bdi>1080p</bdi></b> (<bdi>${v.w}×${v.h}</bdi>)`, resLow: v => `الدقة <bdi>${v.w}×${v.h}</bdi> أقل من <bdi>1080p</bdi>`,
    landscape: () => 'المقطع <b>بالعرض</b>، وتيك توك يفضّل الطولي', aspect: v => `نسبة الأبعاد غير معتادة (<bdi>${v.r}</bdi>)، المعتاد ٩:١٦`, vfr: () => 'الفريمات <b>متغيرة</b> (طبيعي بالجوال). الأضمن تصدير بفريمات ثابتة',
    fpsOk: v => `<b>${v.f} فريم</b>`, fpsLow: v => `${v.f} فريم. للنعومة صدّره ٦٠ أو ١٢٠`, hlg: v => `<b>HDR حقيقي</b> (<bdi>HLG</bdi>)، نفس اللي نجح على تيك توك`, pq: () => '<b><bdi>HDR10 (PQ)</bdi></b>. المجرّب على تيك توك هو <bdi>HLG</bdi>',
    sdr: () => 'ألوان عادية (<bdi>SDR</bdi>)', hdr8: () => '<bdi>HDR</bdi> لكن <bdi>8-bit</bdi>. الصحيح <bdi>10-bit</bdi>', dolby: () => 'فيه <b><bdi>Dolby Vision</bdi></b>، ما جرّبناه بعد. الأضمن <bdi>HLG</bdi>',
    brHigh: v => `البيانات <b>${v.m} ميقابت</b>، عالية جداً. الناجحة بين ٣٨ و٦٥`, brLow: v => `البيانات <b>${v.m} ميقابت</b>، قليلة. للجودة صدّر ٤٠ إلى ٦٠`, brOk: v => `البيانات <b>${v.m} ميقابت</b> بالثانية`,
  },
  techK: { codec: 'الترميز', profile: 'العمق', colour: 'الألوان', frames: 'عدد الفريمات', audio: 'الصوت', faststart: 'الفهرس بالبداية', rotation: 'الدوران', brand: 'نوع الملف' }, yes: 'نعم', no: 'لا',
  bm: { open: 'افتح مقطع على <b>tiktok.com</b> واضغط الزر هناك.', reading: 'أقرأ المقطع…', noData: 'ما لقيت بيانات المقطع. افتح صفحة المقطع نفسه (الرابط فيه /video/) وحدّثها.', noIndex: 'ما قدرت أقرأ فهرس الملف.', yes: 'نعم', no: 'لا',
    good: '<span style="display:inline-block;width:9px;height:9px;border-radius:50%;background:#6FD6BC;margin-inline-end:7px"></span><b>لقيت بصمة التجهيز</b>: تيك توك يعرض ملفك بدون إعادة ضغط', plain: '<span style="display:inline-block;width:9px;height:9px;border-radius:50%;background:#9BB5BD;margin-inline-end:7px"></span><b>ما لقيت بصمة تجهيز</b>. يعني تيك توك عرض نسخته المضغوطة. هذي أرقامها:',
    res: 'الدقة', fps: 'الفريمات', codec: 'الترميز', color: 'الألوان', br: 'البيانات', size: 'الحجم', tail: 'بصمة «نهاية الصوت»', nul: 'بصمة «القطع الفاضية»', mbps: 'ميقابت', mb: 'م.ب', sdr: 'عادي (SDR)', fail: 'ما قدرت أفحص: ', dir: 'rtl' },
  offline: 'صافي جاهز يشتغل بدون نت', updated: 'فيه نسخة جديدة من صافي. حدّث الصفحة.', shared: 'وصل المقطع من المشاركة',
};
const EN = {
  name: 'SAFI', sections: 'Sections', install: 'Install', dev: 'Developer: Waleed Alharbi', rights: 'All rights reserved', localNote: 'Your files never leave your device',
  nav: { prep: 'Prepare', inspect: 'Inspect', clean: 'Clean', tools: 'Tools', check: 'Link', help: 'Help' },
  navLong: { prep: 'Prepare for TikTok', inspect: 'Quality report', clean: 'Privacy clean', tools: 'Tools', check: 'TikTok link', help: 'Help' },
  prepH: 'Upload to TikTok at your original quality', prepL: 'SAFI prepares your file so TikTok shows it at its resolution, frame rate and colour, without touching the picture. Everything happens on your device.',
  inspH: 'A quality report for any clip', inspL: 'Drop any clip and SAFI tells you exactly what is inside, and what to fix before posting.',
  cleanH: 'Does your clip reveal where you live? Clean it', cleanL: 'Your phone stores the shooting location, device model and time inside the clip, sometimes with a hidden copy. SAFI finds all of it and wipes it, without touching picture or sound.',
  toolsH: 'Quick tools that keep full quality', toolsL: 'Pick a tool and drop your clip. None of them re-encode the video.',
  chkH: 'Download from TikTok, and check your quality arrived', chkL: 'Paste any public video link: download it without a watermark with its cover and audio, or inspect the file TikTok actually serves.',
  helpH: 'How to use SAFI',
  dropMain: 'Drop your clip here, or tap to choose', dropMulti: 'You can pick several clips', dropOne: 'One clip', dropTypes: 'MP4 or MOV',
  notVideo: 'This is not an MP4 or MOV video', reading: 'Reading the clip…', remove: 'Remove',
  res: 'Resolution', fps: 'fps', mbps: 'Mbps', dur: 'Length', size: 'Size', mb: 'MB', gb: 'GB', sec: 's',
  portrait: 'Portrait', land: 'Landscape', sdr: 'Standard colour', audioCh: 'Audio', noAudio: 'No audio',
  mTail: 'Original quality', mTailS: 'Recommended: resolution, frame rate and HDR as they are', mTime: 'Smooth 120', mTimeS: 'For 60 fps or more. The file reports a longer length', mTimeOff: 'Needs a 60 fps clip or higher',
  colrQ: 'Your clip’s colour type:', colrNo: 'I don’t know (leave it)', colrHLG: 'HDR · HLG (most phones)', colrPQ: 'HDR10 · PQ', colrSDR: 'Standard SDR',
  leakT: 'Your clip reveals private data', leakAlso: 'Clean it too', go: 'Prepare for TikTok', working: 'Preparing and verifying…',
  ready: s => `<b>Ready</b> ${s}. Verified: same frames, picture and sound.`, fast: 'in under a second', took: s => `in ${s} s`,
  cleanedToo: n => ` Also wiped ${n} private item(s).`, colrAdded: k => ` Added a ${k} colour tag.`,
  save: 'Save file', share: 'Share', studio: 'Open TikTok Studio', again: 'Try again',
  blocked: 'I can’t prepare it; the reason is above.', noAudioHint: 'Export it from your editor with any sound, even very quiet music.',
  toPrep: 'Prepare for TikTok', toClean: 'Clean privacy', tech: 'Technical details',
  privacy: 'Privacy', privClean: 'No private data found. Your clip is clean.', privFound: n => `Found ${n} private item(s)`,
  hiddenTag: 'Hidden copy', cleanBtn: 'Clean it now', cleaning: 'Cleaning and verifying…',
  cleanedOk: n => `<b>Clean.</b> Wiped ${n} place(s), re-checked, nothing left. Picture and sound are byte-identical.`,
  K: { location: 'Shooting location', make: 'Manufacturer', model: 'Phone model', device: 'Phone name', os: 'OS version', software: 'Software', date: 'Shooting time', author: 'Owner name', title: 'Title', comment: 'Comment', thumbnail: 'Thumbnail of your clip', xmp: 'Editing data (XMP)', place: 'Place name', other: 'Other data' },
  locHint: 'Precise enough to find your home', thumbHint: 'A still from the clip stored inside the file', hiddenHint: 'Stored in an “empty” area most tools never read',
  T: {
    up: ['Upscale & boost fps', 'Turn your clip into 4K or double its frame rate, so TikTok gives it higher quality.'],
    vert: ['Landscape to portrait', 'Turns your landscape clip into 9:16 over a blurred copy, instead of black bars.'],
    size: ['Shrink file size', 'Compress your clip to a size you choose, like WhatsApp’s limit.'],
    trim: ['Trim start & end', 'Pick from where to where; the audio follows.'],
    cover: ['Cover maker', 'A still from your clip at TikTok size, with a title on it.'],
    mute: ['Remove audio', 'A silent copy at the same quality.'],
    mov: ['MOV to MP4', 'Changes the file type only. No compression, no wait.'],
    frame: ['Frame to image', 'Pick any moment and save it at full resolution. Great for covers.'],
    safe: ['Safe zone', 'See where TikTok’s buttons and caption will cover your clip.'],
  },
  pickTool: 'Pick a tool above.', muteDone: '<b>Done.</b> Audio removed; the video is byte-identical.', movDone: '<b>Done.</b> It’s an MP4 now; video and audio unchanged.', movAlready: 'This file is already MP4.',
  frameSave: 'Save this frame', frameAt: 'Moment', noPlay: 'Your browser can’t play this codec. Try a recent Chrome or Safari.',
  safeNote: 'This phone’s sizes are estimated (TikTok publishes no official numbers). Exact measurements are available for the Redmi Note 13 Pro+.', safeExact: 'Measured from real screenshots of the Arabic TikTok app: the video fills the screen uncropped, buttons on the left, caption below the video.', measured: 'measured', appEn: 'My app is in English (buttons on the right)', phone: 'Your phone:', longCap: 'Long caption', cropped: p => `Your phone crops ${p}% of your clip’s edges (shaded).`, zCrop: '', flip: 'Flip side', zTop: 'Top bar', zSide: 'Buttons', zBottom: 'Name & caption',
  bmName: 'SAFI · check', bmDesk: ['Drag this button to your bookmarks bar.', 'Open your post on tiktok.com (the video page itself).', 'Click “SAFI · check” in your bookmarks.'],
  bmMob: ['Copy the code below.', 'Bookmark any page, edit it: name it “safi check” and paste the code as its URL.', 'Open your post on tiktok.com in the browser (not the app), type “safi check” in the address bar and pick it.'],
  bmDeskH: 'On a computer', bmMobH: 'On a phone', copy: 'Copy code', copied: 'Copied',
  bmWhat: 'What does it tell you?', bmWhatL: 'The resolution, frame rate, codec, colour and bitrate TikTok actually serves, and whether the preparation fingerprint is there. If it is, TikTok served your file without re-compressing it.',
  howH: 'In three steps', how: ['Export your clip at top quality: 4K or 1080p, 60 fps, AAC audio.', 'Drop it into SAFI, read the report, tap “Prepare for TikTok”.', 'Save the file and upload it from TikTok Studio on a computer, or from the app.'],
  faqH: 'FAQ', installH: 'Install SAFI as an app',
  installTxt: '<b>Android and desktop Chrome:</b> tap “Install” above, or “Install app” in the browser menu. <b>iPhone:</b> open SAFI in Safari, tap Share, then “Add to Home Screen”. It then works offline.',
  FAQ: [
    ['Is my clip uploaded anywhere?', 'No. Everything runs in your browser. Even if you go offline after SAFI opens, it keeps working.'],
    ['What exactly does SAFI do?', 'It never re-compresses the picture. It only edits the file’s “wrapper” (the tables that tell a player where each frame is), using methods we verified on clips actually posted to TikTok. Then it checks its own output, and if anything is doubtful it refuses to hand it over.'],
    ['Does it always work?', 'TikTok changes its system from time to time. The method worked on clips we inspected ourselves, but we can’t promise the future. Use “Did it work?” after posting to see for yourself.'],
    ['Original quality vs Smooth 120?', '“Original quality” keeps resolution, frame rate and HDR, and is recommended. “Smooth 120” is a timing method for 60 fps and up, and makes the file report a longer length.'],
    ['Why does a clip without audio fail?', 'The method relies on the audio track. Export with any sound, even very quiet.'],
    ['What are HDR and HLG?', 'HDR means wider colour and brightness. HLG is the kind most phones use, and the one we saw succeed on TikTok. If SAFI asks your colour type and you don’t know, leave it.'],
    ['Does cleaning really remove my location?', 'Yes. It finds the location, phone model and time, including the hidden copy some phones keep in an “empty” area. It overwrites them at the same size, then re-checks that nothing is left.'],
    ['Why is the output about the same size?', 'Because SAFI doesn’t compress or cut. The picture is byte-identical.'],
    ['Which browser should I use?', 'A recent Chrome, Edge or Safari. “Frame to image” needs a browser that can play your clip’s codec.'],
    ['Who is behind SAFI?', 'SAFI is developed by Waleed Alharbi. Free, no account, no ads.'],
  ],
  err: { broken: 'The file is damaged or in a format I can’t read. Export it again.', nomoov: 'This is not a valid MP4 or MOV.', fragmented: 'The file is “fragmented”. Export it normally from your editor.', multimoov: 'The file has more than one index. Export it again.', bigmoov: 'The file index is abnormally large.', notready: 'The file isn’t ready; see the report.', verify: 'Verification failed, so I won’t give you a possibly broken file.', noaudio: 'The clip has no audio.', onlyaudio: 'This is an audio-only file.', codec: 'This codec can’t be kept without re-encoding.', noftyp: 'The file has no type header. Export it again.' },
  chk: {
    codecBad: v => `Codec <b>${v.c}</b> isn’t supported. Export H.264 or HEVC`, codecOk: v => `Codec <b>${v.c}</b>${v.d > 8 ? ' ' + v.d + '-bit' : ''}`,
    noAudio: () => 'The clip has <b>no audio</b>. The method needs some, even very quiet', audioCodec: v => `Audio is <b>${v.c}</b>; it must be AAC`, audioShort: () => 'The audio is too short', audioRate: () => 'Couldn’t read the audio rate; using 48 kHz', audioOk: v => `AAC audio ${v.k} kHz`,
    tailDone: () => 'This file is <b>already prepared</b>. Upload it directly', timingDone: () => 'This file’s timing was already changed. Use the original', nullDone: () => 'This file was <b>prepared by another tool</b>. Use your original export',
    colrMissing: () => '10-bit video <b>without a colour tag</b>. If it’s HDR, choose its type below', res4k: v => `<b>4K</b> (${v.w}×${v.h})`, res1080: v => `<b>1080p</b> (${v.w}×${v.h})`, resLow: v => `Resolution ${v.w}×${v.h} is below 1080p`,
    landscape: () => 'The clip is <b>landscape</b>; TikTok prefers portrait', aspect: v => `Unusual aspect ratio (${v.r}); 9:16 is standard`, vfr: () => '<b>Variable</b> frame rate (normal for phones). Constant is safer',
    fpsOk: v => `<b>${v.f} fps</b>`, fpsLow: v => `${v.f} fps. Export 60 or 120 for smoothness`, hlg: () => '<b>Real HDR</b> (HLG), the kind that worked on TikTok', pq: () => '<b>HDR10 (PQ)</b>. The tested kind on TikTok is HLG',
    sdr: () => 'Standard colour (SDR)', hdr8: () => 'HDR but 8-bit. Proper HDR is 10-bit', dolby: () => 'Has <b>Dolby Vision</b>, not tested yet. HLG is safer',
    brHigh: v => `Bitrate <b>${v.m} Mbps</b>, very high. Successful ones were 38–65`, brLow: v => `Bitrate <b>${v.m} Mbps</b>, low. Export 40–60 for quality`, brOk: v => `Bitrate <b>${v.m} Mbps</b>`,
  },
  techK: { codec: 'Codec', profile: 'Bit depth', colour: 'Colour', frames: 'Frames', audio: 'Audio', faststart: 'Index at start', rotation: 'Rotation', brand: 'File type' }, yes: 'Yes', no: 'No',
  bm: { open: 'Open a post on <b>tiktok.com</b> and click the button there.', reading: 'Reading the post…', noData: 'Couldn’t find the post data. Open the video page itself (URL has /video/) and refresh.', noIndex: 'Couldn’t read the file index.', yes: 'Yes', no: 'No',
    good: '<span style="display:inline-block;width:9px;height:9px;border-radius:50%;background:#6FD6BC;margin-inline-end:7px"></span><b>Preparation fingerprint found</b>: TikTok serves your file without re-compressing', plain: '<span style="display:inline-block;width:9px;height:9px;border-radius:50%;background:#9BB5BD;margin-inline-end:7px"></span><b>No preparation fingerprint</b>. TikTok served its compressed copy. Its numbers:',
    res: 'Resolution', fps: 'Frame rate', codec: 'Codec', color: 'Colour', br: 'Bitrate', size: 'Size', tail: '“Audio tail” fingerprint', nul: '“Empty samples” fingerprint', mbps: 'Mbps', mb: 'MB', sdr: 'Standard (SDR)', fail: 'Couldn’t check: ', dir: 'ltr' },
  offline: 'SAFI is ready to work offline', updated: 'A new version of SAFI is available. Refresh.', shared: 'Clip received from share',
};
let lang = store.get('lang') || ((navigator.language || 'ar').startsWith('ar') ? 'ar' : (store.get('lang') ? 'ar' : 'en'));
if (!store.get('lang')) lang = (navigator.language || '').toLowerCase().startsWith('en') ? 'en' : 'ar';
let L = lang === 'en' ? EN : AR;
const ARD = '٠١٢٣٤٥٦٧٨٩';
const n2 = (x, d = 0) => { const s = Number(x).toFixed(d); return lang === 'ar' ? s.replace(/\d/g, c => ARD[c]).replace('.', '٫') : s; };
const fmtSize = b => b >= 1e9 ? n2(b / 1073741824, 2) + ' ' + L.gb : n2(b / 1048576, b < 1048576 * 10 ? 1 : 0) + ' ' + L.mb;
const fmtDur = s => { if (!isFinite(s) || s <= 0) return '—'; s = Math.round(s); const m = Math.floor(s / 60); return lang === 'ar' ? n2(m) + ':' + n2(s % 60).padStart(2, '٠') : m + ':' + String(s % 60).padStart(2, '0'); };
const resName = i => { const sh = Math.min(i.dispW, i.dispH); return sh >= 2100 ? '4K' : sh >= 1400 ? '2K' : sh >= 1060 ? '1080p' : sh >= 700 ? '720p' : sh + 'p'; };
const codecName = c => ({ avc1: 'H.264', avc3: 'H.264', hvc1: 'HEVC', hev1: 'HEVC', av01: 'AV1', vp09: 'VP9', apch: 'ProRes', apcn: 'ProRes' }[c] || esc(c));
const errText = e => (e && L.err[e.code]) || (lang === 'ar' && e && e.message ? esc(e.message) : L.err.broken);

/* ================= أدوات عامة ================= */
let toastT;
function toast(msg) { let t = $('.toast'); if (!t) { t = document.createElement('div'); t.className = 'toast'; t.setAttribute('role', 'status'); document.body.appendChild(t); } t.innerHTML = msg; clearTimeout(toastT); toastT = setTimeout(() => t.remove(), 3800); }
function download(blob, name) {
  const u = URL.createObjectURL(blob), a = document.createElement('a');
  a.href = u; a.download = name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(u), 60000);
}
async function shareFile(blob, name) {
  try {
    const f = new File([blob], name, { type: blob.type || 'video/mp4' });
    if (navigator.canShare && navigator.canShare({ files: [f] })) { await navigator.share({ files: [f], title: name }); return true; }
  } catch (e) { if (e && e.name === 'AbortError') return true; }
  return false;
}
const canShareFiles = () => { try { return !!(navigator.canShare && navigator.canShare({ files: [new File(['x'], 'x.mp4', { type: 'video/mp4' })] })); } catch (_) { return false; } };
const outName = (file, suffix, ext = 'mp4') => file.name.replace(/\.[^.]+$/, '').replace(/[\\/:*?"<>|\u0000-\u001f\u200e\u200f\u202a-\u202e\u2066-\u2069]+/g, '_').slice(0, 80) + suffix + '.' + ext;
const isVideo = f => f && (/^video\//.test(f.type) || /\.(mp4|mov|m4v)$/i.test(f.name));
function countUp(el) {
  if (reduced) return;
  for (const b of el.querySelectorAll('[data-n]')) {
    const to = +b.dataset.n, dec = +(b.dataset.d || 0), suf = b.dataset.s || '', t0 = performance.now();
    const step = t => { const k = Math.min(1, (t - t0) / 650), e = 1 - Math.pow(1 - k, 3); b.textContent = n2(to * e, dec) + suf; if (k < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  }
}
function previewEl(file, info) {
  const box = document.createElement('div'); box.className = 'prev' + (info && info.dispW > info.dispH ? ' land' : '');
  box.innerHTML = icon('i-image');
  const v = document.createElement('video'); v.muted = true; v.playsInline = true; v.preload = 'metadata';
  const u = URL.createObjectURL(file); v.src = u + '#t=0.5';
  v.addEventListener('loadeddata', () => { box.innerHTML = ''; box.appendChild(v); }, { once: true });
  v.addEventListener('error', () => URL.revokeObjectURL(u), { once: true });
  return box;
}
function factsHTML(i, file) {
  const mb = i.bitrate / 1e6;
  return `<div class="facts num">
    <div class="fact"><b><bdi>${resName(i)}</bdi></b><span>${L.res}</span><i></i></div>
    <div class="fact"><b data-n="${Math.round(i.fps)}">${n2(Math.round(i.fps))}</b><span>${L.fps}</span><i></i></div>
    <div class="fact"><b data-n="${mb.toFixed(0)}">${n2(mb)}</b><span>${L.mbps}</span><i></i></div>
    <div class="fact"><b>${fmtDur(i.realDur)}</b><span>${L.dur}</span><i></i></div></div>`;
}
function chipsHTML(i) {
  const c = [codecName(i.codec) + (i.bitDepth > 8 ? ' ' + i.bitDepth + '-bit' : ''), i.hdr ? 'HDR ' + i.hdr : L.sdr, i.dispW > i.dispH ? L.land : L.portrait, i.audio ? L.audioCh + ' ' + (i.audio.codec === 'mp4a' ? 'AAC' : esc(i.audio.codec)) : L.noAudio];
  return `<div class="chips">${c.map(x => `<span class="chip"><bdi>${x}</bdi></span>`).join('')}</div>`;
}
const locNum = v => { const o = { ...v }; for (const k of ['f', 'm', 'k']) if (o[k] != null && o[k] !== '') o[k] = n2(+o[k], String(o[k]).includes('.') ? 1 : 0); return o; };
function checksHTML(c) {
  const ic = { ok: 'i-ok', warn: 'i-warn', bad: 'i-bad' };
  return `<ul class="checks">${c.list.map((x, k) => `<li class="${x.level}" style="animation-delay:${k * 45}ms"><span class="dot">${icon(ic[x.level])}</span><span>${(L.chk[x.id] ? L.chk[x.id](locNum(x.v || {})) : x.text)}</span></li>`).join('')}</ul>`;
}
function fileHead(file, info) {
  const head = document.createElement('div'); head.className = 'head';
  head.appendChild(previewEl(file, info));
  const mid = document.createElement('div');
  mid.innerHTML = `<div class="fname"><bdi></bdi></div><div class="fmeta">${fmtSize(file.size)}</div>${info ? factsHTML(info, file) : ''}`;
  mid.querySelector('bdi').textContent = file.name;
  head.appendChild(mid);
  const x = document.createElement('button'); x.className = 'x'; x.innerHTML = icon('i-x'); x.setAttribute('aria-label', L.remove);
  head.appendChild(x);
  return { head, x };
}
function privacyLine(found) {
  const n = found.summary.length;
  if (!n) return `<div class="leak clean">${icon('i-shield')}<div><b>${L.privClean}</b></div></div>`;
  const names = found.summary.slice(0, 4).map(s => L.K[s.kind] || s.kind).join('، ');
  return `<div class="leak">${icon('i-pin')}<div><b>${L.leakT}</b><small>${esc(names)}${n > 4 ? '…' : ''}</small></div></div>`;
}
const busyBar = () => `<div class="prog" aria-hidden="true"><i></i></div>`;
function resultActions(blob, name, opts = {}) {
  const wrap = document.createElement('div'); wrap.className = 'row';
  const sv = document.createElement('button'); sv.className = 'go'; sv.innerHTML = icon('i-dl') + `<span>${L.save}</span>`;
  sv.onclick = () => download(blob, name); wrap.appendChild(sv);
  if (canShareFiles()) { const sh = document.createElement('button'); sh.className = 'go ghost'; sh.innerHTML = icon('i-share') + `<span>${L.share}</span>`; sh.onclick = async () => { if (!await shareFile(blob, name)) download(blob, name); }; wrap.appendChild(sh); }
  if (opts.studio) { const a = document.createElement('a'); a.className = 'go ghost'; a.href = 'https://www.tiktok.com/tiktokstudio/upload?from=webapp'; a.target = '_blank'; a.rel = 'noopener'; a.innerHTML = icon('i-studio') + `<span>${L.studio}</span>`; wrap.appendChild(a); }
  return wrap;
}

/* ================= منطقة الإسقاط ================= */
const handlers = {};
function setupDrop(el) {
  const multi = el.dataset.multi === '1';
  el.innerHTML = `<span class="big">${icon('i-up')}</span><b>${L.dropMain}</b><small><bdi>${L.dropTypes}</bdi> · ${multi ? L.dropMulti : L.dropOne}</small><span class="local">${icon('i-shield')}${L.localNote}</span>
    <input type="file" accept="video/mp4,video/quicktime,.mp4,.mov,.m4v" ${multi ? 'multiple' : ''} aria-label="${L.dropMain}">`;
  const inp = el.querySelector('input');
  inp.onchange = () => { take(el.dataset.target, inp.files); inp.value = ''; };
}
function take(target, list) {
  const files = Array.from(list || []);
  const vids = files.filter(isVideo);
  if (files.length && !vids.length) return toast(L.notVideo);
  if (!vids.length) return;
  handlers[target](vids);
}
let dragTarget = null;
document.addEventListener('dragover', e => { e.preventDefault(); const d = e.target.closest && e.target.closest('.drop'); document.querySelectorAll('.drop.over').forEach(x => x !== d && x.classList.remove('over')); if (d) d.classList.add('over'); });
document.addEventListener('dragleave', e => { if (e.target.classList && e.target.classList.contains('drop')) e.target.classList.remove('over'); });
document.addEventListener('drop', e => {
  e.preventDefault(); document.querySelectorAll('.drop.over').forEach(x => x.classList.remove('over'));
  const d = e.target.closest && e.target.closest('.drop');
  const target = d ? d.dataset.target : (current === 'tools' ? 'tools' : ['prep', 'inspect', 'clean'].includes(current) ? current : 'prep');
  take(target, e.dataTransfer.files);
});

/* ================= ١. جهّز ================= */
handlers.prep = files => files.forEach(f => new PrepCard(f));
class PrepCard {
  constructor(file) {
    this.file = file;
    this.el = document.createElement('article'); this.el.className = 'card busy';
    const { head, x } = fileHead(file, null);
    x.onclick = () => { this.el.style.opacity = '0'; this.el.style.transform = 'scale(.98)'; this.el.style.transition = 'all .25s'; setTimeout(() => this.el.remove(), reduced ? 0 : 250); };
    this.el.appendChild(head);
    this.body = document.createElement('div'); this.body.className = 'body'; this.body.innerHTML = `<p class="fmeta">${L.reading}</p>${busyBar()}`;
    this.el.appendChild(this.body);
    $('#prepList').prepend(this.el);
    this.inspect();
  }
  async inspect() {
    try {
      const st = await HDCore.load(this.file); this.info = st.info;
      this.chk = HDCore.check(st.info);
      try { this.priv = await SafiTools.inspectPrivacy(this.file); } catch (_) { this.priv = null; }
      this.render();
    } catch (e) { this.el.classList.remove('busy'); this.body.innerHTML = `<div class="result err">${errText(e)}</div>`; }
  }
  render() {
    const i = this.info, c = this.chk, id = 'm' + Math.random().toString(36).slice(2, 8);
    const fresh = fileHead(this.file, i); fresh.x.onclick = () => this.el.remove();
    this.el.replaceChild(fresh.head, this.el.firstChild); this.el.classList.remove('busy');
    countUp(fresh.head);
    const fast = i.fps >= 45, leak = this.priv && !this.priv.clean;
    this.body.innerHTML = chipsHTML(i) + checksHTML(c) +
      (leak ? `<div class="leak">${icon('i-pin')}<div><b>${L.leakT}</b><small>${esc(this.priv.summary.slice(0, 3).map(s => L.K[s.kind] || s.kind).join('، '))}</small></div><label><input type="checkbox" class="alsoClean" checked>${L.leakAlso}</label></div>` : '') +
      (c.blocking ? `<div class="result err">${L.blocked}${i.audio ? '' : ' ' + L.noAudioHint}</div>` : `
      <div class="seg" role="radiogroup">
        <label><input type="radio" name="${id}" value="tail" checked><b>${L.mTail}</b><small>${L.mTailS}</small></label>
        <label><input type="radio" name="${id}" value="timing" ${fast ? '' : 'disabled'}><b>${L.mTime}</b><small>${fast ? L.mTimeS : L.mTimeOff}</small></label>
      </div>
      ${i.colrMissing ? `<div class="sel"><span>${L.colrQ}</span><select class="colr"><option value="">${L.colrNo}</option><option value="HLG">${L.colrHLG}</option><option value="PQ">${L.colrPQ}</option><option value="SDR">${L.colrSDR}</option></select></div>` : ''}
      <button class="go">${icon('i-up')}<span>${L.go}</span></button><div class="out"></div>`);
    const go = this.body.querySelector('.go'); if (go) go.onclick = () => this.run();
  }
  async run() {
    const go = this.body.querySelector('.go'), out = this.body.querySelector('.out');
    const method = this.body.querySelector('input[type=radio]:checked').value;
    const colrSel = this.body.querySelector('.colr'), colr = colrSel && colrSel.value;
    const also = this.body.querySelector('.alsoClean'), doClean = also && also.checked;
    this.body.querySelectorAll('input,select').forEach(x => x.disabled = true);
    go.disabled = true; go.querySelector('span').textContent = L.working; this.el.classList.add('busy');
    out.innerHTML = busyBar();
    const t0 = performance.now();
    try {
      let src = this.file, cleaned = 0;
      if (doClean) { const c = await SafiTools.cleanPrivacy(this.file); if (c.blob) { src = c.blob; cleaned = c.changed; } }
      const r = await HDCore.prepare(src, method, method === 'tail' && colr ? { colr } : {});
      if (!r.verify.ok) throw Object.assign(new Error('verify'), { code: 'verify' });
      const secs = (performance.now() - t0) / 1000;
      const name = outName(this.file, method === 'tail' ? '_SAFI' : '_SAFI120');
      out.innerHTML = `<div class="result">${L.ready(secs < 1 ? L.fast : L.took(n2(secs, 1)))}${cleaned ? L.cleanedToo(n2(cleaned)) : ''}${r.report && r.report.colrAdded ? L.colrAdded(esc(r.report.colrAdded)) : ''}</div>`;
      out.appendChild(resultActions(r.blob, name, { studio: true }));
      go.remove(); this.el.classList.remove('busy'); this.el.classList.add('done');
    } catch (e) {
      this.el.classList.remove('busy');
      out.innerHTML = `<div class="result err">${errText(e)}</div>`;
      go.disabled = false; go.querySelector('span').textContent = L.again;
      this.body.querySelectorAll('input,select').forEach(x => { if (!(x.value === 'timing' && this.info.fps < 45)) x.disabled = false; });
    }
  }
}

/* ================= ٢. افحص ================= */
handlers.inspect = async files => {
  const file = files[0], out = $('#inspectOut');
  const card = document.createElement('article'); card.className = 'card busy';
  const h0 = fileHead(file, null); card.appendChild(h0.head); h0.x.onclick = () => card.remove();
  const body = document.createElement('div'); body.className = 'body'; body.innerHTML = `<p class="fmeta">${L.reading}</p>${busyBar()}`; card.appendChild(body);
  out.innerHTML = ''; out.appendChild(card);
  try {
    const st = await HDCore.load(file), i = st.info, c = HDCore.check(i);
    let priv = null; try { priv = await SafiTools.inspectPrivacy(file); } catch (_) {}
    const h = fileHead(file, i); h.x.onclick = () => card.remove(); card.replaceChild(h.head, card.firstChild); countUp(h.head); card.classList.remove('busy');
    const ft = st.tops.find(t => t.type === 'ftyp');
    let brand = '—';
    if (ft) { const b = new Uint8Array(await file.slice(ft.start + ft.hdr, ft.start + ft.hdr + 4).arrayBuffer()); brand = String.fromCharCode(...b).replace(/[^\x20-\x7e]/g, '').trim(); }
    const colour = i.hdr ? 'HDR · ' + i.hdr : (i.colrMissing ? '?' : 'SDR');
    const tech = [[L.techK.codec, codecName(i.codec)], [L.techK.profile, (i.bitDepth || 8) + '-bit'], [L.techK.colour, colour], [L.res, `${i.dispW}×${i.dispH}`], [L.fps, i.fps.toFixed(3) + (i.vfr ? ' (VFR)' : '')], [L.techK.frames, i.frames], [L.dur, i.realDur ? i.realDur.toFixed(2) + ' ' + L.sec : '—'], [L.mbps, (i.bitrate / 1e6).toFixed(1)], [L.techK.audio, i.audio ? `${i.audio.codec === 'mp4a' ? 'AAC' : esc(i.audio.codec)} · ${i.audio.channels || '?'}ch · ${i.audio.sampleRate || '?'} Hz` : L.noAudio], [L.techK.rotation, (i.rotation || 0) + '°'], [L.techK.faststart, i.faststart ? L.yes : L.no], [L.techK.brand, esc(brand)], [L.size, fmtSize(file.size)]];
    body.innerHTML = chipsHTML(i) + checksHTML(c) + (priv ? privacyLine(priv) : '') +
      `<h2>${L.tech}</h2><dl class="tech num">${tech.map(([k, v]) => `<dt>${k}</dt><dd><bdi>${v}</bdi></dd>`).join('')}</dl>
       <div class="row"><button class="go" data-a="prep">${icon('i-up')}<span>${L.toPrep}</span></button>${priv && !priv.clean ? `<button class="go ghost" data-a="clean">${icon('i-shield')}<span>${L.toClean}</span></button>` : ''}</div>`;
    body.querySelectorAll('[data-a]').forEach(b => b.onclick = () => { go(b.dataset.a); handlers[b.dataset.a]([file]); });
  } catch (e) { card.classList.remove('busy'); body.innerHTML = `<div class="result err">${errText(e)}</div>`; }
};

/* ================= ٣. نظّف ================= */
function foundList(priv) {
  return `<ul class="found">${priv.summary.map((s, k) => {
    let val = '', hint = '';
    if (s.kind === 'location') { const v = s.values[0]; if (v) { const [a, b] = v.split(','); val = `${n2(parseFloat(a), 4)}، ${n2(parseFloat(b), 4)}`; } hint = L.locHint; }
    else if (s.kind === 'date') { const d = new Date(s.values[0]); val = isNaN(d) ? '' : d.toLocaleString(lang === 'ar' ? 'ar-SA-u-nu-arab-ca-gregory' : 'en-GB'); }
    else if (s.kind === 'thumbnail') hint = L.thumbHint + (s.values[0] ? ' · ' + esc(s.values[0]) : '');
    else val = s.values.slice(0, 2).map(v => esc(v.slice(0, 60))).join(' · ');
    if (s.hidden) hint = (hint ? hint + ' · ' : '') + L.hiddenHint;
    return `<li style="animation-delay:${k * 50}ms">${icon(s.kind === 'location' ? 'i-pin' : s.kind === 'thumbnail' ? 'i-image' : 'i-scan')}<div><b>${L.K[s.kind] || esc(s.kind)}</b>${val ? `<small><bdi>${val}</bdi></small>` : ''}${hint ? `<small>${hint}</small>` : ''}</div>${s.hidden ? `<span class="tag">${L.hiddenTag}</span>` : ''}</li>`;
  }).join('')}</ul>`;
}
handlers.clean = async files => {
  const out = $('#cleanOut'); out.innerHTML = '';
  for (const file of files.slice(0, 1)) {
    const card = document.createElement('article'); card.className = 'card busy';
    const h0 = fileHead(file, null); h0.x.onclick = () => card.remove(); card.appendChild(h0.head);
    const body = document.createElement('div'); body.className = 'body'; body.innerHTML = `<p class="fmeta">${L.reading}</p>${busyBar()}`; card.appendChild(body); out.appendChild(card);
    try {
      const priv = await SafiTools.inspectPrivacy(file), i = priv.state.info;
      const h = fileHead(file, i); h.x.onclick = () => card.remove(); card.replaceChild(h.head, card.firstChild); countUp(h.head); card.classList.remove('busy');
      if (priv.clean) { body.innerHTML = privacyLine(priv); continue; }
      body.innerHTML = `<h3>${L.privFound(n2(priv.summary.length))}</h3>${foundList(priv)}<button class="go">${icon('i-shield')}<span>${L.cleanBtn}</span></button><div class="out"></div>`;
      const g = body.querySelector('.go'), o = body.querySelector('.out');
      g.onclick = async () => {
        g.disabled = true; g.querySelector('span').textContent = L.cleaning; card.classList.add('busy'); o.innerHTML = busyBar();
        try {
          const r = await SafiTools.cleanPrivacy(file);
          o.innerHTML = `<div class="result">${L.cleanedOk(n2(r.changed))}</div>`;
          o.appendChild(resultActions(r.blob, outName(file, '_clean', /\.mov$/i.test(file.name) ? 'mov' : 'mp4')));
          g.remove(); card.classList.remove('busy'); card.classList.add('done');
          body.querySelectorAll('.found li').forEach(li => { li.style.opacity = '.5'; li.style.textDecoration = 'line-through'; });
        } catch (e) { card.classList.remove('busy'); o.innerHTML = `<div class="result err">${errText(e)}</div>`; g.disabled = false; g.querySelector('span').textContent = L.again; }
      };
    } catch (e) { card.classList.remove('busy'); body.innerHTML = `<div class="result err">${errText(e)}</div>`; }
  }
};

/* ================= ٤. أدوات ================= */
const TOOLS = { up: 'i-hd', vert: 'i-safe', size: 'i-dl', trim: 'i-cut', cover: 'i-image', safe: 'i-safe', mute: 'i-mute', mov: 'i-swap', frame: 'i-image' };
let activeTool = null;
function renderTools() {
  $('#toolGrid').innerHTML = Object.keys(TOOLS).map(k => `<button class="tool" data-t="${k}" aria-pressed="${activeTool === k}"><span class="ic">${icon(TOOLS[k])}</span><span><b>${L.T[k][0]}</b><small>${L.T[k][1]}</small></span></button>`).join('');
  $('#toolGrid').querySelectorAll('.tool').forEach(b => b.onclick = () => { activeTool = b.dataset.t; renderTools(); stage(); setTimeout(() => $('#toolStage').scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'nearest' }), 50); });
  if (!activeTool) $('#toolStage').innerHTML = `<p class="lead">${L.pickTool}</p>`;
}
function stage() {
  const s = $('#toolStage');
  s.innerHTML = `<h2>${L.T[activeTool][0]}</h2><div class="drop" data-target="tools"></div><div class="tout"></div>`;
  setupDrop(s.querySelector('.drop'));
}
handlers.tools = async files => {
  if (!activeTool) { activeTool = 'frame'; renderTools(); stage(); }
  const file = files[0], o = $('#toolStage .tout');
  o.innerHTML = busyBar();
  try {
    if (activeTool === 'up') await upTool(file, o);
    else if (activeTool === 'vert') await vertTool(file, o);
    else if (activeTool === 'size') await sizeTool(file, o);
    else if (activeTool === 'trim') await trimTool(file, o);
    else if (activeTool === 'cover') coverTool(file, o);
    else if (activeTool === 'mute') { const r = await SafiTools.removeAudio(file); o.innerHTML = `<div class="result">${L.muteDone}</div>`; o.appendChild(resultActions(r.blob, outName(file, '_silent'))); }
    else if (activeTool === 'mov') { const r = await SafiTools.movToMp4(file); if (r.already) o.innerHTML = `<div class="result info">${L.movAlready}</div>`; else { o.innerHTML = `<div class="result">${L.movDone}</div>`; o.appendChild(resultActions(r.blob, outName(file, ''))); } }
    else if (activeTool === 'frame') frameTool(file, o);
    else if (activeTool === 'safe') safeTool(file, o);
  } catch (e) { o.innerHTML = `<div class="result err">${errText(e)}</div>`; }
};
function videoFor(file, o, onReady) {
  const v = document.createElement('video'); v.playsInline = true; v.muted = true; v.preload = 'auto';
  v.src = URL.createObjectURL(file);
  v.addEventListener('loadeddata', () => onReady(v), { once: true });
  v.addEventListener('error', () => { o.innerHTML = `<div class="result err">${L.noPlay}</div>`; }, { once: true });
  return v;
}
function frameTool(file, o) {
  const v = videoFor(file, o, () => {
    o.innerHTML = '';
    const box = document.createElement('div'); box.className = 'vbox';
    const lab = document.createElement('label'); lab.style.width = '100%'; lab.innerHTML = `<span class="fmeta">${L.frameAt}: <bdi class="tm num">0:00</bdi></span>`;
    const r = document.createElement('input'); r.type = 'range'; r.min = 0; r.max = Math.max(0.01, v.duration || 0); r.step = 'any'; r.value = 0;
    const tm = lab.querySelector('.tm');
    r.oninput = () => { v.currentTime = +r.value; tm.textContent = fmtDur(+r.value) + '.' + String(Math.floor((+r.value % 1) * 10)); };
    lab.appendChild(r);
    const b = document.createElement('button'); b.className = 'go'; b.innerHTML = icon('i-image') + `<span>${L.frameSave}</span>`;
    b.onclick = () => {
      const c = document.createElement('canvas'); c.width = v.videoWidth; c.height = v.videoHeight;
      c.getContext('2d').drawImage(v, 0, 0, c.width, c.height);
      c.toBlob(bl => bl && download(bl, outName(file, '_' + Math.round(v.currentTime * 1000) + 'ms', 'png')), 'image/png');
    };
    box.append(v, lab, b); o.appendChild(box);
  });
}
/* المنطقة الآمنة: نموذج لشاشة الجوال بالنقاط (pt). الفيديو يملأ المساحة بين شريط الحالة وشريط التطبيق السفلي
   ويُقص من الجوانب لو الشاشة أطول من ٩:١٦. الأزرار والوصف بمقاسات ثابتة بالنقاط، فنسبتها تختلف من جوال لجوال. */
const PHONES = {
  redmi: { n: 'Redmi Note 13 Pro+', exact: true, top: 7.15, railW: 13.1, railTop: 60.36, cap: 0.42 },   // مقاس من لقطات حقيقية ١٢٢٠×٢٧١٢ (١٧ ديسمبر ٢٠٢٦)
  ip15: { n: 'iPhone 15 / 16', w: 393, h: 852, top: 59, bar: 49 + 34 },
  ipmax: { n: 'iPhone Pro Max', w: 430, h: 932, top: 59, bar: 49 + 34 },
  ipse: { n: 'iPhone SE', w: 375, h: 667, top: 20, bar: 49 },
  and20: { n: 'Android 20:9', w: 412, h: 915, top: 28, bar: 56 + 16 },
  and16: { n: 'Android 16:9', w: 360, h: 640, top: 24, bar: 52 },
};
function safeZones(ph, vw, vh, opt) {
  if (ph.exact) {   // الفيديو هنا يملأ العرض بنسبة ٩:١٦ بدون قص، فالنسب تنطبق مباشرة
    const left = !opt.en;
    return { crop: [], cropPct: 0, z: [
      { k: 'top', r: { l: 0, t: 0, w: 100, h: ph.top } },
      { k: 'side', r: { l: left ? 0 : 100 - ph.railW, t: ph.railTop, w: ph.railW, h: 100 - ph.railTop } },
      { k: 'bottom', r: { l: 0, t: 100 - ph.cap, w: 100, h: ph.cap } } ] };
  }
  const aw = ph.w, ah = ph.h - ph.top - ph.bar;            // مساحة عرض الفيديو بالنقاط
  const s = Math.max(aw / vw, ah / vh);                     // تكبير «يملأ ويقص»
  const cx = (vw - aw / s) / 2, cy = (vh - ah / s) / 2;     // المقصوص من كل جهة بالبكسل
  const R = (x, y, w, h) => ({ l: (cx + x / s) / vw * 100, t: (cy + y / s) / vh * 100, w: w / s / vw * 100, h: h / s / vh * 100 });
  const capH = opt.longCap ? 210 : 150, railW = 64, railTop = ah - 360;
    const z = [
    { k: 'top', r: R(0, 0, aw, 60) },
    { k: 'side', r: R(opt.en ? aw - railW - 4 : 4, railTop, railW, ah - railTop - 12) },
    { k: 'bottom', r: R(opt.en ? 0 : railW + 8, ah - capH, aw - railW - 8, capH) },
  ];
  const crop = [];
  if (cx > 0.5) crop.push({ l: 0, t: 0, w: cx / vw * 100, h: 100 }, { l: 100 - cx / vw * 100, t: 0, w: cx / vw * 100, h: 100 });
  if (cy > 0.5) crop.push({ l: 0, t: 0, w: 100, h: cy / vh * 100 }, { l: 0, t: 100 - cy / vh * 100, w: 100, h: cy / vh * 100 });
  return { z, crop, cropPct: Math.max(cx / vw, cy / vh) * 200 };
}
function safeTool(file, o) {
  const opt = { ph: store.get('phone') || 'redmi', en: false, longCap: false };
  const v = videoFor(file, o, () => {
    o.innerHTML = '';
    const ctl = document.createElement('div'); ctl.className = 'sel';
    ctl.innerHTML = `<label>${L.phone} <select class="ph">${Object.entries(PHONES).map(([k, p]) => `<option value="${k}" ${k === opt.ph ? 'selected' : ''}>${p.n}${p.exact ? ' · ' + L.measured : ''}</option>`).join('')}</select></label>
      <label><input type="checkbox" class="lc"> ${L.longCap}</label><label><input type="checkbox" class="fl"> ${L.appEn}</label>`;
    const wrap = document.createElement('div'); wrap.className = 'vbox';
    const s = document.createElement('div'); s.className = 'safe'; v.loop = true; v.play().catch(() => {});
    const layer = document.createElement('div'); layer.style.cssText = 'position:absolute;inset:0;pointer-events:none';
    s.append(v, layer);
    const note = document.createElement('p'); note.className = 'fmeta';
    const draw = () => {
      const r = safeZones(PHONES[opt.ph], v.videoWidth, v.videoHeight, opt), P = x => x.toFixed(2) + '%';
      const box = (b, cls, txt) => `<div class="${cls}" style="left:${P(b.l)};top:${P(b.t)};width:${P(b.w)};height:${P(b.h)}">${txt || ''}</div>`;
      layer.innerHTML = r.crop.map(c => box(c, 'z crop')).join('') + r.z.map(x => box(x.r, 'z', x.r.h < 3 ? '' : L['z' + x.k[0].toUpperCase() + x.k.slice(1)])).join('');
      note.innerHTML = (r.cropPct > 0.5 ? L.cropped(n2(r.cropPct, 1)) + ' ' : '') + (PHONES[opt.ph].exact ? L.safeExact : L.safeNote);
    };
    const lcBox = () => { ctl.querySelector('.lc').closest('label').hidden = !!PHONES[opt.ph].exact; };
    ctl.querySelector('.ph').onchange = e => { opt.ph = e.target.value; store.set('phone', opt.ph); lcBox(); draw(); };
    lcBox();
    ctl.querySelector('.lc').onchange = e => { opt.longCap = e.target.checked; draw(); };
    ctl.querySelector('.fl').onchange = e => { opt.en = e.target.checked; draw(); };
    draw(); wrap.append(s); o.append(ctl, wrap, note);
  });
}

const UPT = {
  ar: { res: 'الدقة الناتجة', keep: 'نفس الدقة', fps2: 'ضاعف الفريمات (مزج بين كل إطارين)', start: 'ابدأ', cancel: 'إلغاء', working: p => `أعيد ترميز الفيديو… ${p}٪`,
    done: (w, h, f, s) => `<b>جاهز.</b> <bdi>${w}×${h}</bdi> بـ${f} فريم، خلال ${s} ثانية. الصوت الأصلي منقول كما هو.`, toPrep: 'جهّزه لتيك توك الحين',
    honest: 'للعلم: رفع الدقة ما يخترع تفاصيل جديدة. فايدته إن تيك توك يعطي مقاطع 4K بيانات أكثر، فتطلع أنظف بعد ضغطهم. والفريمات الزايدة ممزوجة من الإطارات الأصلية، فالحركة السريعة ممكن تطلع ناعمة شوي.',
    hdr: 'مقطعك HDR، وإعادة الترميز هنا تطلعه بألوان عادية. لو تبي HDR استخدم «جهّز» مباشرة بدون رفع.', nowc: 'متصفحك ما يدعم إعادة الترميز. استخدم كروم أو إيدج حديث على الكمبيوتر.',
    E: { encsize: 'جهازك ما يقدر يرمّز هالحجم. جرّب دقة أقل.', decoder: 'متصفحك ما يقدر يفك ترميز هالمقطع.', codecfail: 'صار خطأ أثناء الترميز. جرّب دقة أقل.', aborted: 'انلغى.', novideo: 'ما فيه فيديو بالملف.', codec: 'ترميز الفيديو غير مدعوم.', nowebcodecs: 'متصفحك ما يدعم إعادة الترميز.', audio: 'ما قدرت أنقل صوت المقطع، فوقفت بدل ما أطلع لك ملف بدون صوت.' } },
  en: { res: 'Output resolution', keep: 'Same resolution', fps2: 'Double the frame rate (blend between frames)', start: 'Start', cancel: 'Cancel', working: p => `Re-encoding… ${p}%`,
    done: (w, h, f, s) => `<b>Done.</b> ${w}×${h} at ${f} fps, in ${s} s. Original audio copied unchanged.`, toPrep: 'Prepare for TikTok now',
    honest: 'Note: upscaling does not invent new detail. It helps because TikTok gives 4K uploads more bitrate, so they look cleaner after compression. Extra frames are blended from the originals, so fast motion may look slightly soft.',
    hdr: 'Your clip is HDR, and re-encoding here outputs standard colour. For HDR, use “Prepare” directly without upscaling.', nowc: 'Your browser can’t re-encode. Use a recent desktop Chrome or Edge.',
    E: { encsize: 'Your device can’t encode this size. Try a lower resolution.', decoder: 'Your browser can’t decode this clip.', codecfail: 'An error happened while encoding. Try a lower resolution.', aborted: 'Cancelled.', novideo: 'No video in the file.', codec: 'Unsupported video codec.', nowebcodecs: 'Your browser can’t re-encode.', audio: 'I couldn’t copy the clip’s audio, so I stopped instead of giving you a silent file.' } },
};
async function upTool(file, o) {
  const T = UPT[lang];
  if (!('VideoEncoder' in window)) { o.innerHTML = `<div class="result err">${T.nowc}</div>`; return; }
  const st = await HDCore.load(file), i = st.info, sh = Math.min(i.dispW, i.dispH);
  const opts = [2160, 1440].filter(h => h > sh);
  o.innerHTML = `${chipsHTML(i)}
    <div class="sel"><span>${T.res}:</span><select class="uph">${opts.map(h => `<option value="${h}">${h === 2160 ? '4K (2160p)' : '1440p'}</option>`).join('')}<option value="0">${T.keep} (${sh}p)</option></select></div>
    <label class="sel"><input type="checkbox" class="upf" ${i.fps >= 90 ? 'disabled' : ''}> ${T.fps2} <bdi class="num">(${Math.round(i.fps)} → ${Math.round(i.fps * 2)})</bdi></label>
    ${i.hdr ? `<div class="result info">${T.hdr}</div>` : ''}
    <p class="fmeta" style="margin-top:10px">${T.honest}</p>
    <div class="row"><button class="go up-go">${icon('i-up')}<span>${T.start}</span></button><button class="go ghost up-x" hidden>${icon('i-x')}<span>${T.cancel}</span></button></div>
    <div class="prog" hidden><i class="det" style="width:0;animation:none"></i></div><div class="up-out"></div>`;
  const go = o.querySelector('.up-go'), x = o.querySelector('.up-x'), bar = o.querySelector('.prog'), fill = bar.firstElementChild, out = o.querySelector('.up-out');
  go.onclick = async () => {
    const ac = new AbortController(), t0 = performance.now();
    go.disabled = true; x.hidden = false; bar.hidden = false; out.innerHTML = '';
    x.onclick = () => ac.abort();
    const h = +o.querySelector('.uph').value, f2 = o.querySelector('.upf').checked;
    try {
      const r = await SafiRecode.recode(file, { height: h || sh, fps2: f2, signal: ac.signal, onProgress: p => { fill.style.width = (p * 100).toFixed(1) + '%'; go.querySelector('span').textContent = T.working(n2(p * 100)); } });
      const name = outName(file, `_${Math.min(r.width, r.height)}p${f2 ? '_' + Math.round(r.fps) + 'fps' : ''}`);
      out.innerHTML = `<div class="result">${T.done(r.width, r.height, n2(Math.round(r.fps)), n2((performance.now() - t0) / 1000, 1))}</div>`;
      out.appendChild(resultActions(r.blob, name));
      const pb = document.createElement('button'); pb.className = 'go ghost'; pb.innerHTML = icon('i-up') + `<span>${T.toPrep}</span>`;
      pb.onclick = () => { go('prep'); handlers.prep([new File([r.blob], name, { type: 'video/mp4' })]); };
      out.appendChild(pb);
    } catch (e) { out.innerHTML = `<div class="result err">${T.E[e.code] || errText(e)}</div>`; }
    go.disabled = false; x.hidden = true; bar.hidden = true; go.querySelector('span').textContent = T.start;
  };
}

const MT = {
  ar: { start: 'ابدأ', cancel: 'إلغاء', working: p => `أعيد الترميز… ${p}٪`, saved: 'الصوت الأصلي منقول كما هو.',
    vertDone: '<b>جاهز.</b> صار طولي ٩:١٦، والمقطع كامل بالوسط فوق خلفية مضبّبة منه.', vertAlready: 'مقطعك طولي أصلاً، ما يحتاج تحويل.', vertRes: 'الدقة',
    from: 'من', to: 'إلى', trimLen: s => `المدة بعد القص: ${s} ثانية`, trimDone: s => `<b>جاهز.</b> قصّيته، ومدته الحين ${s} ثانية.`, trimBad: 'النهاية لازم تكون بعد البداية.',
    sizeQ: 'الحجم اللي تبيه', sizeHint: 'واتساب يرسل المقطع كفيديو لين ١٦ م.ب بجودة مقبولة', custom: 'رقم ثاني (م.ب)', sizeDone: (mb, n) => `<b>جاهز.</b> حجمه ${mb} م.ب${n ? '' : ''}.`, sizeMiss: (mb, want) => `وصلت لـ${mb} م.ب، أكبر من ${want} اللي طلبتها. المقطع طويل على هالحجم، جرّب رقم أكبر أو قصّه.`, toosmall: 'الحجم صغير مرة على طول المقطع. اختر رقم أكبر أو قصّه.', sizeLowRes: 'نزّل الدقة لـ٧٢٠p (أنظف بالأحجام الصغيرة)',
    coverText: 'النص على الغلاف', coverPh: 'اكتب عنوان مقطعك', coverSave: 'احفظ الغلاف', coverPos: 'مكان النص', top: 'فوق', mid: 'الوسط', bottom: 'تحت', coverHint: 'الغلاف ١٠٨٠×١٩٢٠. النص يتجنب أماكن أزرار تيك توك.' },
  en: { start: 'Start', cancel: 'Cancel', working: p => `Re-encoding… ${p}%`, saved: 'Original audio copied unchanged.',
    vertDone: '<b>Done.</b> Now 9:16 portrait, the full clip centred over a blurred copy of itself.', vertAlready: 'Your clip is already portrait.', vertRes: 'Resolution',
    from: 'From', to: 'To', trimLen: s => `Length after trimming: ${s} s`, trimDone: s => `<b>Done.</b> Trimmed to ${s} s.`, trimBad: 'The end must be after the start.',
    sizeQ: 'Target size', sizeHint: 'WhatsApp sends clips up to 16 MB as video at decent quality', custom: 'Other (MB)', sizeDone: mb => `<b>Done.</b> ${mb} MB.`, sizeMiss: (mb, want) => `Reached ${mb} MB, above your ${want}. The clip is too long for that size; pick a bigger number or trim it.`, toosmall: 'That size is too small for this clip’s length. Pick a bigger number or trim it.', sizeLowRes: 'Lower to 720p (cleaner at small sizes)',
    coverText: 'Cover text', coverPh: 'Type your video title', coverSave: 'Save cover', coverPos: 'Text position', top: 'Top', mid: 'Middle', bottom: 'Bottom', coverHint: 'Cover is 1080×1920. Text avoids TikTok’s buttons.' },
};
// تشغيل عملية ترميز بزر وشريط تقدم وإلغاء، وعرض النتيجة
function runRecode(o, file, makeOpts, onDone, useSize) {
  const T = MT[lang], E = UPT[lang].E;
  const row = document.createElement('div'); row.innerHTML = `<div class="row"><button class="go rgo">${icon('i-up')}<span>${T.start}</span></button><button class="go ghost rx" hidden>${icon('i-x')}<span>${T.cancel}</span></button></div><div class="prog" hidden><i style="width:0;animation:none"></i></div><div class="rout"></div>`;
  o.appendChild(row);
  const go = row.querySelector('.rgo'), x = row.querySelector('.rx'), bar = row.querySelector('.prog'), out = row.querySelector('.rout');
  go.onclick = async () => {
    const opts = makeOpts(); if (!opts) return;
    const ac = new AbortController(); x.onclick = () => ac.abort();
    go.disabled = true; x.hidden = false; bar.hidden = false; out.innerHTML = '';
    try {
      const fn = useSize ? SafiRecode.recodeToSize : SafiRecode.recode;
      const r = await fn(file, { ...opts, signal: ac.signal, onProgress: p => { bar.firstElementChild.style.width = (p * 100).toFixed(1) + '%'; go.querySelector('span').textContent = T.working(n2(p * 100)); } });
      const res = onDone(r); out.innerHTML = `<div class="result ${res.warn ? 'info' : ''}">${res.html} ${r.audio ? T.saved : ''}</div>`;
      out.appendChild(resultActions(r.blob, res.name));
    } catch (e) { out.innerHTML = `<div class="result err">${e.code === 'toosmall' ? T.toosmall : (E[e.code] || errText(e))}</div>`; }
    go.disabled = false; x.hidden = true; bar.hidden = true; go.querySelector('span').textContent = T.start;
  };
}
async function vertTool(file, o) {
  const T = MT[lang]; if (!('VideoEncoder' in window)) { o.innerHTML = `<div class="result err">${UPT[lang].nowc}</div>`; return; }
  const i = (await HDCore.load(file)).info;
  if (i.dispH >= i.dispW) { o.innerHTML = `<div class="result info">${T.vertAlready}</div>`; return; }
  o.innerHTML = `${chipsHTML(i)}<div class="sel"><span>${T.vertRes}:</span><select class="vr"><option value="1080">1080×1920</option><option value="2160">4K · 2160×3840</option></select></div>`;
  runRecode(o, file, () => ({ portrait: true, height: +o.querySelector('.vr').value }), r => ({ html: T.vertDone, name: outName(file, '_9x16') }));
}
async function trimTool(file, o) {
  const T = MT[lang]; if (!('VideoEncoder' in window)) { o.innerHTML = `<div class="result err">${UPT[lang].nowc}</div>`; return; }
  const i = (await HDCore.load(file)).info, D = i.realDur;
  o.innerHTML = `<div class="vbox"></div>
    <label class="fmeta" style="display:block;margin-top:8px">${T.from}: <bdi class="num a">0</bdi><input type="range" class="ra" min="0" max="${D}" step="0.05" value="0"></label>
    <label class="fmeta" style="display:block">${T.to}: <bdi class="num b"></bdi><input type="range" class="rb" min="0" max="${D}" step="0.05" value="${D}"></label>
    <p class="fmeta len"></p>`;
  const v = document.createElement('video'); v.muted = true; v.playsInline = true; v.src = URL.createObjectURL(file); v.style.maxHeight = '46vh';
  o.querySelector('.vbox').appendChild(v);
  const ra = o.querySelector('.ra'), rb = o.querySelector('.rb'), fmt = t => lang === 'ar' ? n2(t, 2) : t.toFixed(2);
  const upd = src => { const a = +ra.value, b = +rb.value; o.querySelector('.a').textContent = fmt(a); o.querySelector('.b').textContent = fmt(b); o.querySelector('.len').textContent = b > a ? T.trimLen(fmt(b - a)) : T.trimBad; if (src) v.currentTime = +src.value; };
  ra.oninput = () => upd(ra); rb.oninput = () => upd(rb); upd();
  runRecode(o, file, () => { const a = +ra.value, b = +rb.value; if (b - a < 0.1) { toast(T.trimBad); return null; } return { start: a, end: b, height: Math.min(i.dispW, i.dispH) }; },
    r => ({ html: T.trimDone(fmt(r.duration)), name: outName(file, '_cut') }));
}
async function sizeTool(file, o) {
  const T = MT[lang]; if (!('VideoEncoder' in window)) { o.innerHTML = `<div class="result err">${UPT[lang].nowc}</div>`; return; }
  const i = (await HDCore.load(file)).info;
  o.innerHTML = `${chipsHTML(i)}<div class="sel"><span>${T.sizeQ}:</span><select class="sz"><option value="16">16 ${L.mb}</option><option value="25">25 ${L.mb}</option><option value="50">50 ${L.mb}</option><option value="100">100 ${L.mb}</option><option value="c">${T.custom}</option></select>
    <input class="szc" type="number" min="1" max="4000" step="1" inputmode="numeric" hidden style="width:110px;border:1px solid var(--line);border-radius:12px;padding:8px 10px;background:var(--sur);color:var(--ink);font-size:16px"></div>
    <p class="fmeta" style="margin-top:6px">${T.sizeHint} · ${L.size}: <bdi>${fmtSize(file.size)}</bdi></p>
    <label class="sel"><input type="checkbox" class="lr" checked> ${T.sizeLowRes}</label>`;
  const sz = o.querySelector('.sz'), szc = o.querySelector('.szc'); sz.onchange = () => { szc.hidden = sz.value !== 'c'; if (!szc.hidden) szc.focus(); };
  const want = () => sz.value === 'c' ? +szc.value : +sz.value;
  runRecode(o, file, () => { const w = want(); if (!(w >= 1 && w <= 4000)) { szc.focus(); return null; } return { targetMB: w, height: o.querySelector('.lr').checked ? Math.min(720, Math.min(i.dispW, i.dispH)) : Math.min(i.dispW, i.dispH) }; },
    r => { const mb = n2(r.blob.size / 1048576, 1); return r.reached ? { html: T.sizeDone(mb), name: outName(file, '_' + want() + 'MB') } : { warn: true, html: T.sizeMiss(mb, n2(want())), name: outName(file, '_small') }; }, true);
}
function coverTool(file, o) {
  const T = MT[lang];
  const v = videoFor(file, o, () => {
    o.innerHTML = '';
    const cv = document.createElement('canvas'); cv.width = 1080; cv.height = 1920; cv.style.cssText = 'width:min(100%,300px);border-radius:16px;display:block;margin:auto;box-shadow:var(--shadow)';
    const ctl = document.createElement('div');
    ctl.innerHTML = `<label class="fmeta" style="display:block">${L.frameAt}<input type="range" class="ct" min="0" max="${Math.max(0.01, v.duration || 0)}" step="any" value="0"></label>
      <label class="fname" style="display:block;margin-top:8px">${T.coverText}</label>
      <input class="cx" type="text" maxlength="60" placeholder="${T.coverPh}" style="width:100%;border:1.5px solid var(--line);background:var(--sur2);border-radius:14px;padding:12px 14px;font-size:16px;color:var(--ink);margin-top:6px">
      <div class="sel"><span>${T.coverPos}:</span><select class="cp"><option value="0.22">${T.top}</option><option value="0.45" selected>${T.mid}</option><option value="0.68">${T.bottom}</option></select></div>
      <p class="fmeta" style="margin-top:6px">${T.coverHint}</p>`;
    const save = document.createElement('button'); save.className = 'go'; save.innerHTML = icon('i-image') + `<span>${T.coverSave}</span>`;
    const g = cv.getContext('2d');
    const render = () => {
      const vw = v.videoWidth, vh = v.videoHeight, s = Math.max(1080 / vw, 1920 / vh);
      g.fillStyle = '#000'; g.fillRect(0, 0, 1080, 1920); g.drawImage(v, (1080 - vw * s) / 2, (1920 - vh * s) / 2, vw * s, vh * s);
      const txt = ctl.querySelector('.cx').value.trim(); if (!txt) return;
      // النص بعرض ٧٠٪ من اليمين لليسار عشان يبعد عن عمود الأزرار، ويلتف لأسطر
      const y0 = 1920 * +ctl.querySelector('.cp').value, maxW = 1080 * 0.72, size = 92;
      g.font = `700 ${size}px "El Messiri","Readex Pro",sans-serif`; g.textAlign = 'center'; g.direction = /[؀-ۿ]/.test(txt) ? 'rtl' : 'ltr';
      const words = txt.split(/\s+/), lines = []; let cur = '';
      for (const w of words) { const t = cur ? cur + ' ' + w : w; if (g.measureText(t).width > maxW && cur) { lines.push(cur); cur = w; } else cur = t; } if (cur) lines.push(cur);
      const lh = size * 1.25, cx = 1080 * 0.56;
      lines.slice(0, 4).forEach((l, k) => {
        const y = y0 + k * lh, w = g.measureText(l).width;
        g.fillStyle = 'rgba(11,34,48,.78)'; g.beginPath(); g.roundRect(cx - w / 2 - 26, y - size * 0.95, w + 52, size * 1.3, 22); g.fill();
        g.fillStyle = '#F4ECE2'; g.fillText(l, cx, y);
      });
    };
    ctl.querySelector('.ct').oninput = e => { v.currentTime = +e.target.value; };
    v.addEventListener('seeked', render); ctl.querySelector('.cx').oninput = render; ctl.querySelector('.cp').onchange = render;
    save.onclick = () => cv.toBlob(b => b && download(b, outName(file, '_cover', 'png')), 'image/png');
    o.append(cv, ctl, save); v.currentTime = Math.min(0.5, (v.duration || 1) / 2);
    document.fonts && document.fonts.ready.then(render);
  });
}

/* ================= ٥. هل نجحت؟ (زر المفضلة) ================= */
function safiCheck(T) {
  (async () => {
    const say = html => { let d = document.getElementById('safi-box'); if (!d) { d = document.createElement('div'); d.id = 'safi-box'; d.style.cssText = 'position:fixed;z-index:2147483647;top:16px;left:16px;right:16px;max-width:430px;margin:auto;background:#0F2633;color:#E9F1F1;border:1px solid #1E3B4A;border-radius:20px;padding:16px 18px;font:15px/1.8 system-ui,Tahoma,sans-serif;box-shadow:0 20px 60px rgba(0,0,0,.6)'; document.body.appendChild(d); } d.style.direction = T.dir; d.innerHTML = '<div style="float:' + (T.dir === 'rtl' ? 'left' : 'right') + ';cursor:pointer;opacity:.7;padding:0 4px" onclick="this.parentNode.remove()"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg></div><b style="color:#E7D3AE">SAFI · صافي</b><br>' + html; };
    const E = s => String(s).replace(/[&<>"']/g, '');
    try {
      if (!/(^|\.)tiktok\.com$/.test(location.hostname)) return say(T.open);
      say(T.reading);
      const el = document.getElementById('__UNIVERSAL_DATA_FOR_REHYDRATION__');
      const it = el && JSON.parse(el.textContent).__DEFAULT_SCOPE__['webapp.video-detail']?.itemInfo?.itemStruct;
      const v = it && it.video; if (!v) return say(T.noData);
      const url = v.playAddr || (v.PlayAddrStruct && v.PlayAddrStruct.UrlList[0]); const total = +v.size || 0;
      const get = async (a, b) => new Uint8Array(await (await fetch(url, { headers: { Range: 'bytes=' + a + '-' + b }, credentials: 'include' })).arrayBuffer());
      const dvo = b => new DataView(b.buffer, b.byteOffset, b.byteLength);
      const tops = []; let o = 0;
      while (o < total && tops.length < 12) { const h = await get(o, o + 15), d = dvo(h); let s = d.getUint32(0); const t = String.fromCharCode(h[4], h[5], h[6], h[7]); if (s === 1) s = Number(d.getBigUint64(8)); else if (s === 0) s = total - o; if (s < 8) break; tops.push({ t, o, s }); o += s; }
      const mv = tops.find(x => x.t === 'moov'); if (!mv) return say(T.noIndex);
      const b = await get(mv.o, mv.o + mv.s - 1), d = dvo(b);
      const at = (t, from = 0, to = b.length) => { for (let i = from; i < to - 4; i++) if (b[i] === t.charCodeAt(0) && b[i + 1] === t.charCodeAt(1) && b[i + 2] === t.charCodeAt(2) && b[i + 3] === t.charCodeAt(3)) return i; return -1; };
      const traks = []; let p = 0; while ((p = at('trak', p)) > 0) { const s = d.getUint32(p - 4); traks.push([p - 4, p - 4 + s]); p += s - 4; }
      let fps = 0, hdr = T.sdr, depth = 8, codec = E(v.codecType || '').slice(0, 20), tail = false, nul = false;
      for (const [s, e] of traks) {
        const h = at('hdlr', s, e), kind = h > 0 ? String.fromCharCode(...b.slice(h + 12, h + 16)) : '';
        const z = at('stsz', s, e); let sizes = [];
        if (z > 0 && d.getUint32(z + 8) === 0) { const n = d.getUint32(z + 12); for (let k = Math.max(0, n - 20); k < n; k++) sizes.push(d.getUint32(z + 16 + k * 4)); }
        if (sizes.length >= 20 && sizes.every(x => x <= 8)) nul = true;
        if (kind === 'vide') {
          const m = at('mdhd', s, e), st = at('stts', s, e); if (m > 0 && st > 0) { const ver = b[m + 4]; const ts = d.getUint32(m + (ver ? 24 : 16)); let c = 0, sum = 0; for (let k = 0, n = d.getUint32(st + 8); k < n; k++) { const sc = d.getUint32(st + 12 + k * 8); c += sc; sum += sc * d.getUint32(st + 16 + k * 8); } fps = Math.round(c / (sum / ts)); }
          const cl = at('colr', s, e); if (cl > 0) { const tr = d.getUint16(cl + 10); hdr = tr === 18 ? 'HDR · HLG' : tr === 16 ? 'HDR10 · PQ' : hdr; }
          const hv = at('hvcC', s, e); if (hv > 0) { depth = (b[hv + 4 + 17] & 7) + 8; codec = 'HEVC'; } else if (at('avcC', s, e) > 0) codec = 'H.264';
        }
        if (kind === 'soun' && sizes.length >= 4 && sizes.slice(-4).every(x => x === 15)) tail = true;
      }
      const mbps = (+v.bitrate || 0) / 1e6, W = '<b style="color:#fff">';
      say('<div style="margin-top:6px">' + (tail || nul ? T.good : T.plain) + '</div><div style="color:#9BB5BD;margin-top:6px">' +
        T.res + ': ' + W + (+v.width) + '×' + (+v.height) + '</b> · ' + T.fps + ': ' + W + (fps || '?') + '</b><br>' +
        T.codec + ': ' + W + codec + (depth > 8 ? ' ' + depth + '-bit' : '') + '</b> · ' + T.color + ': ' + W + hdr + '</b><br>' +
        T.br + ': ' + W + mbps.toFixed(1) + ' ' + T.mbps + '</b> · ' + T.size + ': ' + W + (total / 1048576).toFixed(0) + ' ' + T.mb + '</b><br>' +
        T.tail + ': ' + W + (tail ? T.yes : T.no) + '</b>' + (nul ? ' · ' + T.nul + ': ' + W + T.yes + '</b>' : '') + '</div>');
    } catch (e) { say(T.fail + E(e && e.message || e)); }
  })();
}
function bookmarklet() { return 'javascript:' + encodeURIComponent('(' + safiCheck.toString() + ')(' + JSON.stringify(L.bm) + ')'); }
const PROXY = 'https://safi-proxy.alhrbyw8000.workers.dev';
const LK = {
  ar: { h: 'الصق رابط مقطع تيك توك', ph: 'https://www.tiktok.com/@…/video/…', go: 'اقرأ الرابط', dl: 'حمّل الفيديو بدون علامة', cover: 'حمّل الغلاف', audio: 'حمّل الصوت', check: 'افحص الجودة اللي وصلت', paste: 'لصق',
    bad: 'هذا مو رابط مقطع تيك توك. انسخه من زر المشاركة ثم «نسخ الرابط».', fail: 'ما قدرت أقرأ المقطع. تأكد إنه عام ومو محذوف، وجرّب بعد شوي.', reading: 'أقرأ المقطع من تيك توك…', checking: 'أقرأ فهرس الملف اللي يعرضه تيك توك…',
    good: 'لقيت بصمة التجهيز: تيك توك يعرض ملفك الأصلي بدون إعادة ضغط.', plain: 'ما فيه بصمة تجهيز: هذي نسخة تيك توك المضغوطة. أرقامها تحت.',
    by: 'من', rights: 'حقوق المقطع لصاحبه. حمّل مقاطعك أو اللي عندك إذن باستخدامها.', how: 'كيف أجيب الرابط؟', howT: 'بتطبيق تيك توك: افتح المقطع ← زر المشاركة ← «نسخ الرابط». وبالكمبيوتر: انسخ الرابط من شريط العنوان.',
    variants: 'النسخ اللي يخزنها تيك توك', tail: 'بصمة نهاية الصوت', nul: 'بصمة القطع الفاضية', adv: 'طريقة بدون وسيط (متقدمة)' },
  en: { h: 'Paste a TikTok link', ph: 'https://www.tiktok.com/@…/video/…', go: 'Read link', dl: 'Download without watermark', cover: 'Download cover', audio: 'Download audio', check: 'Check delivered quality', paste: 'Paste',
    bad: 'That is not a TikTok video link. Use Share → Copy link.', fail: 'Couldn’t read the post. Make sure it’s public and not deleted, then try again.', reading: 'Reading the post from TikTok…', checking: 'Reading the index of the file TikTok serves…',
    good: 'Preparation fingerprint found: TikTok serves your original file without re-compressing.', plain: 'No preparation fingerprint: this is TikTok’s compressed copy. Its numbers are below.',
    by: 'by', rights: 'Videos belong to their creators. Download your own, or ones you have permission to use.', how: 'How do I get the link?', howT: 'In the TikTok app: open the video → Share → Copy link. On a computer: copy it from the address bar.',
    variants: 'Copies TikTok stores', tail: 'Audio-tail fingerprint', nul: 'Empty-samples fingerprint', adv: 'Method without the proxy (advanced)' },
};
const bestGear = j => { const v = (j.variants || []).filter(x => x.q && x.w).sort((a, b) => (b.w * b.h - a.w * a.h) || (b.br - a.br)); return v.length ? v[0].q : 'play'; };
const vidURL = (link, g, dl) => PROXY + '/video?' + (dl ? 'dl=1&' : '') + 'g=' + encodeURIComponent(g) + '&url=' + encodeURIComponent(link);
const TT_RE = /^https:\/\/(?:[a-z0-9-]+\.)*tiktok\.com\/\S+$/i;
// ملف عن بُعد: المحرك يطلب قطعة، ونجيبها من الوسيط بطلب نطاق (Range) — ما ننزّل الفيديو كامل عشان نفحصه.
class RemoteFile {
  constructor(link, size, gear) { this.link = link; this.size = size; this.gear = gear; this.name = 'tiktok.mp4'; }
  slice(a, b) {
    const link = this.link, end = Math.min(b, this.size) - 1;
    return { arrayBuffer: async () => {
      if (end < a) return new ArrayBuffer(0);
      for (let k = 0; k < 4; k++) {   // تيك توك أحياناً يرسل صفحة ناقصة: نعيد المحاولة بدل ما نخلط ملفين
        const r = await fetch(vidURL(link, this.gear), { headers: { Range: `bytes=${a}-${end}` } });
        const tot = +((r.headers.get('content-range') || '').split('/')[1]);
        if (r.ok && tot === this.size) return r.arrayBuffer();
        if (r.status !== 409 && r.ok) throw new Error('changed');
      }
      throw new Error('range');
    } };
  }
}
function renderCheck() {
  const T = LK[lang];
  $('#chkBody').innerHTML = `
    <div class="card" style="animation:none"><div class="body">
      <label class="fname" for="ttLink">${T.h}</label>
      <div class="linkrow"><input id="ttLink" type="url" inputmode="url" dir="ltr" autocomplete="off" placeholder="${T.ph}">
        <button class="go ghost" id="ttPaste">${icon('i-copy')}<span>${T.paste}</span></button></div>
      <button class="go" id="ttGo">${icon('i-scan')}<span>${T.go}</span></button>
      <p class="fmeta" style="margin-top:10px">${T.rights}</p>
      <div id="ttOut"></div></div></div>
    <details class="qa"><summary>${T.how}</summary><div>${esc(T.howT)}</div></details>
    <details class="qa"><summary>${T.adv}</summary><div>
      <ol class="steps">${L.bmDesk.map((s, k) => `<li><div>${esc(s)}${k === 0 ? `<div style="margin-top:10px"><a class="bm" id="bmLink" draggable="true">${icon('i-check')}<span>${L.bmName}</span></a></div>` : ''}</div></li>`).join('')}</ol>
      <pre class="code" id="bmCode"></pre></div></details>`;
  const code = bookmarklet(), a = $('#bmLink'); a.href = code; a.onclick = e => { e.preventDefault(); toast(L.bmDesk[0]); }; $('#bmCode').textContent = code;
  const inp = $('#ttLink'), out = $('#ttOut');
  $('#ttPaste').onclick = async () => { try { inp.value = (await navigator.clipboard.readText()).trim(); readLink(); } catch (_) { inp.focus(); } };
  $('#ttGo').onclick = readLink; inp.onkeydown = e => { if (e.key === 'Enter') readLink(); };
  async function readLink() {
    const link = (inp.value.match(/https:\/\/\S+/) || [''])[0].replace(/[)\]}>.,]+$/, '');
    if (!TT_RE.test(link)) { out.innerHTML = `<div class="result err">${T.bad}</div>`; return; }
    out.innerHTML = `<p class="fmeta" style="margin-top:12px">${T.reading}</p>${busyBar()}`;
    try {
      const r = await fetch(PROXY + '/info?url=' + encodeURIComponent(link)), j = await r.json();
      if (!r.ok || j.error) throw new Error(j.error || r.status);
      const q = p => PROXY + p + '?dl=1&url=' + encodeURIComponent(link);
      const mb = j.bitrate / 1e6;
      out.innerHTML = `<div class="head" style="margin:14px -16px 0;border-top:1px solid var(--line)">
          <div class="prev">${j.cover ? `<img alt="" style="width:100%;height:100%;object-fit:cover" referrerpolicy="no-referrer">` : icon('i-image')}</div>
          <div><div class="fname"><bdi class="desc"></bdi></div><div class="fmeta">${T.by} <bdi class="au"></bdi></div>
          <div class="facts num"><div class="fact"><b><bdi>${resName({ dispW: j.width, dispH: j.height })}</bdi></b><span>${L.res}</span><i></i></div>
          <div class="fact"><b>${n2(mb, 1)}</b><span>${L.mbps}</span><i></i></div><div class="fact"><b>${fmtDur(j.duration)}</b><span>${L.dur}</span><i></i></div></div></div></div>
        <div class="row"><a class="go" href="${vidURL(link, bestGear(j), 1)}">${icon('i-dl')}<span>${T.dl}</span></a>
          <button class="go ghost" id="ttCheck">${icon('i-check')}<span>${T.check}</span></button></div>
        <div class="row"><a class="go ghost" href="${q('/cover')}">${icon('i-image')}<span>${T.cover}</span></a>${j.music && j.music.url ? `<a class="go ghost" href="${q('/audio')}">${icon('i-mute')}<span>${T.audio}</span></a>` : ''}</div>
        <div id="ttQ"></div>`;
      out.querySelector('.desc').textContent = (j.desc || '').slice(0, 140); out.querySelector('.au').textContent = '@' + (j.author || '');
      const img = out.querySelector('img'); if (img) img.src = PROXY + '/cover?url=' + encodeURIComponent(link);
      $('#ttCheck').onclick = () => checkRemote(link, j);
    } catch (e) { out.innerHTML = `<div class="result err">${T.fail}</div>`; }
  }
  async function checkRemote(link, j) {
    const box = $('#ttQ'); box.innerHTML = `<p class="fmeta" style="margin-top:12px">${T.checking}</p>${busyBar()}`;
    try {
      const g = bestGear(j); let total = 0;
      for (let k = 0; k < 4 && !total; k++) { const h = await fetch(vidURL(link, g), { headers: { Range: 'bytes=0-0' } }); if (h.ok) total = +((h.headers.get('content-range') || '').split('/')[1]); }
      if (!total) throw new Error('size');
      const st = await HDCore.load(new RemoteFile(link, total, g)), i = st.info;
      const tail = !!(i.audio && i.audio.tailPatched), nul = !!i.nullPatched, good = tail || nul || i.timingPatched;
      const rows = [[L.res, `${i.dispW}×${i.dispH}`], [L.fps, i.fps.toFixed(2)], [L.techK.codec, codecName(i.codec) + (i.bitDepth > 8 ? ' ' + i.bitDepth + '-bit' : '')], [L.techK.colour, i.hdr ? 'HDR · ' + i.hdr : 'SDR'], [L.mbps, (i.bitrate / 1e6).toFixed(1)], [L.size, fmtSize(total)], [T.tail, tail ? L.yes : L.no], [T.nul, nul ? L.yes : L.no]];
      box.innerHTML = `<div class="result ${good ? '' : 'info'}">${good ? T.good : T.plain}</div><dl class="tech num">${rows.map(([k, v]) => `<dt>${k}</dt><dd><bdi>${v}</bdi></dd>`).join('')}</dl>` +
        (j.variants && j.variants.length ? `<h3 style="margin-top:14px">${T.variants}</h3><dl class="tech num">${j.variants.map(v => `<dt><bdi>${esc(v.q || '')}</bdi></dt><dd><bdi>${(+v.w || 0)}×${(+v.h || 0)} · ${esc(v.codec || '')} · ${((+v.br || 0) / 1e6).toFixed(1)} Mbps</bdi></dd>`).join('')}</dl>` : '');
    } catch (e) { box.innerHTML = `<div class="result err">${T.fail}</div>`; }
  }
}

/* ================= ٦. مساعدة ================= */
function renderHelp() {
  $('#helpBody').innerHTML = `<h2>${L.howH}</h2><ol class="steps">${L.how.map(s => `<li><div>${esc(s)}</div></li>`).join('')}</ol>
    <h2>${L.installH}</h2><p class="lead">${L.installTxt}</p>
    <h2>${L.faqH}</h2>${L.FAQ.map(([q, a]) => `<details class="qa"><summary>${esc(q)}</summary><div>${esc(a)}</div></details>`).join('')}`;
}

/* ================= التنقل واللغة والثيم ================= */
const VIEWS = ['prep', 'inspect', 'clean', 'tools', 'check', 'help'];
const NAVIC = { prep: 'i-up', inspect: 'i-scan', clean: 'i-shield', tools: 'i-tools', check: 'i-check', help: 'i-help' };
let current = 'prep';
function renderNav() {
  $('nav.tabs').innerHTML = VIEWS.map(v => `<button data-v="${v}" ${v === current ? 'aria-current="page"' : ''}>${icon(NAVIC[v])}${L.navLong[v]}</button>`).join('');
  $('nav.bottom').innerHTML = VIEWS.filter(v => v !== 'help' || true).map(v => `<button data-v="${v}" ${v === current ? 'aria-current="page"' : ''}>${icon(NAVIC[v])}<span>${L.nav[v]}</span><i></i></button>`).join('');
  document.querySelectorAll('nav [data-v]').forEach(b => b.onclick = () => go(b.dataset.v));
}
function go(v, push = true) {
  if (!VIEWS.includes(v)) v = 'prep';
  const swap = () => {
    current = v;
    document.querySelectorAll('.view').forEach(s => s.classList.toggle('on', s.id === 'v-' + v));
    document.querySelectorAll('nav [data-v]').forEach(b => b.dataset.v === v ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'));
    if (push && location.hash !== '#' + v) history.replaceState(null, '', '#' + v);
    window.scrollTo({ top: 0, behavior: 'auto' });
  };
  if (document.startViewTransition && !reduced && current !== v) document.startViewTransition(swap); else swap();
}
function applyLang() {
  L = lang === 'en' ? EN : AR;
  document.documentElement.lang = lang; document.documentElement.dir = lang === 'en' ? 'ltr' : 'rtl';
  document.title = lang === 'en' ? 'SAFI · Upload at original quality' : 'صافي · ارفع مقطعك بجودته الأصلية';
  document.querySelectorAll('[data-i]').forEach(e => { const v = L[e.dataset.i]; if (typeof v === 'string') e.textContent = v; });
  document.querySelectorAll('[data-i-aria]').forEach(e => e.setAttribute('aria-label', L[e.dataset.iAria]));
  $('#langLbl').textContent = lang === 'en' ? 'ع' : 'EN';
  $('#langBtn').setAttribute('aria-label', lang === 'en' ? 'العربية' : 'English');
  renderNav(); document.querySelectorAll('main .drop').forEach(setupDrop); renderTools(); if (activeTool) stage(); renderCheck(); renderHelp(); setTheme(theme, false);
}
let theme = store.get('theme') || 'auto';
function setTheme(t, save = true) {
  theme = t; document.documentElement.dataset.theme = t; if (save) store.set('theme', t);
  $('#themeIc').setAttribute('href', t === 'dark' ? '#i-moon' : t === 'light' ? '#i-sun' : '#i-auto');
  const names = lang === 'en' ? { auto: 'Theme: automatic', light: 'Theme: light', dark: 'Theme: dark' } : { auto: 'الثيم: تلقائي', light: 'الثيم: نهاري', dark: 'الثيم: ليلي' };
  $('#themeBtn').setAttribute('aria-label', names[t]); $('#themeBtn').title = names[t];
}
$('#themeBtn').onclick = () => { setTheme({ auto: 'light', light: 'dark', dark: 'auto' }[theme]); toast($('#themeBtn').title); };
$('#langBtn').onclick = () => { lang = lang === 'en' ? 'ar' : 'en'; store.set('lang', lang); applyLang(); };
addEventListener('scroll', () => $('#top').classList.toggle('scrolled', scrollY > 4), { passive: true });
addEventListener('hashchange', () => go(location.hash.slice(1), false));

/* ================= التثبيت والعمل بدون نت والمشاركة ================= */
let deferred = null;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); deferred = e; $('#installBtn').hidden = false; });
$('#installBtn').onclick = async () => { if (!deferred) return go('help'); deferred.prompt(); await deferred.userChoice.catch(() => {}); deferred = null; $('#installBtn').hidden = true; };
addEventListener('appinstalled', () => { $('#installBtn').hidden = true; });
if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
  navigator.serviceWorker.register('sw.js').then(reg => {
    reg.addEventListener('updatefound', () => { const w = reg.installing; w && w.addEventListener('statechange', () => { if (w.state === 'installed') toast(navigator.serviceWorker.controller ? L.updated : L.offline); }); });
  }).catch(() => {});
}
async function takeShared() {
  if (!/[?&]shared=1/.test(location.search) || !('caches' in window)) return;
  try {
    const c = await caches.open('safi-share'), keys = await c.keys(), files = [];
    for (const k of keys) { const r = await c.match(k); const b = await r.blob(); files.push(new File([b], decodeURIComponent(r.headers.get('x-name') || 'shared.mp4'), { type: b.type || 'video/mp4' })); await c.delete(k); }
    history.replaceState(null, '', location.pathname + '#prep');
    if (files.length) { toast(L.shared); go('prep'); handlers.prep(files); }
  } catch (_) {}
}

applyLang();
go(location.hash.slice(1) || 'prep', false);
takeShared();
window.__safi = { go, handlers, setLang: l => { lang = l; applyLang(); } }; // للاختبار
})();
