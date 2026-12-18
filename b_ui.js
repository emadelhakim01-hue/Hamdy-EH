/* ================= واجهة المستخدم العامة ================= */
const VIEWS = {};
const PAGE_META = {
  dashboard: { title:'الرئيسية', icon:'home' },
  mobiles: { title:'الموبيلات', icon:'phone', perm:'mobiles', sub:'إدخال الموبيلات وترحيلها تلقائياً إلى المخزون' },
  accessories: { title:'الإكسسوارات', icon:'box', perm:'accessories', sub:'إدخال الإكسسوارات وترحيلها تلقائياً إلى المخزون' },
  inventory: { title:'المخازن', icon:'warehouse', perm:'inventory', sub:'مخزن شامل للموبيلات والإكسسوارات' },
  customers: { title:'العملاء', icon:'users', perm:'customers', sub:'بيانات العملاء وكشوف الحساب' },
  suppliers: { title:'الموردين', icon:'truck', perm:'suppliers', sub:'بيانات الموردين وكشوف الحساب' },
  expenses: { title:'المصروفات', icon:'wallet', perm:'expenses', sub:'تسجيل المصروفات وربطها بالخزنة والتقارير' },
  employees: { title:'الموظفون والصلاحيات', icon:'idcard', perm:'employees', sub:'الموظفون — الصلاحيات — الحضور والانصراف — المرتبات — سجل العمليات' },
  sale: { title:'فواتير البيع', icon:'receipt', perm:'sale', sub:'إنشاء فاتورة بيع وخصمها من المخزون تلقائياً' },
  purchase: { title:'فواتير الشراء', icon:'receiptIn', perm:'purchase', sub:'إنشاء فاتورة شراء وإضافتها للمخزون تلقائياً' },
  saved: { title:'الفواتير المحفوظة', icon:'archive', perm:'saved', sub:'جميع فواتير البيع والشراء والمرتجعات' },
  returns: { title:'المرتجعات', icon:'return', perm:'returns', sub:'مرتجعات المبيعات والمشتريات' },
  maintenance: { title:'الصيانة', icon:'wrench', perm:'maintenance', sub:'استلام الأجهزة ومتابعة الصيانة والضمان' },
  reports: { title:'التقارير', icon:'chart', perm:'reports', sub:'تقارير فعلية محسوبة من قاعدة البيانات' },
  messages: { title:'الرسايل', icon:'chat', perm:'messages', sub:'WhatsApp Business API و SMS — إرسال فعلي وسجل كامل' },
  treasury: { title:'الخزنة', icon:'safe', perm:'treasury', sub:'الرصيد النقدي وفودافون كاش والتحصيلات والمدفوعات' },
  settings: { title:'الضبط', icon:'gear', perm:'settings', sub:'إعدادات المحل والفواتير والطباعة والنسخ الاحتياطي' },
  printing: { title:'الطباعه', icon:'printer', perm:'printing', sub:'معاينة وطباعة الفواتير الحرارية 80mm / 58mm' },
  synccheck: { title:'فحص المزامنة', icon:'wifi', perm:'settings', sub:'حالة الاتصال والمزامنة لحظة بلحظة — واختبار انقطاع الإنترنت' }
};
const NAV = [
  ['dashboard','الرئيسية','home'], ['mobiles','الموبيلات','phone'], ['accessories','الإكسسوارات','box'], ['inventory','المخازن','warehouse'],
  ['customers','العملاء','users'], ['suppliers','الموردين','truck'], ['expenses','المصروفات','wallet'], ['employees','الموظفون','idcard'],
  ['sale','فاتورة بيع','receipt'], ['purchase','فاتورة شراء','receiptIn'], ['saved','الفواتير المحفوظة','archive'], ['returns','المرتجعات','return'],
  ['maintenance','الصيانة','wrench'], ['reports','التقارير','chart'], ['messages','الرسايل','chat'], ['treasury','الخزنة','safe'],
  ['settings','الضبط','gear'], ['printing','الطباعه','printer']
];

/* ---------- الشعار ---------- */
function LOGO_SVG(){
  return `<svg viewBox="0 0 100 100" width="100%" height="100%">
    <circle cx="50" cy="50" r="46" fill="none" stroke="url(#lgGold)" stroke-width="2.6" stroke-dasharray="4 5" opacity=".75"/>
    <circle cx="50" cy="50" r="40" fill="none" stroke="url(#lgGold)" stroke-width="1" opacity=".5"/>
    <rect x="31" y="17" width="38" height="66" rx="9.5" fill="url(#lgGold)"/>
    <rect x="35.5" y="23" width="29" height="48" rx="4.5" fill="#0b0f14"/>
    <path d="M40 39l5 5 5-8 5 8 5-5v10H40z" fill="url(#lgGold)"/>
    <path d="M42 56h16M42 60h10" stroke="url(#lgGold)" stroke-width="2" stroke-linecap="round"/>
    <circle cx="50" cy="76" r="3.4" fill="none" stroke="#0b0f14" stroke-width="1.6"/>
    <circle cx="50" cy="12" r="4.2" fill="url(#lgGold)"/>
  </svg>`;
}
function injectLogos(){
  ['splashLogo','setupLogo','loginLogo','topLogo'].forEach(id => { const el = document.getElementById(id); if (el) el.innerHTML = LOGO_SVG(); });
  const bc = document.getElementById('bellIc'); if (bc) bc.innerHTML = IC.bell;
  const li = document.getElementById('logoutIc'); if (li) li.innerHTML = IC.logout;
  const fi = document.getElementById('fabIc'); if (fi) fi.innerHTML = IC.save;
  const sc = document.getElementById('splashContact'); if (sc) sc.innerHTML = `${IC.phone}<span>للتواصل: ${esc(S().phone)}</span>`;
  ['setupEye','loginEye'].forEach(id => { const b = document.getElementById(id); if (b) b.innerHTML = IC.eye; });
}

/* ---------- Toast ---------- */
function toast(msg, type, ms){
  type = type || 'ok'; ms = ms || 3200;
  const c = document.getElementById('toasts'); if (!c) return;
  while (c.children.length >= 4) c.firstChild.remove();
  const d = document.createElement('div');
  d.className = 'toast ' + (type === 'ok' ? 'ok' : type === 'err' ? 'err' : type === 'warn' ? 'warn' : '');
  d.innerHTML = `${IC[type === 'err' || type === 'warn' ? 'alert' : type === 'info' ? 'info' : 'check']}<span>${esc(msg)}</span>`;
  c.appendChild(d);
  setTimeout(() => { d.classList.add('out'); setTimeout(() => d.remove(), 320); }, ms);
}

/* ---------- Modal ---------- */
const _hkModals = [];   /* كل النوافذ المنبثقة المفتوحة (ليقفلها زر الرجوع في الهاتف) */
function openModal(o){
  o = o || {};
  const back = document.createElement('div');
  back.className = 'modal-back';
  back.innerHTML = `<div class="modal ${o.size || ''}" role="dialog" aria-modal="true">
    <div class="modal-head"><h3>${o.icon ? (IC[o.icon] || '') : ''}<span>${esc(o.title || '')}</span></h3><button class="modal-x" title="إغلاق" type="button">${IC.x}</button></div>
    <div class="modal-body">${o.body || ''}</div>
    ${o.footer === false ? '' : `<div class="modal-foot">${o.footer || ''}</div>`}
  </div>`;
  let closed = false;
  const onKey = e => { if (e.key === 'Escape' && o.esc !== false) close(); };
  const close = () => {
    if (closed) return; closed = true;
    try{ const mi = _hkModals.indexOf(ref); if (mi >= 0) _hkModals.splice(mi, 1); }catch(e){}
    document.removeEventListener('keydown', onKey);
    back.style.transition = 'opacity .14s'; back.style.opacity = '0';
    setTimeout(() => back.remove(), 140);
    try{ if (o.onClose) o.onClose(); }catch(e){}
  };
  back.addEventListener('mousedown', e => { if (e.target === back && o.backdropClose !== false) close(); });
  back.querySelector('.modal-x').addEventListener('click', close);
  document.addEventListener('keydown', onKey);
  document.body.appendChild(back);
  const ref = { back, modal: back.querySelector('.modal'), body: back.querySelector('.modal-body'), foot: back.querySelector('.modal-foot'), close };
  try{ _hkModals.push(ref); }catch(e){}
  try{ if (o.onMount) o.onMount(ref); }catch(e){ console.error(e); }
  return ref;
}
/* إغلاق آخر نافذة منبثقة مفتوحة (يستخدمه زر الرجوع في الهاتف) */
function hkCloseTopModal(){
  try{
    for (let i = _hkModals.length - 1; i >= 0; i--){
      const m = _hkModals[i];
      if (!m || !m.back || !m.back.isConnected){ _hkModals.splice(i, 1); continue; }
      try{ m.close(); }catch(e){}
      return true;
    }
  }catch(e){}
  return false;
}
function confirmDialog(o){
  o = o || {};
  return new Promise(res => {
    let done = false;
    const finish = v => { if (!done){ done = true; res(v); } };
    const m = openModal({
      size: 'sm', title: o.title || 'تأكيد', icon: o.icon || 'alert',
      body: `<div class="cdialog"><div class="cd-ic ${o.danger ? 'r' : o.tone === 'gold' ? '' : 'g'}">${IC[o.icon || 'alert']}</div><h3>${esc(o.headline || o.title || 'تأكيد العملية')}</h3><p>${o.text || ''}</p></div>`,
      footer: `<button class="gbtn ghost sm" data-cf="no" type="button">إلغاء</button><button class="gbtn ${o.danger ? 'red' : 'green'} sm" data-cf="yes" type="button">${esc(o.okText || 'تأكيد')}</button>`,
      onClose: () => finish(false)
    });
    m.foot.querySelector('[data-cf=no]').onclick = () => { finish(false); m.close(); };
    m.foot.querySelector('[data-cf=yes]').onclick = () => { finish(true); m.close(); };
  });
}
function centerDialog(o){
  o = o || {};
  const btns = o.buttons || [];
  const m = openModal({
    size: o.size || 'sm', title: o.winTitle || o.title || 'تمت العملية', icon: o.icon || 'check',
    body: `<div class="cdialog"><div class="cd-ic ${o.tone === 'r' ? 'r' : o.tone === 'gold' ? '' : 'g'}">${IC[o.icon || 'check']}</div><h3>${esc(o.title || '')}</h3>${o.html || ''}${btns.length ? `<div class="cd-acts">${btns.map((b, i) => `<button class="gbtn ${b.cls || ''} sm" data-cb="${i}" type="button">${b.icon ? (IC[b.icon] || '') : ''}${esc(b.label)}</button>`).join('')}</div>` : ''}</div>`,
    footer: false, onClose: o.onClose
  });
  btns.forEach((b, i) => { const el = m.modal.querySelector(`[data-cb="${i}"]`); if (el) el.onclick = () => { if (b.keepOpen !== true) m.close(); try{ if (b.onClick) b.onClick(m); }catch(e){} }; });
  return m;
}

/* ---------- قارئ الباركود (كاميرا الهاتف + قارئ خارجي) ---------- */
let _scanStream = null;
async function openScanner(cb){
  const m = openModal({
    size: 'sm', title: 'مسح الباركود / السيريال', icon: 'scan',
    body: `<div style="text-align:center">
      <div style="position:relative;border-radius:16px;overflow:hidden;background:#000;min-height:120px;box-shadow:0 10px 24px rgba(0,0,0,.35)">
        <video id="scanVideo" playsinline muted style="width:100%;max-height:300px;display:block;object-fit:cover"></video>
        <div id="scanFrame" style="position:absolute;left:14%;right:14%;top:28%;bottom:28%;border:2.5px solid #f3d57a;border-radius:14px;box-shadow:0 0 0 999px rgba(0,0,0,.28)"></div>
      </div>
      <div id="scanMsg" style="font-weight:800;font-size:13px;margin:10px 0;color:#3a4350">جاري تشغيل الكاميرا…</div>
      <div class="fld" style="text-align:right"><label>أو أدخل الكود يدوياً (يدعم قارئ الباركود الخارجي)</label>
        <div class="inrow"><input id="scanManual" class="big" autocomplete="off" inputmode="text" placeholder="امسح أو اكتب الكود ثم Enter"><button class="gbtn green sm" id="scanManualOk" type="button">إدخال</button></div>
      </div>
    </div>`,
    footer: `<button class="gbtn ghost sm" id="scanClose" type="button">إغلاق</button>`,
    onClose: cleanupScanner
  });
  const video = m.modal.querySelector('#scanVideo');
  const msg = m.modal.querySelector('#scanMsg');
  const manual = m.modal.querySelector('#scanManual');
  let timer = null, detector = null, finished = false;
  const done = val => {
    val = String(val || '').trim(); if (!val || finished) return;
    finished = true; cleanupScanner(); m.close(); playSound('scan'); cb(val);
  };
  m.modal.querySelector('#scanManualOk').onclick = () => done(manual.value);
  manual.addEventListener('keydown', e => { if (e.key === 'Enter'){ e.preventDefault(); done(manual.value); } });
  m.modal.querySelector('#scanClose').onclick = () => m.close();
  setTimeout(() => { try{ manual.focus(); }catch(e){} }, 150);
  try{
    if (S().barcode && S().barcode.camera === false){ msg.innerHTML = 'مسح الكاميرا معطّل من الإعدادات — استخدم <b>قارئ الباركود الخارجي</b> (المسح بالكيبورد) أو اكتب الكود يدوياً'; return; }
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) throw new Error('no camera api');
    _scanStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' } }, audio: false });
    video.srcObject = _scanStream;
    await video.play().catch(() => {});
    if (!('BarcodeDetector' in window)){
      msg.innerHTML = 'الماسح الضوئي بالمتصفح غير مدعوم هنا — استخدم <b>قارئ باركود خارجي</b> (المسح بالكيبورد يعمل تلقائياً) أو اكتب الكود يدوياً.';
      return;
    }
    let formats = ['code_128','code_39','code_93','ean_13','ean_8','upc_a','upc_e','itf','codabar','qr_code'];
    try{
      const supp = await BarcodeDetector.getSupportedFormats();
      formats = formats.filter(f => supp.includes(f));
      if (!formats.length) formats = supp;
    }catch(e){}
    detector = new BarcodeDetector({ formats });
    msg.textContent = 'وجّه الكاميرا نحو الباركود أو السيريال…';
    timer = setInterval(async () => {
      if (finished || !detector || video.readyState < 2) return;
      try{
        const codes = await detector.detect(video);
        if (codes && codes.length && codes[0].rawValue){ done(codes[0].rawValue); }
      }catch(e){}
    }, 220);
  }catch(err){
    const name = err && err.name || '';
    if (name === 'NotAllowedError') msg.innerHTML = 'تم رفض إذن الكاميرا — فعّل إذن الكاميرا من إعدادات المتصفح أو استخدم قارئ الباركود الخارجي / الإدخال اليدوي.';
    else if (name === 'NotFoundError') msg.innerHTML = 'لا توجد كاميرا متاحة على هذا الجهاز — استخدم قارئ الباركود الخارجي أو الإدخال اليدوي.';
    else msg.innerHTML = 'تعذر تشغيل الكاميرا في هذه البيئة — استخدم قارئ الباركود الخارجي أو الإدخال اليدوي.';
    video.style.display = 'none';
    const fr = m.modal.querySelector('#scanFrame'); if (fr) fr.style.display = 'none';
    playSound('warn');
  }
  function cleanupScanner(){
    if (timer){ clearInterval(timer); timer = null; }
    try{ if (_scanStream){ _scanStream.getTracks().forEach(t => t.stop()); } }catch(e){}
    _scanStream = null;
  }
}
function bindScanButton(root, btnSel, inputSel, after){
  const btn = root.querySelector(btnSel); if (!btn) return;
  btn.addEventListener('click', () => {
    openScanner(val => {
      const inp = root.querySelector(inputSel); if (inp){ inp.value = val; inp.dispatchEvent(new Event('input', { bubbles: true })); inp.dispatchEvent(new Event('change', { bubbles: true })); inp.focus(); }
      if (after) after(val);
    });
  });
}

/* ---------- عناوين الصفحات ---------- */
function pageHead(key, actionsHTML, sub){
  const m = PAGE_META[key] || { title:key, icon:'home' };
  let backBtn = '';
  try{
    if (typeof _navStack !== 'undefined' && _navStack.length > 1)
      backBtn = `<button class="gbtn ghost sm hkback" type="button" data-hk-back="1" title="رجوع للشاشة السابقة" aria-label="رجوع">${IC.left}</button>`;
  }catch(e){}
  return `<div class="page-head">
    <div class="page-title">${backBtn}<div class="pt-ic">${IC[m.icon] || ''}</div><div><h1>${esc(m.title)}</h1><div class="pt-sub">${esc(sub || m.sub || '')}</div></div></div>
    <div class="page-actions">${actionsHTML || ''}</div>
  </div>`;
}
function lockHTML(title){
  return `<div class="panel"><div class="lock-screen"><div class="ls-ic">${IC.lock}</div><h2>لا تملك صلاحية الوصول</h2><p>شاشة «${esc(title || '')}» غير متاحة لحسابك الحالي — راجع المدير لتعديل الصلاحيات.</p></div></div>`;
}

/* ---------- شريط التنقل الثابت ---------- */
function buildNav(){
  const strip = document.getElementById('navStrip'); if (!strip) return;
  strip.innerHTML = NAV.map(([k, t, ic]) => `<button class="nav-item" data-nav="${k}" type="button" title="${esc(t)}"><span class="ni-ic">${IC[ic] || ''}</span><span class="ni-t">${esc(t)}</span></button>`).join('');
}
function markNav(name){
  $$('#navStrip .nav-item').forEach(b => b.classList.toggle('active', b.dataset.nav === name));
  $$('#navStrip .nav-item').forEach(b => { const meta = PAGE_META[b.dataset.nav] || {}; b.classList.toggle('locked', !!(meta.perm && !can(meta.perm, 'view'))); });
}
function refreshNavLocks(){ markNav(ui.section); }

/* ---------- FAB حفظ ---------- */
function setFab(handler, label){
  ui.saveHandler = handler || null;
  const fab = document.getElementById('fabSave'); if (!fab) return;
  if (handler){ fab.classList.remove('hidden'); fab.querySelector('.lbl').textContent = label || 'حفظ'; }
  else fab.classList.add('hidden');
}

/* ---------- التنقل ---------- */
function go(name, params){
  if (!VIEWS[name]) name = 'dashboard';
  const meta = PAGE_META[name] || {};
  ui.section = name; ui.params = params || {}; ui.sort = null; ui.tblRefresh = null;
  /* سجل التنقل: يتيح لزر الرجوع في الهاتف الرجوع للشاشة السابقة تلقائياً */
  try{
    if (!_navBack){
      if (!_navStack.length) _navStack.push(name);
      else if (_navStack[_navStack.length - 1] !== name){
        _navStack.push(name);
        if (_navStack.length > 60) _navStack.shift();
      }
    }
  }catch(e){}
  try{ localStorage.setItem('hk_last_nav', name); }catch(e){}
  setFab(null);
  markNav(meta.nav || name);
  try{ updateStockChip(); }catch(e){}
  const view = document.getElementById('view');
  if (meta.perm && !can(meta.perm, 'view') && !(curUser() && curUser().isAdmin)){
    view.innerHTML = lockHTML(meta.title); window.scrollTo(0, 0); return;
  }
  try{ view.innerHTML = ''; VIEWS[name](view, ui.params); }
  catch(e){
    console.error(e);
    view.innerHTML = `<div class="panel"><h3 class="sec">حدث خطأ في عرض الشاشة</h3><pre style="white-space:pre-wrap;font-size:12px;direction:ltr;text-align:left">${esc(e && (e.stack || e.message) || e)}</pre></div>`;
  }
  window.scrollTo(0, 0);
}
function refreshCurrent(){ if (ui.section && VIEWS[ui.section]) go(ui.section, { ...(ui.params || {}) }); }

/* ---------- جدول: ترتيب ---------- */
function thSort(key, label, cls){
  const s = ui.sort;
  const arr = s && s.key === key ? (s.dir === 1 ? ' ▲' : ' ▼') : '';
  return `<th class="sortable ${cls || ''}" data-sort="${esc(key)}">${label}<span class="arr">${arr}</span></th>`;
}
function sortedRows(rows){
  const s = ui.sort; if (!s || !s.key) return rows;
  const k = s.key, dir = s.dir || 1;
  return rows.slice().sort((a, b) => {
    let av = a[k], bv = b[k];
    if (av === undefined || av === null) av = ''; if (bv === undefined || bv === null) bv = '';
    const aNum = typeof av === 'number' ? av : (/^-?[\d.,]+$/.test(String(av).trim()) ? parseFloat(String(av).replace(/,/g, '')) : NaN);
    const bNum = typeof bv === 'number' ? bv : (/^-?[\d.,]+$/.test(String(bv).trim()) ? parseFloat(String(bv).replace(/,/g, '')) : NaN);
    if (!isNaN(aNum) && !isNaN(bNum)) return (aNum - bNum) * dir;
    return String(av).localeCompare(String(bv), 'ar') * dir;
  });
}
function initSortHandler(){
  document.addEventListener('click', e => {
    const th = e.target.closest && e.target.closest('th[data-sort]');
    if (!th) return;
    const key = th.dataset.sort;
    if (ui.sort && ui.sort.key === key) ui.sort.dir *= -1; else ui.sort = { key, dir: 1 };
    if (typeof ui.tblRefresh === 'function') { try{ ui.tblRefresh(); }catch(err){ console.error(err); } }
  });
}

/* ---------- الإشعارات + شريط الحالة ---------- */
function updateBell(){
  const cnt = state.audit.filter(a => !((a.readBy || {})[session.userId])).length;
  const el = document.getElementById('bellCount');
  if (el){
    el.textContent = cnt > 99 ? '99+' : String(cnt);
    el.classList.toggle('zero', cnt <= 0);
  }
  try{ updateStockChip(); }catch(e){}
}
/* شريحة تنبيه المخزون الفوري: تظهر أعلى الشاشة فور نفاد كمية إكسسوار أو وصولها لحد الطلب */
function updateStockChip(){
  const el = document.getElementById('stockChip'); if (!el) return;
  let out = 0, low = 0;
  try{
    const lim = num(S().stock.lowLimit);
    (state.items || []).forEach(i => {
      if (i.kind !== 'accessory' || i.status !== 'in_stock') return;
      const q = num(i.qty);
      if (q <= 0) out++; else if (q <= lim) low++;
    });
  }catch(e){}
  if (!out && !low){ el.classList.add('hidden'); el.classList.remove('out', 'warn'); return; }
  el.classList.remove('hidden');
  el.classList.toggle('out', out > 0);
  el.classList.toggle('warn', out === 0);
  el.textContent = out > 0
    ? `⚠ نفد المخزون: ${fmt0(out)} صنف` + (low ? ` — و${fmt0(low)} عند حد الطلب` : '')
    : `⚠ عند حد الطلب: ${fmt0(low)} صنف`;
  el.title = 'اضغط لعرض أصناف المخزون التي نفدت أو وصلت لحد الطلب';
}
function setLastOpChip(action, text, by){
  const ch = document.getElementById('lastOpChip'); if (!ch) return;
  ch.classList.remove('hidden');
  ch.innerHTML = `${IC.check}<span>تم تسجيل عملية: ${esc(action || '')}${by ? ' — ' + esc(by) : ''}</span>`;
  ch.title = text || '';
}
function actionLabel(a){
  return a === 'إضافة' ? 'أضاف' : a === 'تعديل' ? 'عدّل' : a === 'حذف' ? 'حذف' : a === 'بيع' ? 'بيع' : a === 'شراء' ? 'شراء' : a === 'مرتجع' ? 'مرتجع' : a || 'عملية';
}
function bellPanelHTML(){
  const uid = session.userId;
  const items = state.audit.slice(-120).reverse();
  if (!items.length) return `<div class="empty-state" style="padding:26px 10px">لا توجد إشعارات بعد</div>`;
  return items.map(a => {
    const wasRead = !!((a.readBy || {})[uid]);
    const readers = Object.keys(a.readBy || {}).filter(k => +k !== uid).map(k => { const u = state.users.find(x => x.id === +k); return u ? u.name : ('#' + k); });
    return `<div class="notif ${wasRead ? '' : 'unread'}" data-nid="${a.id}">
      <div class="n-ic">${IC[a.action === 'حذف' ? 'trash' : a.action === 'تعديل' ? 'edit' : a.action === 'إضافة' ? 'plus' : a.action === 'بيع' ? 'receipt' : a.action === 'شراء' ? 'receiptIn' : a.action === 'تسجيل دخول' || a.action === 'تسجيل خروج' ? 'power' : 'check']}</div>
      <div class="n-tx">
        <div class="n-title">${esc(a.text || a.action || '')}</div>
        <div class="n-meta">
          <span class="badge ${a.action === 'حذف' ? 'red' : a.action === 'إضافة' ? 'green' : a.action === 'تعديل' ? 'gold' : 'dark'}">${esc(a.action || 'عملية')}</span>
          <span>${esc(a.userName || '')}</span><span>•</span><span>${esc(arDate(a.ts, true))}</span>
        </div>
        <div class="n-meta">
          <span class="badge ${wasRead ? 'green' : 'gold'}">${wasRead ? 'تمت المشاهدة' : 'لم تتم المشاهدة'}</span>
          <span class="badge ${a.synced ? 'blue' : 'gray'}">${a.synced ? 'تمت المزامنة' : 'لم تتم المزامنة'}</span>
          ${readers.length ? `<span class="badge dark">شاهدها: ${esc(readers.slice(0, 3).join('، '))}${readers.length > 3 ? ' +' + (readers.length - 3) : ''}</span>` : ''}
        </div>
      </div>
    </div>`;
  }).join('');
}
function openBellPanel(){
  const old = document.getElementById('bellPanel'); if (old){ old.remove(); return; }
  const p = document.createElement('div');
  p.id = 'bellPanel'; p.className = 'pop';
  p.innerHTML = `<div class="pop-head"><span>${IC.bell} الإشعارات وسجل العمليات</span><small>${state.audit.filter(a => !((a.readBy || {})[session.userId])).length} غير مشاهدة</small></div><div class="pop-body" id="bellBody">${bellPanelHTML()}</div>`;
  document.body.appendChild(p);
  // تسجيل المشاهدة الفعلية: تُعلَّم الإشعارات المعروضة كمشاهدة لهذا المستخدم عند فتح اللوحة
  let changed = false;
  const uid = session.userId;
  state.audit.slice(-120).forEach(a => { if (!a.readBy) a.readBy = {}; if (!a.readBy[uid]){ a.readBy[uid] = nowTs(); changed = true; } });
  if (changed) persist();
  updateBell();
  setTimeout(() => {
    const off = e => { if (!p.contains(e.target) && e.target.id !== 'bellBtn' && !e.target.closest('#bellBtn')){ p.remove(); document.removeEventListener('mousedown', off); } };
    document.addEventListener('mousedown', off);
  }, 50);
}
function onRemoteChange(d){
  (async () => {
    try{
      const fresh = await Store.get('state');
      if (fresh && fresh.settings && (fresh.meta.rev || 0) >= (state.meta.rev || 0)) state = fresh;
    }catch(e){}
    const rb = document.getElementById('remoteBadge');
    if (rb){
      rb.classList.remove('hidden');
      rb.innerHTML = `${IC.bell}<span>تم تسجيل بيانات من أشخاص آخرين — ${esc(d.by || '')}${d.action ? ' (' + esc(d.action) + ')' : ''}</span>`;
      clearTimeout(onRemoteChange._t);
      onRemoteChange._t = setTimeout(() => rb.classList.add('hidden'), 10000);
    }
    toast('تم تسجيل بيانات من أشخاص آخرين: ' + (d.text || d.action || ''), 'info', 5000);
    updateBell(); refreshNavLocks();
    if (['dashboard','inventory','mobiles','accessories','saved','reports','treasury'].includes(ui.section)) { try{ refreshCurrent(); }catch(e){} }
  })();
}

/* ---------- الشاشات: الافتتاحية / التهيئة / الدخول ---------- */
function showScreen(id){
  ['splash','setup','login','app'].forEach(s => { const el = document.getElementById(s); if (el) el.classList.toggle('hidden', s !== id); });
  document.body.classList.toggle('app-bg', id === 'app');
}
function bootSplash(){
  showScreen('splash');
  const splash = document.getElementById('splash');
  let done = false;
  const goNext = () => {
    if (done) return; done = true;
    if (!state.meta.setupDone){ showSetup(); return; }
    /* الدخول مطلوب دائماً: اسم المستخدم + كلمة المرور — لا يوجد دخول/استئناف تلقائي بدون كلمة مرور */
    showLogin();
  };
  splash.addEventListener('click', goNext);
  setTimeout(goNext, 3800);
}
/* ---------- استئناف الجلسة عند إعادة فتح البرنامج/تحديث الصفحة ---------- */
function resumeCandidate(){
  try{
    /* أُلغي الاستئناف التلقائي: لا يُستأنف أي حساب بدون كتابة كلمة المرور (resumeCandidate لا تُستخدم الآن) */
    return null;
    const sec = S().security || {};
    if (sec.remember === false) return null;
    const sid = state.meta.session;
    if (sid === null || sid === undefined || sid === '') return null;
    const u = state.users.find(x => String(x.id) === String(sid));
    if (!u || u.active === false) return null;
    return u;
  }catch(e){ return null; }
}
function resumeSession(u){
  session.userId = u.id;
  showScreen('app');
  initAppShell();
  initHistoryGuard();
  let target = 'dashboard';
  try{
    const last = localStorage.getItem('hk_last_nav');
    if (last && VIEWS[last] && last !== 'login') target = last;
  }catch(e){}
  go(target);
  toast(`أهلاً ${u.name} — تم استئناف الجلسة السابقة`, 'ok');
}
/* ---------- زر الرجوع في الهاتف: يتنقل تلقائياً بين شاشات البرنامج ----------
   1) لو فيه نافذة منبثقة مفتوحة → الرجوع يقفلها.
   2) غير ذلك → يرجع للشاشة السابقة (سجل تنقل داخلي).
   3) في الشاشة الرئيسية → لا يُغلق البرنامج (حارس ضد الخروج بالخطأ). */
let _hkHistGuard = false, _navStack = [], _navBack = false, _backExitAt = 0;
function hkNavBack(){
  try{
    if (_navStack.length > 1){
      _navStack.pop();
      const prev = _navStack[_navStack.length - 1];
      _navBack = true;
      try{ go(prev); } finally { _navBack = false; }
      return true;
    }
  }catch(e){ _navBack = false; }
  return false;
}
/* تأكيد الخروج من التطبيق: نافذة تأكيد (خروج / إلغاء) قبل الإغلاق الفعلي */
let _exitAskOpen = false;
function hkAskExit(){
  try{
    if (_exitAskOpen) return;
    _exitAskOpen = true;
    try{ history.pushState({ hk: 1 }, ''); }catch(e){}
    confirmDialog({
      title: 'تأكيد الخروج من البرنامج', icon: 'logout', danger: true,
      headline: 'هل تريد الخروج من البرنامج؟',
      text: 'سيتم حفظ أي تغييرات تلقائياً قبل الخروج — وستجد بياناتك كما هي عند إعادة فتح البرنامج.',
      okText: 'خروج'
    }).then(ok => { _exitAskOpen = false; if (ok) hkExitApp(); });
  }catch(e){ _exitAskOpen = false; }
}
/* الخروج الفعلي من التطبيق (خيار: الضبط ← الأمان ← زر الرجوع في الهاتف) */
function hkExitApp(){
  try{ if (typeof hkFlushSave === 'function') hkFlushSave(); }catch(e){}   /* حفظ أي تغيير معلّق قبل الخروج */
  try{ if (navigator.app && navigator.app.exitApp){ navigator.app.exitApp(); return; } }catch(e){}
  try{ window.close(); }catch(e){}
  setTimeout(() => {
    try{
      /* لو المتصفح لم يسمح بإغلاق التبويب (تابع عادي): نخرج من الصفحة للخلف */
      if (history.length > 1){ try{ history.go(-(history.length)); }catch(e){} }
      setTimeout(() => { try{ if (!document.hidden) location.replace('about:blank'); }catch(e){} }, 220);
    }catch(e){}
  }, 120);
}
function initHistoryGuard(){
  if (_hkHistGuard) return; _hkHistGuard = true;
  try{ history.pushState({ hk: 1 }, ''); }catch(e){}
  try{
    window.addEventListener('popstate', () => {
      if (!session.userId) return;
      try{
        if (typeof hkCloseTopModal === 'function' && hkCloseTopModal()){
          try{ history.pushState({ hk: 1 }, ''); }catch(e){}
          return;
        }
      }catch(e){}
      let moved = false;
      try{ moved = hkNavBack(); }catch(e){}
      if (moved){ try{ history.pushState({ hk: 1 }, ''); }catch(e){} return; }
      /* في الشاشة الرئيسية: خيار الخروج من التطبيق (الضبط ← الأمان) */
      try{
        const mode = ((S().security || {}).backExit) || 'double';
        if (mode === 'direct'){ hkExitApp(); return; }                  /* خروج مباشر بدون تأكيد (اختياري) */
        if (mode === 'exit'){ hkAskExit(); return; }                    /* ضغطة رجوع → نافذة تأكيد الخروج */
        if (mode === 'double'){
          const now = Date.now();
          if (now - _backExitAt < 2600){ _backExitAt = 0; hkAskExit(); return; }   /* الضغطة الثانية → نافذة التأكيد */
          _backExitAt = now;
          try{ toast('اضغط رجوع مرة أخرى للخروج من التطبيق', 'info', 2200); }catch(e){}
        }
      }catch(e){}
      try{ history.pushState({ hk: 1 }, ''); }catch(e){}
    });
  }catch(e){}
}
/* ---------- منع «اسحب للتحديث» (Pull-to-Refresh) أثناء التمرير على الموبايل ---------- */
let _hkT0 = null, _hkScrollGuard = false;
function hkInsideScrollable(el){
  let n = el;
  for (let i = 0; i < 8 && n && n.nodeType === 1; i++, n = n.parentElement){
    try{
      if (n.scrollHeight - n.clientHeight > 4){
        const oy = getComputedStyle(n).overflowY;
        if (oy === 'auto' || oy === 'scroll') return true;
      }
    }catch(e){}
  }
  return false;
}
function initScrollGuards(){
  if (_hkScrollGuard) return; _hkScrollGuard = true;
  try{
    document.addEventListener('touchstart', e => {
      if (e.touches.length !== 1){ _hkT0 = null; return; }
      _hkT0 = { x: e.touches[0].clientX, y: e.touches[0].clientY };
    }, { passive: true });
    document.addEventListener('touchmove', e => {
      if (!_hkT0 || e.touches.length !== 1) return;
      const t = e.touches[0], dy = t.clientY - _hkT0.y, dx = t.clientX - _hkT0.x;
      if (dy <= 6 || Math.abs(dy) <= Math.abs(dx)) return;                /* ليس سحباً لأسفل */
      const se = document.scrollingElement || document.documentElement;
      if (((se && se.scrollTop) || window.pageYOffset || 0) > 1) return;   /* الصفحة ليست في أعلى نقطة */
      if (hkInsideScrollable(e.target)) return;                            /* داخل عنصر قابل للتمرير */
      if (e.cancelable) e.preventDefault();                                /* امنع إعادة تحميل الصفحة */
    }, { passive: false });
  }catch(e){}
}
function showSetup(){
  showScreen('setup');
  const err = document.getElementById('setupErr');
  const btn = document.getElementById('setupBtn'), pw = document.getElementById('setupPw'), pw2 = document.getElementById('setupPw2'), nm = document.getElementById('setupName');
  const eye = document.getElementById('setupEye');
  eye.onclick = () => { const t = pw.type === 'password' ? 'text' : 'password'; pw.type = t; pw2.type = t; eye.innerHTML = t === 'password' ? IC.eye : IC.eyeOff; };
  btn.onclick = () => {
    const fail = m => { err.textContent = m; err.classList.remove('hidden'); playSound('error'); };
    if (nm.value.trim().length < 2) return fail('أدخل اسم المدير');
    if ((pw.value || '').length < 6) return fail('كلمة المرور يجب ألا تقل عن 6 أحرف');
    if (pw.value !== pw2.value) return fail('كلمتا المرور غير متطابقتين');
    const salt = randSalt();
    const u = {
      id: nid('user'), empNo: '1', name: nm.value.trim(), username: 'emadhamdy', salt, hash: hashPw(pw.value, salt),
      isAdmin: true, level: 'مدير النظام', job: 'الإدارة', phone: S().phone, address: '', nationalId: '', hireDate: today(),
      salary: 0, active: true, shiftStart: '10:00', shiftEnd: '23:59', perms: allPerms(), createdAt: nowTs()
    };
    state.users.push(u);
    state.meta.setupDone = true;
    persist(true);
    err.classList.add('hidden');
    showLogin('تم إنشاء حساب المدير بنجاح — سجّل الدخول الآن');
  };
  setTimeout(() => { try{ nm.focus(); }catch(e){} }, 100);
}
function fillLoginUsers(selectedId){
  const sel = document.getElementById('loginUser'); if (!sel) return;
  const admins = state.users.filter(u => u.isAdmin);
  const emps = state.users.filter(u => !u.isAdmin);
  const opt = u => `<option value="${u.id}" ${u.active === false ? 'disabled' : ''}>${esc(u.name)}${u.isAdmin ? ' — المدير' : ''}${u.username ? ' (' + esc(u.username) + ')' : ''}${u.active === false ? ' (موقوف)' : ''}</option>`;
  let html = '';
  if (admins.length) html += `<optgroup label="المدير">${admins.map(opt).join('')}</optgroup>`;
  if (emps.length) html += `<optgroup label="الموظفون المسجلون">${emps.map(opt).join('')}</optgroup>`;
  if (!html) html = `<option value="">لا يوجد مستخدمون — يجب تهيئة المدير</option>`;
  sel.innerHTML = html;
  if (selectedId) sel.value = String(selectedId);
  else { const firstActive = state.users.find(u => u.isAdmin && u.active !== false) || state.users.find(u => u.active !== false); if (firstActive) sel.value = String(firstActive.id); }
}
function showLogin(okMsg){
  showScreen('login');
  fillLoginUsers();
  document.getElementById('tickerTrack').textContent = S().ticker || '';
  document.getElementById('loginFoot').textContent = 'سنترال الحكيم — ' + (S().address1 || '') + ' — ' + (S().phone || '');
  const err = document.getElementById('loginErr'), ok = document.getElementById('loginOk'), pw = document.getElementById('loginPw'), eye = document.getElementById('loginEye');
  err.classList.add('hidden'); ok.classList.add('hidden');
  if (okMsg){ ok.textContent = okMsg; ok.classList.remove('hidden'); }
  pw.value = ''; pw.type = 'password'; eye.innerHTML = IC.eye;
  eye.onclick = () => { const t = pw.type === 'password' ? 'text' : 'password'; pw.type = t; eye.innerHTML = t === 'password' ? IC.eye : IC.eyeOff; };
  const errBox = document.getElementById('loginErr');
  if (!state.meta.setupDone){
    ok.textContent = 'أول تشغيل: يجب تهيئة حساب المدير أولاً';
    ok.classList.remove('hidden');
    const foot = document.getElementById('loginFoot');
    foot.innerHTML = `<button class="gbtn gold sm" id="toSetupBtn" type="button">${IC.key} تهيئة حساب المدير</button>`;
    document.getElementById('toSetupBtn').onclick = () => showSetup();
  }
  const btn = document.getElementById('loginBtn'), sel = document.getElementById('loginUser');
  btn.onclick = doLogin;
  pw.onkeydown = e => { if (e.key === 'Enter') doLogin(); };
  setTimeout(() => { try{ pw.focus(); }catch(e){} }, 150);
  function doLogin(){
    err.classList.add('hidden');
    const u = state.users.find(x => String(x.id) === String(sel.value));
    if (!u){ err.textContent = 'اختر المستخدم أولاً'; err.classList.remove('hidden'); return; }
    if (u.active === false){ err.textContent = 'هذا الحساب موقوف — راجع المدير'; err.classList.remove('hidden'); playSound('error'); return; }
    const h = hashPw(pw.value || '', u.salt || '');
    if (h !== u.hash){
      err.textContent = 'كلمة المرور غير صحيحة';
      err.classList.remove('hidden'); playSound('error');
      try{ logOp('محاولة دخول غير مصرح بها', 'الدخول', `محاولة دخول فاشلة للمستخدم ${u.username}`, '', '', { localOnly: true, silent: true }); }catch(e){}
      return;
    }
    startSession(u);
  }
}
function startSession(u){
  session.userId = u.id;
  state.meta.session = u.id;
  try{ _navStack = []; _navBack = false; }catch(e){}
  try{ initHistoryGuard(); }catch(e){}
  // تسجيل الحضور تلقائياً
  try{
    const d = today();
    let att = state.attendance.find(a => a.userId === u.id && a.date === d && !a.outTs);
    if (!att){
      att = { id: nid('attendance'), userId: u.id, name: u.name, date: d, inTs: nowTs(), outTs: null, lateMin: calcLate(u), overtimeMin: 0 };
      state.attendance.push(att);
    }
  }catch(e){ console.error(e); }
  logOp('تسجيل دخول', 'الحضور', `تسجيل دخول: ${u.name} (${u.username}) — ${arDate(nowTs(), true)}`, '', '', { localOnly: true });
  persist();
  showScreen('app');
  initAppShell();
  go('dashboard');
  playSound('login');
  toast(`أهلاً ${u.name} — تم تسجيل الدخول`, 'ok');
  try{
    // رسالة فتح البرنامج تلقائياً للجهة/المجموعة المحددة
    if (S().msg.auto && String(S().msg.autoNumbers || '').trim()){
      const tpl = (S().msg.templates && S().msg.templates.open) || DEF_TEMPLATES.open;
      autoRecipients().forEach(r => queueMessage({ toName: r.name, phone: r.phone, channel: 'wa', op: 'open', text: tpl, auto: true }));
    }
  }catch(e){}
}
function calcLate(u){
  if (!u.shiftStart) return 0;
  const [h, m] = String(u.shiftStart).split(':').map(Number);
  if (isNaN(h)) return 0;
  const now = new Date();
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate(), h, m || 0);
  return Math.max(0, Math.round((now - start) / 60000));
}
function calcOvertime(u){
  if (!u.shiftEnd) return 0;
  const [h, m] = String(u.shiftEnd).split(':').map(Number);
  if (isNaN(h)) return 0;
  const now = new Date();
  let end = new Date(now.getFullYear(), now.getMonth(), now.getDate(), h, m || 0);
  return Math.max(0, Math.round((now - end) / 60000));
}
async function logout(){
  const u = curUser();
  const ok = await confirmDialog({ title:'تسجيل الخروج', headline:'هل تريد تسجيل الخروج؟', text:'سيتم تسجيل وقت الخروج تلقائياً وإرسال رسالة إغلاق العمل للجهة المحددة.', okText:'خروج', icon:'logout', danger:true });
  if (!ok) return;
  try{
    const att = state.attendance.find(a => a.userId === u.id && !a.outTs);
    if (att){ att.outTs = nowTs(); att.overtimeMin = calcOvertime(u); }
  }catch(e){}
  logOp('تسجيل خروج', 'الحضور', `تسجيل خروج: ${u.name} — ${arDate(nowTs(), true)}`, '', '', { localOnly: true });
  try{
    if (S().msg.auto && String(S().msg.autoNumbers || '').trim()){
      const tpl = (S().msg.templates && S().msg.templates.close) || DEF_TEMPLATES.close;
      autoRecipients().forEach(r => queueMessage({ toName: r.name, phone: r.phone, channel: 'wa', op: 'close', text: tpl, auto: true }));
    }
  }catch(e){}
  session.userId = null; state.meta.session = null;
  try{ _navStack = []; _navBack = false; }catch(e){}
  persist(true);
  playSound('logout');
  showLogin('تم تسجيل الخروج بنجاح');
}

/* ---------- بناء هيكل التطبيق ---------- */
function initAppShell(){
  const u = curUser();
  document.getElementById('tbUser').textContent = u ? `${u.name} — ${u.level || (u.isAdmin ? 'مدير النظام' : 'موظف')}` : '';
  document.getElementById('topShopName').textContent = S().shopName || 'سنترال الحكيم';
  document.getElementById('topShopSub').textContent = S().mgmt || '';
  buildNav(); markNav(ui.section); updateBell(); initNet();
  const rb = document.getElementById('remoteBadge'); if (rb) rb.classList.add('hidden');
}
function initUIEvents(){
  injectLogos();
  buildNav();
  document.getElementById('brandBtn').addEventListener('click', () => go('dashboard'));
  document.getElementById('navStrip').addEventListener('click', e => { const b = e.target.closest('[data-nav]'); if (b) go(b.dataset.nav); });
  document.getElementById('bellBtn').addEventListener('click', e => { e.stopPropagation(); openBellPanel(); });
  const sc = document.getElementById('stockChip');
  if (sc) sc.addEventListener('click', () => { ui.filters.inv = Object.assign({}, ui.filters.inv || {}, { lowOnly: true, kind: 'accessory', status: 'in_stock' }); go('inventory'); });
  document.getElementById('logoutBtn').addEventListener('click', logout);
  document.getElementById('fabSave').addEventListener('click', () => { if (typeof ui.saveHandler === 'function') ui.saveHandler(); });
  initSortHandler();
  initScrollGuards();
  document.addEventListener('click', e => {
    const hb = e.target.closest && e.target.closest('[data-hk-back]');
    if (hb){ try{ hkNavBack(); }catch(err){} return; }
    const chk = e.target.closest && e.target.closest('label.chk');
    if (chk) setTimeout(() => { const inp = chk.querySelector('input'); chk.classList.toggle('on', !!(inp && inp.checked)); }, 0);
  });
}
