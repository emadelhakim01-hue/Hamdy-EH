/* ================= الضبط (الإعدادات الشاملة) ================= */
const THEMES = {
  gold:   { name: 'ذهبي (الافتراضي)', c: ['#c9a227', '#f3d57a', '#7c5d0d'] },
  blue:   { name: 'أزرق ملكي', c: ['#2f6fd6', '#9cc2ff', '#173f85'] },
  green:  { name: 'أخضر زمردي', c: ['#128a4c', '#6be3a3', '#07542f'] },
  purple: { name: 'بنفسجي', c: ['#7b3fe4', '#cdb0ff', '#3f1c85'] },
  orange: { name: 'برتقالي', c: ['#e07818', '#ffc37a', '#7a3d05'] }
};
function applyTheme(){
  const t = THEMES[S().theme] || THEMES.gold;
  let el = document.getElementById('hkThemeVars');
  if (!el){ el = document.createElement('style'); el.id = 'hkThemeVars'; document.head.appendChild(el); }
  el.textContent = `:root{--gold:${t.c[0]};--gold2:${t.c[1]};--gold-d:${t.c[2]}}`;
}
function normalizeLoaded(st){
  const def = defaultState();
  const merged = Object.assign({}, def);
  merged.settings = deepMerge(def.settings, st.settings || {});
  merged.meta = Object.assign({}, def.meta, st.meta || {});
  merged.meta.counters = Object.assign({}, def.meta.counters, (st.meta && st.meta.counters) || {});
  merged.models = Object.assign({}, def.models, st.models || {});
  ['users','customers','suppliers','items','invoices','returns','expenses','treasury','maintenance','messages','audit','attendance','payments','payrolls','stocktakes','closes','outbox'].forEach(k => { merged[k] = Array.isArray(st[k]) ? st[k] : []; });
  merged.suggestions = (st.suggestions && typeof st.suggestions === 'object' && !Array.isArray(st.suggestions)) ? st.suggestions : {};
  try{ if (typeof hkFixDupInvoiceIds === 'function') hkFixDupInvoiceIds(merged); }catch(e){}
  return merged;
}
function sampleReceiptPreview(){
  const st = S();
  const no = (st.invoice.salePrefix || '') + (st.invoice.saleNext || 101);
  previewReceipt(buildReceiptHTML({
    typeLabel: 'بيع', no, payLabel: 'نقدي', ts: nowTs(),
    items: [{ name: 'موبايل أوبو A15 — 128 جيجا', price: 5200, qty: 1, serial: 'ABC123456789' }, { name: 'شاشة حماية زجاج', price: 50, qty: 2, serial: '' }],
    subtotal: 5300, discount: 100, tax: 0, total: 5200, paid: 5200, due: 0, words: tafqeet(5200)
  }), 'معاينة الإيصال — ' + (st.print.width === 58 ? '58 مم' : '80 مم'));
}
VIEWS.settings = function(root){
  const F = ui.filters.settings = Object.assign({ tab:'shop' }, ui.filters.settings || {});
  root.innerHTML = pageHead('settings') + `<div id="stTabs" class="tabs">
      <button class="tab" data-t="shop" type="button">${IC.home} بيانات المحل والشعار</button>
      <button class="tab" data-t="receipt" type="button">${IC.receipt} الإيصال والطباعة</button>
      <button class="tab" data-t="invoices" type="button">${IC.receiptIn} الفواتير والترقيم والضريبة</button>
      <button class="tab" data-t="stock" type="button">${IC.safe} الخزنة والمخزون والسنة المالية</button>
      <button class="tab" data-t="sync" type="button">${IC.db} النسخ الاحتياطي والمزامنة</button>
      <button class="tab" data-t="look" type="button">${IC.star} المظهر والأصوات</button>
      <button class="tab" data-t="security" type="button">${IC.key} الأمان وكلمة المرور</button>
      <button class="tab" data-t="danger" type="button">${IC.alert} حذف البيانات</button>
    </div>
    <div id="stBody"></div>`;
  const $r = root, body = $r.querySelector('#stBody');
  setFab(null);
  function syncTabs(){ $r.querySelectorAll('#stTabs .tab').forEach(t => t.classList.toggle('active', t.dataset.t === F.tab)); }
  $r.querySelectorAll('#stTabs .tab').forEach(t => t.addEventListener('click', () => { F.tab = t.dataset.t; syncTabs(); render(); }));
  function render(){
    syncTabs();
    if (!can('settings', 'view') && !isAdmin()){ body.innerHTML = `<div class="panel"><div class="empty-state"><div class="es-ic">${IC.lock}</div>ليس لديك صلاحية الوصول إلى الضبط</div></div>`; return; }
    if (F.tab === 'shop') renderShop(); else if (F.tab === 'receipt') renderReceipt(); else if (F.tab === 'invoices') renderInvoices(); else if (F.tab === 'stock') renderStock(); else if (F.tab === 'sync') renderSync(); else if (F.tab === 'look') renderLook(); else if (F.tab === 'security') renderSecurity(); else renderDanger();
  }
  function saveSettings(logText, logNew){ persist(); logOp('تعديل', 'الضبط', logText, '', logNew || ''); playSound('save'); toast('تم حفظ الإعدادات', 'ok'); injectLogos(); }

  /* ----- بيانات المحل ----- */
  function renderShop(){
    const st = S();
    body.innerHTML = `<div class="panel gold-line">
      <h3 class="sec">${IC.home} بيانات المحل <span class="sub">تظهر في الإيصالات وشاشة الدخول والبرنامج</span></h3>
      <div class="fgrid">
        <div class="fld c6"><label>اسم المحل</label><input id="stShopName" value="${esc(st.shopName)}"></div>
        <div class="fld c6"><label>الإدارة</label><input id="stMgmt" value="${esc(st.mgmt)}"></div>
        <div class="fld c6"><label>وصف المحل (تحت الاسم في الإيصال)</label><input id="stShopSub" value="${esc(st.shopSub)}"></div>
        <div class="fld c3"><label>رقم الهاتف / واتساب</label><input id="stPhone" value="${esc(st.phone)}" inputmode="tel"></div>
        <div class="fld c3"><label>العنوان — سطر 1</label><input id="stAddr1" value="${esc(st.address1)}"></div>
        <div class="fld c6"><label>العنوان — سطر 2</label><input id="stAddr2" value="${esc(st.address2)}"></div>
        <div class="fld c12"><label>الشريط المتحرك أسفل شاشة الدخول (قابل للتعديل)</label><textarea id="stTicker" style="min-height:70px">${esc(st.ticker || '')}</textarea><span class="hint">ينتهي دائماً برقم التواصل 01044760908 ثم عبارة «كل ما هو جديد في عالم الموبايل ومتنساش تسأل على العروض» — يمكنك إعادة كتابته بالكامل.</span></div>
        <div class="fld c12"><label>شعار المحل (يظهر في شاشة البداية والدخول والإيصالات)</label>
          <div class="row-flex">
            <img id="stLogoImg" src="${esc(st.logo || '')}" alt="" style="width:86px;height:86px;object-fit:contain;border-radius:18px;border:2px solid #e6d9a8;background:#fffdf5;padding:6px;${st.logo ? '' : 'display:none'}">
            <label class="gbtn gold sm" style="cursor:pointer">${IC.upload} رفع شعار (صورة)<input type="file" id="stLogoFile" accept="image/*" style="display:none"></label>
            <button class="gbtn ghost sm" id="stLogoDel" type="button" ${st.logo ? '' : 'disabled'}>${IC.trash} إزالة الشعار</button>
            <span class="hint" style="margin:0">PNG أو JPG — يُفضل مربع الشكل — يتحول تلقائياً لدقة مناسبة</span>
          </div>
        </div>
      </div>
      <div class="form-actions" style="justify-content:flex-start"><button class="gbtn green lg" id="stShopSave" type="button">${IC.save} حفظ بيانات المحل</button></div>
      <div class="rep-note">اسم المحل والإدارة والهاتف تظهر تلقائياً في: شاشة البداية — شاشة الدخول — رأس الإيصالات الحرارية — الشريط العلوي — التقارير المطبوعة.</div>
    </div>`;
    body.querySelector('#stLogoFile').addEventListener('change', e => {
      const f = e.target.files && e.target.files[0]; if (!f) return;
      if (f.size > 900 * 1024) return toast('حجم الصورة كبير — اختر صورة أقل من 900 كيلوبايت', 'err');
      const fr = new FileReader();
      fr.onload = () => {
        S().logo = String(fr.result || ''); persist();
        const img = body.querySelector('#stLogoImg'); img.src = S().logo; img.style.display = '';
        body.querySelector('#stLogoDel').disabled = false;
        logOp('تعديل', 'الضبط', 'تغيير شعار المحل', '', { logo: 'صورة جديدة' });
        toast('تم رفع الشعار — يُعرض الآن في كل الشاشات', 'ok'); injectLogos();
      };
      fr.readAsDataURL(f);
    });
    body.querySelector('#stLogoDel').addEventListener('click', () => {
      S().logo = ''; persist(); injectLogos();
      body.querySelector('#stLogoImg').style.display = 'none'; body.querySelector('#stLogoDel').disabled = true;
      logOp('تعديل', 'الضبط', 'إزالة شعار المحل');
      toast('تم إزالة الشعار', 'info');
    });
    body.querySelector('#stShopSave').addEventListener('click', () => {
      if (!requirePerm('settings', 'edit', 'التعديل')) return;
      const st2 = S(); const old = { shopName: st2.shopName, mgmt: st2.mgmt, shopSub: st2.shopSub, phone: st2.phone, address1: st2.address1, address2: st2.address2, ticker: st2.ticker };
      st2.shopName = body.querySelector('#stShopName').value.trim() || 'سنترال الحكيم';
      st2.mgmt = body.querySelector('#stMgmt').value.trim(); st2.shopSub = body.querySelector('#stShopSub').value.trim();
      st2.phone = body.querySelector('#stPhone').value.trim(); st2.address1 = body.querySelector('#stAddr1').value.trim(); st2.address2 = body.querySelector('#stAddr2').value.trim();
      st2.ticker = body.querySelector('#stTicker').value.trim();
      saveSettings('تعديل بيانات المحل', { before: old, after: { shopName: st2.shopName, phone: st2.phone } });
      try{ const t = document.getElementById('tickerTrack'); if (t) t.textContent = st2.ticker; const lf = document.getElementById('loginFoot'); if (lf) lf.textContent = st2.ticker; }catch(e){}
    });
  }

  /* ----- الإيصال والطباعة ----- */
  function renderReceipt(){
    const st = S(), r = st.receipt || {};
    body.innerHTML = `<div class="split-2">
      <div class="panel gold-line">
        <h3 class="sec">${IC.receipt} أسطر الإيصال القابلة للتعديل <span class="sub">اترك أي خانة فارغة ليُستخدم النص الافتراضي من بيانات المحل</span></h3>
        <div class="fgrid">
          <div class="fld c6"><label>اسم المحل في رأس الإيصال</label><input id="rcShop" value="${esc(r.tShop || '')}" placeholder="${esc(st.shopName)}"></div>
          <div class="fld c6"><label>الوصف تحت الاسم</label><input id="rcSub" value="${esc(r.tSub || '')}" placeholder="${esc(st.shopSub)}"></div>
          <div class="fld c6"><label>سطر الإدارة</label><input id="rcMgmt" value="${esc(r.tMgmt || '')}" placeholder="${esc(st.mgmt)}"></div>
          <div class="fld c6"><label>رقم التواصل في نهاية الإيصال</label><input id="rcPhone" value="${esc(r.tPhone || '')}" placeholder="${esc(st.phone)}"></div>
          <div class="fld c12"><label>ملاحظة أسفل الإيصال (سياسة المرتجع)</label><textarea id="rcNote" style="min-height:70px" placeholder="${esc(r.note || '')}">${esc(r.tNote || '')}</textarea></div>
          <div class="fld c12"><label>سطر إضافي (اختياري)</label><input id="rcExtra" value="${esc(r.extra || '')}" placeholder="مثال: عروض خاصة على الإكسسوارات"></div>
          <div class="fld c12"><label>عناصر تظهر في الإيصال</label>
            <div class="chk-grid">
              <label class="chk ${r.showLogo !== false ? 'on' : ''}"><input type="checkbox" id="rcShowLogo" ${r.showLogo !== false ? 'checked' : ''}>شعار المحل</label>
              <label class="chk ${r.showAddr !== false ? 'on' : ''}"><input type="checkbox" id="rcShowAddr" ${r.showAddr !== false ? 'checked' : ''}>عنوان المحل</label>
              <label class="chk ${r.showNote !== false ? 'on' : ''}"><input type="checkbox" id="rcShowNote" ${r.showNote !== false ? 'checked' : ''}>ملاحظة أسفل الإيصال</label>
            </div>
          </div>
        </div>
        <div class="form-actions" style="justify-content:flex-start">
          <button class="gbtn green lg" id="rcSave" type="button">${IC.save} حفظ إعدادات الإيصال</button>
          <button class="gbtn gold sm" id="rcPreview" type="button">${IC.eye} معاينة الإيصال</button>
          <button class="gbtn ghost sm" id="rcReset" type="button">${IC.refresh} استعادة الأسطر الافتراضية</button>
        </div>
      </div>
      <div class="panel gold-line">
        <h3 class="sec">${IC.printer} مقاس الطباعة الحرارية</h3>
        <div class="fld mb14"><label>عرض ورق الطابعة</label>
          <div class="radio-row">
            <label class="radio-pill"><input type="radio" name="rcWidth" value="80" ${st.print.width !== 58 ? 'checked' : ''}>80 مم — إيصال كامل</label>
            <label class="radio-pill"><input type="radio" name="rcWidth" value="58" ${st.print.width === 58 ? 'checked' : ''}>58 مم — إيصال مدمج</label>
          </div>
        </div>
        <div class="fld mb14"><label>حجم الخط (نقطة)</label><input id="rcFontSize" type="number" min="10" max="18" step="0.5" value="${esc(st.print.fontSize || 13)}"></div>
        <div class="rep-note">اختيار 58 مم أو 80 مم يُطبق على كل الإيصالات: فاتورة البيع — فاتورة الشراء — المرتجعات — إيصالات الصيانة. المعاينة تُظهر الإيصال بالمقاس المختار قبل الطباعة.</div>
        <div class="rep-note">الإيصال المطبوع لا يحتوي على أي أزرار أو قوائم — كل أزرار التحكم (معاينة / طباعة / إغلاق) تظهر خارج الإيصال فقط.</div>
      </div>
    </div>`;
    body.querySelectorAll('.chk input').forEach(c => c.addEventListener('change', () => { const lab = c.closest('label.chk'); if (lab) lab.classList.toggle('on', c.checked); }));
    body.querySelector('#rcSave').addEventListener('click', () => {
      if (!requirePerm('settings', 'edit', 'التعديل')) return;
      const r2 = S().receipt;
      const v = id => body.querySelector(id).value.trim();
      r2.tShop = v('#rcShop'); r2.tSub = v('#rcSub'); r2.tMgmt = v('#rcMgmt'); r2.tPhone = v('#rcPhone'); r2.tNote = v('#rcNote'); r2.extra = v('#rcExtra');
      r2.showLogo = body.querySelector('#rcShowLogo').checked; r2.showAddr = body.querySelector('#rcShowAddr').checked; r2.showNote = body.querySelector('#rcShowNote').checked;
      S().print.width = +((body.querySelector('input[name=rcWidth]:checked') || {}).value || 80);
      S().print.fontSize = Math.max(10, Math.min(18, num(body.querySelector('#rcFontSize').value) || 13));
      saveSettings('تعديل إعدادات الإيصال والطباعة', { width: S().print.width, fontSize: S().print.fontSize });
    });
    body.querySelector('#rcPreview').addEventListener('click', sampleReceiptPreview);
    body.querySelector('#rcReset').addEventListener('click', () => {
      const r2 = S().receipt; r2.tShop = ''; r2.tSub = ''; r2.tMgmt = ''; r2.tPhone = ''; r2.tNote = ''; r2.extra = '';
      persist(); logOp('تعديل', 'الضبط', 'استعادة الأسطر الافتراضية للإيصال'); toast('تمت استعادة الأسطر الافتراضية', 'ok'); renderReceipt();
    });
  }

  /* ----- الفواتير والترقيم ----- */
  function renderInvoices(){
    const st = S(), inv = st.invoice;
    body.innerHTML = `<div class="split-2">
      <div class="panel gold-line">
        <h3 class="sec">${IC.receiptIn} ترقيم الفواتير</h3>
        <div class="fgrid">
          <div class="fld c4"><label>بداية ترقيم فواتير البيع</label><input id="ivSaleStart" type="number" min="1" value="${esc(inv.saleStart || 101)}"></div>
          <div class="fld c4"><label>رقم فاتورة البيع التالية (تلقائي)</label><input id="ivSaleNext" type="number" min="1" value="${esc(inv.saleNext || 101)}"></div>
          <div class="fld c4"><label>بادئة رقم البيع (اختياري)</label><input id="ivSalePrefix" value="${esc(inv.salePrefix || '')}" placeholder="مثال: S-"></div>
          <div class="fld c4"><label>بداية ترقيم فواتير الشراء</label><input id="ivPurStart" type="number" min="1" value="${esc(inv.purchaseStart || 101)}"></div>
          <div class="fld c4"><label>رقم فاتورة الشراء التالية (تلقائي)</label><input id="ivPurNext" type="number" min="1" value="${esc(inv.purchaseNext || 101)}"></div>
          <div class="fld c4"><label>بادئة رقم الشراء (اختياري)</label><input id="ivPurPrefix" value="${esc(inv.purchasePrefix || '')}" placeholder="مثال: P-"></div>
          <div class="fld c4"><label>بداية ترقيم المرتجعات</label><input id="ivRetStart" type="number" min="1" value="${esc(inv.returnStart || 1)}"></div>
          <div class="fld c4"><label>رقم المرتجع التالي</label><input id="ivRetNext" type="number" min="1" value="${esc(inv.returnNext || 1)}"></div>
          <div class="fld c4"><label>بادئة المرتجعات</label><input id="ivRetPrefix" value="${esc(inv.returnPrefix || 'R-')}"></div>
        </div>
        <div class="rep-note">الترقيم يبدأ من 101 افتراضياً لكل من فواتير البيع والشراء ويمكن تغييره. «الرقم التالي» هو الرقم الذي ستأخذه أول فاتورة جديدة — لا تُسمح بأرقام مكررة.</div>
      </div>
      <div class="panel gold-line">
        <h3 class="sec">${IC.percent} الضريبة ووسائل الدفع</h3>
        <div class="fgrid">
          <div class="fld c6"><label>الضريبة (VAT)</label><select id="ivTaxOn"><option value="1" ${st.tax.enabled ? 'selected' : ''}>مفعلة — تُضاف على الفاتورة</option><option value="0" ${!st.tax.enabled ? 'selected' : ''}>غير مفعلة</option></select></div>
          <div class="fld c6"><label>نسبة الضريبة %</label><input id="ivTaxRate" type="number" step="0.1" min="0" max="100" value="${esc(st.tax.rate || 0)}"></div>
          <div class="fld c12"><label>وسائل الدفع المتاحة في شاشات الفواتير</label>
            <div class="chk-grid">
              <label class="chk ${st.payments.cash ? 'on' : ''}"><input type="checkbox" data-pm="cash" ${st.payments.cash ? 'checked' : ''}>نقدي</label>
              <label class="chk ${st.payments.credit ? 'on' : ''}"><input type="checkbox" data-pm="credit" ${st.payments.credit ? 'checked' : ''}>آجل</label>
              <label class="chk ${st.payments.install ? 'on' : ''}"><input type="checkbox" data-pm="install" ${st.payments.install ? 'checked' : ''}>تقسيط</label>
              <label class="chk ${st.payments.vodafone ? 'on' : ''}"><input type="checkbox" data-pm="vodafone" ${st.payments.vodafone ? 'checked' : ''}>فودافون كاش</label>
            </div>
          </div>
          <div class="fld c12"><label>خصومات مسموحة في الفواتير</label><select id="ivDisc"><option value="1" ${st.discounts !== false ? 'selected' : ''}>السماح بالخصم على الفاتورة</option><option value="0" ${st.discounts === false ? 'selected' : ''}>منع الخصم نهائياً</option></select><span class="hint">حد الخصم لكل موظف يُضبط من «الموظفون والصلاحيات» (حد الخصم المسموح %).</span></div>
        </div>
        <div class="form-actions" style="justify-content:flex-start"><button class="gbtn green lg" id="ivSave" type="button">${IC.save} حفظ إعدادات الفواتير</button></div>
      </div>
    </div>`;
    body.querySelectorAll('.chk input').forEach(c => c.addEventListener('change', () => { const lab = c.closest('label.chk'); if (lab) lab.classList.toggle('on', c.checked); }));
    body.querySelector('#ivSave').addEventListener('click', () => {
      if (!requirePerm('settings', 'edit', 'التعديل')) return;
      const gi = id => Math.max(1, Math.floor(num(body.querySelector(id).value) || 1));
      const inv2 = S().invoice;
      inv2.saleStart = gi('#ivSaleStart'); inv2.saleNext = gi('#ivSaleNext'); inv2.salePrefix = body.querySelector('#ivSalePrefix').value.trim();
      inv2.purchaseStart = gi('#ivPurStart'); inv2.purchaseNext = gi('#ivPurNext'); inv2.purchasePrefix = body.querySelector('#ivPurPrefix').value.trim();
      inv2.returnStart = gi('#ivRetStart'); inv2.returnNext = gi('#ivRetNext'); inv2.returnPrefix = body.querySelector('#ivRetPrefix').value.trim();
      S().tax.enabled = body.querySelector('#ivTaxOn').value === '1';
      S().tax.rate = Math.max(0, Math.min(100, num(body.querySelector('#ivTaxRate').value)));
      S().discounts = body.querySelector('#ivDisc').value === '1';
      body.querySelectorAll('[data-pm]').forEach(c => { S().payments[c.dataset.pm] = c.checked; });
      saveSettings('تعديل إعدادات الفواتير والترقيم والضريبة', { saleNext: inv2.saleNext, purchaseNext: inv2.purchaseNext, tax: S().tax, payments: S().payments });
    });
  }

  /* ----- الخزنة والمخزون والسنة المالية ----- */
  function renderStock(){
    const st = S();
    const adm = isAdmin();
    const b = treasuryBalance();
    body.innerHTML = `<div class="split-2">
      <div class="panel gold-line">
        <h3 class="sec">${IC.safe} الرصيد الافتتاحي للخزنة <span class="sub">تعديله يتطلب صلاحية المدير ويُسجل في سجل المراجعة</span></h3>
        <div class="fgrid">
          <div class="fld c6"><label>رصيد افتتاحي نقدي</label><input id="skOpenCash" type="number" step="0.01" value="${esc(st.treasury.openCash || 0)}" ${adm ? '' : 'disabled'}></div>
          <div class="fld c6"><label>رصيد افتتاحي فودافون كاش</label><input id="skOpenVod" type="number" step="0.01" value="${esc(st.treasury.openVodafone || 0)}" ${adm ? '' : 'disabled'}></div>
          <div class="fld c12"><div class="rep-note" style="margin:0">الرصيد الحالي المحسوب: <b>نقدي ${fmt(b.cash)}</b> — <b>فودافون كاش ${fmt(b.vodafone)}</b> — <b>الإجمالي ${fmt(b.total)}</b>. لا يجوز تعديل الأرصدة السابقة دون صلاحية مدير، وكل تعديل يُسجل بالقديم والجديد في سجل العمليات.</div></div>
        </div>
      </div>
      <div class="panel gold-line">
        <h3 class="sec">${IC.box} تنبيهات المخزون والسنة المالية</h3>
        <div class="fgrid">
          <div class="fld c6"><label>حد التنبيه للمخزون المنخفض (الكمية)</label><input id="skLow" type="number" min="0" value="${esc(st.stock.lowLimit || 3)}"></div>
          <div class="fld c6"><label>تنبيهات المخزون</label><select id="skAlert"><option value="1" ${st.stock.alert ? 'selected' : ''}>مفعلة — تنبيه عند نقص المخزون</option><option value="0" ${!st.stock.alert ? 'selected' : ''}>غير مفعلة</option></select></div>
          <div class="fld c6"><label>بداية السنة المالية</label><input id="skFisS" type="date" value="${esc(st.fiscal.start || '')}"></div>
          <div class="fld c6"><label>نهاية السنة المالية</label><input id="skFisE" type="date" value="${esc(st.fiscal.end || '')}"></div>
          <div class="fld c6"><label>ماسح الباركود بالكاميرا</label><select id="skCam"><option value="1" ${!(st.barcode && st.barcode.camera === false) ? 'selected' : ''}>مفعل — فتح الكاميرا للمسح</option><option value="0" ${st.barcode && st.barcode.camera === false ? 'selected' : ''}>معطل — قارئ خارجي / إدخال يدوي فقط</option></select></div>
        </div>
      </div>
    </div>
    <div class="form-actions" style="justify-content:flex-start"><button class="gbtn green lg" id="skSave" type="button">${IC.save} حفظ الإعدادات</button></div>`;
    body.querySelector('#skSave').addEventListener('click', () => {
      if (!requirePerm('settings', 'edit', 'التعديل')) return;
      const old = { openCash: S().treasury.openCash, openVodafone: S().treasury.openVodafone };
      if (adm){
        S().treasury.openCash = num(body.querySelector('#skOpenCash').value);
        S().treasury.openVodafone = num(body.querySelector('#skOpenVod').value);
      }
      S().stock.lowLimit = Math.max(0, Math.floor(num(body.querySelector('#skLow').value)));
      S().stock.alert = body.querySelector('#skAlert').value === '1';
      S().fiscal.start = body.querySelector('#skFisS').value || '';
      S().fiscal.end = body.querySelector('#skFisE').value || '';
      S().barcode = { camera: body.querySelector('#skCam').value === '1' };
      if (adm && (old.openCash !== S().treasury.openCash || old.openVodafone !== S().treasury.openVodafone)){
        logOp('تعديل', 'الخزنة', `تعديل الرصيد الافتتاحي للخزنة — نقدي: ${fmt(old.openCash)} ← ${fmt(S().treasury.openCash)} — فودافون كاش: ${fmt(old.openVodafone)} ← ${fmt(S().treasury.openVodafone)}`, old, { openCash: S().treasury.openCash, openVodafone: S().treasury.openVodafone });
      }
      persist(); logOp('تعديل', 'الضبط', 'تعديل إعدادات المخزون والسنة المالية', '', { lowLimit: S().stock.lowLimit, alert: S().stock.alert }); playSound('save'); toast('تم حفظ الإعدادات', 'ok');
    });
  }

  /* ----- النسخ الاحتياطي والمزامنة ----- */
  function renderSync(){
    const st = S(), cfg = st.sync || {};
    const provider = cfg.provider || 'supabase';
    const cs = (typeof hkCloudState === 'function') ? hkCloudState() : { known: num(st.meta.cloudRev || 0), dirty: !!st.meta.dirty, conflict: st.meta.syncConflict || null, last: st.meta.lastSync || '', lastDevice: st.meta.lastCloudDevice || '' };
    const counts = [
      ['الأصناف', state.items.length], ['العملاء', state.customers.length], ['الموردين', state.suppliers.length], ['فواتير البيع', state.invoices.filter(v => v.type === 'sale').length],
      ['فواتير الشراء', state.invoices.filter(v => v.type === 'purchase').length], ['المرتجعات', state.returns.length], ['المصروفات', state.expenses.length], ['الصيانة', state.maintenance.length],
      ['الرسائل', state.messages.length], ['سجل العمليات', state.audit.length], ['حركات الخزنة', state.treasury.length], ['الموظفون', state.users.length]
    ];
    const lastSync = cs.last ? arDate(cs.last, true) : 'لم تتم مزامنة بعد';
    /* قائمة الأجهزة المرتبطة (سجل الأجهزة القادم من السحابة + هذا الجهاز) */
    const devMap = Object.assign({}, state.meta.devices || {});
    const myDevId = String(state.meta.deviceId || '');
    if (myDevId && !devMap[myDevId]) devMap[myDevId] = { at: state.meta.lastSync || '', n: state.meta.deviceName || '' };
    const devList = Object.keys(devMap).map(k => ({ id: k, n: (devMap[k] && devMap[k].n) || '', at: (devMap[k] && devMap[k].at) || '' })).sort((x, y) => String(y.at).localeCompare(String(x.at)));
    const devRows = devList.map(d => `<tr><td style="direction:ltr;text-align:left;font-size:12px">${esc(d.id)}${d.id === myDevId ? ' <span class="badge green">هذا الجهاز</span>' : ''}</td><td>${esc(d.n || '—')}</td><td class="small">${d.at ? esc(arDate(d.at, true)) : '—'}</td></tr>`).join('') || `<tr><td colspan="3" class="empty">لا توجد أجهزة مسجلة بعد — اضغط «مزامنة الآن»</td></tr>`;

    const devBoxHtml = `<div class="cd-box mb14" id="syDevBox">
          <b>${IC.users} الأجهزة المرتبطة بهذا المحل (${fmt0(devList.length)}):</b> — كل جهاز يرفع باسمه، والجميع يشاهدون نفس البيانات. السجل يُحدَّث تلقائياً مع كل مزامنة.
          <div class="tblwrap" style="margin-top:6px"><table class="dtbl"><thead><tr><th>رقم الجهاز</th><th>اسم الجهاز</th><th>آخر رفع</th></tr></thead><tbody>${devRows}</tbody></table></div>
          <div class="row-flex" style="margin-top:8px">
            <div class="fld" style="flex:1;margin:0"><label>اسم هذا الجهاز (يظهر لباقي الأجهزة)</label><input id="syDevName" value="${esc(state.meta.deviceName || '')}" placeholder="مثال: كمبيوتر المحل — موبايل أحمد — تابلت البيع"></div>
            <button class="gbtn ghost sm" id="syDevNameSave" type="button" style="align-self:flex-end">${IC.save} حفظ الاسم</button>
          </div>
        </div>`;

    const providerPanel = provider === 'hosted' ? `
      <div class="panel gold-line">
        <h3 class="sec">${IC.wifi} المزامنة التلقائية — سيرفر الاستضافة <span class="sub">متصل تلقائياً بلا أي إعداد — كل الأجهزة التي تفتح نفس الرابط تشترك في نفس البيانات لحظياً</span></h3>
        <div class="cd-box mb14">
          <b>الحالة:</b> ${(typeof hkHostedActive === 'function' && hkHostedActive()) ? '<span class="badge green">● متصلة تلقائياً</span>' : '<span class="badge red">غير متصلة</span>'}
          — المحل: <b style="direction:ltr;display:inline-block">${esc(cfg.shopId || 'main')}</b>
          — Rev ${fmt0(cs.known)} — آخر مزامنة: ${esc(lastSync)}
          — <b>تعديلات بانتظار الرفع:</b> ${cs.dirty ? '<span class="badge gold">نعم</span>' : '<span class="badge green">لا</span>'}
          <div class="rep-note" style="margin:6px 0 0">لا تحتاج أي إعداد: أي عملية في البرنامج تُرفع خلال أقل من ثانية وتنتقل لباقي الأجهزة فوراً عبر بث مباشر، وأي جهاز جديد يفتح الرابط يستلم بيانات المحل تلقائياً وتظهر له شاشة الدخول — بدون Supabase ولا مفاتيح ولا روابط يدوية.</div>
        </div>
        <div class="row-flex mb14" style="align-items:flex-end">
          <div class="fld" style="flex:1;min-width:240px;margin:0"><label>عنوان سيرفر المزامنة (تلقائي عند فتح البرنامج من السيرفر — اكتبه هنا إذا فتحت البرنامج كملف محلي/بدون إنترنت لتتم المزامنة فور عودة الاتصال)</label><input id="syHostUrl" value="${esc(cfg.provider === 'hosted' ? (cfg.url || '') : '')}" style="direction:ltr;text-align:left" placeholder="http://192.168.1.5:8765 أو https://xxxx.onrender.com" autocomplete="off" spellcheck="false"></div>
          <button class="gbtn green sm" id="syHostUrlSave" type="button">${IC.save} حفظ واتصال</button>
        </div>
        <div class="row-flex mb14">
          <button class="gbtn blue" id="syHostNow" type="button">${IC.refresh} مزامنة الآن</button>
          <button class="gbtn ghost sm" id="syHostPull" type="button">${IC.download} تنزيل نسخة السيرفر (استبدال كامل)</button>
        </div>
        ${devBoxHtml}
        <div class="rep-note"><b>مزامنة ثنائية الاتجاه فورية:</b> كل جهاز يكتب بحرية؛ وعند تعديل نفس السجل من جهازين يُحسم التعارض تلقائياً (الأحدث تعديلاً يفوز) مع ملاحظة «تعارض» في سجل العمليات. لفتح محل مستقل آخر: أضف <span style="direction:ltr;display:inline-block">?shop=اسم-المحل</span> إلى الرابط.</div>
      </div>` : provider === 'supabase' ? `
      <div class="panel gold-line">
        <h3 class="sec">${IC.wifi} الربط السحابي — Supabase <span class="sub">قاعدة بيانات PostgreSQL حقيقية — مزامنة ثنائية الاتجاه: دمج سجل بسجل يدعم الكتابة من عدة أجهزة معاً</span></h3>
        <div class="fgrid">
          <div class="fld c6"><label>Project URL (رابط المشروع)</label><input id="sySupaUrl" value="${esc(cfg.url || '')}" style="direction:ltr;text-align:left" placeholder="https://xxxxxxxxxxxx.supabase.co" autocomplete="off" spellcheck="false"></div>
          <div class="fld c6"><label>anon public key (المفتاح العام)</label><input id="sySupaKey" value="${esc(cfg.key || '')}" style="direction:ltr;text-align:left;font-size:12px" placeholder="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..." autocomplete="off" spellcheck="false"></div>
          <div class="fld c4"><label>معرّف المحل (shop_id)</label><input id="syShopId" value="${esc(cfg.shopId || 'hakim-main')}" style="direction:ltr;text-align:left" placeholder="hakim-main"></div>
          <div class="fld c4"><label>مفتاح سر المحل (x-shop-key)</label><input id="syShopKey" value="${esc(cfg.shopKey || '')}" style="direction:ltr;text-align:left" placeholder="عبارة سرية تختارها — تحمي بياناتك" autocomplete="off"></div>
          <div class="fld c4"><label>المزامنة التلقائية</label><select id="syAuto">
            <option value="1" ${cfg.auto !== false ? 'selected' : ''}>مفعلة — رفع فوري + فحص كل 45 ثانية</option>
            <option value="0" ${cfg.auto === false ? 'selected' : ''}>متوقفة — يدوية فقط</option>
          </select></div>
          <div class="fld c12"><label>عند تعديل نفس السجل على جهازين معاً (بقية السجلات تُدمج دائماً)</label><select id="syConflict">
            <option value="merge" ${(cfg.conflict || 'merge') === 'merge' ? 'selected' : ''}>دمج تلقائي — الأحدث تعديلاً يفوز (موصى به)</option>
            <option value="ask" ${cfg.conflict === 'ask' ? 'selected' : ''}>اسألني في المزامنة اليدوية — وفي التلقائية يفوز الأحدث</option>
            <option value="local" ${cfg.conflict === 'local' ? 'selected' : ''}>نسخة هذا الجهاز تفوز دائماً</option>
            <option value="remote" ${cfg.conflict === 'remote' ? 'selected' : ''}>نسخة السحابة تفوز دائماً</option>
          </select></div>
        </div>
        <div class="row-flex">
          <button class="gbtn green" id="sySupaSave" type="button">${IC.save} حفظ واختبار الاتصال</button>
          <button class="gbtn blue" id="sySupaNow" type="button">${IC.refresh} مزامنة الآن (رفع/تنزيل تلقائي)</button>
          <button class="gbtn gold" id="sySupaPush" type="button">${IC.upload} رفع قسري (استبدال السحابة)</button>
          <button class="gbtn dark" id="sySupaPull" type="button">${IC.download} تنزيل من السحابة</button>
          <button class="gbtn ghost" id="sySqlBtn" type="button">${IC.db} عرض سكربت SQL</button>
        </div>
        <div id="syTestOut" class="rep-note" style="margin-top:8px"></div>
        <div class="cd-box mb14">
          <b>حالة الربط:</b> ${String(cfg.url || '').trim() && String(cfg.key || '').trim() ? '<span class="badge green">مُعدّ</span>' : '<span class="badge gold">غير مُعدّ — أدخل الرابط والمفتاح</span>'}
          — <b>Rev المعروف محلياً:</b> ${fmt0(cs.known)}
          — <b>تعديلات محلية بانتظار الرفع:</b> ${cs.dirty ? '<span class="badge gold">نعم</span>' : '<span class="badge green">لا</span>'}
          — <b>آخر مزامنة:</b> ${esc(lastSync)}${cs.lastDevice ? ' (من ' + esc(cs.lastDevice) + ')' : ''}
          ${cs.info ? `<br><span class="badge green">آخر عملية مزامنة ثنائية:</span> Rev ${fmt0(cs.info.rev)}${cs.info.action === 'created' ? ' — إنشاء النسخة السحابية' : ''}${cs.info.action === 'forcedpush' ? ' — رفع قسري' : ''}${cs.info.action === 'forcedpull' ? ' — تنزيل قسري' : ''}${cs.info.took ? ' — استلمت ' + fmt0(cs.info.took) + ' تعديلاً من أجهزة أخرى' : ''}${cs.info.sent ? ' — أرسلت ' + fmt0(cs.info.sent) + ' تعديلاً' : ''}${cs.info.deleted ? ' — حُذف ' + fmt0(cs.info.deleted) + ' سجل' : ''}${cs.info.conflicts ? ' — حُسم ' + fmt0(cs.info.conflicts) + ' تعارض' : ''}${cs.info.renumbered ? ' — إعادة ترقيم ' + fmt0(cs.info.renumbered) : ''}` : ''}
        </div>
        <div id="sySqlWrap" class="hidden">
          <div class="rep-note" style="margin:0 0 6px">انسخ السكربت ونفّذه في Supabase: <b>SQL Editor → New query → Run</b> (مرة واحدة فقط) — ينشئ جدول <span style="direction:ltr;display:inline-block">hk_sync</span> ويضبط سياسات RLS عليه.</div>
          <pre id="sySqlPre" style="direction:ltr;text-align:left;white-space:pre-wrap;font-size:11.5px;max-height:270px;overflow:auto;background:#0f141b;color:#d8e6ff;border-radius:12px;padding:12px;line-height:1.55"></pre>
          <div class="row-flex"><button class="gbtn ghost sm" id="sySqlCopy" type="button">${IC.copy} نسخ السكربت</button></div>
        </div>
        ${devBoxHtml}
        <div class="rep-note"><b>مزامنة ثنائية الاتجاه — عدة أجهزة تكتب معاً:</b> كل عملية على أي جهاز تُرفع تلقائياً وتُدمج سجلاً بسجل مع بقية الأجهزة (عملاء — أصناف — فواتير — خزنة — صيانة — …) دون أن يستبدل جهازٌ بياناتِ جهازٍ آخر. لو عدّل جهازان <b>نفس السجل</b> تُحسم النسختان وفق السياسة المختارة أعلاه (الافتراضي: الأحدث تعديلاً يفوز) وتُسجَّل ملاحظة بذلك في سجل العمليات. «رفع قسري» و«تنزيل من السحابة» أدوات طوارئ تستبدل كل شيء — لا تستخدمها إلا عند الحاجة.<br><b>خطوات الربط (مرة واحدة لكل جهاز):</b> 1) مشروع مجاني واحد للمحل على <span style="direction:ltr;display:inline-block">supabase.com</span> — 2) من SQL Editor نفّذ سكربت SQL مرة واحدة — 3) من Project Settings ← API انسخ <b>Project URL</b> و <b>anon public key</b> — 4) اكتب «مفتاح سر المحل» (نفس العبارة على كل الأجهزة) — 5) «حفظ واختبار الاتصال» ثم «مزامنة الآن». على بقية الأجهزة كرر الخطوات 3 و4 و5 فقط.</div>
      </div>` : `
      <div class="panel gold-line">
        <h3 class="sec">${IC.wifi} رابط مزامنة خاص (POST) <span class="sub">إرسال نسخة JSON كاملة إلى رابط تحدده أنت</span></h3>
        <div class="fgrid">
          <div class="fld c12"><label>رابط خدمة المزامنة (Endpoint)</label><input id="syEp" value="${esc(cfg.endpoint || '')}" style="direction:ltr;text-align:left" placeholder="https://..."></div>
          <div class="fld c8"><label>Token (اختياري)</label><input id="syToken" value="${esc(cfg.token || '')}" style="direction:ltr;text-align:left"></div>
          <div class="fld c4"><label>المزامنة التلقائية</label><select id="syAuto"><option value="1" ${cfg.auto !== false ? 'selected' : ''}>مفعلة</option><option value="0" ${cfg.auto === false ? 'selected' : ''}>متوقفة</option></select></div>
        </div>
        <div class="row-flex">
          <button class="gbtn green" id="sySave" type="button">${IC.save} حفظ إعدادات المزامنة</button>
          <button class="gbtn blue" id="syNow" type="button">${IC.refresh} مزامنة الآن</button>
        </div>
        <div class="rep-note">هذه الطريقة ترفع نسخة JSON كاملة (POST) إلى الرابط الذي تحدده — لا تنزّل من السحابة ولا تدمج. للمزامنة الحقيقية مع قاعدة بيانات اختر «سحابة Supabase» من القائمة أعلاه.</div>
      </div>`;
    body.innerHTML = `<div class="cards">
        <div class="stat k"><div class="s-ic">${IC.db}</div><div><div class="s-val" style="font-size:15px">${esc(state.meta.deviceId || '—')}</div><div class="s-lbl">رقم الجهاز</div></div></div>
        <div class="stat ${cs.dirty ? 'gold' : 'g'}"><div class="s-ic">${IC.upload}</div><div><div class="s-val" style="font-size:15px">${(provider === 'supabase' || provider === 'hosted') ? 'Rev ' + fmt0(cs.known) : fmt0(state.outbox.length)}</div><div class="s-lbl">${(provider === 'supabase' || provider === 'hosted') ? 'نسخة السحابة المعروفة محلياً — ' + (cs.dirty ? 'توجد تعديلات بانتظار الرفع' : 'كل شيء مرفوع') : 'عمليات في طابور المزامنة'}</div></div></div>
        <div class="stat"><div class="s-ic">${IC.clock}</div><div><div class="s-val" style="font-size:14px">${esc(lastSync)}</div><div class="s-lbl">آخر مزامنة${cs.lastDevice ? ' — ' + esc(cs.lastDevice) : ''}</div></div></div>
        <div class="stat ${isOnline() ? 'g' : 'r'}"><div class="s-ic">${IC.wifi}</div><div><div class="s-val" style="font-size:15px">${isOnline() ? 'متصل بالإنترنت' : 'غير متصل — العمل محلي'}</div><div class="s-lbl">حالة الاتصال</div></div></div>
      </div>
      <div class="panel gold-line">
        <h3 class="sec">${IC.gear} نوع المزامنة</h3>
        <div class="fld" style="max-width:520px"><label>اختر مزود المزامنة</label>
          <select id="syProvider">
            <option value="hosted" ${provider === 'hosted' ? 'selected' : ''}>سيرفر الاستضافة — مزامنة تلقائية فورية (بدون إعداد إن فُتح البرنامج من السيرفر)</option>
            <option value="supabase" ${provider === 'supabase' ? 'selected' : ''}>سحابة Supabase — قاعدة بيانات حقيقية</option>
            <option value="custom" ${provider === 'custom' ? 'selected' : ''}>رابط مزامنة خاص (POST)</option>
          </select>
        </div>
        <div class="row-flex" style="margin-top:8px">
          <button class="gbtn blue sm" id="syCheckScreen" type="button">${IC.wifi} فحص المزامنة — حالة مباشرة واختبار انقطاع الإنترنت</button>
        </div>
      </div>
      ${providerPanel}
      <div class="panel gold-line">
        <h3 class="sec">${IC.db} نسخة احتياطية كاملة / استعادة (ملف محلي)</h3>
        <div class="row-flex mb14">
          <button class="gbtn green" id="syBackup" type="button">${IC.download} تنزيل نسخة احتياطية (JSON)</button>
          <label class="gbtn gold" style="cursor:pointer">${IC.upload} استعادة من ملف احتياطي<input type="file" id="syRestoreFile" accept=".json,application/json" style="display:none"></label>
        </div>
        <div class="tblwrap"><table class="dtbl"><thead><tr><th>البيانات</th><th class="num">عدد السجلات</th></tr></thead><tbody>
          ${counts.map(([l, n]) => `<tr><td>${l}</td><td class="num">${fmt0(n)}</td></tr>`).join('')}
        </tbody></table></div>
        <div class="rep-note">النسخة الاحتياطية تحتوي كل بيانات البرنامج (الأصناف — الفواتير — الخزنة — الموظفون — الإعدادات) في ملف واحد — احتفظ بها كنسخة أمان إضافية بجانب النسخة السحابية.</div>
      </div>`;
    /* ===== ربط الأحداث ===== */
    const q = sel => body.querySelector(sel);
    const scBtn = q('#syCheckScreen'); if (scBtn) scBtn.onclick = () => { try{ go('synccheck'); }catch(e){} };
    const hostUrlSave = q('#syHostUrlSave'); if (hostUrlSave) hostUrlSave.onclick = () => {
      const inp = q('#syHostUrl'); const v = String((inp && inp.value) || '').trim().replace(/\/+$/, '');
      if (!/^https?:\/\/[^\s]+$/i.test(v)) return toast('اكتب عنوان سيرفر صحيحاً يبدأ بـ http:// أو https://', 'err');
      S().sync.provider = 'hosted'; S().sync.url = v; S().sync.auto = true; S().sync.conflict = S().sync.conflict || 'merge';
      persist(true);
      toast('جارٍ الاتصال بسيرفر المزامنة…', 'info');
      if (typeof hkHostedReconnect === 'function') hkHostedReconnect();
      setTimeout(() => { try{ renderSync(); }catch(e){} }, 1500);
    };
    q('#syProvider').addEventListener('change', e => { S().sync.provider = e.target.value; persist(); renderSync(); });
    /* --- Supabase --- */
    if (provider === 'supabase'){
      const setOut = (msg, ok) => { const o = q('#syTestOut'); if (o){ o.innerHTML = `<b style="color:${ok ? '#07542f' : '#b3261e'}">${ok ? '✔ ' : '✖ '}${esc(msg)}</b>`; } };
      q('#sySupaSave').addEventListener('click', async () => {
        if (!requirePerm('settings', 'edit', 'التعديل')) return;
        const sy = S().sync;
        sy.url = q('#sySupaUrl').value.trim(); sy.key = q('#sySupaKey').value.trim();
        sy.shopId = (q('#syShopId').value.trim() || 'hakim-main'); sy.shopKey = q('#syShopKey').value.trim();
        sy.conflict = q('#syConflict').value; sy.auto = q('#syAuto').value === '1';
        persist();
        if (!sy.url || !sy.key){ setOut('أدخل رابط المشروع والمفتاح أولاً', false); return; }
        setOut('جاري اختبار الاتصال…', true);
        const r = await hkSupabaseTest();
        if (r.ok){ setOut(r.message, true); toast('الاتصال بـ Supabase ناجح', 'ok'); logOp('تعديل', 'الضبط', 'حفظ إعدادات الربط السحابي Supabase — الاتصال ناجح', '', { url: sy.url, shopId: sy.shopId }); }
        else { setOut(r.error || 'فشل الاتصال', false); toast('فشل الاتصال: ' + (r.error || ''), 'err', 6000); }
        renderSync();
        if (r.ok){ const el = q('#syTestOut'); if (el) el.innerHTML = `<b style="color:#07542f">✔ ${esc(r.message)}</b>`; }
      });
      q('#sySupaNow').addEventListener('click', async () => { const r = await hkSupabaseSync({ manual: true }); if (r && r.ok) playSound('save'); });
      q('#sySupaPush').addEventListener('click', () => {
        confirmDialog({ title: 'رفع نسخة هذا الجهاز', headline: 'استبدال النسخة السحابية ببيانات هذا الجهاز', danger: true, icon: 'upload', okText: 'رفع الآن', text: 'سيتم استبدال النسخة الموجودة على Supabase ببيانات هذا الجهاز — أي تعديلات من أجهزة أخرى لم تُنزَّل بعد ستُفقد. هل أنت متأكد؟' }).then(ok => { if (ok) hkSupabasePushForce(); });
      });
      q('#sySupaPull').addEventListener('click', () => {
        confirmDialog({ title: 'تنزيل من السحابة', headline: 'استبدال بيانات هذا الجهاز بنسخة السحابة', danger: true, icon: 'download', okText: 'تنزيل الآن', text: 'سيتم استبدال بيانات هذا الجهاز بأحدث نسخة من السحابة (تُحفظ نسخة محلية احتياطية تلقائياً). هل أنت متأكد؟' }).then(ok => { if (ok) hkSupabasePullForce(); });
      });
      q('#sySqlBtn').addEventListener('click', () => { const w = q('#sySqlWrap'); w.classList.toggle('hidden'); if (!w.classList.contains('hidden')) q('#sySqlPre').textContent = hkSqlText(); });
      const devNameBtn = q('#syDevNameSave');
      if (devNameBtn) devNameBtn.addEventListener('click', () => {
        state.meta.deviceName = String(q('#syDevName').value || '').trim().slice(0, 40);
        persist(true);
        toast('تم حفظ اسم الجهاز — سيظهر لباقي الأجهزة مع أول مزامنة', 'ok');
        renderSync();
      });
      q('#sySqlCopy').addEventListener('click', () => {
        const txt = hkSqlText();
        const done = () => toast('تم نسخ سكربت SQL — الصقه في SQL Editor بـ Supabase', 'ok');
        try{
          if (navigator.clipboard && navigator.clipboard.writeText){ navigator.clipboard.writeText(txt).then(done, () => { q('#sySqlPre').textContent = txt; fallbackCopy(); }); }
          else fallbackCopy();
        }catch(e){ fallbackCopy(); }
        function fallbackCopy(){
          try{ const rng = document.createRange(); rng.selectNodeContents(q('#sySqlPre')); const sel = window.getSelection(); sel.removeAllRanges(); sel.addRange(rng); document.execCommand('copy'); done(); }
          catch(e){ toast('انسخ السكربت يدوياً من الصندوق', 'info'); }
        }
      });
    } else if (provider === 'hosted'){
      /* --- سيرفر الاستضافة: مزامنة تلقائية فورية (بدون إعداد) --- */
      const hn = q('#syHostNow');
      if (hn) hn.addEventListener('click', async () => { const r = await hkSupabaseSync({ manual: true }); if (r && r.ok) playSound('save'); renderSync(); });
      const hp = q('#syHostPull');
      if (hp) hp.addEventListener('click', () => {
        confirmDialog({ title: 'تنزيل من السيرفر', headline: 'استبدال بيانات هذا الجهاز بنسخة السيرفر', danger: true, icon: 'download', okText: 'تنزيل الآن', text: 'سيتم استبدال بيانات هذا الجهاز بأحدث نسخة من سيرفر الاستضافة (تُحفظ نسخة محلية احتياطية تلقائياً). متأكد؟' }).then(ok => { if (ok) hkSupabasePullForce(); });
      });
      const devNameBtnH = q('#syDevNameSave');
      if (devNameBtnH) devNameBtnH.addEventListener('click', () => {
        state.meta.deviceName = String(q('#syDevName').value || '').trim().slice(0, 40);
        persist(true);
        toast('تم حفظ اسم الجهاز — سيظهر لباقي الأجهزة فوراً', 'ok');
        renderSync();
      });
    } else {
      /* --- الرابط الخاص (الوضع القديم) --- */
      q('#sySave').addEventListener('click', () => {
        if (!requirePerm('settings', 'edit', 'التعديل')) return;
        S().sync.endpoint = q('#syEp').value.trim(); S().sync.token = q('#syToken').value.trim(); S().sync.auto = q('#syAuto').value === '1';
        saveSettings('تعديل إعدادات المزامنة', { endpoint: S().sync.endpoint ? 'مضبوط' : 'فارغ', auto: S().sync.auto });
        renderSync();
      });
      q('#syNow').addEventListener('click', async () => {
        if (!S().sync.endpoint) return toast('اضبط رابط خدمة المزامنة أولاً', 'warn');
        if (!isOnline()) return toast('لا يوجد اتصال بالإنترنت', 'err');
        const btn = q('#syNow'); btn.disabled = true; btn.innerHTML = 'جاري المزامنة…';
        await cloudSync();
        btn.disabled = false; btn.innerHTML = `${IC.refresh} مزامنة الآن`;
        state.meta.lastSync = nowTs(); persist();
        toast(state.outbox.length === 0 ? 'تمت المزامنة بنجاح' : 'تمت محاولة المزامنة — تحقق من الرابط', state.outbox.length === 0 ? 'ok' : 'warn');
        renderSync();
      });
    }
    /* --- النسخ الاحتياطي المحلي --- */
    q('#syBackup').addEventListener('click', () => {
      const name = 'Hakim-Central-Backup-' + today() + '-' + String(new Date().getHours()).padStart(2, '0') + String(new Date().getMinutes()).padStart(2, '0') + '.json';
      const data = JSON.stringify({ app: 'hakim-central', version: 1, exportedAt: nowTs(), state }, null, 1);
      downloadBlob(name, data, 'application/json');
      logOp('نسخ احتياطي', 'الضبط', 'تنزيل نسخة احتياطية كاملة: ' + name);
      toast('تم تنزيل النسخة الاحتياطية: ' + name, 'ok');
    });
    q('#syRestoreFile').addEventListener('change', e => {
      const f = e.target.files && e.target.files[0]; if (!f) return;
      const fr = new FileReader();
      fr.onload = () => {
        let obj = null;
        try{ obj = JSON.parse(String(fr.result || '')); }catch(err){ toast('الملف غير صالح — ليس نسخة احتياطية صحيحة', 'err'); return; }
        const payload = obj && obj.state ? obj.state : obj;
        if (!payload || typeof payload !== 'object' || !payload.settings || !Array.isArray(payload.users)){ toast('الملف غير صالح — ليس نسخة احتياطية للبرنامج', 'err'); return; }
        confirmDialog({ title:'استعادة نسخة احتياطية', headline:'استعادة البيانات من الملف', danger:true, icon:'upload', okText:'استعادة الآن', text:`سيتم استبدال كل البيانات الحالية ببيانات النسخة (${fmt0((payload.invoices || []).length)} فاتورة — ${fmt0((payload.items || []).length)} صنف — ${fmt0((payload.users || []).length)} موظف). هل أنت متأكد؟` }).then(ok => {
          if (!ok) return;
          state = normalizeLoaded(payload);
          persist(true); applyTheme(); injectLogos();
          toast('تمت استعادة النسخة الاحتياطية بنجاح', 'ok');
          setTimeout(() => { try{ location.reload(); }catch(err){} }, 700);
        });
      };
      fr.readAsText(f);
      e.target.value = '';
    });
  }


  /* ----- المظهر والأصوات ----- */
  function renderLook(){
    const st = S();
    body.innerHTML = `<div class="split-2">
      <div class="panel gold-line">
        <h3 class="sec">${IC.star} مظهر البرنامج <span class="sub">اختر لون الواجهة الرئيسي (الأزرار الذهبية والعناصر المميزة)</span></h3>
        <div class="chk-grid mb14">
          ${Object.keys(THEMES).map(k => `<label class="chk ${st.theme === k ? 'on' : ''}" style="padding:10px 14px"><input type="radio" name="thTheme" value="${k}" ${st.theme === k ? 'checked' : ''}><span style="display:inline-flex;align-items:center;gap:8px"><span style="width:22px;height:22px;border-radius:50%;background:linear-gradient(135deg,${THEMES[k].c[1]},${THEMES[k].c[0]},${THEMES[k].c[2]});box-shadow:0 2px 6px rgba(0,0,0,.25)"></span>${THEMES[k].name}</span></label>`).join('')}
        </div>
        <div class="rep-note">الواجهة الأساسية بيضاء بلمسات زجاجية ثلاثية الأبعاد والألوان: أسود / ذهبي / أخضر — تغيير اللون يغير اللون الذهبي المميز فقط ويُطبق فوراً على كل الشاشات.</div>
      </div>
      <div class="panel gold-line">
        <h3 class="sec">${IC.sound} أصوات البرنامج</h3>
        <div class="fgrid">
          <div class="fld c6"><label>الأصوات</label><select id="lkSoundOn"><option value="1" ${st.sound.on ? 'selected' : ''}>مفعلة</option><option value="0" ${!st.sound.on ? 'selected' : ''}>مكتومة</option></select></div>
          <div class="fld c6"><label>مستوى الصوت</label><input id="lkVol" type="range" min="0" max="1" step="0.05" value="${esc(st.sound.vol)}" style="height:42px"><span class="hint" id="lkVolTxt">${Math.round((st.sound.vol || 0.6) * 100)}%</span></div>
        </div>
        <div class="row-flex" style="margin-top:6px">
          <button class="gbtn ghost sm" data-tone="save" type="button">${IC.sound} تجربة: حفظ</button>
          <button class="gbtn ghost sm" data-tone="scan" type="button">${IC.sound} تجربة: مسح باركود</button>
          <button class="gbtn ghost sm" data-tone="invoice" type="button">${IC.sound} تجربة: فاتورة</button>
          <button class="gbtn ghost sm" data-tone="error" type="button">${IC.sound} تجربة: خطأ</button>
        </div>
        <div class="rep-note">الأصوات تعمل بتقنية WebAudio بدون أي ملفات خارجية: صوت حفظ — مسح — فاتورة — تحذير مخزون — خطأ — تسجيل دخول/خروج.</div>
      </div>
    </div>
    <div class="form-actions" style="justify-content:flex-start"><button class="gbtn green lg" id="lkSave" type="button">${IC.save} حفظ المظهر والأصوات</button></div>`;
    body.querySelectorAll('.chk input').forEach(c => c.addEventListener('change', () => { body.querySelectorAll('label.chk').forEach(l => { const i = l.querySelector('input[type=radio]'); if (i) l.classList.toggle('on', i.checked); }); }));
    const vol = body.querySelector('#lkVol');
    vol.addEventListener('input', () => { body.querySelector('#lkVolTxt').textContent = Math.round(num(vol.value) * 100) + '%'; S().sound.vol = num(vol.value); });
    body.querySelectorAll('[data-tone]').forEach(b => b.addEventListener('click', () => {
      const old = S().sound.on; S().sound.on = body.querySelector('#lkSoundOn').value === '1'; S().sound.vol = num(vol.value);
      playSound(b.dataset.tone); S().sound.on = old;
    }));
    body.querySelector('#lkSave').addEventListener('click', () => {
      if (!requirePerm('settings', 'edit', 'التعديل')) return;
      S().theme = (body.querySelector('input[name=thTheme]:checked') || {}).value || 'gold';
      S().sound.on = body.querySelector('#lkSoundOn').value === '1';
      S().sound.vol = Math.max(0, Math.min(1, num(vol.value)));
      applyTheme();
      saveSettings('تعديل المظهر والأصوات', { theme: S().theme, sound: S().sound });
    });
  }

  /* ----- الأمان ----- */
  function renderSecurity(){
    const me = curUser() || {};
    body.innerHTML = `<div class="split-2">
      <div class="panel gold-line">
        <h3 class="sec">${IC.key} تغيير كلمة مرور حسابي <span class="sub">${esc(me.name || '')} — ${esc(me.username || '')}</span></h3>
        <div class="fgrid">
          <div class="fld c12"><label>كلمة المرور الحالية <span class="req">*</span></label><input id="scCur" type="password" autocomplete="current-password"></div>
          <div class="fld c6"><label>كلمة المرور الجديدة <span class="req">*</span></label><input id="scNew" type="password" autocomplete="new-password"></div>
          <div class="fld c6"><label>تأكيد كلمة المرور الجديدة <span class="req">*</span></label><input id="scNew2" type="password" autocomplete="new-password"></div>
          <div class="fld c12"><label class="chk" style="cursor:default"><input type="checkbox" id="scShow">إظهار كلمات المرور</label></div>
        </div>
        <div class="form-actions" style="justify-content:flex-start"><button class="gbtn green lg" id="scSave" type="button">${IC.save} تغيير كلمة المرور</button></div>
        <div class="rep-note">كلمات المرور تُخزن مشفرة (SHA-256 مع Salt خاص لكل موظف) ولا تُحفظ كنص صريح أبداً — لا يمكن استعراض كلمات المرور من البرنامج.</div>
      </div>
      <div class="panel gold-line">
        <h3 class="sec">${IC.lock} سياسات الأمان</h3>
        <div class="fgrid">
          <div class="fld c4"><label>الحد الأدنى لطول كلمة المرور</label><input id="scMin" type="number" min="4" max="12" value="${esc(S().security.minPw || 4)}"></div>
          <div class="fld c8"><label>الدخول إلى البرنامج</label><input value="مطلوب دائماً: اسم المستخدم + كلمة المرور — لا يوجد دخول تلقائي عند إعادة الفتح أو تحديث الصفحة" readonly></div>
          <div class="fld c12"><label>حالة الحساب</label><input value="${esc(me.level || '')} — ${me.isAdmin ? 'مدير كامل الصلاحيات' : 'موظف بصلاحيات محددة'}" readonly></div>
          <div class="fld c12"><label>زر الرجوع في الهاتف عند الوقوف على الشاشة الرئيسية (الخروج يتم دائماً بعد نافذة تأكيد)</label><select id="scBackExit">
            <option value="double" ${((S().security || {}).backExit || 'double') === 'double' ? 'selected' : ''}>اضغط رجوع مرتين — ثم نافذة تأكيد الخروج (الأفضل)</option>
            <option value="exit" ${(S().security || {}).backExit === 'exit' ? 'selected' : ''}>اضغط رجوع مرة واحدة — ثم نافذة تأكيد الخروج</option>
            <option value="direct" ${(S().security || {}).backExit === 'direct' ? 'selected' : ''}>الخروج من التطبيق مباشرة بدون تأكيد</option>
            <option value="none" ${(S().security || {}).backExit === 'none' ? 'selected' : ''}>عدم الخروج — البقاء في الشاشة الرئيسية</option>
          </select></div>
        </div>
        <div class="row-flex"><button class="gbtn green sm" id="scMinSave" type="button">${IC.save} حفظ السياسات</button></div>
        <div class="rep-note">الحماية الفعلية: — تسجيل كل العمليات في سجل الرقابة (من / ماذا / القديم / الجديد / التاريخ / الوقت) — — إخفاء التكلفة والأرباح والأرصدة عن الموظف حسب الصلاحيات — — منع البيع بأقل من التكلفة وتحديد حد الخصم — — منع حذف الفواتير المعتمدة ومرتجعات تحتاج موافقة المدير — — قفل الأقسام غير المصرح بها تلقائياً من شريط التنقل.</div>
      </div>
    </div>
    <div class="panel gold-line">
      <h3 class="sec">${IC.clock} آخر عمليات تسجيل الدخول</h3>
      <div class="tblwrap" style="max-height:34vh"><table class="dtbl"><thead><tr><th>التاريخ والوقت</th><th>الموظف</th><th>الحدث</th><th>التفاصيل</th></tr></thead><tbody>
        ${state.audit.filter(a => ['دخول', 'خروج', 'دخول فاشل', 'بصمة'].includes(a.action)).slice(-25).reverse().map(a => `<tr><td class="small">${esc(arDate(a.ts, true))}</td><td>${esc(a.userName)}</td><td><span class="badge ${a.action === 'دخول فاشل' ? 'red' : a.action === 'دخول' ? 'green' : 'gold'}">${esc(a.action)}</span></td><td class="small">${esc(a.text)}</td></tr>`).join('') || '<tr><td colspan="4" class="empty">لا توجد سجلات دخول بعد</td></tr>'}
      </tbody></table></div>
    </div>`;
    body.querySelector('#scShow').addEventListener('change', e => {
      ['#scCur', '#scNew', '#scNew2'].forEach(s => body.querySelector(s).type = e.target.checked ? 'text' : 'password');
    });
    body.querySelector('#scSave').addEventListener('click', () => {
      const u = curUser(); if (!u) return;
      const cur = body.querySelector('#scCur').value, nw = body.querySelector('#scNew').value, nw2 = body.querySelector('#scNew2').value;
      if (hashPw(cur, u.salt) !== u.hash) return toast('كلمة المرور الحالية غير صحيحة', 'err');
      const minPw = Math.max(4, +S().security.minPw || 4);
      if (nw.length < minPw) return toast('كلمة المرور الجديدة لا تقل عن ' + minPw + ' أحرف/أرقام', 'err');
      if (nw !== nw2) return toast('كلمتا المرور الجديدتان غير متطابقتين', 'err');
      if (nw === cur) return toast('كلمة المرور الجديدة مطابقة للحالية', 'err');
      u.salt = randSalt(); u.hash = hashPw(nw, u.salt);
      logOp('تعديل', 'الأمان', `تغيير كلمة مرور الحساب: ${u.name} (${u.username})`);
      persist(true); playSound('save'); toast('تم تغيير كلمة المرور بنجاح', 'ok');
      body.querySelector('#scCur').value = ''; body.querySelector('#scNew').value = ''; body.querySelector('#scNew2').value = '';
    });
    body.querySelector('#scMinSave').addEventListener('click', () => {
      S().security.minPw = Math.max(4, Math.min(12, Math.floor(num(body.querySelector('#scMin').value) || 4)));
      S().security.remember = false;   /* الدخول مطلوب دائماً باسم المستخدم وكلمة المرور */
      try{
        const be = body.querySelector('#scBackExit');
        S().security.backExit = (be && ['double', 'exit', 'direct', 'none'].includes(be.value)) ? be.value : 'double';
      }catch(e){}
      persist(); logOp('تعديل', 'الأمان', 'تعديل سياسات الأمان — الحد الأدنى لكلمة المرور: ' + S().security.minPw + ' — الدخول مطلوب دائماً بكلمة المرور — الرجوع في الرئيسية: ' + (({ double:'ضغطتان + تأكيد الخروج', exit:'ضغطة + تأكيد الخروج', direct:'خروج مباشر بدون تأكيد', none:'لا يخرج' })[S().security.backExit] || '')); toast('تم حفظ السياسات', 'ok');
    });
  }

  /* ----- حذف البيانات ----- */
  function renderDanger(){
    if (!isAdmin()){ body.innerHTML = `<div class="panel"><div class="empty-state"><div class="es-ic">${IC.lock}</div>هذا القسم متاح للمدير فقط</div></div>`; return; }
    const sets = [
      { k:'saleInvoices', l:'فواتير البيع', n: state.invoices.filter(v => v.type === 'sale').length, del: () => { state.invoices = state.invoices.filter(v => v.type !== 'sale'); } },
      { k:'purInvoices', l:'فواتير الشراء', n: state.invoices.filter(v => v.type === 'purchase').length, del: () => { state.invoices = state.invoices.filter(v => v.type !== 'purchase'); } },
      { k:'returns', l:'المرتجعات', n: state.returns.length, del: () => { state.returns = []; } },
      { k:'expenses', l:'المصروفات', n: state.expenses.length, del: () => { state.expenses = []; } },
      { k:'payments', l:'المدفوعات (سجل الدفعات)', n: state.payments.length, del: () => { state.payments = []; } },
      { k:'items', l:'الأصناف (الموبيلات والإكسسوارات)', n: state.items.length, del: () => { state.items = []; } },
      { k:'customers', l:'العملاء', n: state.customers.length, del: () => { state.customers = []; } },
      { k:'suppliers', l:'الموردون', n: state.suppliers.length, del: () => { state.suppliers = []; } },
      { k:'maintenance', l:'عملات الصيانة', n: state.maintenance.length, del: () => { state.maintenance = []; } },
      { k:'messages', l:'الرسائل', n: state.messages.length, del: () => { state.messages = []; } },
      { k:'treasury', l:'حركات الخزنة', n: state.treasury.length, del: () => { state.treasury = []; } },
      { k:'closes', l:'إقفالات اليومية', n: state.closes.length, del: () => { state.closes = []; } },
      { k:'payrolls', l:'المرتبات والسلف والخصومات', n: state.payrolls.length, del: () => { state.payrolls = []; } },
      { k:'attendance', l:'سجلات الحضور والانصراف', n: state.attendance.length, del: () => { state.attendance = []; } },
      { k:'audit', l:'سجل العمليات والرقابة', n: state.audit.length, del: () => { state.audit = []; state.outbox = []; } },
      { k:'suggestions', l:'قوائم الاقتراحات الذكية', n: Object.keys(state.suggestions || {}).reduce((s, k) => s + (state.suggestions[k] || []).length, 0), del: () => { state.suggestions = {}; } }
    ];
    body.innerHTML = `<div class="panel gold-line">
        <h3 class="sec">${IC.alert} حذف البيانات <span class="sub">حذف انتقائي حسب النوع — لا يمكن التراجع — صلاحية المدير فقط</span></h3>
        <div class="rep-note">تنبيه: حذف الفواتير أو الأصناف لا يعكس تلقائياً أثرها على الخزنة أو المخزون أو حسابات العملاء — راجع الأرصدة بعد الحذف. يُنصح بتصدير نسخة احتياطية من تبويب «النسخ الاحتياطي» قبل أي حذف.</div>
        <div class="tblwrap"><table class="dtbl"><thead><tr><th>نوع البيانات</th><th class="num">عدد السجلات</th><th>الحذف</th></tr></thead><tbody>
          ${sets.map(s => `<tr><td><b>${s.l}</b></td><td class="num">${fmt0(s.n)}</td><td><button class="gbtn red sm" data-delset="${s.k}" type="button" ${s.n ? '' : 'disabled'}>${IC.trash} حذف الكل</button></td></tr>`).join('')}
        </tbody></table></div>
      </div>
      <div class="panel" style="border-color:#d62828;background:linear-gradient(180deg,#fff,#fff5f5)">
        <h3 class="sec" style="color:#b3261e">${IC.alert} إعادة ضبط المصنع</h3>
        <p>حذف كل البيانات نهائياً (الأصناف — الفواتير — العملاء — الموردين — الخزنة — المصروفات — الصيانة — الرسائل — السجلات) وإعادة الإعدادات للوضع الافتراضي — مع <b>الاحتفاظ بحسابات الموظفين وكلمات المرور</b>.</p>
        <button class="gbtn red" id="stFactory" type="button">${IC.alert} إعادة ضبط المصنع</button>
      </div>`;
    body.querySelectorAll('[data-delset]').forEach(b => b.addEventListener('click', () => {
      const s = sets.find(x => x.k === b.dataset.delset); if (!s) return;
      confirmDialog({ title:'حذف ' + s.l, headline:'حذف كل ' + s.l + ' (' + fmt0(s.n) + ' سجل)', danger:true, icon:'trash', okText:'حذف نهائي', text:'لا يمكن التراجع عن هذه العملية — هل أنت متأكد؟' }).then(ok => {
        if (!ok) return;
        s.del();
        logOp('حذف', 'الضبط', 'حذف كل بيانات: ' + s.l + ' (' + s.n + ' سجل)');
        persist(); playSound('delete'); toast('تم حذف ' + s.l, 'ok'); renderDanger();
      });
    }));
    body.querySelector('#stFactory').addEventListener('click', () => {
      confirmDialog({ title:'إعادة ضبط المصنع', headline:'حذف كل البيانات نهائياً', danger:true, icon:'alert', okText:'متابعة', text:'سيتم حذف كل البيانات مع الاحتفاظ بحسابات الموظفين. هل أنت متأكد؟' }).then(ok => {
        if (!ok) return;
        confirmDialog({ title:'تأكيد أخير', headline:'هل تريد فعلاً إعادة ضبط المصنع؟', danger:true, icon:'alert', okText:'نعم — احذف كل شيء', text:'هذه العملية نهائية ولا يمكن التراجع عنها.' }).then(ok2 => {
          if (!ok2) return;
          const users = state.users, cnt = { user: state.meta.counters.user || users.length };
          state = defaultState();
          state.users = users; state.meta.setupDone = true; state.meta.counters.user = cnt.user;
          state.meta.session = session.userId;
          persist(true); applyTheme();
          toast('تمت إعادة ضبط المصنع — سيتم تحديث البرنامج', 'ok');
          setTimeout(() => { try{ location.reload(); }catch(e){} }, 800);
        });
      });
    });
  }
  render();
};
