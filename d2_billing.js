/* ================= فواتير الشراء + الفواتير المحفوظة + المرتجعات ================= */

/* ---------- صفحة فاتورة شراء ---------- */
VIEWS.purchase = function(root){
  if (!can('purchase', 'add') && !can('purchase', 'view')){ root.innerHTML = lockHTML('فواتير الشراء'); return; }
  const draft = { partyType: 'supplier', checked: {}, items: [] };
  const numNo = nextInvoiceNo('purchase');
  root.innerHTML = pageHead('purchase', `<span class="badge gold" style="font-size:14px;padding:8px 16px">رقم الفاتورة التالي: ${esc(numNo.no)}</span><button class="gbtn ghost sm" id="purToSaved" type="button">${IC.archive} الفواتير المحفوظة</button>`) +
    `<div class="inv-grid">
      <div class="panel gold-line" style="margin-bottom:0">
        <h3 class="sec">${IC.truck} بيانات الطرف <span class="sub">مورد أو عميل — مع إمكانية تحديد أكثر من طرف</span></h3>
        <div class="tabs" style="margin-bottom:10px" id="purPartyTabs">
          <button class="tab active" data-pt="supplier" type="button">${IC.truck} مورد</button>
          <button class="tab" data-pt="customer" type="button">${IC.users} عميل</button>
        </div>
        <div class="toolbar" style="margin-bottom:8px">
          <div class="search">${IC.search}<input id="purPartyQ" placeholder="بحث بالاسم أو الهاتف"></div>
          <button class="gbtn ghost sm" id="purPartyAll" type="button">تحديد الكل</button>
          <button class="gbtn ghost sm" id="purPartyNone" type="button">إلغاء التحديد</button>
          <button class="gbtn gold iconbtn" id="purAddParty" title="إضافة مورد/عميل جديد" type="button">${IC.plus}</button>
        </div>
        <div class="picker-list" id="purPartyList" style="max-height:220px"></div>
        <div class="party-chosen" id="purPartyInfo">لم يتم اختيار طرف بعد</div>
      </div>
      <div class="panel gold-line" style="margin-bottom:0">
        <h3 class="sec">${IC.cash} السداد والملاحظات</h3>
        <div class="fld mb14"><label>طريقة السداد <span class="req">*</span></label>
          <div class="radio-row" id="purPayRow">${PAY_LIST.filter(([k]) => S().payments[k] !== false).map(([k, l]) => `<label class="radio-pill"><input type="radio" name="purPay" value="${k}" ${k === 'cash' ? 'checked' : ''}>${l}</label>`).join('')}</div>
        </div>
        <div class="fgrid">
          <div class="fld c6"><label>اسم الموظف</label><select id="purEmp">${state.users.filter(u => u.active !== false).map(u => `<option value="${u.id}" ${curUser() && u.id === curUser().id ? 'selected' : ''}>${esc(u.name)}</option>`).join('')}</select></div>
          <div class="fld c6"><label>التاريخ (تلقائي)</label><input id="purDate" type="date" value="${today()}"></div>
          <div class="fld c4"><label>مبلغ الخصم</label><input id="purDisc" type="number" step="0.01" min="0" value="0"></div>
          <div class="fld c4"><label>المدفوع</label><input id="purPaid" type="number" step="0.01" min="0" value="0"></div>
          <div class="fld c4"><label>المتبقي (تلقائي)</label><input id="purDue" readonly value="0.00"></div>
          <div class="fld c12"><label>ملاحظات</label><input id="purNotes" placeholder="ملاحظات الفاتورة (اختياري)"></div>
        </div>
        <div class="totals-box mt14" id="purTotals"></div>
      </div>
    </div>
    <div class="panel gold-line mt14">
      <h3 class="sec">${IC.box} أصناف فاتورة الشراء
        <span class="sub">عند الحفظ: تُضاف الأصناف الجديدة للمخزون وتزيد الكميات وتُسجل حركة الدخول</span>
        <span class="spacer" style="flex:1"></span>
        <button class="gbtn gold sm" id="purAddExisting" type="button">${IC.plus} إضافة صنف مسجل</button>
        <button class="gbtn green sm" id="purAddNew" type="button">${IC.plus} إنشاء صنف جديد</button>
      </h3>
      <div id="purItemsHost"></div>
      <div class="form-actions">
        <button class="gbtn green lg" id="purSave" type="button">${IC.save} حفظ فاتورة الشراء</button>
        <button class="gbtn ghost" id="purReset" type="button">${IC.refresh} فاتورة جديدة</button>
      </div>
    </div>`;
  const $r = root;
  const partyList = $r.querySelector('#purPartyList'), partyInfo = $r.querySelector('#purPartyInfo'), itemsHost = $r.querySelector('#purItemsHost');
  function partyArr(){ return draft.partyType === 'supplier' ? state.suppliers : state.customers; }
  function renderPartyList(){
    const term = $r.querySelector('#purPartyQ').value.trim().toLowerCase();
    let arr = partyArr();
    if (term) arr = arr.filter(p => [p.name, p.phone].some(v => String(v || '').toLowerCase().includes(term)));
    if (!arr.length){ partyList.innerHTML = `<div class="empty-state" style="padding:20px 10px">لا يوجد ${draft.partyType === 'supplier' ? 'موردون' : 'عملاء'} مسجلون — استخدم زر + للإضافة</div>`; return; }
    partyList.innerHTML = arr.map(p => {
      const bal = draft.partyType === 'supplier' ? supplierBalance(p.id) : customerBalance(p.id);
      const hidden = draft.partyType === 'supplier' ? flag('noSupBal') : flag('noCustBal');
      return `<label class="pick-row ${draft.checked[p.id] ? 'sel' : ''}">
        <input type="checkbox" data-pchk="${p.id}" ${draft.checked[p.id] ? 'checked' : ''}>
        <span class="p-main"><b>${esc(p.name)}</b><small>${esc(p.phone || '—')} ${p.address ? '— ' + esc(p.address) : ''}</small></span>
        <span class="p-side">${hidden ? '' : (Math.abs(bal) < 0.005 ? 'مسدد' : (bal > 0 ? 'عليه ' : 'ليه ') + fmt(Math.abs(bal)))}</span>
      </label>`;
    }).join('');
    partyList.querySelectorAll('[data-pchk]').forEach(c => c.addEventListener('change', () => {
      const id = +c.dataset.pchk; if (c.checked) draft.checked[id] = true; else delete draft.checked[id];
      renderPartyList(); renderPartyInfo();
    }));
  }
  function primaryPartyId(){ const ids = Object.keys(draft.checked).map(Number).sort((a, b) => a - b); return ids.length ? ids[0] : null; }
  function renderPartyInfo(){
    const ids = Object.keys(draft.checked).map(Number);
    if (!ids.length){ partyInfo.innerHTML = 'لم يتم اختيار طرف بعد — اختر من القائمة أعلاه (يمكن تحديد أكثر من طرف، ويُعتبر أول طرف هو الطرف الرئيسي للفاتورة)'; return; }
    const p = partyArr().find(x => x.id === ids[0]); if (!p) return;
    const bal = draft.partyType === 'supplier' ? supplierBalance(p.id) : customerBalance(p.id);
    const hidden = draft.partyType === 'supplier' ? flag('noSupBal') : flag('noCustBal');
    partyInfo.innerHTML = `<b>${esc(p.name)}</b> ${ids.length > 1 ? `<span class="badge gold">+${ids.length - 1} طرف آخر محدد</span>` : ''}<br>رقم الهاتف: <b style="direction:ltr;display:inline-block">${esc(p.phone || '—')}</b> — العنوان: ${esc(p.address || '—')}<br>الرصيد الحالي: <b>${hidden ? 'مخفي' : balanceText(bal)}</b>`;
  }
  $r.querySelectorAll('#purPartyTabs .tab').forEach(t => t.addEventListener('click', () => {
    $r.querySelectorAll('#purPartyTabs .tab').forEach(x => x.classList.toggle('active', x === t));
    draft.partyType = t.dataset.pt; draft.checked = {}; renderPartyList(); renderPartyInfo();
  }));
  $r.querySelector('#purPartyQ').addEventListener('input', renderPartyList);
  $r.querySelector('#purPartyAll').addEventListener('click', () => { partyArr().forEach(p => draft.checked[p.id] = true); renderPartyList(); renderPartyInfo(); });
  $r.querySelector('#purPartyNone').addEventListener('click', () => { draft.checked = {}; renderPartyList(); renderPartyInfo(); });
  $r.querySelector('#purAddParty').addEventListener('click', () => quickPartyModal(draft.partyType, rec => { draft.checked[rec.id] = true; renderPartyList(); renderPartyInfo(); }));

  function renderItems(){
    if (!draft.items.length){ itemsHost.innerHTML = `<div class="empty-state"><div class="es-ic">${IC.box}</div>لم تضف أصنافاً بعد — أضف صنفاً مسجلاً أو أنشئ صنفاً جديداً مباشرة</div>`; calcTotals(); return; }
    itemsHost.innerHTML = `<div class="tblwrap"><table class="dtbl"><thead><tr><th>#</th><th>الصنف</th><th>السيريال / الكود</th><th class="num">الكمية</th><th class="num">سعر الشراء</th><th class="num">سعر البيع</th><th class="num">الإجمالي</th><th></th></tr></thead><tbody>
      ${draft.items.map((l, i) => `<tr>
        <td class="num">${i + 1}</td>
        <td><b>${esc(l.name)}</b> <span class="badge ${l.kind === 'mobile' ? 'blue' : 'gold'}">${l.kind === 'mobile' ? 'موبايل' : 'إكسسوار'}</span> ${l.mode === 'new' ? '<span class="badge green">جديد</span>' : '<span class="badge gray">مسجل</span>'}</td>
        <td style="direction:ltr">${l.kind === 'mobile' ? esc(l.serial || '—') : (l.mode === 'new' ? '<span class="badge gray">كود تلقائي</span>' : esc(l.code || '—'))}</td>
        <td class="num">${l.kind === 'mobile' ? '<b>1</b>' : `<input class="qty-in pu-qty" data-i="${i}" type="number" min="1" value="${l.qty}">`}</td>
        <td class="num"><input class="price-in pu-cost" data-i="${i}" type="number" step="0.01" min="0" value="${l.cost}"></td>
        <td class="num"><input class="price-in pu-price" data-i="${i}" type="number" step="0.01" min="0" value="${l.price}"></td>
        <td class="num" data-line="${i}" style="font-weight:900">${fmt(num(l.cost) * num(l.qty))}</td>
        <td><button class="gbtn red iconbtn" data-rm="${i}" type="button" title="حذف من الفاتورة">${IC.trash}</button></td>
      </tr>`).join('')}</tbody></table></div>`;
    itemsHost.querySelectorAll('.pu-qty').forEach(inp => inp.addEventListener('input', () => { const i = +inp.dataset.i; let v = Math.floor(num(inp.value)); if (v < 1){ v = 1; inp.value = 1; } draft.items[i].qty = v; updateLine(i); }));
    itemsHost.querySelectorAll('.pu-cost').forEach(inp => inp.addEventListener('input', () => { const i = +inp.dataset.i; draft.items[i].cost = round2(num(inp.value)); updateLine(i); }));
    itemsHost.querySelectorAll('.pu-price').forEach(inp => inp.addEventListener('input', () => { const i = +inp.dataset.i; draft.items[i].price = round2(num(inp.value)); }));
    itemsHost.querySelectorAll('[data-rm]').forEach(b => b.addEventListener('click', () => { draft.items.splice(+b.dataset.rm, 1); renderItems(); }));
    calcTotals();
  }
  function updateLine(i){ const l = draft.items[i]; const cell = itemsHost.querySelector(`[data-line="${i}"]`); if (cell) cell.textContent = fmt(num(l.cost) * num(l.qty)); calcTotals(); }
  function calcTotals(){
    const subtotal = round2(draft.items.reduce((s, l) => s + num(l.cost) * num(l.qty), 0));
    const disc = Math.max(0, num($r.querySelector('#purDisc').value));
    const taxRate = S().tax.enabled ? num(S().tax.rate) : 0;
    const taxAmt = round2((subtotal - disc) * taxRate / 100);
    const total = round2(subtotal - disc + taxAmt);
    const paid = num($r.querySelector('#purPaid').value);
    const due = round2(total - paid);
    $r.querySelector('#purDue').value = fmt(Math.max(0, due));
    $r.querySelector('#purTotals').innerHTML = `
      <div class="tot-line"><span>الإجمالي الرقمي</span><span class="v">${fmt(subtotal)}</span></div>
      <div class="tot-line"><span>الخصم</span><span class="v">${fmt(disc)}</span></div>
      ${taxRate ? `<div class="tot-line"><span>الضريبة (${taxRate}%)</span><span class="v">${fmt(taxAmt)}</span></div>` : ''}
      <div class="tot-line big"><span>إجمالي الفاتورة</span><span class="v">${fmt(total)}</span></div>
      <div class="tot-line"><span>المدفوع</span><span class="v">${fmt(paid)}</span></div>
      <div class="tot-line due"><span>المتبقي (للمورد)</span><span class="v">${fmt(Math.max(0, due))}</span></div>`;
    return { subtotal, disc, taxRate, taxAmt, total, paid, due };
  }
  ['#purDisc', '#purPaid'].forEach(sel => $r.querySelector(sel).addEventListener('input', calcTotals));

  function openNewItemModal(prefill){
    const m = openModal({
      title: 'إنشاء صنف جديد مباشرة داخل فاتورة الشراء', icon: 'plus', size: 'lg',
      body: `<div class="fgrid">
        <div class="fld c4"><label>نوع الصنف <span class="req">*</span></label><select id="niKind"><option value="accessory">إكسسوار</option><option value="mobile">موبايل</option></select></div>
        <div class="fld c5"><label>اسم الصنف <span class="req">*</span></label><input id="niName" list="dl_itemName" value="${esc(prefill && prefill.name || '')}" placeholder="اسم الصنف"></div>
        <div class="fld c3" id="niQtyWrap"><label>الكمية <span class="req">*</span></label><input id="niQty" type="number" min="1" value="1"></div>
        <div class="fld c4" id="niSerialWrap" style="display:none"><label>السيريال (رقم) <span class="req">*</span></label><div class="inrow"><input id="niSerial" class="big" style="height:44px;font-size:17px" autocomplete="off"><button class="scan-btn" id="niScan" type="button" style="width:44px;height:44px">${IC.scan}</button></div></div>
        <div class="fld c2" id="niMemWrap" style="display:none"><label>الذاكرة</label><input id="niMem" type="number" min="0" placeholder="128"></div>
        <div class="fld c2" id="niRamWrap" style="display:none"><label>الرام</label><input id="niRam" type="number" min="0" placeholder="8"></div>
        <div class="fld c2" id="niCondWrap" style="display:none"><label>الحالة</label><select id="niCond">${COND_LIST.map(c => `<option>${c}</option>`).join('')}</select></div>
        <div class="fld c3"><label>سعر الشراء <span class="req">*</span></label><input id="niCost" type="number" step="0.01" min="0" value="${prefill && prefill.cost || ''}"></div>
        <div class="fld c3"><label>سعر البيع <span class="req">*</span></label><input id="niPrice" type="number" step="0.01" min="0" value="${prefill && prefill.price || ''}"></div>
        <div class="fld c3"><label>التصنيف</label><input id="niClass" list="dl_classification" placeholder="شواحن / كفرات ..."></div>
        <div class="fld c3"><label>القسم</label><select id="niCat"><option>إكسسوارات</option><option>موبايلات</option><option>قطع غيار</option><option>أخرى</option></select></div>
      </div>`,
      footer: `<button class="gbtn ghost sm" data-cancel type="button">إلغاء</button><button class="gbtn green sm" data-add type="button">${IC.plus} إضافة للفاتورة</button>`,
      onMount(ref){
        const kind = ref.modal.querySelector('#niKind');
        const sync = () => {
          const mob = kind.value === 'mobile';
          ['#niSerialWrap','#niMemWrap','#niRamWrap','#niCondWrap'].forEach(s => { ref.modal.querySelector(s).style.display = mob ? '' : 'none'; });
          ref.modal.querySelector('#niQtyWrap').style.display = mob ? 'none' : '';
        };
        kind.addEventListener('change', sync); sync();
        bindScanButton(ref.modal, '#niScan', '#niSerial');
        ref.foot.querySelector('[data-cancel]').onclick = () => ref.close();
        ref.foot.querySelector('[data-add]').onclick = () => {
          const k = kind.value;
          const name = ref.modal.querySelector('#niName').value.trim();
          const cost = num(ref.modal.querySelector('#niCost').value), price = num(ref.modal.querySelector('#niPrice').value);
          if (!name) return toast('اسم الصنف مطلوب', 'err');
          if (ref.modal.querySelector('#niCost').value === '' || ref.modal.querySelector('#niPrice').value === '') return toast('أدخل سعر الشراء وسعر البيع', 'err');
          const line = { mode: 'new', kind: k, name, cost: round2(cost), price: round2(price), qty: 1, serial: '', condition: 'جديد', category: k === 'mobile' ? 'موبايلات' : ref.modal.querySelector('#niCat').value, classification: ref.modal.querySelector('#niClass').value.trim(), memory: 0, ram: 0 };
          if (k === 'mobile'){
            const ser = ref.modal.querySelector('#niSerial').value.trim();
            if (!ser) return toast('السيريال مطلوب للجهاز', 'err');
            if (findItemBySerial(ser)) return toast('السيريال مسجل بالفعل — يمنع تكرار السيريال', 'err');
            if (draft.items.some(l => l.kind === 'mobile' && l.serial === ser)) return toast('السيريال مضاف بالفعل في هذه الفاتورة', 'err');
            line.serial = ser; line.memory = num(ref.modal.querySelector('#niMem').value); line.ram = num(ref.modal.querySelector('#niRam').value); line.condition = ref.modal.querySelector('#niCond').value;
          } else {
            const q = Math.floor(num(ref.modal.querySelector('#niQty').value));
            if (q < 1) return toast('الكمية يجب أن تكون 1 على الأقل', 'err');
            line.qty = q;
          }
          draft.items.push(line); ref.close(); renderItems(); toast('تمت إضافة الصنف للفاتورة', 'ok');
        };
      }
    });
    setTimeout(() => { try{ m.modal.querySelector('#niName').focus(); }catch(e){} }, 120);
  }
  $r.querySelector('#purAddExisting').addEventListener('click', () => {
    openItemPicker('purchase', new Set(draft.items.filter(l => l.mode === 'existing').map(l => l.itemId)), it => {
      if (draft.items.some(l => l.mode === 'existing' && l.itemId === it.id)){ toast('الصنف مضاف بالفعل للفاتورة', 'warn'); return; }
      draft.items.push({ mode: 'existing', itemId: it.id, kind: 'accessory', code: it.code, name: it.name, serial: '', qty: 1, cost: round2(num(it.cost)), price: round2(num(it.price)), condition: '', category: it.category, classification: it.classification });
      renderItems();
    }, () => openNewItemModal());
  });
  $r.querySelector('#purAddNew').addEventListener('click', () => openNewItemModal());
  $r.querySelector('#purToSaved').addEventListener('click', () => go('saved'));
  $r.querySelector('#purReset').addEventListener('click', () => go('purchase'));
  function savePurchase(){
    if (!requirePerm('purchase', 'add', 'إنشاء')) return;
    const pid = primaryPartyId();
    if (!pid) return toast('اختر المورد أو العميل أولاً', 'err');
    if (!draft.items.length) return toast('أضف صنفاً واحداً على الأقل للفاتورة', 'err');
    const party = partyArr().find(p => p.id === pid);
    const t = calcTotals();
    if (t.disc < 0) return toast('الخصم غير صحيح', 'err');
    if (t.subtotal > 0 && (t.disc / t.subtotal * 100) > maxDisc()) return toast('تجاوزت حد الخصم المسموح (' + maxDisc() + '%)', 'err');
    if (t.paid < 0 || t.paid > t.total + 0.001) return toast('المدفوع يجب ألا يزيد عن إجمالي الفاتورة', 'err');
    if (t.total <= 0) return toast('إجمالي الفاتورة يجب أن يكون أكبر من صفر', 'err');
    for (const l of draft.items){
      if (!l.name) return toast('اسم الصنف مطلوب', 'err');
      if (num(l.cost) < 0 || num(l.price) < 0) return toast('الأسعار غير صحيحة', 'err');
      if (l.kind === 'mobile' && l.mode === 'new'){
        if (!l.serial) return toast('السيريال مطلوب للجهاز: ' + l.name, 'err');
        if (findItemBySerial(l.serial)) return toast('السيريال ' + l.serial + ' مسجل بالفعل — يمنع تكرار السيريال', 'err', 4200);
      }
      if (l.qty < 1) return toast('الكمية يجب أن تكون 1 على الأقل', 'err');
    }
    const invNo = nextInvoiceNo('purchase'); consumeInvoiceNo('purchase');
    const emp = state.users.find(u => u.id === +$r.querySelector('#purEmp').value);
    const date = $r.querySelector('#purDate').value || today();
    const ids = Object.keys(draft.checked).map(Number);
    const items = [];
    // تنفيذ إضافة الأصناف للمخزون
    draft.items.forEach(l => {
      if (l.mode === 'new'){
        const id = nid('item');
        const it = {
          id, code: itemCode(id, l.kind), kind: l.kind, serial: l.kind === 'mobile' ? l.serial : '', name: l.name, memory: l.memory || 0, ram: l.ram || 0, color: '',
          cost: round2(l.cost), price: round2(l.price), qty: l.kind === 'mobile' ? 1 : Math.floor(l.qty), supplierId: draft.partyType === 'supplier' ? pid : null, supplierName: party.name,
          purchaseDate: date, condition: l.kind === 'mobile' ? (l.condition || 'جديد') : '', condNote: '', bundle: l.kind === 'mobile' ? 'كرتونة وشاحن' : '', category: l.kind === 'mobile' ? 'موبايلات' : (l.category || 'إكسسوارات'),
          classification: l.classification || '', status: 'in_stock', createdAt: nowTs(), addedBy: curUser() ? curUser().name : '', fromInvoice: invNo.no
        };
        state.items.push(it); addSug('itemName', l.name);
        items.push({ itemId: it.id, code: it.code, name: it.name, serial: it.serial, kind: it.kind, qty: l.kind === 'mobile' ? 1 : Math.floor(l.qty), price: round2(l.cost), cost: round2(l.cost), price2: round2(l.price), total: round2(l.cost * l.qty) });
      } else {
        const it = itemById(l.itemId);
        if (!it) return;
        it.qty = num(it.qty) + Math.floor(l.qty);
        const oldC = it.cost, oldP = it.price;
        it.cost = round2(l.cost); it.price = round2(l.price); it.supplierId = draft.partyType === 'supplier' ? pid : it.supplierId; it.supplierName = draft.partyType === 'supplier' ? party.name : it.supplierName;
        items.push({ itemId: it.id, code: it.code, name: it.name, serial: '', kind: it.kind, qty: Math.floor(l.qty), price: round2(l.cost), cost: round2(l.cost), price2: round2(l.price), total: round2(l.cost * l.qty), oldCost: oldC, oldPrice: oldP });
      }
    });
    const inv = {
      id: nid('invoicePurchase'), no: invNo.no, noNum: invNo.num, type: 'purchase', partyType: draft.partyType, partyIds: ids, partyId: pid,
      partyName: party.name, partyPhone: party.phone || '', partyAddress: party.address || '',
      items, subtotal: t.subtotal, discount: t.disc, taxRate: t.taxRate, taxAmt: t.taxAmt, total: t.total, paid: t.paid, due: Math.max(0, t.due),
      payment: (($r.querySelector('input[name=purPay]:checked') || {}).value) || 'cash', paymentLabel: PAY_LABEL[(($r.querySelector('input[name=purPay]:checked') || {}).value) || 'cash'],
      employeeId: emp ? emp.id : null, employeeName: emp ? emp.name : (curUser() ? curUser().name : ''),
      notes: $r.querySelector('#purNotes').value.trim(), date, ts: nowTs(), createdAt: nowTs(), status: 'saved', by: curUser() ? curUser().name : ''
    };
    state.invoices.push(inv);
    if (t.paid > 0){ treasuryAdd({ dir:'out', amount: t.paid, method: inv.payment === 'vodafone' ? 'vodafone' : 'cash', source:'purchase', refId: inv.id, refNo: inv.no, desc: `فاتورة شراء رقم ${inv.no} — ${party.name}`, date }); }
    const vars = { 'الاسم': party.name, 'رقم': inv.no, 'المبلغ': fmt(t.total), 'المتبقي': fmt(inv.due) };
    ids.forEach(id => { const p = partyArr().find(x => x.id === id); if (p) notifyEvent('purchase', vars, { name: p.name, phone: p.phone, type: draft.partyType, id: p.id }); });
    logOp('شراء', 'فواتير الشراء', `فاتورة شراء رقم ${inv.no} — ${party.name} — ${fmt(t.total)} ج.م (${inv.paymentLabel}) — ${items.length} صنف — تمت إضافة الكميات للمخزون`, '', { no: inv.no, party: party.name, total: inv.total, paid: inv.paid, due: inv.due, items: items.length });
    const stockAlerts = [];
    items.forEach(l => { const it = itemById(l.itemId); if (it && it.kind === 'accessory'){ const al = hkStockAlert(it, { ref: 'فاتورة شراء ' + inv.no }); if (al) stockAlerts.push(al); } });
    playSound('invoice'); playSound('purchase');
    setTimeout(() => { go('purchase'); }, 50);
    centerDialog({
      icon: 'check', title: 'تم حفظ فاتورة الشراء بنجاح', winTitle: 'فاتورة شراء رقم ' + inv.no,
      html: `<div class="cd-box"><b>رقم الفاتورة:</b> ${esc(inv.no)} — <b>الطرف:</b> ${esc(inv.partyName)}<br><b>عدد الأصناف:</b> ${items.length} — <b>الإجمالي:</b> ${fmt(inv.total)} ج.م — <b>المدفوع:</b> ${fmt(inv.paid)} — <b>المتبقي:</b> ${fmt(inv.due)}<br><b>طريقة السداد:</b> ${esc(inv.paymentLabel)} — تمت إضافة الكميات للمخزون وتحديث حساب المورد والخزنة وتقارير المشتريات ورأس مال المخزون.${stockAlerts.length ? `<div class="card-warn" style="margin-top:8px;text-align:right">${stockAlerts.map(x => '⚠ ' + esc(x)).join('<br>')}</div>` : ''}</div>`,
      buttons: [
        { label:'طباعة الفاتورة', cls:'green', icon:'printer', onClick: () => previewReceipt(receiptForInvoice(inv), 'فاتورة شراء رقم ' + inv.no) },
        { label:'فاتورة جديدة', cls:'gold', icon:'plus', onClick: () => go('purchase') },
        { label:'الفواتير المحفوظة', cls:'ghost', icon:'archive', onClick: () => go('saved') }
      ]
    });
  }
  $r.querySelector('#purSave').addEventListener('click', savePurchase);
  setFab(savePurchase, 'حفظ فاتورة الشراء');
  renderPartyList(); renderPartyInfo(); renderItems();
};

/* ================= الفواتير المحفوظة ================= */
VIEWS.saved = function(root){
  const F = ui.filters.saved = Object.assign({ q:'', type:'all', from:'', to:'' }, ui.filters.saved || {});
  root.innerHTML = pageHead('saved', `<button class="gbtn blue sm" id="savedCsv" type="button">${IC.download} تصدير Excel</button>`) +
    `<div class="panel tight">
      <div class="toolbar" style="margin-bottom:10px">
        <div class="search">${IC.search}<input id="svQ" placeholder="بحث برقم الفاتورة أو اسم العميل/المورد أو الصنف أو السيريال أو الباركود" value="${esc(F.q)}"></div>
        <select id="svType"><option value="all">الكل</option><option value="sale">فواتير البيع</option><option value="purchase">فواتير الشراء</option><option value="return">المرتجعات</option></select>
        <input type="date" id="svFrom" class="mini-input" title="من تاريخ" value="${esc(F.from)}">
        <input type="date" id="svTo" class="mini-input" title="إلى تاريخ" value="${esc(F.to)}">
        <span class="spacer"></span><span class="cnt" id="svCnt"></span>
      </div>
      <div id="svHost"></div>
    </div>`;
  const $r = root, host = $r.querySelector('#svHost');
  $r.querySelector('#svType').value = F.type;
  function buildRows(){
    const rows = [];
    state.invoices.forEach(v => {
      if (v.status === 'deleted') return;
      const its = v.items || [];
      const qty = its.reduce((s, l) => s + num(l.qty), 0);
      const serials = its.map(l => l.serial).filter(Boolean).join('، ');
      rows.push({
        key: 'inv-' + v.id, kind: 'inv', id: v.id, no: v.no + '', type: v.type, typeLabel: v.type === 'sale' ? 'بيع' : 'شراء',
        party: v.partyName || '—', item: its.map(l => l.name).join('، '), qty: qty, unitPrice: its.length === 1 ? num(its[0].price) : (qty ? num(v.total) / qty : 0),
        total: num(v.total), payLabel: v.paymentLabel || PAY_LABEL[v.payment] || '—', date: v.date, emp: v.employeeName || '—', serial: serials || '—',
        searchText: [v.no, v.partyName, v.partyPhone, ...its.map(l => l.name), ...its.map(l => l.serial), ...its.map(l => l.code), v.notes, v.employeeName].join(' ')
      });
    });
    state.returns.forEach(r => {
      if (r.status === 'deleted') return;
      const its = r.items || [];
      rows.push({
        key: 'ret-' + r.id, kind: 'ret', id: r.id, no: r.no + '', type: 'return', typeLabel: r.kind === 'sale' ? 'مرتجع بيع' : 'مرتجع شراء',
        party: r.partyName || '—', item: its.map(l => l.name).join('، '), qty: its.reduce((s, l) => s + num(l.qty), 0), unitPrice: its.length === 1 ? num(its[0].price) : (its.length ? num(r.refund) / its.reduce((s, l) => s + num(l.qty), 0) : 0),
        total: num(r.refund), payLabel: r.cashRefund > 0 ? (r.refundMethod === 'vodafone' ? 'فودافون كاش' : 'نقدي') : 'خصم من الحساب', date: r.date, emp: r.employeeName || '—', serial: its.map(l => l.serial).filter(Boolean).join('، ') || '—',
        searchText: [r.no, r.invoiceNo, r.partyName, ...its.map(l => l.name), ...its.map(l => l.serial), r.reason, r.employeeName].join(' ')
      });
    });
    let arr = rows;
    if (F.type !== 'all') arr = arr.filter(x => x.type === F.type);
    if (F.from) arr = arr.filter(x => x.date >= F.from);
    if (F.to) arr = arr.filter(x => x.date <= F.to);
    const q = F.q.trim().toLowerCase();
    if (q) arr = arr.filter(x => x.searchText.toLowerCase().includes(q) || String(x.no).toLowerCase().includes(q));
    return arr.sort((a, b) => String(b.date).localeCompare(String(a.date)) || String(b.no).localeCompare(String(a.no)));
  }
  function refresh(){
    const rows = sortedRows(buildRows());
    const canEdit = can('saved', 'edit'), canDel = can('saved', 'delete');
    host.innerHTML = `<div class="tblwrap"><table class="dtbl"><thead><tr>
        ${thSort('no', 'رقم الفاتورة')}${thSort('typeLabel', 'النوع')}${thSort('party', 'اسم العميل / المورد')}${thSort('item', 'الصنف')}${thSort('qty', 'الكمية', 'num')}${thSort('unitPrice', 'سعر الوحدة', 'num')}${thSort('total', 'الإجمالي', 'num')}${thSort('payLabel', 'طريقة السداد')}${thSort('date', 'التاريخ')}${thSort('emp', 'الموظف')}${thSort('serial', 'السيريال')}<th>الإجراءات</th>
      </tr></thead><tbody>
      ${rows.map(x => `<tr>
        <td><b>${esc(x.no)}</b></td>
        <td><span class="badge ${x.type === 'sale' ? 'gold' : x.type === 'purchase' ? 'blue' : 'red'}">${esc(x.typeLabel)}</span></td>
        <td>${esc(x.party)}</td>
        <td class="small" style="max-width:220px;overflow:hidden;text-overflow:ellipsis" title="${esc(x.item)}">${esc(x.item || '—')}</td>
        <td class="num">${fmtQ(x.qty)}</td>
        <td class="num">${fmt(x.unitPrice)}</td>
        <td class="num" style="font-weight:900">${fmt(x.total)}</td>
        <td>${esc(x.payLabel)}</td>
        <td>${esc(arDate(x.date))}</td>
        <td>${esc(x.emp)}</td>
        <td style="direction:ltr" class="small">${esc(x.serial)}</td>
        <td class="acts"><div class="act-row">
          <button class="gbtn gold iconbtn" data-act="view" data-key="${x.key}" title="عرض التفاصيل" type="button">${IC.eye}</button>
          <button class="gbtn dark sm" data-act="print" data-key="${x.key}" title="طباعة / إعادة طباعة" type="button">${IC.printer} طباعة</button>
          ${x.kind === 'inv' && canEdit ? `<button class="gbtn green iconbtn" data-act="edit" data-key="${x.key}" title="تعديل" type="button">${IC.edit}</button>` : ''}
          ${canDel ? `<button class="gbtn red iconbtn" data-act="del" data-key="${x.key}" title="حذف" type="button">${IC.trash}</button>` : ''}
        </div></td></tr>`).join('') || `<tr><td colspan="12" class="empty">لا توجد فواتير مطابقة — أنشئ فاتورة بيع أو شراء أو مرتجع</td></tr>`}
      </tbody>
      <tfoot><tr><td colspan="6">الإجمالي</td><td class="num">${fmt(rows.reduce((s, x) => s + x.total, 0))}</td><td colspan="5"></td></tr></tfoot></table></div>`;
    $r.querySelector('#svCnt').textContent = `${fmt0(rows.length)} مستند`;
  }
  host.addEventListener('click', e => {
    const b = e.target.closest('[data-act]'); if (!b) return;
    const [kind, idStr] = b.dataset.key.split('-'); const id = +idStr;
    if (kind === 'inv'){
      const inv = state.invoices.find(v => v.id === id); if (!inv) return;
      if (b.dataset.act === 'view') invoiceDetailsModal(id);
      else if (b.dataset.act === 'print') previewReceipt(receiptForInvoice(inv), 'طباعة فاتورة رقم ' + inv.no);
      else if (b.dataset.act === 'edit') editInvoiceModal(id, refresh);
      else if (b.dataset.act === 'del') deleteInvoice(id, refresh);
    } else {
      const ret = state.returns.find(r => r.id === id); if (!ret) return;
      if (b.dataset.act === 'view') returnDetailsModal(id);
      else if (b.dataset.act === 'print') previewReceipt(receiptForReturn(ret), 'طباعة مرتجع رقم ' + ret.no);
      else if (b.dataset.act === 'del') deleteReturn(id, refresh);
      else if (b.dataset.act === 'edit') toast('تعديل المرتجعات من شاشة المرتجعات (اعتماد/حذف)', 'info');
    }
  });
  $r.querySelector('#svQ').addEventListener('input', e => { F.q = e.target.value; refresh(); });
  $r.querySelector('#svType').addEventListener('change', e => { F.type = e.target.value; refresh(); });
  $r.querySelector('#svFrom').addEventListener('change', e => { F.from = e.target.value; refresh(); });
  $r.querySelector('#svTo').addEventListener('change', e => { F.to = e.target.value; refresh(); });
  $r.querySelector('#savedCsv').addEventListener('click', () => {
    const rows = buildRows();
    exportCSV('الفواتير_المحفوظة_' + today() + '.csv', ['رقم الفاتورة', 'النوع', 'العميل/المورد', 'الصنف', 'الكمية', 'سعر الوحدة', 'الإجمالي', 'طريقة السداد', 'التاريخ', 'الموظف', 'السيريال'], rows.map(x => [x.no, x.typeLabel, x.party, x.item, x.qty, x.unitPrice, x.total, x.payLabel, x.date, x.emp, x.serial]));
  });
  ui.tblRefresh = refresh;
  refresh();
};

/* ================= المرتجعات ================= */
function retQty(invId, itemId, kind){
  return state.returns.filter(r => r.status !== 'deleted' && r.kind === kind && r.invoiceId === +invId)
    .reduce((s, r) => s + (r.items || []).filter(l => l.itemId === +itemId).reduce((x, l) => x + num(l.qty), 0), 0);
}
function returnDetailsModal(id){
  const r = state.returns.find(x => x.id === +id); if (!r) return;
  openModal({
    title: 'تفاصيل المرتجع رقم ' + r.no, icon: 'return', size: 'lg', esc: false,
    body: `<div class="party-chosen mb14"><b>${esc(r.partyName || '—')}</b> — الفاتورة الأصلية: <b>#${esc(r.invoiceNo || '—')}</b> — النوع: <b>${r.kind === 'sale' ? 'مرتجع بيع' : 'مرتجع شراء'}</b><br>
        التاريخ: <b>${esc(arDate(r.date))}</b> — الموظف: <b>${esc(r.employeeName || '—')}</b> — سبب الإرجاع: <b>${esc(r.reason || '—')}</b><br>
        حالة الصنف: <b>${esc(r.condition || '—')}</b> — القيمة: <b>${fmt(r.refund)}</b> ج.م — ${r.cashRefund > 0 ? 'رد نقدي: ' + fmt(r.cashRefund) + ' (' + (r.refundMethod === 'vodafone' ? 'فودافون كاش' : 'نقدي') + ')' : 'خصم من الحساب'}${r.dueOffset ? ' — خصم من المستحق: ' + fmt(r.dueOffset) : ''}</div>
      <div class="tblwrap"><table class="dtbl"><thead><tr><th>الصنف</th><th>السيريال</th><th class="num">الكمية</th><th class="num">السعر</th><th class="num">الإجمالي</th></tr></thead>
      <tbody>${(r.items || []).map(l => `<tr><td>${esc(l.name)}</td><td style="direction:ltr">${esc(l.serial || '—')}</td><td class="num">${fmtQ(l.qty)}</td><td class="num">${fmt(l.price)}</td><td class="num">${fmt(l.total)}</td></tr>`).join('')}</tbody></table></div>`,
    footer: `<button class="gbtn ghost sm" data-close type="button">إغلاق</button><button class="gbtn green sm" data-print type="button">${IC.printer} طباعة المرتجع</button>${can('returns', 'delete') ? `<button class="gbtn red sm" data-del type="button">${IC.trash} حذف المرتجع</button>` : ''}`,
    onMount(ref){
      ref.foot.querySelector('[data-close]').onclick = () => ref.close();
      ref.foot.querySelector('[data-print]').onclick = () => previewReceipt(receiptForReturn(r), 'مرتجع رقم ' + r.no);
      const d = ref.foot.querySelector('[data-del]'); if (d) d.onclick = () => { ref.close(); deleteReturn(r.id, () => { if (ui.tblRefresh) ui.tblRefresh(); }); };
    }
  });
}
function deleteReturn(id, onDone){
  const r = state.returns.find(x => x.id === +id); if (!r) return;
  if (!requirePerm('returns', 'delete', 'الحذف')) return;
  confirmDialog({ title:'حذف مرتجع', headline:'حذف المرتجع رقم ' + r.no, danger:true, icon:'trash', okText:'حذف', text:`سيتم عكس أثر المرتجع على المخزون والحسابات والخزنة.` }).then(ok => {
    if (!ok) return;
    const inv = state.invoices.find(v => v.id === r.invoiceId);
    // عكس المخزون
    (r.items || []).forEach(l => {
      const it = itemById(l.itemId); if (!it) return;
      if (r.condition === 'صالح للمخزون' || r.kind === 'purchase'){
        if (it.kind === 'mobile'){
          if (r.kind === 'sale'){ if (it.status === 'in_stock') it.status = r.prevStatus || (inv ? 'sold' : 'in_stock'); }
          else { it.status = r.prevStatus || 'in_stock'; }   /* مرتجع المشتريات صار يزيد المخزون — الحذف يستعيد الحالة السابقة */
        } else {
          it.qty = Math.max(0, num(it.qty) - num(l.qty));   /* النوعان: المرتجع كان قد أضاف الكمية للمخزون */
          hkStockAlert(it, { ref: 'حذف مرتجع ' + r.no });
        }
      } else if (it.kind === 'mobile' && it.status === 'damaged'){ it.status = r.prevStatus || (inv ? 'sold' : 'in_stock'); }
    });
    if (inv && num(r.dueOffset)){ inv.due = round2(num(inv.due) + num(r.dueOffset)); }
    removeTreasuryByRef(r.id, 'return');
    const idx = state.returns.findIndex(x => x.id === r.id); const old = JSON.parse(JSON.stringify(state.returns[idx])); state.returns.splice(idx, 1);
    logOp('حذف', 'المرتجعات', `حذف مرتجع رقم ${r.no} — فاتورة ${r.invoiceNo} — ${r.partyName} — ${fmt(r.refund)} ج.م`, old, '');
    playSound('delete'); toast('تم حذف المرتجع وعكس أثره', 'ok');
    if (onDone) onDone();
  });
}
function openReturnModal(retKind, inv, line, onDone){
  const isSale = retKind === 'sale';
  const it = itemById(line.itemId);
  const soldQty = num(line.qty); const already = retQty(inv.id, line.itemId, retKind); const remaining = soldQty - already;
  if (remaining <= 0){ toast('تم إرجاع كامل الكمية المسجلة لهذا الصنف — يمنع تكرار الإرجاع', 'warn', 4200); return; }
  const biz = () => curUser() && curUser().isAdmin;
  openModal({
    title: 'استرجاع صنف من الفاتورة رقم ' + inv.no, icon: 'return', size: 'lg', esc: false,
    body: `<div class="cd-box" style="margin-top:0">
        <b>${esc(line.name)}</b> ${line.serial ? '— السيريال: <b style="direction:ltr;display:inline-block">' + esc(line.serial) + '</b>' : ''}<br>
        <b>السعر:</b> ${fmt(line.price)} ج.م — <b>الكمية المباعة:</b> ${fmtQ(soldQty)} — <b>المُرجع سابقاً:</b> ${fmtQ(already)} — <b>المتاح للإرجاع:</b> <b style="color:#07542f">${fmtQ(remaining)}</b><br>
        <b>تاريخ البيع:</b> ${esc(arDate(inv.date))} — <b>العميل/المورد:</b> ${esc(inv.partyName)} — <b>رقم الفاتورة:</b> ${esc(inv.no)}
      </div>
      <div class="fgrid">
        <div class="fld c3"><label>الكمية المرتجعة <span class="req">*</span></label><input id="rtQty" type="number" min="1" max="${remaining}" value="1"></div>
        <div class="fld c3"><label>مبلغ الاسترجاع <span class="req">*</span></label><input id="rtRefund" type="number" step="0.01" min="0" value="${round2(num(line.price) * 1)}"></div>
        <div class="fld c3"><label>سبب الإرجاع <span class="req">*</span></label><input id="rtReason" list="dl_returnReason" placeholder="مثال: عيب صناعة / تراجع عن الشراء"><datalist id="dl_returnReason"><option value="عيب صناعة"></option><option value="غير مطابق للمواصفات"></option><option value="تراجع عن الشراء"></option><option value="تالف"></option><option value="خطأ في الطلب"></option></datalist></div>
        ${isSale ? `<div class="fld c3"><label>حالة الصنف <span class="req">*</span></label><select id="rtCond"><option value="صالح للمخزون">صالح للمخزون</option><option value="تالف">تالف</option><option value="يحتاج صيانة">يحتاج صيانة</option></select></div>
        <div class="fld c6"><label>طريقة رد المبلغ (إذا وجد رد نقدي)</label><div class="radio-row">
          <label class="radio-pill"><input type="radio" name="rtMethod" value="cash" checked> نقدي</label>
          <label class="radio-pill"><input type="radio" name="rtMethod" value="vodafone"> فودافون كاش</label></div></div>
        <div class="fld c6"><label>ملاحظات</label><input id="rtNote" placeholder="اختياري"></div>` : `<div class="fld c9"><label>ملاحظات</label><input id="rtNote" placeholder="اختياري"></div>`}
      </div>
      <div class="rep-note" id="rtHint"></div>`,
    footer: `<button class="gbtn ghost sm" data-cancel type="button">إلغاء</button><button class="gbtn green sm" data-exec type="button">${IC.return} تنفيذ الاسترجاع</button>`,
    onMount(ref){
      const qtyI = ref.modal.querySelector('#rtQty'), refI = ref.modal.querySelector('#rtRefund');
      const hint = ref.modal.querySelector('#rtHint');
      function calc(){
        const q = Math.min(remaining, Math.max(1, Math.floor(num(qtyI.value))));
        const rf = num(refI.value);
        const dueNow = num(inv.due);
        const offset = Math.min(rf, dueNow); const cash = round2(rf - offset);
        hint.innerHTML = `سيتم خصم <b>${fmt(offset)}</b> من المستحق على الفاتورة${cash > 0 ? ` ورد <b>${fmt(cash)}</b> نقداً من الخزنة` : ''} — ${isSale ? 'وإعادة الصنف للمخزون إذا كان صالحاً للبيع' : 'وإضافة الكمية للمخزون فوراً'}.`;
      }
      qtyI.addEventListener('input', () => {
        let q = Math.floor(num(qtyI.value)); if (q < 1) q = 1; if (q > remaining){ q = remaining; qtyI.value = q; toast('لا يمكن إرجاع كمية أكبر من الكمية المباعة المتبقية', 'warn'); }
        refI.value = round2(num(line.price) * q); calc();
      });
      refI.addEventListener('input', calc); calc();
      ref.foot.querySelector('[data-cancel]').onclick = () => ref.close();
      ref.foot.querySelector('[data-exec]').onclick = () => {
        if (!requirePerm('returns', 'add', 'الإضافة')) return;
        if (flag('returnNeedsManager') && !biz()){ toast('اعتماد المرتجع يتطلب موافقة المدير — راجع صلاحياتك', 'err', 4200); return; }
        const qty = Math.floor(num(qtyI.value));
        const refund = round2(num(refI.value));
        const reason = ref.modal.querySelector('#rtReason').value.trim();
        const note = ref.modal.querySelector('#rtNote').value.trim();
        if (qty < 1) return toast('أدخل كمية صحيحة', 'err');
        if (qty > remaining) return toast('الكمية أكبر من المتاح للإرجاع — يمنع تكرار إرجاع نفس الكمية', 'err', 4200);
        if (refund < 0) return toast('مبلغ الاسترجاع غير صحيح', 'err');
        if (!reason) return toast('اكتب سبب الإرجاع', 'err');
        const cond = isSale ? (ref.modal.querySelector('#rtCond') || {}).value || 'صالح للمخزون' : 'صالح للمخزون';
        const method = isSale ? ((ref.modal.querySelector('input[name=rtMethod]:checked') || {}).value || 'cash') : 'cash';
        const item = itemById(line.itemId);
        if (!item) return toast('الصنف غير موجود', 'err');
        const prevStatus = item.status;   /* لحفظ الحالة السابقة واستعادتها عند حذف المرتجع */
        if (isSale){
          if (cond === 'صالح للمخزون'){
            if (item.kind === 'mobile') item.status = 'in_stock';
            else item.qty = num(item.qty) + qty;
          } else {
            if (item.kind === 'mobile'){ item.status = 'damaged'; item.condNote = (item.condNote ? item.condNote + ' | ' : '') + 'مرتجع — ' + cond + (reason ? ': ' + reason : ''); }
            else { item.qty = num(item.qty) + qty; /* إكسسوار غير صالح يُستبعد من البيع يدوياً */ item.condNote = (item.condNote ? item.condNote + ' | ' : '') + 'مرتجع ' + cond + ': ' + reason; }
          }
        } else {
          /* مرتجع المشتريات: يزيد المخزون — الكمية تعود للمخزون فوراً (قاعدة المحل) */
          if (item.kind === 'mobile'){
            if (item.status === 'sold') return toast('هذا الجهاز مباع بالفعل لعميل — سجّل «مرتجع مبيعات» أولاً ثم يمكن إرجاعه للمورد', 'err', 4600);
            item.status = 'in_stock';
          } else {
            item.qty = num(item.qty) + qty;
          }
        }
        const dueBefore = num(inv.due);
        const offset = Math.min(refund, dueBefore);
        const cashRefund = round2(refund - offset);
        inv.due = round2(dueBefore - offset);
        const rn = nextInvoiceNo('return'); consumeInvoiceNo('return');
        const ret = {
          id: nid('ret'), no: rn.no, noNum: rn.num, kind: retKind, invoiceId: inv.id, invoiceNo: inv.no, partyType: inv.partyType, partyId: inv.partyId, partyName: inv.partyName,
          items: [{ itemId: line.itemId, code: item.code, name: line.name, serial: line.serial || '', qty, price: round2(num(line.price)), cost: num(item.cost), total: round2(num(line.price) * qty) }],
          refund, reason, condition: cond, refundMethod: method, cashRefund, dueOffset: offset, prevStatus, notes: note, date: today(), ts: nowTs(), createdAt: nowTs(),
          employeeName: curUser() ? curUser().name : '', status: 'saved'
        };
        state.returns.push(ret);
        if (cashRefund > 0){
          treasuryAdd({ dir: isSale ? 'out' : 'in', amount: cashRefund, method, source:'return', refId: ret.id, refNo: ret.no, desc: `مرتجع ${isSale ? 'بيع' : 'شراء'} رقم ${ret.no} — ${ret.partyName}`, date: today() });
        }
        const party = isSale ? custById(inv.partyId) : supById(inv.partyId);
        notifyEvent('return', { 'الاسم': inv.partyName, 'رقم': inv.no, 'المبلغ': fmt(refund) }, party ? { name: party.name, phone: party.phone, type: inv.partyType, id: party.id } : null);
        logOp('مرتجع', 'المرتجعات', `مرتجع ${isSale ? 'بيع' : 'شراء'} رقم ${ret.no} — فاتورة ${inv.no} — ${inv.partyName} — ${fmt(refund)} ج.م — السبب: ${reason} — الحالة: ${cond}`, '', { no: ret.no, invoice: inv.no, refund, qty, reason, condition: cond });
        playSound('return'); toast('تم تنفيذ المرتجع وتحديث المخزون والحسابات والخزنة', 'ok');
        ref.close();
        if (onDone) onDone();
        centerDialog({
          icon: 'check', title: 'تم تسجيل المرتجع بنجاح', winTitle: 'مرتجع رقم ' + ret.no,
          html: `<div class="cd-box"><b>المرتجع:</b> ${esc(ret.no)} — <b>الفاتورة الأصلية:</b> #${esc(inv.no)}<br><b>الصنف:</b> ${esc(line.name)}${line.serial ? ' — سيريال ' + esc(line.serial) : ''} — <b>الكمية:</b> ${fmtQ(qty)} — <b>القيمة:</b> ${fmt(refund)} ج.م<br><b>حالة الصنف:</b> ${esc(cond)}${isSale && cond === 'صالح للمخزون' ? ' — تمت إعادة الصنف للمخزون وتسجيل حركة دخول' : (!isSale ? ' — تمت إضافة الكمية للمخزون فوراً' : '')}<br><b>خصم من مستحق الفاتورة:</b> ${fmt(offset)}${cashRefund > 0 ? ` — <b>رد نقدي من الخزنة:</b> ${fmt(cashRefund)}` : ''}</div>`,
          buttons: [
            { label:'طباعة المرتجع', cls:'green', icon:'printer', onClick: () => previewReceipt(receiptForReturn(ret), 'مرتجع رقم ' + ret.no) },
            { label:'إغلاق', cls:'ghost', onClick: () => {} }
          ]
        });
      };
    }
  });
}
VIEWS.returns = function(root){
  const F = ui.filters.returns = Object.assign({ tab:'sale', q:'', selInvoice: null }, ui.filters.returns || {});
  root.innerHTML = pageHead('returns') +
    `<div class="tabs" id="retTabs">
      <button class="tab ${F.tab === 'sale' ? 'active' : ''}" data-tab="sale" type="button">${IC.receipt} مرتجع مبيعات</button>
      <button class="tab ${F.tab === 'purchase' ? 'active' : ''}" data-tab="purchase" type="button">${IC.receiptIn} مرتجع مشتريات</button>
      <button class="tab ${F.tab === 'log' ? 'active' : ''}" data-tab="log" type="button">${IC.list} سجل المرتجعات</button>
    </div>
    <div id="retBody"></div>`;
  const $r = root, body = $r.querySelector('#retBody');
  $r.querySelectorAll('#retTabs .tab').forEach(t => t.addEventListener('click', () => {
    F.tab = t.dataset.tab; F.selInvoice = null; F.q = '';
    $r.querySelectorAll('#retTabs .tab').forEach(x => x.classList.toggle('active', x === t));
    render();
  }));
  function render(){ if (F.tab === 'log') renderLog(); else renderPicker(F.tab); }
  function renderPicker(kind){
    const isSale = kind === 'sale';
    let invs = state.invoices.filter(v => v.status !== 'deleted' && v.type === kind);
    const q = F.q.trim().toLowerCase();
    if (q) invs = invs.filter(v => [String(v.no), v.partyName, ...(v.items || []).map(l => l.name), ...(v.items || []).map(l => l.serial)].some(x => String(x || '').toLowerCase().includes(q)));
    invs.sort((a, b) => String(b.date).localeCompare(String(a.date)));
    const sel = F.selInvoice ? state.invoices.find(v => v.id === F.selInvoice) : null;
    body.innerHTML = `<div class="panel tight">
        <div class="toolbar" style="margin-bottom:10px">
          <div class="search">${IC.search}<input id="retQ" placeholder="بحث برقم الفاتورة أو الاسم أو الصنف أو السيريال" value="${esc(F.q)}"></div>
          <span class="spacer"></span><span class="cnt">${fmt0(invs.length)} فاتورة ${isSale ? 'مباعة' : 'شراء'}</span>
        </div>
        <div class="tblwrap"><table class="dtbl"><thead><tr><th>رقم الفاتورة</th><th>التاريخ</th><th>${isSale ? 'العميل' : 'المورد'}</th><th class="num">الإجمالي</th><th class="num">الأصناف</th><th class="num">المتبقي</th><th>حالة المرتجعات</th><th></th></tr></thead><tbody>
          ${invs.map(v => {
            const rets = state.returns.filter(x => x.kind === kind && x.invoiceId === v.id && x.status !== 'deleted');
            return `<tr class="${sel && sel.id === v.id ? 'row-yellow' : ''}">
              <td><b>${esc(v.no)}</b></td><td>${esc(arDate(v.date))}</td><td>${esc(v.partyName)}</td><td class="num">${fmt(v.total)}</td><td class="num">${(v.items || []).length}</td><td class="num">${fmt(v.due)}</td>
              <td>${rets.length ? rets.map(x => `<span class="badge red">#${esc(x.no)} — ${fmt(x.refund)}</span>`).join(' ') : '<span class="badge gray">لا يوجد</span>'}</td>
              <td><button class="gbtn gold sm" data-pickinv="${v.id}" type="button">${IC.eye} ${sel && sel.id === v.id ? 'الفاتورة المحددة' : 'اختيار الفاتورة'}</button></td></tr>`;
          }).join('') || `<tr><td colspan="8" class="empty">لا توجد فواتير ${isSale ? 'بيع' : 'شراء'} محفوظة — أنشئ فاتورة أولاً</td></tr>`}
        </tbody></table></div>
      </div>
      ${sel ? `<div class="panel gold-line">
        <h3 class="sec">${IC.return} أصناف الفاتورة رقم ${esc(sel.no)} — ${esc(sel.partyName)} <span class="sub">اختر الصنف لعرض الرسالة التفصيلية وتنفيذ الاسترجاع</span></h3>
        <div class="tblwrap"><table class="dtbl"><thead><tr><th>الصنف</th><th>السيريال</th><th class="num">سعر البيع</th><th class="num">الكمية المباعة</th><th class="num">المُرجع سابقاً</th><th class="num">المتاح للإرجاع</th><th class="num">الإجمالي</th><th></th></tr></thead><tbody>
          ${(sel.items || []).map((l, i) => {
            const already = retQty(sel.id, l.itemId, kind); const rem = num(l.qty) - already;
            return `<tr>
              <td><b>${esc(l.name)}</b> <span class="badge ${l.kind === 'mobile' ? 'blue' : 'gold'}">${l.kind === 'mobile' ? 'موبايل' : 'إكسسوار'}</span></td>
              <td style="direction:ltr">${esc(l.serial || '—')}</td><td class="num">${fmt(l.price)}</td><td class="num">${fmtQ(l.qty)}</td><td class="num">${fmtQ(already)}</td>
              <td class="num"><span class="badge ${rem > 0 ? 'green' : 'red'}">${fmtQ(rem)}</span></td><td class="num">${fmt(l.total)}</td>
              <td>${rem > 0 ? `<button class="gbtn red sm" data-pickline="${i}" type="button">${IC.return} استرجاع</button>` : `<span class="badge gray">تم الإرجاع بالكامل</span>`}</td></tr>`;
          }).join('')}</tbody></table></div>
        <div class="rep-note">قواعد المرتجع: يُعاد الصنف للمخزون إذا كان «صالح للمخزون» — يُخصم من مستحق الفاتورة أولاً ثم يُرد الفرق نقداً من الخزنة — يُمنع تكرار إرجاع نفس الكمية.</div>
      </div>` : `<div class="panel"><div class="empty-state"><div class="es-ic">${IC.return}</div>${isSale ? 'الفواتير المباعة تظهر بالأعلى — اضغط «اختيار الفاتورة» لعرض أصنافها وتنفيذ الاسترجاع' : 'فواتير الشراء تظهر بالأعلى — اختر فاتورة لعرض أصنافها وتسجيل المرتجع (تُضاف الكمية للمخزون)'}</div></div>`}`;
    const qI = body.querySelector('#retQ'); if (qI) qI.addEventListener('input', e => { F.q = e.target.value; renderPicker(kind); });
    body.querySelectorAll('[data-pickinv]').forEach(b => b.addEventListener('click', () => { F.selInvoice = F.selInvoice === +b.dataset.pickinv ? null : +b.dataset.pickinv; renderPicker(kind); }));
    body.querySelectorAll('[data-pickline]').forEach(b => b.addEventListener('click', () => {
      if (!sel) return;
      const line = (sel.items || [])[+b.dataset.pickline]; if (!line) return;
      openReturnModal(kind, sel, line, () => {
        F.selInvoice = sel.id;
        render();
      });
    }));
  }
  function renderLog(){
    const arr = state.returns.filter(r => r.status !== 'deleted').slice().sort((a, b) => String(b.date).localeCompare(String(a.date)) || b.id - a.id);
    body.innerHTML = `<div class="panel tight">
      <div class="tblwrap"><table class="dtbl"><thead><tr><th>رقم المرتجع</th><th>النوع</th><th>الفاتورة الأصلية</th><th>الطرف</th><th>الصنف</th><th class="num">الكمية</th><th class="num">القيمة</th><th>السبب</th><th>حالة الصنف</th><th>التاريخ</th><th>الموظف</th><th>الإجراءات</th></tr></thead><tbody>
        ${arr.map(r => `<tr>
          <td><b>${esc(r.no)}</b></td><td><span class="badge ${r.kind === 'sale' ? 'red' : 'blue'}">${r.kind === 'sale' ? 'مرتجع بيع' : 'مرتجع شراء'}</span></td>
          <td>#${esc(r.invoiceNo || '—')}</td><td>${esc(r.partyName || '—')}</td><td class="small">${esc((r.items || []).map(l => l.name).join('، '))}</td>
          <td class="num">${fmtQ((r.items || []).reduce((s, l) => s + num(l.qty), 0))}</td><td class="num" style="font-weight:900">${fmt(r.refund)}</td><td>${esc(r.reason || '—')}</td><td><span class="badge ${r.condition === 'صالح للمخزون' ? 'green' : 'red'}">${esc(r.condition || '—')}</span></td>
          <td>${esc(arDate(r.date))}</td><td>${esc(r.employeeName || '—')}</td>
          <td class="acts"><div class="act-row">
            <button class="gbtn gold iconbtn" data-logact="view" data-id="${r.id}" title="عرض" type="button">${IC.eye}</button>
            <button class="gbtn dark sm" data-logact="print" data-id="${r.id}" title="طباعة" type="button">${IC.printer}</button>
            ${can('returns', 'delete') ? `<button class="gbtn red iconbtn" data-logact="del" data-id="${r.id}" title="حذف" type="button">${IC.trash}</button>` : ''}
          </div></td></tr>`).join('') || `<tr><td colspan="12" class="empty">لا توجد مرتجعات مسجلة</td></tr>`}
      </tbody></table></div></div>`;
    body.querySelectorAll('[data-logact]').forEach(b => b.addEventListener('click', () => {
      const r = state.returns.find(x => x.id === +b.dataset.id); if (!r) return;
      if (b.dataset.logact === 'view') returnDetailsModal(r.id);
      else if (b.dataset.logact === 'print') previewReceipt(receiptForReturn(r), 'مرتجع رقم ' + r.no);
      else if (b.dataset.logact === 'del') deleteReturn(r.id, () => renderLog());
    }));
  }
  setFab(null);
  render();
};
