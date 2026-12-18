/* ================= المزامنة التلقائية مع سيرفر الاستضافة =================
   عند فتح البرنامج من سيرفر الاستضافة (serve.js) يكتشف البرنامج نفسه تلقائياً:
     • يفحص /api/health → إن وُجد سيرفر مزامنة مدمج يفعّل وضع «hosted» بلا أي إدخال يدوي.
     • كل جهاز يفتح نفس الرابط = نفس المحل (?shop= اختياري، الافتراضي main).
     • أي عملية في البرنامج تُرفع خلال أقل من ثانية (hkSyncKick بعد persist).
     • الأجهزة الأخرى تستلم التغيير فوراً عبر بث SSE + فحص احتياطي دوري + عند العودة للتبويب/الاتصال.
     • جهاز جديد تماماً (لم يُعدّ بعد) يستلم بيانات المحل تلقائياً من السيرفر ويظهر له شاشة الدخول.
   لا يحتاج المستخدم إدخال رابط ولا مفتاح ولا أي شيء — فقط يفتح الرابط. */
let _hostedActive = false, _hostedBooted = false, _hostedKickT = null, _hostedPendingPull = false;
let _hostedEs = null, _hostedPollT = null, _hostedHooked = false, _hostedRetryT = null, _hostedRecheckT = null, _hostedOnlineHooked = false;

function hkHostedShop(){
  try{
    const u = new URL(location.href);
    let s = String(u.searchParams.get('shop') || u.searchParams.get('s') || '');
    s = s.replace(/[^A-Za-z0-9_\-]/g, '').slice(0, 40);
    return s || 'main';
  }catch(e){ return 'main'; }
}
function hkIsHosted(){ try{ return (S().sync || {}).provider === 'hosted'; }catch(e){ return false; } }
function hkHostedActive(){ return !!_hostedActive; }
/* عنوان سيرفر المزامنة:
   • فتح البرنامج من سيرفر الاستضافة → '' (نفس أصل الصفحة، مسارات نسبية كما هي)
   • فتح البرنامج كملف محلي (بدون إنترنت) وعليه عنوان سيرفر محفوظ → العنوان الكامل للسيرفر */
function hkHostedBase(){
  try{
    const cfg = S().sync || {};
    if (cfg.provider !== 'hosted') return '';
    const u = String(cfg.url || '').trim().replace(/\/+$/, '');
    const org = String(location.origin || '').replace(/\/+$/, '');
    if (u && u !== org) return u;
  }catch(e){}
  return '';
}

/* ---------- نقل البيانات إلى سيرفر الاستضافة (نفس أسماء دوال Supabase) ---------- */
async function hkHostedGet(shopId){
  const res = await fetch(hkHostedBase() + '/api/sync?shop=' + encodeURIComponent(shopId), { method: 'GET', cache: 'no-store', headers: { 'Accept': 'application/json' } });
  let data = null; try{ data = await res.json(); }catch(e){}
  if (!res.ok) throw new Error('تعذر قراءة السحابة (HTTP ' + res.status + ')');
  return (data && data.found && data.row) ? data.row : null;
}
async function hkHostedInsert(shopId, rev, st){
  const body = { shop_id: shopId, rev: rev, device: st.meta.deviceId, state: st };
  const res = await fetch(hkHostedBase() + '/api/sync?shop=' + encodeURIComponent(shopId), { method: 'POST', headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' }, body: JSON.stringify(body) });
  let data = null; try{ data = await res.json(); }catch(e){}
  if (res.status === 409) return { ok: false, conflict: true };
  if (!res.ok) throw new Error('تعذر إنشاء النسخة السحابية (HTTP ' + res.status + ')');
  return { ok: true, data: (data && data.row) ? data.row : data };
}
async function hkHostedPatch(shopId, expectedRev, st){
  const body = { rev: expectedRev + 1, device: st.meta.deviceId, state: st };
  const res = await fetch(hkHostedBase() + '/api/sync?shop=' + encodeURIComponent(shopId) + '&rev=' + encodeURIComponent(expectedRev), { method: 'PATCH', headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' }, body: JSON.stringify(body) });
  let data = null; try{ data = await res.json(); }catch(e){}
  if (res.status === 409) return { ok: false, conflict: true };
  if (!res.ok) throw new Error('تعذر رفع التعديلات (HTTP ' + res.status + ')');
  return { ok: true, rev: expectedRev + 1, data: (data && data.row) ? data.row : data };
}

/* ---------- الرفع الفوري: أي حفظ في البرنامج → مزامنة خلال أقل من ثانية ---------- */
function hkSyncKick(){
  if (!_hostedActive) return;
  if (_hostedKickT) clearTimeout(_hostedKickT);
  _hostedKickT = setTimeout(() => { _hostedKickT = null; hkSyncKickNow(); }, 450);
}
async function hkSyncKickNow(){
  try{
    if (!_hostedActive || !hkIsHosted()) return;
    if (typeof isOnline === 'function' && !isOnline()) return;
    if (_cloudBusy){ _hostedPendingPull = true; return; }
    const needPush = !!state.meta.dirty || num(state.meta.rev) !== num(state.meta.syncedRevAt);
    if (!needPush && !_hostedPendingPull) return;
    _hostedPendingPull = false;
    await hkSupabaseSync({ auto: true });
  }catch(e){}
}
/* فحص الآن (يستدعيه مؤقّت الاحتياط أو SSE أو العودة للتبويب أو عودة الإنترنت) */
function hkHostedCheck(){
  if (!_hostedActive) return;
  if (_cloudBusy){
    _hostedPendingPull = true;
    /* مزامنة جارية الآن: نعيد الفحص بعد لحظات حتى لا يضيع طلب التحديث الفوري */
    if (!_hostedRecheckT) _hostedRecheckT = setTimeout(() => { _hostedRecheckT = null; try{ hkHostedCheck(); }catch(e){} }, 700);
    return;
  }
  _hostedPendingPull = true;
  if (_hostedKickT){ clearTimeout(_hostedKickT); _hostedKickT = null; }
  hkSyncKickNow();
}

/* ---------- استقبال التغييرات فوراً من الأجهزة الأخرى ---------- */
function hkHostedListen(){
  try{
    if (!_hostedHooked){
      _hostedHooked = true;
      document.addEventListener('visibilitychange', () => { try{ if (!document.hidden) hkHostedCheck(); }catch(e){} });
      /* فور عودة الإنترنت: إعادة فتح قناة البث إن أُغلقت + مزامنة فورية (رفع تعديلاتك + تنزيل الجديد) */
      window.addEventListener('online', () => {
        try{
          if (_hostedEs && _hostedEs.readyState === 2){ try{ _hostedEs.close(); }catch(e){} _hostedEs = null; }
          if (!_hostedEs) hkHostedListen();
          _hostedPendingPull = true;
          hkHostedCheck();
        }catch(e){}
      });
      window.addEventListener('offline', () => { try{ _hostedPendingPull = true; }catch(e){} });
    }
    if (!_hostedEs && typeof EventSource !== 'undefined'){
      try{
        const es = new EventSource(hkHostedBase() + '/api/events?shop=' + encodeURIComponent(hkHostedShop()));
        _hostedEs = es;
        es.addEventListener('rev', ev => {
          try{
            const d = JSON.parse((ev && ev.data) || '{}');
            if (d && d.rev && num(d.rev) !== num(state.meta.cloudRev)){ _hostedPendingPull = true; hkSyncKick(); }
          }catch(e){}
        });
        /* عند إعادة فتح القناة (بعد انقطاع/إعادة تشغيل السيرفر): مزامنة فورية إن كان هناك ما يُرسل أو يُجلب */
        es.onopen = () => { try{ hkSyncKickNow(); }catch(e){} };
        /* es.onerror: المتصفح يعيد الاتصال تلقائياً — وعند عودة الإنترنت نعيد إنشاء القناة إن أُغلقت */
      }catch(e){ _hostedEs = null; }
    }
    if (!_hostedPollT){
      const every = _hostedEs ? 10000 : 6000;
      _hostedPollT = setInterval(() => {
        try{
          if (!_hostedActive || document.hidden) return;
          /* قناة البث أُغلقت نهائياً → نعيد فتحها ثم نفحص */
          if (_hostedEs && _hostedEs.readyState === 2 && isOnline()){
            try{ _hostedEs.close(); }catch(e){}
            _hostedEs = null; hkHostedListen(); return;
          }
          hkHostedCheck();
        }catch(e){}
      }, every);
    }
  }catch(e){}
}

/* ---------- التشغيل التلقائي عند فتح البرنامج (بدون أي إعداد يدوي) ---------- */
async function hkHostedBoot(){
  if (_hostedBooted) return; _hostedBooted = true;
  try{
    if (typeof fetch !== 'function') return;
    const proto = String(location.protocol || '');
    const cfg0 = S().sync || {};
    const base0 = hkHostedBase();     /* '' = نفس أصل الصفحة | عنوان سيرفر محفوظ (ملف محلي/جهاز آخر) */
    /* ملف محلي بدون عنوان سيرفر محفوظ → لا مزامنة (البرنامج يعمل محلياً بالكامل) */
    if (!/^https?:$/.test(proto) && !base0) return;
    let j = null;
    try{
      const r = await fetch((base0 || location.origin) + '/api/health', { cache: 'no-store' });
      if (!r.ok) throw new Error('http ' + r.status);
      j = await r.json();
    }catch(e){
      /* لا يوجد اتصال الآن (انقطاع نت / فتح البرنامج بدون إنترنت):
         إن كان هذا الجهاز يستخدم وضع الاستضافة سابقاً نُبقيه مفعّلاً، ونعيد المحاولة تلقائياً
         فور عودة الاتصال (حدث online) وكل 8 ثوانٍ حتى ينجح الاتصال ثم تتم المزامنة فوراً. */
      try{ if (cfg0.provider === 'hosted' && String(cfg0.url || '').trim()) _hostedActive = true; }catch(e2){}
      _hostedBooted = false;
      if (!_hostedRetryT) _hostedRetryT = setInterval(() => { try{ if (isOnline()){ _hostedBooted = false; hkHostedBoot(); } }catch(e3){} }, 8000);
      if (!_hostedOnlineHooked){
        _hostedOnlineHooked = true;
        window.addEventListener('online', () => { try{ _hostedBooted = false; hkHostedBoot(); }catch(e4){} });
      }
      return;
    }
    if (_hostedRetryT){ clearInterval(_hostedRetryT); _hostedRetryT = null; }
    if (!j || !j.sync) return;
    _hostedActive = true;
    const shop = hkHostedShop();
    const cur = S().sync || {};
    const wantUrl = base0 || (location.origin || '');
    /* نحترم اختيار المستخدم إن كان قد ضبط Supabase أو رابطاً خاصاً بالكامل — وإلا نفعّل وضع الاستضافة تلقائياً */
    const supaConfigured = cur.provider === 'supabase' && String(cur.url || '').trim() && String(cur.key || '').trim();
    const customConfigured = cur.provider === 'custom' && String(cur.endpoint || '').trim();
    if (!supaConfigured && !customConfigured && (cur.provider !== 'hosted' || cur.shopId !== shop || cur.auto !== true || String(cur.url || '') !== String(wantUrl))){
      state.settings.sync = Object.assign({}, cur, { provider: 'hosted', auto: true, url: wantUrl, shopId: shop, conflict: 'merge' });
      persist(true);
    }
    hkHostedListen();
    /* جهاز جديد تماماً (لم يُعدّ) → يستلم بيانات المحل كاملة من السيرفر ويظهر له شاشة الدخول */
    if (!state.meta.setupDone){
      let remote = null;
      try{ remote = await hkSupaGet(shop); }catch(e){ remote = null; }
      if (remote && remote.state && Array.isArray(remote.state.users) && remote.state.users.length){
        hkAdoptRemote(remote);
        try{ state.meta.session = null; persist(true); }catch(e){}
        try{
          const su = document.getElementById('setup');
          if (su && !su.classList.contains('hidden') && typeof showLogin === 'function') showLogin();
        }catch(e){}
      }
    }
    /* أول مزامنة (دامجة/ناقلة لأي تغييرات محلية سابقة) */
    try{ await hkSupabaseSync({ auto: true }); }catch(e){}
  }catch(e){}
}

/* إعادة الاتصال بعد تغيير عنوان سيرفر المزامنة (من الضبط ← المزامنة) */
function hkHostedReconnect(){
  try{
    if (_hostedRetryT){ clearInterval(_hostedRetryT); _hostedRetryT = null; }
    try{ if (_hostedEs){ try{ _hostedEs.close(); }catch(e){} _hostedEs = null; } }catch(e){}
    _hostedBooted = false;
    return hkHostedBoot();
  }catch(e){}
}

/* ---------- حفظ صفحة البرنامج على الجهاز (Service Worker) ----------
   يسمح بفتح رابط البرنامج حتى لو انقطع الإنترنت تماماً؛ البيانات محفوظة محلياً
   وتُزامن فوراً عند عودة الاتصال. يفشل بصمت على الروابط غير المدعومة (file:// أو http غير آمن). */
function hkRegisterSW(){
  try{
    if (!('serviceWorker' in navigator)) return;
    if (!/^https?:$/.test(String(location.protocol || ''))) return;
    navigator.serviceWorker.register('/sw.js').catch(() => {});
  }catch(e){}
}
