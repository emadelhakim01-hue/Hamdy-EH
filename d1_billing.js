/* ================= الفاتورة الحرارية + فواتير البيع ================= */
const RECEIPT_CSS = `
.r-center{text-align:center}.r-shop{font-size:1.55em;font-weight:900;letter-spacing:.3px}.r-sub{font-weight:800;font-size:1.05em}.r-mgmt{font-weight:800}
.r-hr{border:0;border-top:1.5px dashed #000;margin:6px 0}.r-hr2{border:0;border-top:2px solid #000;margin:6px 0}
.r-split{display:flex;justify-content:space-between;gap:6px;font-size:.93em;font-weight:700}.r-split .r-right{flex:1;min-width:0}.r-split .r-left{flex:0 0 auto;text-align:left}
.r-tbl{width:100%;border-collapse:collapse;font-size:.93em;margin:3px 0}.r-tbl th{border-top:1.5px solid #000;border-bottom:1.5px solid #000;padding:3px 2px;font-weight:900;text-align:center}
.r-tbl td{padding:3px 2px;border-bottom:1px dashed #999;text-align:center;font-weight:700;vertical-align:top}.r-tbl td.r-it{text-align:right}
.r-items-title{display:flex;justify-content:space-between;font-weight:900;font-size:1em;border-top:1.5px solid #000;border-bottom:1.5px solid #000;padding:3px 0;margin:3px 0}
.r-item{padding:4px 0;border-bottom:1px dashed #999}
.r-item-top{display:flex;justify-content:space-between;gap:6px;font-weight:900;font-size:1.02em}
.r-item-name{flex:1;min-width:0}
.r-item-amt{direction:ltr;white-space:nowrap;font-variant-numeric:tabular-nums}
.r-item-mid{font-size:.9em;font-weight:700;margin-top:1px}
.r-item-dim{font-size:.84em;font-weight:700;color:#222}
.r-item-sn{font-size:.84em;font-weight:800;margin-top:1px}
.r-line{display:flex;justify-content:space-between;padding:2.5px 0;font-weight:800;font-size:1em}.r-line .rl-v{direction:ltr;font-variant-numeric:tabular-nums}
.r-line.big{font-size:1.22em;font-weight:900;border-top:2px solid #000;border-bottom:2px solid #000;padding:4px 0;margin:4px 0}
.r-words{font-weight:800;text-align:center;font-size:.96em;padding:4px 0;border-bottom:1px dashed #000}
.r-note{font-size:.9em;font-weight:700;text-align:center;line-height:1.65}.r-phone{font-size:1.3em;font-weight:900;text-align:center;letter-spacing:1px;direction:ltr}
.r-logo{width:58px;height:58px;object-fit:contain;margin:0 auto 3px;display:block;border-radius:50%}
.r-meta{font-size:.9em;font-weight:700;text-align:center;margin:3px 0}
`;
function receiptFontSize(){ return S().print.width === 58 ? 11.5 : 13; }
function printHTML(html, opts){
  opts = opts || {};
  try{
    const w = opts.width || 80;
    const f = document.createElement('iframe');
    f.setAttribute('aria-hidden', 'true');
    f.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0;visibility:hidden';
    document.body.appendChild(f);
    const doc = f.contentWindow.document;
    const css = opts.htmlMode ? 'html,body{margin:0;padding:0;background:#fff;font-family:Tahoma,Arial,sans-serif;direction:rtl} @page{size:A4;margin:10mm}'
      : `@page{size:${w}mm auto;margin:2mm} html,body{margin:0;padding:0;background:#fff} body{width:${w - 4}mm;margin:0 auto;font-family:Tahoma,Arial,sans-serif;color:#000} .receipt-paper{width:100%!important;box-shadow:none!important;border-radius:0!important;padding:1mm 0!important;font-size:${opts.fontSize || receiptFontSize()}px;line-height:1.55;background:#fff} ${RECEIPT_CSS}`;
    doc.open();
    doc.write(`<!doctype html><html dir="rtl" lang="ar"><head><meta charset="utf-8"><title>طباعة</title><style>${css}</style></head><body>${html}</body></html>`);
    doc.close();
    setTimeout(() => {
      try{ f.contentWindow.focus(); f.contentWindow.print(); }
      catch(e){ toast('تعذر فتح نافذة الطباعة هنا — افتح الملف في المتصفح لتعمل الطباعة', 'warn', 5000); }
      setTimeout(() => { try{ f.remove(); }catch(e){} }, 60000);
    }, 420);
  }catch(e){ toast('تعذرت الطباعة في هذه البيئة', 'err'); }
}
function recField(key, def){
  const r = S().receipt || {};
  const map = { shop:'tShop', sub:'tSub', mgmt:'tMgmt', note:'tNote', phone:'tPhone' };
  const v = r[map[key]];
  return (v && String(v).trim()) ? v : def;
}
function receiptHeaderHTML(){
  const st = S(), r = st.receipt || {};
  const shop = recField('shop', st.shopName), sub = recField('sub', st.shopSub), mgmt = recField('mgmt', st.mgmt);
  return `${r.showLogo !== false && st.logo ? `<img class="r-logo" src="${esc(st.logo)}" alt="">` : ''}
    <div class="r-center"><div class="r-shop">${esc(shop)}</div><div class="r-sub">${esc(sub)}</div><div class="r-mgmt">${esc(mgmt)}</div></div>`;
}
function buildReceiptHTML(doc){
  /* doc: {typeLabel, no, payLabel, ts, items:[{name,price,qty,serial}], subtotal, discount, tax, total, paid, due, words, extraRows:[{l,v}], priceLabel} */
  const st = S(), r = st.receipt || {};
  const phone = recField('phone', r.phone || st.phone);
  const note = recField('note', r.note);
  const addr1 = st.address1 || '', addr2 = st.address2 || '';
  const dateStr = arDate(doc.ts || nowTs(), true);
  const items = (doc.items || []).map((l, i) => {
    const price = num(l.price), qty = num(l.qty);
    const lt = round2(l.total != null ? num(l.total) : price * qty);
    const spec = [];
    if (l.code) spec.push('كود: ' + l.code);
    if (l.specs) spec.push(l.specs);
    return `<div class="r-item">
      <div class="r-item-top"><span class="r-item-name">${i + 1}) ${esc(l.name)}</span><span class="r-item-amt">${fmt(lt)} ج.م</span></div>
      <div class="r-item-mid">${esc(doc.priceLabel || 'سعر البيع')}: ${fmt(price)} × الكمية: ${fmtQ(qty)}</div>
      ${spec.length ? `<div class="r-item-mid r-item-dim">${esc(spec.join(' — '))}</div>` : ''}
      ${l.serial ? `<div class="r-item-sn">سيريال: <span style="direction:ltr;display:inline-block">${esc(l.serial)}</span></div>` : ''}
    </div>`;
  }).join('');
  const extra = (doc.extraRows || []).map(x => `<div class="r-line"><span>${esc(x.l)}</span><span class="rl-v">${esc(x.v)}</span></div>`).join('');
  return `<div class="receipt-paper ${st.print.width === 58 ? 'w58' : 'w80'}">
    ${receiptHeaderHTML()}
    <hr class="r-hr2">
    <div class="r-split">
      <div class="r-right">${r.showAddr === false ? '' : `<b>العنوان:</b><br>${esc(addr1)}<br>${esc(addr2)}`}</div>
      <div class="r-left"><b>نوع التحصيل:</b> ${esc(doc.payLabel || '—')}<br><b>رقم الفاتورة:</b> ${esc(doc.no)}<br><b>نوع الفاتورة:</b> ${esc(doc.typeLabel)}</div>
    </div>
    <div class="r-meta">${esc(dateStr)}</div>
    <hr class="r-hr">
    <div class="r-items-title"><span>تفاصيل الأصناف (${(doc.items || []).length})</span><span>الإجمالي</span></div>
    ${items || '<div class="r-item"><div class="r-item-mid">—</div></div>'}
    <hr class="r-hr">
    <div class="r-line"><span>الإجمالي الرقمي</span><span class="rl-v">${fmt(doc.subtotal)}</span></div>
    ${num(doc.discount) ? `<div class="r-line"><span>الخصم</span><span class="rl-v">${fmt(doc.discount)}</span></div>` : ''}
    ${num(doc.tax) ? `<div class="r-line"><span>الضريبة</span><span class="rl-v">${fmt(doc.tax)}</span></div>` : ''}
    <div class="r-line big"><span>الصافي النهائي</span><span class="rl-v">${fmt(doc.total)}</span></div>
    <div class="r-line"><span>المدفوع</span><span class="rl-v">${fmt(doc.paid)}</span></div>
    <div class="r-line"><span>المتبقي</span><span class="rl-v">${fmt(doc.due)}</span></div>
    ${extra}
    <div class="r-words">${esc(doc.words || tafqeet(doc.total))}</div>
    ${r.showNote === false ? '' : `<div class="r-note" style="margin-top:6px">${esc(note)}</div>`}
    ${r.extra ? `<div class="r-note">${esc(r.extra)}</div>` : ''}
    <hr class="r-hr">
    <div class="r-center" style="font-weight:800;font-size:.95em">رقم التواصل مع إدارة المحل</div>
    <div class="r-phone">${esc(phone)}</div>
    <div class="r-center" style="font-size:.85em;font-weight:700">شكراً لتعاملكم معنا</div>
  </div>`;
}
function receiptForInvoice(inv){
  const isSale = inv.type === 'sale';
  return buildReceiptHTML({
    typeLabel: isSale ? 'بيع' : 'شراء', no: inv.no + '', payLabel: inv.paymentLabel || PAY_LABEL[inv.payment] || '—', ts: inv.createdAt || inv.ts || nowTs(),
    items: (inv.items || []).map(l => {
      const it = itemById(l.itemId) || {};
      const specs = [];
      if ((l.kind || it.kind) === 'mobile'){
        if (it.memory) specs.push('ذاكرة ' + it.memory + '/' + (it.ram || '—'));
        if (it.color) specs.push(it.color);
        if (it.condition) specs.push(it.condition);
        if (it.bundle) specs.push(it.bundle);
      }
      return { name: l.name, price: l.price, qty: l.qty, serial: l.serial || '', code: l.code || it.code || '', specs: specs.join(' — '), total: l.total != null ? l.total : round2(num(l.price) * num(l.qty)) };
    }),
    subtotal: inv.subtotal, discount: inv.discount, tax: inv.taxAmt, total: inv.total, paid: inv.paid, due: inv.due, words: tafqeet(inv.total),
    priceLabel: isSale ? 'سعر البيع' : 'سعر الشراء',
    extraRows: inv.notes ? [{ l: 'ملاحظات', v: inv.notes }] : []
  });
}
function receiptForReturn(ret){
  return buildReceiptHTML({
    typeLabel: 'مرتجع ' + (ret.kind === 'sale' ? 'بيع' : 'شراء'), no: ret.no + '', payLabel: ret.cashRefund > 0 ? (ret.refundMethod === 'vodafone' ? 'فودافون كاش' : 'نقدي') : 'خصم من الحساب', ts: ret.createdAt || ret.ts || nowTs(),
    items: (ret.items || []).map(l => ({ name: l.name, price: l.price, qty: l.qty, serial: l.serial || '', code: l.code || '', specs: '', total: l.total != null ? l.total : round2(num(l.price) * num(l.qty)) })),
    subtotal: ret.refund, discount: 0, tax: 0, total: ret.refund, paid: ret.refund, due: 0, words: tafqeet(ret.refund),
    priceLabel: 'سعر البيع',
    extraRows: [{ l: 'الفاتورة الأصلية', v: '#' + (ret.invoiceNo || '—') }, { l: 'الطرف', v: ret.partyName || '—' }, { l: 'سبب الإرجاع', v: ret.reason || '—' }, { l: 'حالة الصنف', v: ret.condition || '—' }]
  });
}
function previewReceipt(html, title){
  const st = S();
  openModal({
    title: title || 'معاينة الفاتورة الحرارية', icon: 'printer', size: 'sm', esc: false,
    body: `<div class="receipt-stage">
        <div class="receipt-paper ${st.print.width === 58 ? 'w58' : 'w80'}" style="max-width:100%;max-height:56vh;overflow:auto">${html.replace(/^<div class="receipt-paper[^>]*>/, '').replace(/<\/div>$/, '')}</div>
        <div class="rep-note" style="margin:0">معاينة بمقاس ${st.print.width}mm — الطباعة الفعلية تتم مباشرة من البرنامج على الطابعة الحرارية بدون طباعة الأزرار أو القوائم.</div>
      </div>`,
    footer: `<span class="left" style="margin-left:auto"><button class="gbtn ghost sm" data-size type="button">${IC.gear} مقاس ${st.print.width === 58 ? '80' : '58'}mm</button></span><button class="gbtn ghost sm" data-close type="button">إغلاق</button><button class="gbtn green sm" data-print type="button">${IC.printer} طباعة</button>`,
    onMount(ref){
      ref.foot.querySelector('[data-close]').onclick = () => ref.close();
      ref.foot.querySelector('[data-print]').onclick = () => { printHTML(html, { width: st.print.width, fontSize: receiptFontSize() }); };
      ref.foot.querySelector('[data-size]').onclick = () => { state.settings.print.width = st.print.width === 58 ? 80 : 58; persist(); ref.close(); previewReceipt(html, title); };
    }
  });
}

/* ---------- أرقام الفواتير ---------- */
function nextInvoiceNo(kind){
  const inv = S().invoice;
  if (kind === 'sale') return { no: (inv.salePrefix || '') + String(inv.saleNext || inv.saleStart || 101), num: inv.saleNext || inv.saleStart || 101 };
  if (kind === 'purchase') return { no: (inv.purchasePrefix || '') + String(inv.purchaseNext || inv.purchaseStart || 101), num: inv.purchaseNext || inv.purchaseStart || 101 };
  return { no: (inv.returnPrefix || 'R-') + String(inv.returnNext || inv.returnStart || 1), num: inv.returnNext || inv.returnStart || 1 };
}
function consumeInvoiceNo(kind){
  const inv = state.settings.invoice;
  if (kind === 'sale') inv.saleNext = (inv.saleNext || inv.saleStart || 101) + 1;
  else if (kind === 'purchase') inv.purchaseNext = (inv.purchaseNext || inv.purchaseStart || 101) + 1;
  else inv.returnNext = (inv.returnNext || inv.returnStart || 1) + 1;
}
function receiptPreviewForInvoiceId(id, kind){
  const inv = state.invoices.find(v => v.id === +id && v.type === kind);
  if (inv) previewReceipt(receiptForInvoice(inv), 'معاينة فاتورة ' + (kind === 'sale' ? 'بيع' : 'شراء') + ' رقم ' + inv.no);
}

/* ---------- اختيار صنف للفاتورة ---------- */
function openItemPicker(mode, excludeIds, onPick, onNew){
  const picked = new Set();          /* أصناف محددة للإضافة الجماعية (أكثر من صنف في الفاتورة) */
  let lastArr = [];
  const m = openModal({
    title: (mode === 'sale' ? 'اختيار صنف من المخزون للبيع' : 'اختيار صنف مسجل من المخزون للشراء') + ' — يمكنك إضافة أكثر من صنف', icon: 'box', size: 'lg', esc: false,
    body: `<div class="toolbar"><div class="search">${IC.search}<input id="pkQ" placeholder="بحث بالاسم أو السيريال أو الكود"></div>
        <button class="gbtn ghost sm" id="pkAll" type="button">تحديد الكل</button>
        <span class="spacer"></span>${mode === 'purchase' && onNew ? `<button class="gbtn green sm" id="pkNew" type="button">${IC.plus} إنشاء صنف جديد مباشرة</button>` : ''}</div>
      <div class="rep-note" style="margin:0 2px 8px">لإضافة صنف واحد: اضغط عليه مباشرة. لإضافة <b>أكثر من صنف معاً</b>: علّم ✔ على الأصناف المطلوبة ثم اضغط «إضافة المحدد» — تُضاف كلها للفاتورة مرة واحدة.</div>
      <div class="picker-list" id="pkList"></div>`,
    footer: `<button class="gbtn ghost sm" data-close type="button">إغلاق</button><button class="gbtn green sm" id="pkAdd" type="button" disabled>${IC.plus} إضافة المحدد (0)</button>`,
    onMount(ref){
      ref.foot.querySelector('[data-close]').onclick = () => ref.close();
      const list = ref.modal.querySelector('#pkList'), q = ref.modal.querySelector('#pkQ');
      const addBtn = ref.foot.querySelector('#pkAdd'), allBtn = ref.modal.querySelector('#pkAll');
      if (mode === 'purchase' && onNew){ ref.modal.querySelector('#pkNew').onclick = () => { ref.close(); onNew(); }; }
      function syncAdd(){
        addBtn.disabled = !picked.size;
        addBtn.innerHTML = `${IC.plus} إضافة المحدد (${picked.size})`;
        if (allBtn) allBtn.textContent = (lastArr.length && lastArr.every(i => picked.has(i.id))) ? 'إلغاء تحديد الكل' : 'تحديد الكل';
      }
      function render(){
        const term = q.value.trim().toLowerCase();
        let arr = state.items.filter(i => {
          if (excludeIds && excludeIds.has(i.id)) return false;
          if (mode === 'sale') return i.status === 'in_stock' && (i.kind === 'mobile' ? true : num(i.qty) > 0);
          return i.kind === 'accessory' && i.status === 'in_stock';
        });
        if (term) arr = arr.filter(i => [i.name, i.serial, i.code].some(v => String(v || '').toLowerCase().includes(term)));
        lastArr = arr.slice(0, 200);
        if (!arr.length){ list.innerHTML = `<div class="empty-state" style="padding:26px 10px">${mode === 'sale' ? 'لا توجد أصناف متاحة للبيع — أضف أصنافاً للمخزون أولاً' : 'لا توجد إكسسوارات مسجلة — استخدم «إنشاء صنف جديد مباشرة»'}</div>`; syncAdd(); return; }
        list.innerHTML = lastArr.map(i => `<div class="pick-row ${picked.has(i.id) ? 'sel' : ''}" data-pick="${i.id}">
          <span class="pchk ${picked.has(i.id) ? 'on' : ''}" data-chk="${i.id}" role="checkbox" aria-checked="${picked.has(i.id) ? 'true' : 'false'}" title="تحديد لإضافة أكثر من صنف">${picked.has(i.id) ? IC.check : ''}</span>
          <span class="p-ic" style="width:34px;height:34px;border-radius:10px;display:flex;align-items:center;justify-content:center;background:${i.kind === 'mobile' ? '#eaf2ff' : '#fff6da'};border:1px solid ${i.kind === 'mobile' ? '#b5cdf5' : '#e4cf8f'}">${IC[i.kind === 'mobile' ? 'phone' : 'box']}</span>
          <span class="p-main"><b>${esc(i.name)}${i.kind === 'mobile' && i.condition ? ` <span class="badge ${COND_CLS[i.condition] || 'gray'}">${esc(i.condition)}</span>` : ''}</b>
          <small>${i.kind === 'mobile' ? 'سيريال: ' + esc(i.serial || '—') + (i.memory ? ' — ' + fmtQ(i.memory) + '/' + fmtQ(i.ram) : '') : 'كود: ' + esc(i.code) + (i.classification ? ' — ' + esc(i.classification) : '')}</small></span>
          <span class="p-side">${fmt(i.price)} ج.م${i.kind === 'accessory' ? `<br><small style="color:${num(i.qty) <= num(S().stock.lowLimit) ? '#b3261e' : '#07542f'}">متاح: ${fmtQ(i.qty)}</small>` : ''}</span>
        </div>`).join('');
        list.querySelectorAll('[data-chk]').forEach(el => el.addEventListener('click', e => {
          e.stopPropagation();
          const id = +el.dataset.chk;
          if (picked.has(id)) picked.delete(id); else picked.add(id);
          render();
        }));
        list.querySelectorAll('[data-pick]').forEach(el => el.addEventListener('click', () => {
          const it = itemById(el.dataset.pick); if (!it) return;
          ref.close(); onPick(it);          /* ضغطة على الصنف = إضافة فورية (كما كان) */
        }));
        syncAdd();
      }
      if (allBtn) allBtn.onclick = () => {
        const allOn = lastArr.length && lastArr.every(i => picked.has(i.id));
        lastArr.forEach(i => { if (allOn) picked.delete(i.id); else picked.add(i.id); });
        render();
      };
      addBtn.onclick = () => {
        if (!picked.size) return;
        const ids = lastArr.filter(i => picked.has(i.id)).map(i => i.id).concat(Array.from(picked).filter(id => !lastArr.some(i => i.id === id)));
        const n = ids.length;
        ref.close();
        ids.forEach(id => { const it = itemById(id); if (it) onPick(it); });
        try{ toast('تمت إضافة ' + n + ' صنف إلى الفاتورة', 'ok'); }catch(e){}
      };
      q.addEventListener('input', render); render();
      setTimeout(() => { try{ q.focus(); }catch(e){} }, 120);
    }
  });
}

/* ---------- عرض/تعديل/حذف فاتورة محفوظة (مشترك) ---------- */
function invoiceDetailsModal(id){
  const inv = state.invoices.find(v => v.id === +id); if (!inv) return;
  const isSale = inv.type === 'sale';
  const rows = (inv.items || []).map(l => `<tr><td>${esc(l.name)}</td><td style="direction:ltr">${esc(l.serial || '—')}</td><td class="num">${fmtQ(l.qty)}</td><td class="num">${fmt(l.price)}</td><td class="num">${fmt(l.total)}</td>${flag('hideCost') ? '' : `<td class="num">${fmt(l.cost)}</td>`}${flag('hideCost') ? '' : `<td class="num">${fmt((num(l.price) - num(l.cost)) * num(l.qty))}</td>`}</tr>`).join('');
  const rets = state.returns.filter(r => r.kind === 'sale' && r.invoiceId === inv.id && r.status !== 'deleted');
  openModal({
    title: 'تفاصيل فاتورة ' + (isSale ? 'بيع' : 'شراء') + ' رقم ' + inv.no, icon: 'receipt', size: 'xl', esc: false,
    body: `<div class="party-chosen mb14">
        <b>${esc(inv.partyName || '—')}</b> ${inv.partyType === 'customer' ? '<span class="badge blue">عميل</span>' : '<span class="badge gold">مورد</span>'} — هاتف: <b style="direction:ltr;display:inline-block">${esc(inv.partyPhone || '—')}</b> — عنوان: ${esc(inv.partyAddress || '—')}<br>
        التاريخ: <b>${esc(arDate(inv.date))}</b> — طريقة السداد: <b>${esc(inv.paymentLabel || PAY_LABEL[inv.payment] || '—')}</b> — الموظف: <b>${esc(inv.employeeName || '—')}</b> — الحالة: <span class="badge ${inv.status === 'deleted' ? 'red' : 'green'}">${inv.status === 'deleted' ? 'محذوفة' : 'محفوظة'}</span>
        ${rets.length ? `<br><span class="badge red">مرتجع: ${rets.map(r => '#' + r.no + ' (' + fmt(r.refund) + ')').join('، ')}</span>` : ''}
      </div>
      <div class="tblwrap"><table class="dtbl"><thead><tr><th>الصنف</th><th>السيريال</th><th class="num">الكمية</th><th class="num">سعر الوحدة</th><th class="num">الإجمالي</th>${flag('hideCost') ? '' : '<th class="num">التكلفة</th><th class="num">الربح</th>'}</tr></thead><tbody>${rows}</tbody></table></div>
      <div class="totals-box mt14">
        <div class="tot-line"><span>الإجمالي الرقمي</span><span class="v">${fmt(inv.subtotal)}</span></div>
        <div class="tot-line"><span>الخصم</span><span class="v">${fmt(inv.discount)}</span></div>
        ${num(inv.taxAmt) ? `<div class="tot-line"><span>الضريبة</span><span class="v">${fmt(inv.taxAmt)}</span></div>` : ''}
        <div class="tot-line big"><span>الصافي النهائي</span><span class="v">${fmt(inv.total)}</span></div>
        <div class="tot-line"><span>المدفوع</span><span class="v">${fmt(inv.paid)}</span></div>
        <div class="tot-line due"><span>المتبقي</span><span class="v">${fmt(inv.due)}</span></div>
        ${!flag('hideCost') && !flag('noInvoiceProfit') && isSale ? `<div class="tot-line"><span>ربح الفاتورة</span><span class="v" style="color:#07542f">${fmt(invoiceProfit(inv))}</span></div>` : ''}
        ${inv.notes ? `<div class="tot-line"><span>ملاحظات</span><span class="v" style="direction:rtl">${esc(inv.notes)}</span></div>` : ''}
      </div>`,
    footer: `<button class="gbtn ghost sm" data-close type="button">إغلاق</button><button class="gbtn green sm" data-print type="button">${IC.printer} طباعة / إعادة طباعة</button>${!flag('noDeleteApproved') && can('saved', 'edit') ? `<button class="gbtn gold sm" data-edit type="button">${IC.edit} تعديل</button>` : ''}${can('saved', 'delete') ? `<button class="gbtn red sm" data-del type="button">${IC.trash} حذف</button>` : ''}`,
    onMount(ref){
      ref.foot.querySelector('[data-close]').onclick = () => ref.close();
      ref.foot.querySelector('[data-print]').onclick = () => { previewReceipt(receiptForInvoice(inv), 'طباعة فاتورة رقم ' + inv.no); };
      const ed = ref.foot.querySelector('[data-edit]'); if (ed) ed.onclick = () => { ref.close(); editInvoiceModal(inv.id, () => { if (ui.tblRefresh) ui.tblRefresh(); }); };
      const dl = ref.foot.querySelector('[data-del]'); if (dl) dl.onclick = () => { ref.close(); deleteInvoice(inv.id, () => { if (ui.tblRefresh) ui.tblRefresh(); if (ui.section === 'returns') go('returns'); }); };
    }
  });
}
function editInvoiceModal(id, onDone){
  const inv = state.invoices.find(v => v.id === +id); if (!inv) return;
  if (!requirePerm('saved', 'edit', 'التعديل')) return;
  const lockSell = flag('noEditSell');
  openModal({
    title: 'تعديل فاتورة رقم ' + inv.no, icon: 'edit', size: 'lg', esc: false,
    body: `<div class="party-chosen mb14"><b>${esc(inv.partyName)}</b> — ${esc(arDate(inv.date))} — الأصناف: ${(inv.items || []).length} — لتغيير الأصناف أو الكميات احذف الفاتورة وأعد إنشائها (وفق الصلاحيات).</div>
      <div class="tblwrap"><table class="dtbl"><thead><tr><th>الصنف</th><th>السيريال</th><th class="num">الكمية</th><th class="num">سعر الوحدة ${lockSell ? '(مقفل)' : ''}</th><th class="num">الإجمالي</th></tr></thead>
      <tbody>${(inv.items || []).map((l, i) => `<tr><td>${esc(l.name)}</td><td style="direction:ltr">${esc(l.serial || '—')}</td><td class="num">${fmtQ(l.qty)}</td>
        <td class="num"><input class="price-in eit-price" data-i="${i}" type="number" step="0.01" min="0" value="${esc(l.price)}" ${lockSell ? 'disabled' : ''}></td>
        <td class="num eit-line" data-i="${i}">${fmt(num(l.price) * num(l.qty))}</td></tr>`).join('')}</tbody></table></div>
      <div class="fgrid mt14">
        <div class="fld c3"><label>الخصم</label><input id="eitDisc" type="number" step="0.01" min="0" value="${esc(inv.discount)}"></div>
        <div class="fld c3"><label>المدفوع</label><input id="eitPaid" type="number" step="0.01" min="0" value="${esc(inv.paid)}"></div>
        <div class="fld c3"><label>طريقة السداد</label><select id="eitPay">${PAY_LIST.map(([k, l]) => `<option value="${k}" ${inv.payment === k ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
        <div class="fld c3"><label>التاريخ</label><input id="eitDate" type="date" value="${esc(inv.date)}"></div>
        <div class="fld c12"><label>ملاحظات</label><input id="eitNotes" value="${esc(inv.notes || '')}"></div>
        <div class="fld c12"><div class="totals-box" id="eitTot"></div></div>
      </div>`,
    footer: `<button class="gbtn ghost sm" data-cancel type="button">إلغاء</button><button class="gbtn green sm" data-save type="button">${IC.save} حفظ التعديلات</button>`,
    onMount(ref){
      /* خصم المرتجعات المرتبطة بالفاتورة — لا يجب أن يُلغيها تعديل الفاتورة */
      const retOffsetSum = () => round2(state.returns.filter(r => r.status !== 'deleted' && r.invoiceId === inv.id && r.kind === inv.type).reduce((s, r) => s + num(r.dueOffset), 0));
      const calc = () => {
        const prices = Array.from(ref.modal.querySelectorAll('.eit-price')).map(x => num(x.value));
        let subtotal = 0;
        (inv.items || []).forEach((l, i) => { subtotal += (prices[i] || 0) * num(l.qty); const cell = ref.modal.querySelector(`.eit-line[data-i="${i}"]`); if (cell) cell.textContent = fmt((prices[i] || 0) * num(l.qty)); });
        const disc = num(ref.modal.querySelector('#eitDisc').value);
        const taxRate = S().tax.enabled ? num(S().tax.rate) : 0;
        const taxAmt = round2((subtotal - disc) * taxRate / 100);
        const total = round2(subtotal - disc + taxAmt);
        const paid = num(ref.modal.querySelector('#eitPaid').value);
        const offs = retOffsetSum();
        const due = Math.max(0, round2(total - paid - offs));
        ref.modal.querySelector('#eitTot').innerHTML = `<div class="tot-line"><span>الإجمالي الرقمي</span><span class="v">${fmt(subtotal)}</span></div><div class="tot-line"><span>الخصم</span><span class="v">${fmt(disc)}</span></div>${taxAmt ? `<div class="tot-line"><span>الضريبة (${taxRate}%)</span><span class="v">${fmt(taxAmt)}</span></div>` : ''}<div class="tot-line big"><span>الصافي</span><span class="v">${fmt(total)}</span></div><div class="tot-line"><span>المدفوع</span><span class="v">${fmt(paid)}</span></div>${offs ? `<div class="tot-line"><span>مخصوم مرتجعات مرتبطة</span><span class="v">${fmt(offs)}</span></div>` : ''}<div class="tot-line due"><span>المتبقي</span><span class="v">${fmt(due)}</span></div>`;
        return { subtotal, disc, taxAmt, total, paid, due, offs };
      };
      ref.modal.querySelectorAll('.eit-price, #eitDisc, #eitPaid').forEach(x => x.addEventListener('input', calc));
      calc();
      ref.foot.querySelector('[data-cancel]').onclick = () => ref.close();
      ref.foot.querySelector('[data-save]').onclick = () => {
        const prices = Array.from(ref.modal.querySelectorAll('.eit-price')).map(x => num(x.value));
        if (prices.some(p => p < 0)) return toast('الأسعار غير صحيحة', 'err');
        if (!lockSell && flag('noBelowCost')){ for (let i = 0; i < (inv.items || []).length; i++){ if (prices[i] < num(inv.items[i].cost)) return toast('لا يمكن البيع بأقل من التكلفة للصنف: ' + inv.items[i].name, 'err'); } }
        const { subtotal, disc, taxAmt, total, paid, due } = calc();
        if (disc < 0) return toast('الخصم غير صحيح', 'err');
        if (disc > subtotal) return toast('الخصم أكبر من إجمالي الفاتورة', 'err');
        if (subtotal > 0){ const pct = disc / subtotal * 100; if (pct > maxDisc()) return toast('حد الخصم المسموح ' + maxDisc() + '%', 'err'); }
        if (total <= 0) return toast('إجمالي الفاتورة يجب أن يكون أكبر من صفر', 'err');
        if (paid < 0 || paid > total + 0.001) return toast('المدفوع يجب ألا يزيد عن إجمالي الفاتورة', 'err');
        const old = { subtotal: inv.subtotal, discount: inv.discount, total: inv.total, paid: inv.paid, due: inv.due, payment: inv.payment, notes: inv.notes, items: (inv.items || []).map(l => l.price) };
        if (!lockSell){ (inv.items || []).forEach((l, i) => { l.price = round2(prices[i]); l.total = round2(prices[i] * num(l.qty)); }); }
        Object.assign(inv, { subtotal: round2(subtotal), discount: round2(disc), taxAmt, taxRate: S().tax.enabled ? num(S().tax.rate) : 0, total, paid: round2(paid), due, payment: ref.modal.querySelector('#eitPay').value, notes: ref.modal.querySelector('#eitNotes').value.trim(), date: ref.modal.querySelector('#eitDate').value || inv.date, editedAt: nowTs(), editedBy: curUser() ? curUser().name : '' });
        inv.paymentLabel = PAY_LABEL[inv.payment];
        if (inv.type === 'sale') inv.profit = invoiceProfit(inv);
        removeTreasuryByRef(inv.id, inv.type === 'sale' ? 'sale' : 'purchase');
        if (paid > 0){
          treasuryAdd({ dir: inv.type === 'sale' ? 'in' : 'out', amount: paid, method: inv.payment === 'vodafone' ? 'vodafone' : 'cash', source: inv.type === 'sale' ? 'sale' : 'purchase', refId: inv.id, refNo: inv.no, desc: (inv.type === 'sale' ? 'فاتورة بيع رقم ' : 'فاتورة شراء رقم ') + inv.no + ' — ' + inv.partyName, date: inv.date });
        }
        const sumText = `تعديل فاتورة ${inv.type === 'sale' ? 'بيع' : 'شراء'} رقم ${inv.no} — ${inv.partyName} — الإجمالي ${fmt(total)} — المدفوع ${fmt(paid)}`;
        logOp('تعديل', 'الفواتير المحفوظة', sumText, old, { subtotal: inv.subtotal, discount: inv.discount, total: inv.total, paid: inv.paid, due: inv.due, payment: inv.payment });
        playSound('save'); toast('تم حفظ تعديلات الفاتورة', 'ok'); ref.close();
        if (onDone) onDone();
      };
    }
  });
}
function deleteInvoice(id, onDone){
  const inv = state.invoices.find(v => v.id === +id); if (!inv) return;
  if (!requirePerm('saved', 'delete', 'الحذف')) return;
  if (flag('noDeleteApproved')){ toast('غير مسموح بحذف الفواتير بعد اعتمادها — راجع المدير', 'err', 4200); return; }
  const rets = state.returns.filter(r => r.kind === inv.type && r.invoiceId === inv.id && r.status !== 'deleted');
  if (rets.length){ toast('لا يمكن حذف الفاتورة لوجود مرتجعات مرتبطة بها', 'err', 4200); return; }
  confirmDialog({
    title: 'حذف فاتورة', headline: `حذف فاتورة ${inv.type === 'sale' ? 'بيع' : 'شراء'} رقم ${inv.no}`, danger: true, icon: 'trash', okText: 'حذف نهائي',
    text: `الطرف: ${esc(inv.partyName)} — الإجمالي: ${fmt(inv.total)}<br>سيتم عكس أثر الفاتورة على المخزون والخزنة والحسابات تلقائياً.`
  }).then(ok => {
    if (!ok) return;
    // عكس أثر المخزون
    (inv.items || []).forEach(l => {
      const it = itemById(l.itemId); if (!it) return;
      if (it.kind === 'mobile'){ if (inv.type === 'sale' && it.status === 'sold'){ it.status = 'in_stock'; } else if (inv.type === 'purchase' && it.status === 'in_stock'){ it.status = 'returned'; } }
      else { if (inv.type === 'sale') it.qty = num(it.qty) + num(l.qty); else { it.qty = Math.max(0, num(it.qty) - num(l.qty)); hkStockAlert(it, { ref: 'حذف فاتورة شراء ' + inv.no }); } }
    });
    removeTreasuryByRef(inv.id, inv.type === 'sale' ? 'sale' : 'purchase');
    const idx = state.invoices.findIndex(v => v.id === inv.id);
    const old = JSON.parse(JSON.stringify(state.invoices[idx]));
    state.invoices.splice(idx, 1);
    logOp('حذف', 'الفواتير المحفوظة', `حذف فاتورة ${inv.type === 'sale' ? 'بيع' : 'شراء'} رقم ${inv.no} — ${inv.partyName} — ${fmt(inv.total)} ج.م`, old, '');
    playSound('delete'); toast('تم حذف الفاتورة وعكس أثرها بالكامل', 'ok');
    if (onDone) onDone();
  });
}

/* ---------- صفحة فاتورة بيع ---------- */
VIEWS.sale = function(root){
  if (!can('sale', 'add') && !can('sale', 'view')){ root.innerHTML = lockHTML('فواتير البيع'); return; }
  const draft = { partyType: 'customer', checked: {}, items: [], pay: 'cash' };
  const numNo = nextInvoiceNo('sale');
  root.innerHTML = pageHead('sale', `<span class="badge gold" style="font-size:14px;padding:8px 16px">رقم الفاتورة التالي: ${esc(numNo.no)}</span><button class="gbtn ghost sm" id="saleToSaved" type="button">${IC.archive} الفواتير المحفوظة</button>`) +
    `<div class="inv-grid">
      <div class="panel gold-line" style="margin-bottom:0">
        <h3 class="sec">${IC.users} بيانات الطرف <span class="sub">عميل أو مورد — مع إمكانية تحديد أكثر من طرف</span></h3>
        <div class="tabs" style="margin-bottom:10px" id="salePartyTabs">
          <button class="tab active" data-pt="customer" type="button">${IC.users} عميل</button>
          <button class="tab" data-pt="supplier" type="button">${IC.truck} مورد</button>
        </div>
        <div class="toolbar" style="margin-bottom:8px">
          <div class="search">${IC.search}<input id="salePartyQ" placeholder="بحث بالاسم أو الهاتف"></div>
          <button class="gbtn ghost sm" id="salePartyAll" type="button">تحديد الكل</button>
          <button class="gbtn ghost sm" id="salePartyNone" type="button">إلغاء التحديد</button>
          <button class="gbtn gold iconbtn" id="saleAddParty" title="إضافة عميل/مورد جديد" type="button">${IC.plus}</button>
        </div>
        <div class="picker-list" id="salePartyList" style="max-height:220px"></div>
        <div class="party-chosen" id="salePartyInfo">لم يتم اختيار طرف بعد — اختر عميلاً أو مورداً من القائمة</div>
      </div>
      <div class="panel gold-line" style="margin-bottom:0">
        <h3 class="sec">${IC.cash} السداد والملاحظات</h3>
        <div class="fld mb14"><label>طريقة السداد <span class="req">*</span></label>
          <div class="radio-row" id="salePayRow">${PAY_LIST.filter(([k]) => S().payments[k] !== false).map(([k, l]) => `<label class="radio-pill"><input type="radio" name="salePay" value="${k}" ${k === 'cash' ? 'checked' : ''}>${l}</label>`).join('')}</div>
        </div>
        <div class="fgrid">
          <div class="fld c6"><label>اسم الموظف</label><select id="saleEmp">${state.users.filter(u => u.active !== false).map(u => `<option value="${u.id}" ${curUser() && u.id === curUser().id ? 'selected' : ''}>${esc(u.name)}</option>`).join('')}</select></div>
          <div class="fld c6"><label>التاريخ (تلقائي)</label><input id="saleDate" type="date" value="${today()}"></div>
          <div class="fld c4"><label>مبلغ الخصم</label><input id="saleDisc" type="number" step="0.01" min="0" value="0"></div>
          <div class="fld c4"><label>المدفوع</label><input id="salePaid" type="number" step="0.01" min="0" value="0"></div>
          <div class="fld c4"><label>المتبقي (تلقائي)</label><input id="saleDue" readonly value="0.00"></div>
          <div class="fld c12"><label>ملاحظات</label><input id="saleNotes" placeholder="ملاحظات الفاتورة (اختياري)"></div>
          ${flag('noBelowCost') ? '<div class="fld c12"><span class="hint" style="color:#b3261e">⚠ صلاحيتك تمنع البيع بسعر أقل من التكلفة</span></div>' : ''}
          ${maxDisc() !== Infinity ? `<div class="fld c12"><span class="hint">حد الخصم المسموح لحسابك: ${maxDisc()}%</span></div>` : ''}
        </div>
        <div class="totals-box mt14" id="saleTotals"></div>
      </div>
    </div>
    <div class="panel gold-line mt14">
      <h3 class="sec">${IC.box} أصناف الفاتورة
        <span class="sub">عند اختيار الصنف تظهر بياناته تلقائياً: الاسم والسيريال وسعر البيع والكمية والإجمالي</span>
        <span class="spacer" style="flex:1"></span>
        <button class="gbtn green sm" id="saleAddItem" type="button">${IC.plus} إضافة صنف للفاتورة</button>
      </h3>
      <div id="saleItemsHost"></div>
      <div class="form-actions">
        <button class="gbtn green lg" id="saleSave" type="button">${IC.save} حفظ فاتورة البيع</button>
        <button class="gbtn ghost" id="saleReset" type="button">${IC.refresh} فاتورة جديدة</button>
      </div>
    </div>`;
  const $r = root;
  const partyList = $r.querySelector('#salePartyList'), partyInfo = $r.querySelector('#salePartyInfo'), itemsHost = $r.querySelector('#saleItemsHost');
  function partyArr(){ return draft.partyType === 'customer' ? state.customers : state.suppliers; }
  function renderPartyList(){
    const term = $r.querySelector('#salePartyQ').value.trim().toLowerCase();
    let arr = partyArr();
    if (term) arr = arr.filter(p => [p.name, p.phone].some(v => String(v || '').toLowerCase().includes(term)));
    if (!arr.length){ partyList.innerHTML = `<div class="empty-state" style="padding:20px 10px">لا يوجد ${draft.partyType === 'customer' ? 'عملاء' : 'موردون'} مسجلون — استخدم زر + للإضافة</div>`; }
    else {
      partyList.innerHTML = arr.map(p => {
        const bal = draft.partyType === 'customer' ? customerBalance(p.id) : supplierBalance(p.id);
        const hidden = draft.partyType === 'customer' ? flag('noCustBal') : flag('noSupBal');
        return `<label class="pick-row ${draft.checked[p.id] ? 'sel' : ''}" data-prow="${p.id}">
          <input type="checkbox" data-pchk="${p.id}" ${draft.checked[p.id] ? 'checked' : ''}>
          <span class="p-main"><b>${esc(p.name)}</b><small>${esc(p.phone || '—')} ${p.address ? '— ' + esc(p.address) : ''}</small></span>
          <span class="p-side">${hidden ? '' : (Math.abs(bal) < 0.005 ? 'مسدد' : (bal > 0 ? 'عليه ' : 'ليه ') + fmt(Math.abs(bal)))}</span>
        </label>`;
      }).join('');
      partyList.querySelectorAll('[data-pchk]').forEach(c => c.addEventListener('change', () => {
        const id = +c.dataset.pchk;
        if (c.checked) draft.checked[id] = true; else delete draft.checked[id];
        renderPartyList(); renderPartyInfo();
      }));
    }
    $r.querySelector('#saleAddParty').title = 'إضافة ' + (draft.partyType === 'customer' ? 'عميل' : 'مورد') + ' جديد';
  }
  function primaryPartyId(){
    const ids = Object.keys(draft.checked).map(Number).sort((a, b) => a - b);
    return ids.length ? ids[0] : null;
  }
  function renderPartyInfo(){
    const ids = Object.keys(draft.checked).map(Number);
    if (!ids.length){ partyInfo.innerHTML = 'لم يتم اختيار طرف بعد — اختر من القائمة أعلاه (يمكن تحديد أكثر من طرف، ويُعتبر أول طرف هو الطرف الرئيسي للفاتورة)'; return; }
    const p = partyArr().find(x => x.id === ids[0]);
    if (!p) return;
    const bal = draft.partyType === 'customer' ? customerBalance(p.id) : supplierBalance(p.id);
    const hidden = draft.partyType === 'customer' ? flag('noCustBal') : flag('noSupBal');
    partyInfo.innerHTML = `<b>${esc(p.name)}</b> ${ids.length > 1 ? `<span class="badge gold">+${ids.length - 1} طرف آخر محدد</span>` : ''}<br>
      رقم الهاتف: <b style="direction:ltr;display:inline-block">${esc(p.phone || '—')}</b> — العنوان: ${esc(p.address || '—')}<br>
      الرصيد الحالي: <b>${hidden ? 'مخفي' : balanceText(bal)}</b>${ids.length > 1 ? `<br><span class="small muted">سيتم إرسال الإشعارات لجميع الأطراف المحددة، وتُسجل الفاتورة على الطرف الرئيسي: ${esc(p.name)}</span>` : ''}`;
  }
  $r.querySelectorAll('#salePartyTabs .tab').forEach(t => t.addEventListener('click', () => {
    $r.querySelectorAll('#salePartyTabs .tab').forEach(x => x.classList.toggle('active', x === t));
    draft.partyType = t.dataset.pt; draft.checked = {}; renderPartyList(); renderPartyInfo();
  }));
  $r.querySelector('#salePartyQ').addEventListener('input', renderPartyList);
  $r.querySelector('#salePartyAll').addEventListener('click', () => { partyArr().forEach(p => draft.checked[p.id] = true); renderPartyList(); renderPartyInfo(); });
  $r.querySelector('#salePartyNone').addEventListener('click', () => { draft.checked = {}; renderPartyList(); renderPartyInfo(); });
  $r.querySelector('#saleAddParty').addEventListener('click', () => quickPartyModal(draft.partyType, rec => { draft.checked[rec.id] = true; renderPartyList(); renderPartyInfo(); }));

  function refreshDatalistLocal(){ refreshDatalist('itemName'); }
  function renderItems(){
    if (!draft.items.length){ itemsHost.innerHTML = `<div class="empty-state"><div class="es-ic">${IC.box}</div>لم تضف أصنافاً بعد — اضغط «إضافة صنف للفاتورة» واختر من المخزون</div>`; calcTotals(); return; }
    itemsHost.innerHTML = `<div class="tblwrap"><table class="dtbl"><thead><tr><th>#</th><th>الصنف</th><th>السيريال / الكود</th><th class="num">المتاح</th><th class="num">الكمية</th><th class="num">سعر البيع ${flag('noEditSell') ? '(مقفل)' : ''}</th><th class="num">الإجمالي</th><th></th></tr></thead><tbody>
      ${draft.items.map((l, i) => {
        const it = itemById(l.itemId);
        const avail = it ? (it.kind === 'mobile' ? 1 : num(it.qty)) : 0;
        return `<tr>
          <td class="num">${i + 1}</td>
          <td><b>${esc(l.name)}</b> <span class="badge ${l.kind === 'mobile' ? 'blue' : 'gold'}">${l.kind === 'mobile' ? 'موبايل' : 'إكسسوار'}</span>${l.kind === 'mobile' && it && it.condition ? ` <span class="badge ${COND_CLS[it.condition] || 'gray'}">${esc(it.condition)}</span>` : ''}</td>
          <td style="direction:ltr">${esc(l.kind === 'mobile' ? (l.serial || '—') : l.code)}</td>
          <td class="num">${l.kind === 'mobile' ? '1' : fmtQ(avail)}</td>
          <td class="num">${l.kind === 'mobile' ? `<b>1</b>` : `<input class="qty-in si-qty" data-i="${i}" type="number" min="1" max="${avail}" value="${l.qty}">`}</td>
          <td class="num"><input class="price-in si-price" data-i="${i}" type="number" step="0.01" min="0" value="${l.price}" ${flag('noEditSell') ? 'disabled' : ''}></td>
          <td class="num" data-line="${i}" style="font-weight:900">${fmt(num(l.price) * num(l.qty))}</td>
          <td><button class="gbtn red iconbtn" data-rm="${i}" type="button" title="حذف من الفاتورة">${IC.trash}</button></td>
        </tr>`;
      }).join('')}</tbody></table></div>`;
    itemsHost.querySelectorAll('.si-qty').forEach(inp => inp.addEventListener('input', () => {
      const i = +inp.dataset.i, it = itemById(draft.items[i].itemId);
      const max = it && it.kind === 'accessory' ? num(it.qty) : 1;
      let v = Math.floor(num(inp.value)); if (v < 1) v = 1; if (v > max){ v = max; inp.value = v; toast('الكمية المتاحة بالمخزون ' + max + ' فقط — لا يمكن بيع كمية غير موجودة', 'warn'); }
      draft.items[i].qty = v; updateLine(i);
    }));
    itemsHost.querySelectorAll('.si-price').forEach(inp => inp.addEventListener('input', () => {
      const i = +inp.dataset.i; draft.items[i].price = round2(num(inp.value)); updateLine(i);
    }));
    itemsHost.querySelectorAll('[data-rm]').forEach(b => b.addEventListener('click', () => { draft.items.splice(+b.dataset.rm, 1); renderItems(); }));
    calcTotals();
  }
  function updateLine(i){
    const l = draft.items[i]; const cell = itemsHost.querySelector(`[data-line="${i}"]`);
    if (cell) cell.textContent = fmt(num(l.price) * num(l.qty));
    calcTotals();
  }
  function calcTotals(){
    const subtotal = round2(draft.items.reduce((s, l) => s + num(l.price) * num(l.qty), 0));
    const disc = Math.max(0, num($r.querySelector('#saleDisc').value));
    const taxRate = S().tax.enabled ? num(S().tax.rate) : 0;
    const taxAmt = round2((subtotal - disc) * taxRate / 100);
    const total = round2(subtotal - disc + taxAmt);
    let paid = num($r.querySelector('#salePaid').value);
    const pay = (($r.querySelector('input[name=salePay]:checked') || {}).value) || draft.pay;
    if (pay === 'credit' && $r.querySelector('#salePaid').value === '0') paid = 0;
    const due = round2(total - paid);
    $r.querySelector('#saleDue').value = fmt(Math.max(0, due));
    $r.querySelector('#saleTotals').innerHTML = `
      <div class="tot-line"><span>الإجمالي الرقمي</span><span class="v">${fmt(subtotal)}</span></div>
      <div class="tot-line"><span>الخصم</span><span class="v">${fmt(disc)}</span></div>
      ${taxRate ? `<div class="tot-line"><span>الضريبة (${taxRate}%)</span><span class="v">${fmt(taxAmt)}</span></div>` : ''}
      <div class="tot-line big"><span>إجمالي الفاتورة</span><span class="v">${fmt(total)}</span></div>
      <div class="tot-line"><span>المدفوع</span><span class="v">${fmt(paid)}</span></div>
      <div class="tot-line due"><span>المتبقي</span><span class="v">${fmt(Math.max(0, due))}</span></div>
      <div class="tot-line"><span>عدد الأصناف</span><span class="v">${fmtQ(draft.items.reduce((s, l) => s + num(l.qty), 0))}</span></div>`;
    return { subtotal, disc, taxRate, taxAmt, total, paid, due, pay };
  }
  ['#saleDisc', '#salePaid'].forEach(sel => $r.querySelector(sel).addEventListener('input', calcTotals));
  $r.querySelectorAll('input[name=salePay]').forEach(r => r.addEventListener('change', calcTotals));
  $r.querySelector('#saleAddItem').addEventListener('click', () => {
    openItemPicker('sale', new Set(draft.items.map(l => l.itemId)), it => {
      if (it.kind === 'mobile'){
        if (it.status !== 'in_stock'){ toast('هذا الجهاز غير متاح للبيع (مباع بالفعل أو غير متاح)', 'err'); return; }
        if (draft.items.some(l => l.itemId === it.id)){ toast('الجهاز مضاف بالفعل للفاتورة', 'warn'); return; }
        draft.items.push({ itemId: it.id, kind: 'mobile', name: it.name, code: it.code, serial: it.serial, qty: 1, price: round2(num(it.price)), cost: num(it.cost), condition: it.condition });
      } else {
        draft.items.push({ itemId: it.id, kind: 'accessory', name: it.name, code: it.code, serial: '', qty: 1, price: round2(num(it.price)), cost: num(it.cost) });
      }
      renderItems();
    });
  });
  $r.querySelector('#saleToSaved').addEventListener('click', () => go('saved'));
  $r.querySelector('#saleReset').addEventListener('click', () => go('sale'));
  function saveSale(){
    if (!requirePerm('sale', 'add', 'إنشاء')) return;
    const pid = primaryPartyId();
    if (!pid) return toast('اختر العميل أو المورد أولاً', 'err');
    if (!draft.items.length) return toast('أضف صنفاً واحداً على الأقل للفاتورة', 'err');
    const party = partyArr().find(p => p.id === pid);
    const t = calcTotals();
    if (t.disc < 0) return toast('الخصم غير صحيح', 'err');
    if (t.disc > t.subtotal) return toast('الخصم أكبر من إجمالي الفاتورة', 'err');
    if (t.subtotal > 0 && (t.disc / t.subtotal * 100) > maxDisc()) return toast('تجاوزت حد الخصم المسموح (' + maxDisc() + '%)', 'err', 4000);
    if (t.paid < 0 || t.paid > t.total + 0.001) return toast('المدفوع يجب ألا يزيد عن إجمالي الفاتورة', 'err');
    if (t.total <= 0) return toast('إجمالي الفاتورة يجب أن يكون أكبر من صفر', 'err');
    // التحقق من المخزون
    for (const l of draft.items){
      const it = itemById(l.itemId);
      if (!it) return toast('صنف غير موجود: ' + l.name + ' — أعد إضافته', 'err');
      if (it.kind === 'mobile'){
        if (it.status !== 'in_stock') return toast('الجهاز «' + it.name + '» (سيريال ' + it.serial + ') غير متاح — مباع بالفعل أو غير موجود بالمخزون', 'err', 4600);
      } else {
        if (num(it.qty) < num(l.qty)) return toast('الكمية المتاحة من «' + it.name + '» هي ' + it.qty + ' فقط — لا يمكن بيع أصناف غير موجودة بالمخزون', 'err', 4600);
      }
      if (flag('noBelowCost') && num(l.price) < num(it.cost)) return toast('لا يمكن البيع بأقل من التكلفة للصنف: ' + it.name, 'err', 4200);
      if (num(l.price) < 0) return toast('سعر البيع غير صحيح', 'err');
    }
    const invNo = nextInvoiceNo('sale');
    consumeInvoiceNo('sale');
    const emp = state.users.find(u => u.id === +$r.querySelector('#saleEmp').value);
    const date = $r.querySelector('#saleDate').value || today();
    const ids = Object.keys(draft.checked).map(Number);
    const items = draft.items.map(l => {
      const it = itemById(l.itemId);
      return { itemId: l.itemId, code: it.code, name: it.name, serial: it.serial || '', kind: l.kind, qty: num(l.qty), price: round2(num(l.price)), cost: num(it.cost), total: round2(num(l.price) * num(l.qty)) };
    });
    const inv = {
      id: nid('invoiceSale'), no: invNo.no, noNum: invNo.num, type: 'sale', partyType: draft.partyType, partyIds: ids, partyId: pid,
      partyName: party.name, partyPhone: party.phone || '', partyAddress: party.address || '',
      items, subtotal: t.subtotal, discount: t.disc, taxRate: t.taxRate, taxAmt: t.taxAmt, total: t.total, paid: t.paid, due: Math.max(0, t.due),
      payment: t.pay, paymentLabel: PAY_LABEL[t.pay], employeeId: emp ? emp.id : null, employeeName: emp ? emp.name : (curUser() ? curUser().name : ''),
      notes: $r.querySelector('#saleNotes').value.trim(), date, ts: nowTs(), createdAt: nowTs(), status: 'saved', by: curUser() ? curUser().name : ''
    };
    inv.profit = invoiceProfit(inv);
    state.invoices.push(inv);
    // خصم الكمية من المخزون + تسجيل حركة الخروج + تنبيه فوري عند نفاد الكمية أو الوصول لحد الطلب
    const stockAlerts = [];
    items.forEach(l => {
      const it = itemById(l.itemId);
      if (it.kind === 'mobile'){ it.status = 'sold'; }
      else { it.qty = num(it.qty) - num(l.qty); if (it.qty < 0) it.qty = 0; const al = hkStockAlert(it, { ref: 'فاتورة بيع ' + inv.no }); if (al) stockAlerts.push(al); }
    });
    // الخزنة
    if (t.paid > 0){ treasuryAdd({ dir:'in', amount: t.paid, method: t.pay === 'vodafone' ? 'vodafone' : 'cash', source:'sale', refId: inv.id, refNo: inv.no, desc: `فاتورة بيع رقم ${inv.no} — ${party.name}`, date }); }
    // الإشعارات
    const vars = { 'الاسم': party.name, 'رقم': inv.no, 'المبلغ': fmt(t.total), 'المتبقي': fmt(inv.due) };
    ids.forEach(id => { const p = partyArr().find(x => x.id === id); if (p) notifyEvent('sale', vars, { name: p.name, phone: p.phone, type: draft.partyType, id: p.id }); });
    if (inv.due > 0) ids.forEach(id => { const p = partyArr().find(x => x.id === id); if (p) notifyEvent('debt', { 'الاسم': p.name, 'المبلغ': fmt(inv.due) }, { name: p.name, phone: p.phone, type: draft.partyType, id: p.id }); });
    logOp('بيع', 'فواتير البيع', `فاتورة بيع رقم ${inv.no} — ${party.name} — ${fmt(t.total)} ج.م (${inv.paymentLabel}) — ${items.length} صنف — المتبقي ${fmt(inv.due)}`, '', { no: inv.no, party: party.name, total: inv.total, paid: inv.paid, due: inv.due, items: items.length });
    playSound('invoice'); playSound('sale');
    setTimeout(() => { go('sale'); }, 50);
    centerDialog({
      icon: 'check', title: 'تم حفظ فاتورة البيع بنجاح', winTitle: 'فاتورة بيع رقم ' + inv.no,
      html: `<div class="cd-box">
          <b>رقم الفاتورة:</b> ${esc(inv.no)} — <b>الطرف:</b> ${esc(inv.partyName)}<br>
          <b>عدد الأصناف:</b> ${items.length} — <b>الإجمالي:</b> ${fmt(inv.total)} ج.م — <b>المدفوع:</b> ${fmt(inv.paid)} — <b>المتبقي:</b> ${fmt(inv.due)}<br>
          <b>طريقة السداد:</b> ${esc(inv.paymentLabel)} — <b>تم خصم الكميات من المخزون وتسجيل حركة الخروج وتحديث الخزنة وحساب الطرف والتقارير.</b>
          ${stockAlerts.length ? `<div class="card-warn" style="margin-top:8px;text-align:right">${stockAlerts.map(x => '⚠ ' + esc(x)).join('<br>')}</div>` : ''}
        </div>`,
      buttons: [
        { label:'طباعة الفاتورة', cls:'green', icon:'printer', onClick: () => previewReceipt(receiptForInvoice(inv), 'فاتورة بيع رقم ' + inv.no) },
        { label:'فاتورة جديدة', cls:'gold', icon:'plus', onClick: () => go('sale') },
        { label:'الفواتير المحفوظة', cls:'ghost', icon:'archive', onClick: () => go('saved') }
      ]
    });
  }
  $r.querySelector('#saleSave').addEventListener('click', saveSale);
  setFab(saveSale, 'حفظ فاتورة البيع');
  renderPartyList(); renderPartyInfo(); renderItems();
};

/* ================= الطباعة (شاشة مستقلة) ================= */
VIEWS.printing = function(root){
  const F = ui.filters.printing = Object.assign({ q:'', type:'all' }, ui.filters.printing || {});
  root.innerHTML = pageHead('printing', `<button class="gbtn blue sm" id="prCsv" type="button">${IC.download} تصدير سجل الطباعة</button>`) +
    `<div class="panel gold-line">
      <h3 class="sec">${IC.printer} طباعة الفواتير الحرارية <span class="sub">تصميم موحّد 80mm / 58mm — نفس التصميم الأصلي عند إعادة الطباعة</span></h3>
      <div class="split-2">
        <div>
          <div class="fgrid">
            <div class="fld c6"><label>مقاس الطباعة الحرارية</label>
              <div class="radio-row">
                <label class="radio-pill"><input type="radio" name="prW" value="80" ${S().print.width !== 58 ? 'checked' : ''}> 80mm</label>
                <label class="radio-pill"><input type="radio" name="prW" value="58" ${S().print.width === 58 ? 'checked' : ''}> 58mm</label>
              </div>
            </div>
            <div class="fld c6"><label>حجم الخط (px)</label><input id="prFont" type="number" min="9" max="18" value="${esc(S().print.fontSize || receiptFontSize())}"></div>
            <div class="fld c12"><label>بحث في الفواتير (رقم الفاتورة / اسم الطرف / الصنف / السيريال)</label><input id="prQ" value="${esc(F.q)}" placeholder="ابحث لاختيار فاتورة للطباعة أو إعادة الطباعة"></div>
          </div>
          <div class="toolbar mt8">
            <select id="prType"><option value="all">كل الفواتير</option><option value="sale">فواتير البيع</option><option value="purchase">فواتير الشراء</option><option value="return">المرتجعات</option></select>
            <button class="gbtn green sm" id="prSaveSet" type="button">${IC.save} حفظ إعدادات الطباعة</button>
            <button class="gbtn gold sm" id="prTest" type="button">${IC.printer} طباعة تجريبية</button>
            <button class="gbtn ghost sm" id="prGoSettings" type="button">${IC.gear} تعديل تصميم الفاتورة (الضبط)</button>
          </div>
        </div>
        <div class="party-chosen" style="font-size:13px">
          <b>مكونات الفاتورة الحرارية:</b><br>
          أعلى الفاتورة: اسم المحل + «لتجارة الموبيلات الجديدة وكسر الزيرو» + «إدارة الشيخ عمرو الحكيم»<br>
          يمين: العنوان (البحيرة - كفر الدوار - سيدي غازي — شارع بنك التنمية والائتمان الزراعي) — يسار: نوع التحصيل ورقم الفاتورة ونوعها — التاريخ والوقت تلقائي بالتاريخ العربي<br>
          الجدول: الصنف / سعر البيع / الكمية / سيريال الجهاز — ثم الإجمالي والخصم والصافي والمدفوع والمتبقي والمبلغ بالحروف<br>
          أسفل الفاتورة: الملحوظة + رقم التواصل 01044760908 — ولا تُطبع الأزرار أو القوائم إطلاقاً.
        </div>
      </div>
    </div>
    <div class="panel tight">
      <div class="toolbar" style="margin-bottom:10px"><span class="cnt" id="prCnt"></span><span class="spacer"></span></div>
      <div id="prHost"></div>
    </div>`;
  const $r = root, host = $r.querySelector('#prHost');
  $r.querySelector('#prType').value = F.type;
  function allDocs(){
    const rows = [];
    state.invoices.forEach(v => { if (v.status !== 'deleted') rows.push({ kind: v.type, id: v.id, no: v.no, party: v.partyName, date: v.date, total: v.total, itemsText: (v.items || []).map(l => l.name + ' ' + (l.serial || '')).join(' '), isReturn: false }); });
    state.returns.forEach(r => { if (r.status !== 'deleted') rows.push({ kind: 'return', id: r.id, no: r.no, party: r.partyName, date: r.date, total: r.refund, itemsText: (r.items || []).map(l => l.name + ' ' + (l.serial || '')).join(' '), isReturn: true }); });
    let arr = rows;
    if (F.type !== 'all') arr = arr.filter(x => x.kind === F.type);
    const q = F.q.trim().toLowerCase();
    if (q) arr = arr.filter(x => [String(x.no), x.party, x.itemsText].some(v => String(v || '').toLowerCase().includes(q)));
    return arr.sort((a, b) => String(b.date).localeCompare(String(a.date)));
  }
  function refresh(){
    const arr = allDocs();
    $r.querySelector('#prCnt').textContent = `${fmt0(arr.length)} مستند للطباعة`;
    host.innerHTML = `<div class="tblwrap"><table class="dtbl"><thead><tr><th>رقم الفاتورة</th><th>النوع</th><th>الطرف</th><th>التاريخ</th><th class="num">الإجمالي</th><th>الأصناف</th><th>الإجراءات</th></tr></thead><tbody>
      ${arr.map(x => `<tr><td><b>${esc(x.no)}</b></td><td><span class="badge ${x.kind === 'sale' ? 'gold' : x.kind === 'purchase' ? 'blue' : 'red'}">${x.kind === 'sale' ? 'بيع' : x.kind === 'purchase' ? 'شراء' : 'مرتجع'}</span></td><td>${esc(x.party || '—')}</td><td>${esc(arDate(x.date))}</td><td class="num">${fmt(x.total)}</td><td class="small muted" style="max-width:280px;overflow:hidden;text-overflow:ellipsis">${esc(x.itemsText || '—')}</td>
      <td class="acts"><div class="act-row"><button class="gbtn green sm" data-pr="${x.kind}:${x.id}" data-ret="${x.isReturn ? 1 : 0}" type="button">${IC.printer} معاينة وطباعة</button></div></td></tr>`).join('') || `<tr><td colspan="7" class="empty">لا توجد فواتير محفوظة بعد</td></tr>`}
      </tbody></table></div>`;
    host.querySelectorAll('[data-pr]').forEach(b => b.addEventListener('click', () => {
      const [kind, id] = b.dataset.pr.split(':');
      if (b.dataset.ret === '1'){ const ret = state.returns.find(r => r.id === +id); if (ret) previewReceipt(receiptForReturn(ret), 'معاينة مرتجع رقم ' + ret.no); }
      else receiptPreviewForInvoiceId(id, kind);
    }));
  }
  $r.querySelector('#prQ').addEventListener('input', e => { F.q = e.target.value; refresh(); });
  $r.querySelector('#prType').addEventListener('change', e => { F.type = e.target.value; refresh(); });
  $r.querySelector('#prSaveSet').addEventListener('click', () => {
    const w = (($r.querySelector('input[name=prW]:checked') || {}).value) || '80';
    state.settings.print.width = +w;
    state.settings.print.fontSize = Math.max(9, Math.min(18, num($r.querySelector('#prFont').value) || 13));
    persist(); toast('تم حفظ إعدادات الطباعة — المقاس ' + w + 'mm', 'ok'); playSound('save');
  });
  $r.querySelector('#prTest').addEventListener('click', () => {
    const html = buildReceiptHTML({ typeLabel:'بيع', no:'TEST-101', payLabel:'نقدي', ts: nowTs(), items:[{ name:'جهاز تجريبي — اختبار الطباعة', price: 100, qty: 1, serial: '0000000000000' }, { name:'صنف إضافي', price: 50, qty: 2, serial: '—' }], subtotal: 200, discount: 10, tax: 0, total: 190, paid: 190, due: 0, words: tafqeet(190) });
    previewReceipt(html, 'طباعة تجريبية');
  });
  $r.querySelector('#prGoSettings').addEventListener('click', () => { ui.settingsTab = 'receipt'; go('settings'); });
  $r.querySelector('#prCsv').addEventListener('click', () => exportCSV('سجل_الطباعة.csv', ['رقم', 'النوع', 'الطرف', 'التاريخ', 'الإجمالي'], allDocs().map(x => [x.no, x.kind === 'sale' ? 'بيع' : x.kind === 'purchase' ? 'شراء' : 'مرتجع', x.party, x.date, x.total])));
  ui.tblRefresh = refresh;
  refresh();
};
