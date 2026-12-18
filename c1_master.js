/* ================= العمليات المشتركة + الموبيلات + الإكسسوارات ================= */
const round2 = n => Math.round((+n || 0) * 100) / 100;
const COND_LIST = ['جديد', 'كسر زيرو', 'مستعمل', 'مرتجع'];
const COND_CLS = { 'جديد':'green', 'كسر زيرو':'blue', 'مستعمل':'gold', 'مرتجع':'red' };
const BUNDLE_LIST = ['كرتونة', 'شاحن', 'كرتونة وشاحن', 'شاحن بدون كرتونة', 'كرتونة بدون شاحن'];
const PAY_LIST = [['cash','نقدي'], ['credit','آجل'], ['install','تقسيط'], ['vodafone','فودافون كاش']];
const PAY_LABEL = { cash:'نقدي', credit:'آجل', install:'تقسيط', vodafone:'فودافون كاش' };
const ITEM_STATUS_LABEL = { in_stock:'متاح بالمخزون', sold:'مباع', damaged:'تالف', returned:'مرتجع للمورد', out:'غير متاح' };
const EXPENSE_TYPES = ['كهرباء', 'إيجار', 'الإنترنت', 'البيت', 'مصروف شخصي', 'الرواتب', 'المواصلات', 'الصيانة', 'مصروفات متنوعة'];
const deviceTypes = () => Object.keys(state.models || {});
const itemCode = (id, kind) => (kind === 'mobile' ? 'MOB-' : 'ACC-') + String(idShort(id)).padStart(4, '0');
const itemById = id => state.items.find(i => i.id === +id);
const findItemBySerial = s => { s = String(s || '').trim().toLowerCase(); if (!s) return null; return state.items.find(i => String(i.serial || '').trim().toLowerCase() === s); };
const findItemByCode = c => { c = String(c || '').trim().toLowerCase(); if (!c) return null; return state.items.find(i => String(i.code || '').toLowerCase() === c || String(i.serial || '').toLowerCase() === c); };
const partyName = (type, id) => { const arr = type === 'customer' ? state.customers : state.suppliers; const p = arr.find(x => x.id === +id); return p ? p.name : ''; };
const custById = id => state.customers.find(c => c.id === +id);
const supById = id => state.suppliers.find(s => s.id === +id);

/* ---------- تنبيه المخزون الفوري: نفاد الكمية (صفر) أو الوصول لحد الطلب ---------- */
const _stockAlertSeen = {};
function hkStockLevel(it){
  try{
    if (!it || it.kind !== 'accessory' || it.status !== 'in_stock') return '';
    if (!S().stock.alert) return '';
    const q = num(it.qty), low = num(S().stock.lowLimit);
    if (q <= 0) return 'out';
    if (q <= low) return 'low';
  }catch(e){}
  return '';
}
/* يرجع نص التنبيه إذا انطلق، أو '' إذا لا يوجد تنبيه. opts: { ref, force, log:false, quiet:true } */
function hkStockAlert(it, opts){
  try{
    opts = opts || {};
    const level = hkStockLevel(it);
    if (!level) return '';
    const q = num(it.qty), low = num(S().stock.lowLimit);
    const ref = opts.ref ? ' — ' + opts.ref : '';
    const msg = level === 'out'
      ? `نفد المخزون: «${it.name}» — الكمية صفر، أضف كمية جديدة من فاتورة الشراء${ref}`
      : `تنبيه مخزون: «${it.name}» وصل لحد الطلب — المتاح ${fmtQ(q)} (الحد ${fmtQ(low)})${ref}`;
    const key = it.id + '|' + level + '|' + q;
    const now = Date.now();
    if (!opts.force && _stockAlertSeen[key] && (now - _stockAlertSeen[key]) < 6000) return msg;   /* عدم تكرار نفس التنبيه خلال ثوانٍ */
    _stockAlertSeen[key] = now;
    if (!opts.quiet){
      try{ toast(msg, level === 'out' ? 'err' : 'warn', 6500); }catch(e){}
      try{ playSound('lowstock'); }catch(e){}
    }
    if (opts.log !== false){
      try{ logOp(level === 'out' ? 'نفاد مخزون' : 'تنبيه مخزون', 'المخزون', msg, '', { itemId: it.id, qty: q, lowLimit: low }, { urgent: true, silent: true }); }catch(e){}
    }
    try{ if (typeof updateStockChip === 'function') updateStockChip(); }catch(e){}
    return msg;
  }catch(e){ return ''; }
}

/* ---------- الأرصدة ---------- */
function customerBalance(id){
  const c = custById(id); if (!c) return 0;
  let bal = num(c.due);
  state.invoices.forEach(v => {
    if (v.status === 'deleted') return;
    if (!(v.partyIds || []).length || v.partyIds[0] !== +id) return;
    if (v.type === 'sale') bal += num(v.due);
    else if (v.type === 'purchase') bal -= num(v.due);
  });
  state.payments.forEach(p => {
    if (p.partyType === 'customer' && p.partyId === +id){ bal -= (p.dir === 'in' ? num(p.amount) : -num(p.amount)); }
  });
  return round2(bal);
}
function supplierBalance(id){
  const s = supById(id); if (!s) return 0;
  let bal = num(s.due);
  state.invoices.forEach(v => {
    if (v.status === 'deleted') return;
    if (!(v.partyIds || []).length || v.partyIds[0] !== +id) return;
    if (v.type === 'purchase') bal -= num(v.due);
    else if (v.type === 'sale') bal += num(v.due);
  });
  state.payments.forEach(p => {
    if (p.partyType === 'supplier' && p.partyId === +id){ bal += (p.dir === 'out' ? num(p.amount) : -num(p.amount)); }
  });
  return round2(bal);
}
function balanceBadge(bal, hiddenFlag){
  if (hiddenFlag) return `<span class="badge gray">${IC.lock} مخفي</span>`;
  if (Math.abs(bal) < 0.005) return `<span class="badge green">مسدد</span>`;
  return bal > 0 ? `<span class="badge red">عليه ${fmt(bal)}</span>` : `<span class="badge blue">ليه ${fmt(Math.abs(bal))}</span>`;
}

const SRC_LABELS = { sale:'فاتورة بيع', purchase:'فاتورة شراء', 'return':'مرتجع', expense:'مصروف', payment:'دفعة', maintenance:'صيانة', 'maintenance-part':'قطعة غيار صيانة' };
function srcLabel(s){ return SRC_LABELS[s] || s || '—'; }

/* ---------- الخزنة ---------- */
function treasuryBalance(){
  let cash = num(S().treasury.openCash), vod = num(S().treasury.openVodafone);
  state.treasury.forEach(t => {
    const a = num(t.amount);
    if (t.method === 'vodafone') vod += (t.dir === 'in' ? a : -a); else cash += (t.dir === 'in' ? a : -a);
  });
  cash = round2(cash); vod = round2(vod);
  return { cash, vodafone: vod, total: round2(cash + vod) };
}
function treasuryAdd(o){
  const t = {
    id: nid('treasury'), ts: nowTs(), date: o.date || today(), dir: o.dir, amount: round2(num(o.amount)),
    method: o.method === 'vodafone' ? 'vodafone' : 'cash', source: o.source || 'عام', refId: o.refId || null, refNo: o.refNo || '',
    desc: o.desc || '', by: (curUser() ? curUser().name : 'النظام'), userId: session.userId || 0
  };
  state.treasury.push(t); persist();
  return t;
}
function removeTreasuryByRef(refId, source){
  state.treasury = state.treasury.filter(t => !(t.refId === refId && (!source || t.source === source)));
  persist();
}

/* ---------- الفواتير: حسابات مساعدة ---------- */
function invoiceProfit(v){
  if (!v || v.type !== 'sale') return 0;
  const cost = (v.items || []).reduce((s, l) => s + num(l.cost) * num(l.qty), 0);
  return round2(num(v.subtotal) - num(v.discount) - cost);
}
function invoiceQty(v){ return (v.items || []).reduce((s, l) => s + num(l.qty), 0); }
function returnProfit(r){
  if (!r || r.kind !== 'sale') return 0;
  const cost = (r.items || []).reduce((s, l) => s + num(l.cost) * num(l.qty), 0);
  return round2(num(r.refund) - cost);
}
function invoiceReturnedQty(invId, itemId){
  return state.returns.filter(r => r.kind === 'sale' && r.invoiceId === +invId && r.status !== 'deleted')
    .reduce((s, r) => s + (r.items || []).filter(l => l.itemId === +itemId).reduce((x, l) => x + num(l.qty), 0), 0);
}
function itemTimeline(item){
  const ev = [];
  ev.push({ date: item.purchaseDate || ymd(item.createdAt), type:'دخول للمخزون', ref:'إدخال الصنف — كود ' + item.code, in: num(item.qty) || 1, out: 0, by: item.addedBy || '', ts: item.createdAt || '' });
  state.invoices.forEach(v => {
    if (v.status === 'deleted') return;
    (v.items || []).forEach(l => {
      if (l.itemId === item.id){
        ev.push({ date: v.date, type: v.type === 'sale' ? 'بيع' : 'شراء', ref: 'فاتورة ' + (v.type === 'sale' ? 'بيع' : 'شراء') + ' رقم ' + v.no, party: v.partyName, price: l.price, cost: l.cost, qty: l.qty, in: v.type === 'purchase' ? num(l.qty) : 0, out: v.type === 'sale' ? num(l.qty) : 0, by: v.employeeName, ts: v.createdAt || '' });
      }
    });
  });
  state.returns.forEach(r => {
    (r.items || []).forEach(l => {
      if (l.itemId === item.id){
        ev.push({ date: r.date, type: 'مرتجع ' + (r.kind === 'purchase' ? 'مشتريات' : 'مبيعات'), ref: 'مرتجع رقم ' + r.no + (r.invoiceNo ? ' — فاتورة ' + r.invoiceNo : ''), party: r.partyName, price: l.price, qty: l.qty, in: num(l.qty), out: 0, by: r.employeeName, condition: r.condition });   /* المرتجعان (بيع/شراء) يضيفان للمخزون */
      }
    });
  });
  state.maintenance.forEach(m => {
    if (item.serial && m.serial && String(m.serial).trim() === String(item.serial).trim()){
      ev.push({ date: m.receiveDate, type:'صيانة', ref: 'استلام صيانة رقم ' + m.no + ' — ' + m.fault, party: m.customerName, by: m.technician || m.employeeName, qty: 1, in: 0, out: 0 });
    }
  });
  return ev.sort((a, b) => String(a.date).localeCompare(String(b.date)));
}
function openMovementModal(itemId){
  const item = itemById(itemId); if (!item) return;
  const ev = itemTimeline(item);
  const rows = ev.map(e => `<tr>
    <td>${esc(arDate(e.date))}</td>
    <td><span class="badge ${e.type === 'بيع' ? 'gold' : e.type === 'شراء' ? 'blue' : e.type.indexOf('مرتجع') === 0 ? 'red' : e.type === 'صيانة' ? 'dark' : 'green'}">${esc(e.type)}</span></td>
    <td>${esc(e.ref || '')}</td>
    <td>${esc(e.party || '—')}</td>
    <td class="num">${e.in ? fmtQ(e.in) : '—'}</td>
    <td class="num">${e.out ? fmtQ(e.out) : '—'}</td>
    <td class="num">${e.price ? fmt(e.price) : '—'}</td>
    <td>${esc(e.by || '—')}</td>
  </tr>`).join('');
  openModal({
    title: 'متابعة حركة الصنف — ' + item.name, icon: 'swap', size: 'lg',
    body: `<div class="party-chosen mb14">
        <b>${esc(item.name)}</b> ${item.serial ? '— سيريال: <b style="direction:ltr;display:inline-block">' + esc(item.serial) + '</b>' : ''} — كود: <b>${esc(item.code)}</b><br>
        الكمية الحالية: <b>${fmtQ(item.status === 'sold' ? 0 : item.qty)}</b> — الحالة: <b>${esc(ITEM_STATUS_LABEL[item.status] || item.status)}</b> — المورد: <b>${esc(item.supplierName || '—')}</b>
      </div>
      <div class="tblwrap"><table class="dtbl"><thead><tr><th>التاريخ</th><th>نوع الحركة</th><th>المرجع</th><th>الطرف</th><th class="num">داخل</th><th class="num">خارج</th><th class="num">السعر</th><th>بواسطة</th></tr></thead>
      <tbody>${rows || '<tr><td colspan="8" class="empty">لا توجد حركات</td></tr>'}</tbody></table></div>`,
    footer: `<button class="gbtn ghost sm" onclick="this.closest('.modal-back').remove()">إغلاق</button>`
  });
}

/* ---------- تصدير CSV / Excel ---------- */
function exportCSV(filename, headers, rows){
  try{
    const escC = v => { const s = String(v ?? ''); return /[",\n;]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
    let csv = '\ufeff' + headers.map(escC).join(',') + '\r\n' + rows.map(r => r.map(escC).join(',')).join('\r\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = filename; document.body.appendChild(a); a.click();
    setTimeout(() => { try{ URL.revokeObjectURL(url); a.remove(); }catch(e){} }, 1200);
    toast('تم تصدير الملف: ' + filename, 'ok');
  }catch(e){ toast('تعذر التصدير في هذه البيئة', 'err'); }
}
function downloadBlob(filename, content, type){
  try{
    const blob = new Blob([content], { type: type || 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = filename; document.body.appendChild(a); a.click();
    setTimeout(() => { try{ URL.revokeObjectURL(url); a.remove(); }catch(e){} }, 1200);
    return true;
  }catch(e){ return false; }
}

/* ---------- نوافذ الطرفين (عميل / مورد) ---------- */
function partyOptions(kind, selectedId, placeholder){
  const arr = kind === 'customer' ? state.customers : state.suppliers;
  return `<option value="">${esc(placeholder || '— اختر —')}</option>` + arr.map(p => `<option value="${p.id}" ${+selectedId === p.id ? 'selected' : ''}>${esc(p.name)}${p.phone ? ' — ' + esc(p.phone) : ''}</option>`).join('');
}
function refreshPartySelects(){
  $$('select[data-party]').forEach(sel => {
    const kind = sel.dataset.party; const cur = sel.value;
    sel.innerHTML = partyOptions(kind, cur, sel.dataset.ph || '— اختر —');
  });
}
function quickPartyModal(kind, onSaved, existing){
  const isCust = kind === 'customer';
  const p = existing || { name:'', phone:'', address:'', due: 0 };
  const bal = p.due || 0;
  const dir = bal < 0 ? 'ليه' : 'عليه';
  openModal({
    title: (existing ? 'تعديل ' : 'إضافة ') + (isCust ? 'عميل' : 'مورد') + ' جديد', icon: isCust ? 'users' : 'truck', size: 'sm',
    body: `<div class="fgrid">
      <div class="fld c12"><label>الاسم <span class="req">*</span></label><input id="qpName" value="${esc(p.name)}" list="dl_${isCust ? 'customerName' : 'supplierName'}" autocomplete="off"><span class="hint">${isCust ? 'اكتب الاسم — تظهر الأسماء المسجلة سابقاً' : ''}</span></div>
      <div class="fld c6"><label>رقم الهاتف <span class="req">*</span></label><input id="qpPhone" value="${esc(p.phone)}" inputmode="tel" placeholder="01xxxxxxxxx"></div>
      <div class="fld c6"><label>العنوان</label><input id="qpAddr" value="${esc(p.address || '')}"></div>
      <div class="fld c6"><label>المبلغ المستحق</label><input id="qpDue" type="number" step="0.01" min="0" value="${bal ? Math.abs(bal) : ''}" placeholder="0"></div>
      <div class="fld c6"><label>نوع المستحق</label>
        <div class="radio-row">
          <label class="radio-pill"><input type="radio" name="qpDir" value="عليه" ${dir === 'عليه' ? 'checked' : ''}> عليه</label>
          <label class="radio-pill"><input type="radio" name="qpDir" value="ليه" ${dir === 'ليه' ? 'checked' : ''}> ليه</label>
        </div>
      </div>
      <div class="c12 hint" style="font-size:12px;color:#5b6570;font-weight:700">«عليه» = المبلغ مستحق على ${isCust ? 'العميل لصالح المحل' : 'المورد للعميل'} — «ليه» = المبلغ مستحق ${isCust ? 'للعميل لدى المحل' : 'للمورد على المحل'}.</div>
    </div>`,
    footer: `<button class="gbtn ghost sm" data-cancel type="button">إلغاء</button><button class="gbtn green sm" data-save type="button">${IC.save} حفظ</button>`,
    onMount(ref){
      ref.foot.querySelector('[data-cancel]').onclick = () => ref.close();
      ref.foot.querySelector('[data-save]').onclick = () => {
        const name = ref.modal.querySelector('#qpName').value.trim();
        const phone = ref.modal.querySelector('#qpPhone').value.trim();
        const addr = ref.modal.querySelector('#qpAddr').value.trim();
        const dueAmt = Math.abs(num(ref.modal.querySelector('#qpDue').value));
        const d = (ref.modal.querySelector('input[name=qpDir]:checked') || {}).value || 'عليه';
        if (!name) return toast('اكتب الاسم', 'err');
        if (!phone) return toast('اكتب رقم الهاتف', 'err');
        const arr = isCust ? state.customers : state.suppliers;
        const dup = arr.find(x => x.name.trim() === name && x.id !== (existing && existing.id));
        if (dup) return toast('هذا الاسم مسجل بالفعل — اختره من القائمة', 'err');
        let rec = existing;
        if (!rec){
          const newId = nid(isCust ? 'customer' : 'supplier');
          rec = { id: newId, code: (isCust ? 'C-' : 'S-') + String(idShort(newId)).padStart(4, '0'), name, phone, address: addr, due: 0, createdAt: nowTs(), addedBy: curUser() ? curUser().name : '' };
          arr.push(rec);
        }
        const old = { name: rec.name, phone: rec.phone, address: rec.address, due: rec.due };
        rec.name = name; rec.phone = phone; rec.address = addr;
        rec.due = round2(d === 'عليه' ? dueAmt : -dueAmt);
        addSug(isCust ? 'customerName' : 'supplierName', name);
        logOp(existing ? 'تعديل' : 'إضافة', isCust ? 'العملاء' : 'الموردين', (existing ? 'تعديل ' : 'إضافة ') + (isCust ? 'عميل' : 'مورد') + ': ' + name + ' — ' + phone, old, { name, phone, address: addr, due: rec.due });
        playSound('save'); toast('تم حفظ بيانات ' + (isCust ? 'العميل' : 'المورد'), 'ok');
        ref.close();
        refreshPartySelects();
        if (onSaved) onSaved(rec);
      };
    }
  });
}

/* ---------- نافذة تسجيل دفعة (تحصيل / سداد) ---------- */
function paymentModal(partyType, partyId, onDone){
  const isCust = partyType === 'customer';
  const p = isCust ? custById(partyId) : supById(partyId);
  if (!p) return;
  const bal = isCust ? customerBalance(partyId) : supplierBalance(partyId);
  openModal({
    title: (isCust ? 'تحصيل دفعة من العميل: ' : 'سداد دفعة للمورد: ') + p.name, icon: 'cash', size: 'sm',
    body: `<div class="party-chosen mb14">الرصيد الحالي: <b>${esc(balanceText(bal))}</b> — الهاتف: <b style="direction:ltr;display:inline-block">${esc(p.phone || '—')}</b></div>
    <div class="fgrid">
      <div class="fld c6"><label>المبلغ <span class="req">*</span></label><input id="pmAmount" type="number" step="0.01" min="0" placeholder="0.00" class="big"></div>
      <div class="fld c6"><label>طريقة الدفع</label><select id="pmMethod"><option value="cash">نقدي</option><option value="vodafone">فودافون كاش</option></select></div>
      <div class="fld c6"><label>التاريخ</label><input id="pmDate" type="date" value="${today()}"></div>
      <div class="fld c6"><label>ملاحظات</label><input id="pmNote" placeholder="اختياري"></div>
    </div>`,
    footer: `<button class="gbtn ghost sm" data-cancel type="button">إلغاء</button><button class="gbtn green sm" data-save type="button">${IC.save} حفظ الدفعة</button>`,
    onMount(ref){
      ref.foot.querySelector('[data-cancel]').onclick = () => ref.close();
      ref.foot.querySelector('[data-save]').onclick = () => {
        const amount = num(ref.modal.querySelector('#pmAmount').value);
        if (amount <= 0) return toast('أدخل مبلغاً صحيحاً', 'err');
        const method = ref.modal.querySelector('#pmMethod').value;
        const date = ref.modal.querySelector('#pmDate').value || today();
        const note = ref.modal.querySelector('#pmNote').value.trim();
        const pay = {
          id: nid('payment'), ts: nowTs(), date, partyType, partyId: p.id, name: p.name, phone: p.phone || '', amount: round2(amount),
          dir: isCust ? 'in' : 'out', method, note, by: curUser() ? curUser().name : ''
        };
        state.payments.push(pay);
        const tr = treasuryAdd({ dir: pay.dir, amount, method, source: isCust ? 'تحصيل دفعة عميل' : 'سداد لمورد', refId: pay.id, refNo: 'PAY-' + pay.id, desc: (isCust ? 'تحصيل من ' : 'سداد إلى ') + p.name + (note ? ' — ' + note : ''), date });
        logOp(isCust ? 'تحصيل' : 'سداد', isCust ? 'العملاء' : 'الموردين', (isCust ? 'تحصيل دفعة من ' : 'سداد دفعة إلى ') + p.name + ' بمبلغ ' + fmt(amount) + ' (' + (method === 'vodafone' ? 'فودافون كاش' : 'نقدي') + ')', '', { amount, method, party: p.name });
        notifyEvent('payDebt', { 'الاسم': p.name, 'المبلغ': fmt(amount), 'رقم': 'PAY-' + pay.id }, { name: p.name, phone: p.phone, type: partyType, id: p.id });
        playSound('save'); toast('تم تسجيل الدفعة وتحديث الخزنة والرصيد', 'ok');
        ref.close();
        if (onDone) onDone();
      };
    }
  });
}
function balanceText(bal){
  if (Math.abs(bal) < 0.005) return 'مسدد بالكامل';
  return bal > 0 ? `عليه ${fmt(bal)} ج.م` : `ليه ${fmt(Math.abs(bal))} ج.م`;
}

/* ---------- كشف حساب ---------- */
function statementModal(partyType, partyId, onDone){
  const isCust = partyType === 'customer';
  const p = isCust ? custById(partyId) : supById(partyId);
  if (!p) return;
  const bal = isCust ? customerBalance(partyId) : supplierBalance(partyId);
  const rows = [];
  let running = num(p.due);
  rows.push({ date: p.createdAt ? ymd(p.createdAt) : '', type: 'رصيد افتتاحي / سابق', ref: '—', debit: running > 0 ? running : 0, credit: running < 0 ? -running : 0, running });
  const invs = state.invoices.filter(v => v.status !== 'deleted' && (v.partyIds || [])[0] === +partyId);
  invs.sort((a, b) => String(a.date).localeCompare(String(b.date)));
  const partyRets = state.returns.filter(r => r.status !== 'deleted' && r.partyType === partyType && r.partyId === +partyId);
  /* المرتجع يخصم من مستحق الفاتورة (dueOffset) — لذلك نُظهر مستحق الفاتورة قبل خصم المرتجع ثم المرتجع كسطر دائن/مدين بقيمة الخصم فقط */
  const offsetOfInv = invId => round2(partyRets.filter(r => r.invoiceId === +invId).reduce((s, r) => s + num(r.dueOffset), 0));
  invs.forEach(v => {
    const offs = offsetOfInv(v.id);
    const due = round2(num(v.due) + offs);
    let debit = 0, credit = 0;
    if (isCust){ if (v.type === 'sale') debit = due; else credit = due; }
    else { if (v.type === 'purchase') credit = due; else debit = due; }
    running += debit - credit;
    rows.push({ date: v.date, type: v.type === 'sale' ? 'فاتورة بيع' : 'فاتورة شراء', ref: '#' + v.no + (num(v.total) ? ' — إجمالي ' + fmt(v.total) + (num(v.paid) ? ' / مدفوع ' + fmt(v.paid) : '') : ''), debit, credit, running, id: v.id, inv: v });
  });
  partyRets.forEach(r => {
    let debit = 0, credit = 0;
    const amt = num(r.dueOffset);           /* الجزء المخصوم من مستحق الفاتورة — أما الرد النقدي من الخزنة فلا يمس رصيد الطرف */
    const cashBack = num(r.cashRefund);
    // المرتجع يخفض المستحق: بالنسبة للعميل (بيع) يُسجل دائناً، وللمورد (شراء) يُسجل مديناً
    if (isCust) credit = amt; else debit = amt;
    running += debit - credit;
    rows.push({ date: r.date, type: 'مرتجع ' + (r.kind === 'sale' ? 'بيع' : 'شراء'), ref: '#' + r.no + ' — فاتورة ' + (r.invoiceNo || '—') + (num(r.refund) ? ' — القيمة ' + fmt(r.refund) : '') + (cashBack > 0 ? ' — رد نقدي ' + fmt(cashBack) : ''), debit, credit, running });
  });
  state.payments.filter(x => x.partyType === partyType && x.partyId === +partyId).sort((a, b) => String(a.date).localeCompare(String(b.date))).forEach(x => {
    let debit = 0, credit = 0;
    if (isCust) credit = (x.dir === 'in' ? num(x.amount) : -num(x.amount));
    else debit = (x.dir === 'out' ? num(x.amount) : -num(x.amount));
    if (credit < 0) { debit = -credit; credit = 0; } if (debit < 0) { credit = -debit; debit = 0; }
    running += debit - credit;
    rows.push({ date: x.date, type: isCust ? 'تحصيل دفعة' : 'سداد دفعة', ref: 'PAY-' + x.id + ' (' + (x.method === 'vodafone' ? 'فودافون كاش' : 'نقدي') + ')', debit, credit, running });
  });
  // إعادة حساب الرصيد الجاري بالترتيب الزمني
  let run = num(p.due);
  rows.forEach((r, i) => { if (i === 0){ r.running = run; return; } run += num(r.debit) - num(r.credit); r.running = run; });

  const totalPurch = isCust
    ? state.invoices.filter(v => v.status !== 'deleted' && v.type === 'sale' && (v.partyIds || [])[0] === +partyId).reduce((s, v) => s + num(v.total), 0)
    : state.invoices.filter(v => v.status !== 'deleted' && v.type === 'purchase' && (v.partyIds || [])[0] === +partyId).reduce((s, v) => s + num(v.total), 0);
  const totalPaid = state.invoices.filter(v => v.status !== 'deleted' && (v.partyIds || [])[0] === +partyId && ((isCust && v.type === 'sale') || (!isCust && v.type === 'purchase'))).reduce((s, v) => s + num(v.paid), 0)
    + state.payments.filter(x => x.partyType === partyType && x.partyId === +partyId && x.dir === (isCust ? 'in' : 'out')).reduce((s, x) => s + num(x.amount), 0);
  const htmlRows = rows.filter(r => r.date || r.type).map(r => `<tr>
      <td>${r.date ? esc(arDate(r.date)) : '—'}</td><td>${esc(r.type)}</td><td>${esc(r.ref)}</td>
      <td class="num">${r.debit ? fmt(r.debit) : '—'}</td><td class="num">${r.credit ? fmt(r.credit) : '—'}</td>
      <td class="num" style="font-weight:900;color:${r.running > 0 ? '#b3261e' : r.running < 0 ? '#173f85' : '#07542f'}">${fmt(Math.abs(r.running))} ${r.running > 0 ? '(عليه)' : r.running < 0 ? '(ليه)' : ''}</td>
    </tr>`).join('');
  openModal({
    title: 'كشف حساب — ' + (isCust ? 'العميل: ' : 'المورد: ') + p.name, icon: 'list', size: 'xl', esc: false,
    body: `<div class="cards" style="grid-template-columns:repeat(4,1fr)">
        <div class="stat g"><div class="s-ic">${IC.chart}</div><div><div class="s-val">${fmt(totalPurch)}</div><div class="s-lbl">${isCust ? 'إجمالي المشتريات' : 'إجمالي المشتريات من المورد'}</div></div></div>
        <div class="stat"><div class="s-ic">${IC.cash}</div><div><div class="s-val">${fmt(totalPaid)}</div><div class="s-lbl">${isCust ? 'المبالغ المدفوعة' : 'المدفوعات للمورد'}</div></div></div>
        <div class="stat ${bal > 0 ? 'r' : 'k'}"><div class="s-ic">${IC.wallet}</div><div><div class="s-val">${fmt(Math.abs(bal))}</div><div class="s-lbl">${bal > 0 ? 'المتبقي عليه' : bal < 0 ? 'المتبقي له' : 'الرصيد'}</div></div></div>
        <div class="stat k"><div class="s-ic">${IC.phone}</div><div><div class="s-val" style="font-size:15px;direction:ltr">${esc(p.phone || '—')}</div><div class="s-lbl">${esc(p.address || 'لا يوجد عنوان')}</div></div></div>
      </div>
      <div class="tblwrap"><table class="dtbl"><thead><tr><th>التاريخ</th><th>البيان</th><th>المرجع</th><th class="num">مدين (عليه)</th><th class="num">دائن (ليه)</th><th class="num">الرصيد</th></tr></thead><tbody>${htmlRows}</tbody></table></div>
      <div class="rep-note">الرصيد النهائي: <b>${esc(balanceText(bal))}</b> — كشف الحساب محسوب من الفواتير والمرتجعات والدفعات المسجلة فعلياً.</div>`,
    footer: `<button class="gbtn blue sm" data-pay type="button">${IC.cash} ${isCust ? 'تسجيل دفعة' : 'سداد للمورد'}</button><button class="gbtn gold sm" data-csv type="button">${IC.download} تصدير Excel</button><button class="gbtn ghost sm" data-close type="button">إغلاق</button>`,
    onMount(ref){
      ref.foot.querySelector('[data-close]').onclick = () => ref.close();
      ref.foot.querySelector('[data-pay]').onclick = () => { ref.close(); paymentModal(partyType, partyId, () => { if (onDone) onDone(); statementModal(partyType, partyId, onDone); }); };
      ref.foot.querySelector('[data-csv]').onclick = () => {
        exportCSV('كشف_حساب_' + p.name + '.csv', ['التاريخ', 'البيان', 'المرجع', 'مدين', 'دائن', 'الرصيد'], rows.map(r => [r.date || '', r.type, r.ref, r.debit || 0, r.credit || 0, r.running]));
      };
    }
  });
}

/* ================= شاشة الموبيلات ================= */
VIEWS.mobiles = function(root){
  root.innerHTML = pageHead('mobiles') +
    `<div class="cards" id="mobCards"></div>
    <div class="panel gold-line">
      <h3 class="sec">${IC.phone} إدخال موبايل جديد <span class="sub">بمجرد الحفظ يُرحَّل الجهاز تلقائياً إلى المخزون</span></h3>
      <div class="fgrid">
        <div class="fld c5"><label>السيريال (رقم) <span class="req">*</span></label>
          <div class="inrow"><input id="mobSerial" class="big" autocomplete="off" inputmode="numeric" placeholder="امسح الباركود أو اكتب السيريال" style="letter-spacing:1.5px"><button class="scan-btn" id="mobScan" type="button" title="مسح الباركود بالكاميرا">${IC.scan}</button></div>
          <span class="hint" id="mobSerialHint">يمنع تكرار السيريال — يدعم قارئ الباركود الخارجي (Enter)</span>
        </div>
        <div class="fld c2"><label>رقم م (تلقائي)</label><input id="mobCode" readonly placeholder="—"></div>
        <div class="fld c5"><label>اسم الصنف <span class="req">*</span></label><input id="mobName" list="dl_itemName" autocomplete="off" placeholder="مثال: Samsung A55"><span class="hint">تظهر الأسماء المسجلة سابقاً للاقتراح</span></div>
        <div class="fld c3"><label>الذاكرة (رقم) <span class="req">*</span></label><input id="mobMem" type="number" inputmode="numeric" min="0" placeholder="مثال: 128"></div>
        <div class="fld c3"><label>الرام (رقم) <span class="req">*</span></label><input id="mobRam" type="number" inputmode="numeric" min="0" placeholder="مثال: 8"></div>
        <div class="fld c3"><label>لون الجهاز</label><input id="mobColor" list="dl_color" placeholder="أسود / أزرق ..."></div>
        <div class="fld c3"><label>تاريخ الشراء (تلقائي)</label><input id="mobDate" type="date" value="${today()}"><span class="hint" id="mobDateHint">${esc(arDate(today()))}</span></div>
        <div class="fld c3"><label>سعر الشراء (رقم) <span class="req">*</span></label><input id="mobCost" type="number" step="0.01" min="0" inputmode="decimal" placeholder="0.00"></div>
        <div class="fld c3"><label>سعر البيع (رقم) <span class="req">*</span></label><input id="mobPrice" type="number" step="0.01" min="0" inputmode="decimal" placeholder="0.00"></div>
        <div class="fld c3"><label>المورد <span class="req">*</span></label>
          <div class="inrow"><select id="mobSupplier" data-party="supplier" data-ph="— اختر المورد —"></select><button class="gbtn gold iconbtn" id="mobAddSup" type="button" title="إضافة مورد جديد">${IC.plus}</button></div>
        </div>
        <div class="fld c3"><label>حالة الجهاز <span class="req">*</span></label>
          <div class="radio-row" id="mobCondRow">${COND_LIST.map((c, i) => `<label class="radio-pill"><input type="radio" name="mobCond" value="${c}" ${i === 0 ? 'checked' : ''}>${c}</label>`).join('')}</div>
        </div>
        <div class="fld c6"><label>مشتملات الجهاز <span class="req">*</span></label>
          <div class="radio-row" id="mobBundleRow">${BUNDLE_LIST.map((c, i) => `<label class="radio-pill"><input type="radio" name="mobBundle" value="${c}" ${i === 0 ? 'checked' : ''}>${c}</label>`).join('')}</div>
        </div>
        <div class="fld c6"><label>توضيح حالة الجهاز والملاحظات</label><textarea id="mobNote" placeholder="أي ملاحظات عن حالة الجهاز…"></textarea></div>
      </div>
      <div class="form-actions">
        <button class="gbtn green lg" id="mobSave" type="button">${IC.save} حفظ الجهاز وترحيله للمخزون</button>
        <button class="gbtn ghost" id="mobClear" type="button">${IC.refresh} تفريغ الخانات</button>
        <button class="gbtn gold" id="mobGoInv" type="button">${IC.warehouse} فتح المخزون</button>
      </div>
    </div>`;
  const $r = root;
  const supSel = $r.querySelector('#mobSupplier');
  supSel.innerHTML = partyOptions('supplier', '', '— اختر المورد —');
  refreshDatalist('itemName'); refreshDatalist('supplierName');
  const cards = $r.querySelector('#mobCards');
  function refreshCards(){
    const inStock = state.items.filter(i => i.kind === 'mobile' && i.status === 'in_stock');
    const sold = state.items.filter(i => i.kind === 'mobile' && i.status === 'sold');
    const val = inStock.reduce((s, i) => s + num(i.cost), 0);
    cards.innerHTML = `
      <div class="stat"><div class="s-ic">${IC.phone}</div><div><div class="s-val">${fmt0(inStock.length)}</div><div class="s-lbl">موبايلات بالمخزون</div></div></div>
      <div class="stat k"><div class="s-ic">${IC.receipt}</div><div><div class="s-val">${fmt0(sold.length)}</div><div class="s-lbl">أجهزة مباعة</div></div></div>
      <div class="stat g"><div class="s-ic">${IC.cash}</div><div><div class="s-val">${fmt(val)}</div><div class="s-lbl">قيمة المخزون بسعر الشراء</div></div></div>
      <div class="stat"><div class="s-ic">${IC.alert}</div><div><div class="s-val">${fmt0(state.items.filter(i => i.status === 'in_stock' && num(i.qty) <= num(S().stock.lowLimit) && i.kind === 'accessory').length)}</div><div class="s-lbl">تنبيهات نواقص الإكسسوارات</div></div></div>`;
  }
  refreshCards();
  const dateInp = $r.querySelector('#mobDate');
  dateInp.addEventListener('change', () => { $r.querySelector('#mobDateHint').textContent = dateInp.value ? arDate(dateInp.value) : ''; });
  const serialInp = $r.querySelector('#mobSerial');
  serialInp.addEventListener('change', () => {
    const v = serialInp.value.trim(); const hint = $r.querySelector('#mobSerialHint');
    if (!v){ hint.textContent = 'يمنع تكرار السيريال — يدعم قارئ الباركود الخارجي (Enter)'; hint.style.color = ''; return; }
    const ex = findItemBySerial(v);
    if (ex){ hint.textContent = '⚠ السيريال مسجل بالفعل للصنف: ' + ex.name + ' (' + (ITEM_STATUS_LABEL[ex.status] || ex.status) + ')'; hint.style.color = '#b3261e'; }
    else { hint.textContent = 'السيريال متاح للتسجيل'; hint.style.color = '#07542f'; }
  });
  bindScanButton($r, '#mobScan', '#mobSerial');
  $r.querySelector('#mobAddSup').addEventListener('click', () => quickPartyModal('supplier', rec => { supSel.innerHTML = partyOptions('supplier', rec.id, '— اختر المورد —'); }));
  $r.querySelector('#mobGoInv').addEventListener('click', () => { ui.filters.inv = { kind: 'mobile' }; go('inventory'); });
  $r.querySelector('#mobClear').addEventListener('click', () => { go('mobiles'); });
  function saveMobile(){
    if (!requirePerm('mobiles', 'add', 'إضافة')) return;
    const serial = serialInp.value.trim();
    const name = $r.querySelector('#mobName').value.trim();
    const mem = num($r.querySelector('#mobMem').value);
    const ram = num($r.querySelector('#mobRam').value);
    const color = $r.querySelector('#mobColor').value.trim();
    const costV = $r.querySelector('#mobCost').value.trim();
    const priceV = $r.querySelector('#mobPrice').value.trim();
    const supId = +supSel.value || null;
    const dateV = dateInp.value || today();
    const cond = ($r.querySelector('input[name=mobCond]:checked') || {}).value || '';
    const bundle = ($r.querySelector('input[name=mobBundle]:checked') || {}).value || '';
    const note = $r.querySelector('#mobNote').value.trim();
    if (!serial) return toast('السيريال مطلوب', 'err');
    if (findItemBySerial(serial)) return toast('السيريال مسجل بالفعل — يمنع تكرار السيريال', 'err');
    if (!name) return toast('اسم الصنف مطلوب', 'err');
    if (!mem) return toast('الذاكرة مطلوبة (رقم)', 'err');
    if (!ram) return toast('الرام مطلوب (رقم)', 'err');
    if (costV === '' || isNaN(num(costV))) return toast('سعر الشراء مطلوب (رقم)', 'err');
    if (priceV === '' || isNaN(num(priceV))) return toast('سعر البيع مطلوب (رقم)', 'err');
    if (!supId || !supById(supId)) return toast('اختر المورد (مطلوب)', 'err');
    if (!cond) return toast('اختر حالة الجهاز', 'err');
    if (!bundle) return toast('اختر مشتملات الجهاز', 'err');
    const id = nid('item');
    const item = {
      id, code: itemCode(id, 'mobile'), kind: 'mobile', serial, name, memory: mem, ram, color, cost: round2(num(costV)), price: round2(num(priceV)),
      qty: 1, supplierId: supId, supplierName: supById(supId).name, purchaseDate: dateV, condition: cond, condNote: note, bundle,
      category: 'موبايلات', classification: 'موبايلات', status: 'in_stock', createdAt: nowTs(), addedBy: curUser() ? curUser().name : ''
    };
    state.items.push(item);
    addSug('itemName', name); if (color) addSug('color', color);
    logOp('إضافة', 'الموبيلات', `إضافة موبايل: ${name} — سيريال ${serial} — شراء ${fmt(costV)} / بيع ${fmt(priceV)} — ${cond} — المورد: ${item.supplierName}`, '', { code: item.code, serial, name, cost: item.cost, price: item.price });
    playSound('save'); playSound('add');
    toast('تم حفظ الجهاز وترحيله إلى المخزون — كود ' + item.code, 'ok');
    centerDialog({
      icon: 'check', title: 'تم حفظ الجهاز وترحيله للمخزون', winTitle: 'إضافة موبايل',
      html: `<div class="cd-box"><b>كود الصنف:</b> ${esc(item.code)}<br><b>السيريال:</b> ${esc(serial)}<br><b>الصنف:</b> ${esc(name)} — ${fmtQ(mem)}/${fmtQ(ram)}${color ? ' — ' + esc(color) : ''}<br><b>الحالة:</b> ${esc(cond)} — <b>المشتملات:</b> ${esc(bundle)}<br><b>الشراء:</b> ${fmt(item.cost)} ج.م — <b>البيع:</b> ${fmt(item.price)} ج.م — <b>المورد:</b> ${esc(item.supplierName)}</div>`,
      buttons: [
        { label:'إضافة جهاز آخر', cls:'green', icon:'plus', onClick: () => { go('mobiles'); } },
        { label:'فتح المخزون', cls:'gold', icon:'warehouse', onClick: () => { ui.filters.inv = { kind:'mobile' }; go('inventory'); } }
      ]
    });
    // تفريغ الحقول مع بقاء الشاشة
    serialInp.value = ''; $r.querySelector('#mobName').value = ''; $r.querySelector('#mobMem').value = ''; $r.querySelector('#mobRam').value = '';
    $r.querySelector('#mobColor').value = ''; $r.querySelector('#mobCost').value = ''; $r.querySelector('#mobPrice').value = ''; $r.querySelector('#mobNote').value = '';
    $r.querySelector('#mobSerialHint').textContent = 'يمنع تكرار السيريال — يدعم قارئ الباركود الخارجي (Enter)'; $r.querySelector('#mobSerialHint').style.color = '';
    $r.querySelector('#mobCode').placeholder = itemCode((state.meta.counters.item || 0) + 1, 'mobile') + ' (تلقائي)';
    refreshCards();
  }
  $r.querySelector('#mobSave').addEventListener('click', saveMobile);
  setFab(saveMobile, 'حفظ الجهاز');
  serialInp.focus();
};

/* ================= شاشة الإكسسوارات ================= */
VIEWS.accessories = function(root){
  ui.filters.acc = ui.filters.acc || {};
  root.innerHTML = pageHead('accessories', `<button class="gbtn gold sm" id="accToRep" type="button">${IC.chart} تقارير الإكسسوارات</button><button class="gbtn ghost sm" id="accToInv" type="button">${IC.warehouse} مخزون الإكسسوارات</button>`) +
    `<div class="cards" id="accCards"></div>
    <div class="panel gold-line">
      <h3 class="sec">${IC.box} إدخال إكسسوار جديد <span class="sub">بمجرد الحفظ يُرحَّل تلقائياً إلى المخزون — بدون جدول في شاشة الإكسسوارات</span></h3>
      <div class="fgrid">
        <div class="fld c4"><label>اسم الصنف <span class="req">*</span></label><input id="accName" list="dl_itemName" autocomplete="off" placeholder="مثال: شاحن سامسونج 25W"></div>
        <div class="fld c2"><label>كود الصنف (تلقائي)</label><input id="accCode" readonly placeholder="ACC-0000"></div>
        <div class="fld c2"><label>الكمية (رقم) <span class="req">*</span></label><input id="accQty" type="number" min="1" inputmode="numeric" placeholder="1"></div>
        <div class="fld c2"><label>سعر الشراء (رقم) <span class="req">*</span></label><input id="accCost" type="number" step="0.01" min="0" inputmode="decimal" placeholder="0.00"></div>
        <div class="fld c2"><label>سعر البيع (رقم) <span class="req">*</span></label><input id="accPrice" type="number" step="0.01" min="0" inputmode="decimal" placeholder="0.00"></div>
        <div class="fld c3"><label>القسم <span class="req">*</span></label><select id="accCat"><option value="إكسسوارات">إكسسوارات</option><option value="موبايلات">موبايلات</option><option value="قطع غيار">قطع غيار</option><option value="أخرى">أخرى</option></select></div>
        <div class="fld c3"><label>التصنيف</label><input id="accClass" list="dl_classification" placeholder="شواحن / كفرات / سماعات ..."></div>
        <div class="fld c4"><label>المورد <span class="req">*</span></label>
          <div class="inrow"><select id="accSupplier" data-party="supplier" data-ph="— اختر المورد —"></select><button class="gbtn gold iconbtn" id="accAddSup" type="button" title="إضافة مورد جديد">${IC.plus}</button></div>
        </div>
        <div class="fld c2"><label>تاريخ الإضافة (تلقائي)</label><input id="accDate" type="date" value="${today()}"></div>
        <div class="fld c4"><label>باركود / ملاحظات</label><input id="accNote" placeholder="ملاحظات اختيارية"></div>
      </div>
      <div class="form-actions">
        <button class="gbtn green lg" id="accSave" type="button">${IC.save} حفظ الإكسسوار وترحيله للمخزون</button>
        <button class="gbtn ghost" id="accClear" type="button">${IC.refresh} تفريغ الخانات</button>
      </div>
      <div class="rep-note" style="text-align:center">جدول الإكسسوارات الكامل موجود في: <b>التقارير ← تقارير الإكسسوارات</b> — والمخزون الكامل في شاشة المخازن.</div>
    </div>`;
  const $r = root;
  const supSel = $r.querySelector('#accSupplier');
  supSel.innerHTML = partyOptions('supplier', '', '— اختر المورد —');
  refreshDatalist('itemName'); refreshDatalist('classification');
  $r.querySelector('#accCode').placeholder = itemCode((state.meta.counters.item || 0) + 1, 'accessory') + ' (تلقائي)';
  function refreshCards(){
    const accs = state.items.filter(i => i.kind === 'accessory' && i.status === 'in_stock');
    const totalQty = accs.reduce((s, i) => s + num(i.qty), 0);
    const costVal = accs.reduce((s, i) => s + num(i.cost) * num(i.qty), 0);
    const sellVal = accs.reduce((s, i) => s + num(i.price) * num(i.qty), 0);
    const low = accs.filter(i => num(i.qty) <= num(S().stock.lowLimit)).length;
    $r.querySelector('#accCards').innerHTML = `
      <div class="stat"><div class="s-ic">${IC.box}</div><div><div class="s-val">${fmt0(accs.length)}</div><div class="s-lbl">أصناف إكسسوارات بالمخزون</div></div></div>
      <div class="stat g"><div class="s-ic">${IC.list}</div><div><div class="s-val">${fmt0(totalQty)}</div><div class="s-lbl">إجمالي الكميات</div></div></div>
      <div class="stat"><div class="s-ic">${IC.cash}</div><div><div class="s-val">${fmt(costVal)}</div><div class="s-lbl">قيمة المخزون (شراء)</div></div></div>
      <div class="stat k"><div class="s-ic">${IC.chart}</div><div><div class="s-val">${fmt(sellVal)}</div><div class="s-lbl">قيمة المخزون (بيع)</div></div></div>
      <div class="stat ${low ? 'r' : 'k'}"><div class="s-ic">${IC.alert}</div><div><div class="s-val">${fmt0(low)}</div><div class="s-lbl">أصناف وصلت لحد الطلب</div></div></div>`;
  }
  refreshCards();
  $r.querySelector('#accAddSup').addEventListener('click', () => quickPartyModal('supplier', rec => { supSel.innerHTML = partyOptions('supplier', rec.id, '— اختر المورد —'); }));
  $r.querySelector('#accToRep').addEventListener('click', () => { ui.filters.reports = Object.assign({}, ui.filters.reports || {}, { id: 'accessories' }); go('reports'); });
  $r.querySelector('#accToInv').addEventListener('click', () => { ui.filters.inv = { kind: 'accessory' }; go('inventory'); });
  $r.querySelector('#accClear').addEventListener('click', () => go('accessories'));
  function saveAcc(){
    if (!requirePerm('accessories', 'add', 'إضافة')) return;
    const name = $r.querySelector('#accName').value.trim();
    const qtyV = $r.querySelector('#accQty').value.trim();
    const costV = $r.querySelector('#accCost').value.trim();
    const priceV = $r.querySelector('#accPrice').value.trim();
    const cat = $r.querySelector('#accCat').value;
    const cls = $r.querySelector('#accClass').value.trim();
    const supId = +supSel.value || null;
    const dateV = $r.querySelector('#accDate').value || today();
    const note = $r.querySelector('#accNote').value.trim();
    if (!name) return toast('اسم الصنف مطلوب', 'err');
    if (qtyV === '' || num(qtyV) < 1) return toast('الكمية مطلوبة (رقم 1 على الأقل)', 'err');
    if (costV === '' || isNaN(num(costV))) return toast('سعر الشراء مطلوب (رقم)', 'err');
    if (priceV === '' || isNaN(num(priceV))) return toast('سعر البيع مطلوب (رقم)', 'err');
    if (!supId || !supById(supId)) return toast('اختر المورد (مطلوب)', 'err');
    const id = nid('item');
    const item = {
      id, code: itemCode(id, 'accessory'), kind: 'accessory', serial: '', name, memory: '', ram: '', color: '', cost: round2(num(costV)), price: round2(num(priceV)),
      qty: Math.floor(num(qtyV)), supplierId: supId, supplierName: supById(supId).name, purchaseDate: dateV, condition: '', condNote: note, bundle: '',
      category: cat, classification: cls, status: 'in_stock', createdAt: nowTs(), addedBy: curUser() ? curUser().name : ''
    };
    state.items.push(item);
    addSug('itemName', name); if (cls) addSug('classification', cls);
    logOp('إضافة', 'الإكسسوارات', `إضافة إكسسوار: ${name} — كود ${item.code} — كمية ${item.qty} — شراء ${fmt(item.cost)} / بيع ${fmt(item.price)} — المورد: ${item.supplierName}`, '', { code: item.code, name, qty: item.qty, cost: item.cost, price: item.price });
    playSound('save'); playSound('add');
    toast('تم حفظ الإكسسوار وترحيله للمخزون — كود ' + item.code, 'ok');
    const addAlert = hkStockAlert(item, { ref: 'إضافة إكسسوار', force: true });
    centerDialog({
      icon: 'check', title: 'تم حفظ الإكسسوار وترحيله للمخزون', winTitle: 'إضافة إكسسوار',
      html: `<div class="cd-box"><b>كود الصنف:</b> ${esc(item.code)}<br><b>الصنف:</b> ${esc(name)} — <b>الكمية:</b> ${fmtQ(item.qty)}<br><b>الشراء:</b> ${fmt(item.cost)} ج.م — <b>البيع:</b> ${fmt(item.price)} ج.م — <b>المورد:</b> ${esc(item.supplierName)}${addAlert ? `<div class="card-warn" style="margin-top:8px;text-align:right">⚠ ${esc(addAlert)}</div>` : ''}</div>`,
      buttons: [
        { label:'إضافة إكسسوار آخر', cls:'green', icon:'plus', onClick: () => go('accessories') },
        { label:'فتح المخزون', cls:'gold', icon:'warehouse', onClick: () => { ui.filters.inv = { kind:'accessory' }; go('inventory'); } },
        { label:'تقارير الإكسسوارات', cls:'ghost', icon:'chart', onClick: () => { ui.filters.reports = Object.assign({}, ui.filters.reports || {}, { id: 'accessories' }); go('reports'); } }
      ]
    });
    $r.querySelector('#accName').value = ''; $r.querySelector('#accQty').value = ''; $r.querySelector('#accCost').value = ''; $r.querySelector('#accPrice').value = ''; $r.querySelector('#accClass').value = ''; $r.querySelector('#accNote').value = '';
    $r.querySelector('#accCode').placeholder = itemCode((state.meta.counters.item || 0) + 1, 'accessory') + ' (تلقائي)';
    refreshCards();
  }
  $r.querySelector('#accSave').addEventListener('click', saveAcc);
  setFab(saveAcc, 'حفظ الإكسسوار');
  $r.querySelector('#accName').focus();
};
