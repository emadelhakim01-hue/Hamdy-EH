/* ================= المخازن + العملاء + الموردون + المصروفات ================= */
function maskCell(kind, value, allowed, shown){
  if (!allowed) return `<span class="mask" data-mask="deny" title="غير مصرح"><span class="dots">••••••</span></span>`;
  return `<span class="mask" data-mask="${kind}" title="اضغط للإظهار / الإخفاء"><span class="dots ${shown ? 'hidden' : ''}">••••••</span><span class="val ${shown ? '' : 'hidden'}">${fmt(value)}</span></span>`;
}
function bindMaskAndRowClicks(host, yellowMap){
  host.addEventListener('click', e => {
    const btn = e.target.closest('[data-act]');
    if (btn){ e.stopPropagation(); if (typeof host._onAct === 'function' && !btn.dataset.global) host._onAct(btn.dataset.act, btn.dataset.id, btn); return; }
    const mask = e.target.closest('.mask');
    if (mask){
      e.stopPropagation();
      if (mask.dataset.mask === 'deny'){ toast('ليس لديك صلاحية رؤية هذه البيانات المالية', 'err'); return; }
      const dots = mask.querySelector('.dots'), val = mask.querySelector('.val');
      if (dots) dots.classList.toggle('hidden'); if (val) val.classList.toggle('hidden');
      return;
    }
    const tr = e.target.closest('tr[data-rowid]');
    if (tr && yellowMap){ const k = tr.dataset.rowid; yellowMap[k] = !yellowMap[k]; tr.classList.toggle('row-yellow', !!yellowMap[k]); }
  });
}

/* ================= المخازن ================= */
VIEWS.inventory = function(root){
  const F = ui.filters.inv = Object.assign({ q:'', kind:'all', status:'in_stock', supplier:'', showCost:false, showProfit:false, yellow:{} }, ui.filters.inv || {});
  root.innerHTML = pageHead('inventory', `
      <button class="gbtn gold sm" id="invAddMob" type="button">${IC.phone} إضافة موبايل</button>
      <button class="gbtn gold sm" id="invAddAcc" type="button">${IC.box} إضافة إكسسوار</button>
      <button class="gbtn green sm" id="invStocktake" type="button">${IC.list} جرد المخزون</button>
      <button class="gbtn blue sm" id="invCsv" type="button">${IC.download} Excel</button>
      <button class="gbtn dark sm" id="invPrint" type="button">${IC.printer} طباعة</button>`) +
    `<div class="cards" id="invCards"></div>
    <div class="panel tight">
      <div class="toolbar" style="margin-bottom:0">
        <div class="search">${IC.search}<input id="invQ" placeholder="بحث: باركود / سيريال / اسم الصنف / كود الصنف" value="${esc(F.q)}"></div>
        <select id="invKind"><option value="all">كل الأقسام</option><option value="mobile">الموبيلات فقط</option><option value="accessory">الإكسسوارات فقط</option></select>
        <select id="invStatus"><option value="in_stock">المتاح بالمخزون</option><option value="sold">المباع</option><option value="damaged">التالف</option><option value="returned">المرتجع للمورد</option><option value="all">الكل</option></select>
        <select id="invSup" data-party="supplier" data-ph="كل الموردين"></select>
        <button class="gbtn ghost sm" id="invLow" type="button">${IC.alert} تنبيهات النواقص</button>
        <span class="spacer"></span>
        <button class="gbtn ghost sm" id="invToggleCost" type="button">${IC.eye} إظهار/إخفاء سعر الشراء</button>
        <button class="gbtn ghost sm" id="invToggleProfit" type="button">${IC.eye} إظهار/إخفاء المكسب</button>
        <span class="cnt" id="invCnt"></span>
      </div>
    </div>
    <div id="invHost"></div>`;
  const $r = root;
  $r.querySelector('#invKind').value = F.kind; $r.querySelector('#invStatus').value = F.status;
  const supSel = $r.querySelector('#invSup'); supSel.innerHTML = partyOptions('supplier', F.supplier, 'كل الموردين');
  const host = $r.querySelector('#invHost');

  function filtered(){
    let arr = state.items.slice();
    if (F.kind !== 'all') arr = arr.filter(i => i.kind === F.kind);
    if (F.lowOnly){
      /* وضع «حد الطلب»: يعرض الإكسسوارات التي وصلت لحد الطلب أو نفدت كميتها (صفر) حتى لو كان الفلتر على «المتاح» */
      arr = arr.filter(i => i.kind === 'accessory' && i.status === 'in_stock' && num(i.qty) <= num(S().stock.lowLimit));
    } else if (F.status === 'in_stock') arr = arr.filter(i => i.status === 'in_stock' && (i.kind === 'mobile' || num(i.qty) > 0));   /* الإكسسوار الذي نفدت كميته (صفر) يُحذف من قائمة المتاح */
    else if (F.status === 'sold') arr = arr.filter(i => i.status === 'sold');
    else if (F.status === 'damaged') arr = arr.filter(i => i.status === 'damaged');
    else if (F.status === 'returned') arr = arr.filter(i => i.status === 'returned');
    if (F.supplier) arr = arr.filter(i => i.supplierId === +F.supplier);
    const q = F.q.trim().toLowerCase();
    if (q) arr = arr.filter(i => [i.serial, i.name, i.code, i.color, i.supplierName, i.classification, i.category, String(i.id)].some(v => String(v || '').toLowerCase().includes(q)));
    return arr.map(i => ({ ...i, profit: round2((num(i.price) - num(i.cost)) * (i.kind === 'mobile' ? 1 : num(i.qty))) }));
  }
  function refreshCards(){
    const inStock = state.items.filter(i => i.status === 'in_stock');
    const mob = inStock.filter(i => i.kind === 'mobile');
    const acc = inStock.filter(i => i.kind === 'accessory');
    const accQty = acc.reduce((s, i) => s + num(i.qty), 0);
    const costVal = inStock.reduce((s, i) => s + num(i.cost) * (i.kind === 'mobile' ? 1 : num(i.qty)), 0);
    const sellVal = inStock.reduce((s, i) => s + num(i.price) * (i.kind === 'mobile' ? 1 : num(i.qty)), 0);
    const expProfit = sellVal - costVal;
    const lowLimit = num(S().stock.lowLimit);
    const lowItems = acc.filter(i => num(i.qty) > 0 && num(i.qty) <= lowLimit).length;
    const outItems = acc.filter(i => num(i.qty) <= 0).length;
    $r.querySelector('#invCards').innerHTML = `
      <div class="stat"><div class="s-ic">${IC.phone}</div><div><div class="s-val">${fmt0(mob.length)}</div><div class="s-lbl">إجمالي عدد الموبيلات</div></div></div>
      <div class="stat"><div class="s-ic">${IC.box}</div><div><div class="s-val">${fmt0(accQty)}</div><div class="s-lbl">إجمالي عدد الإكسسوارات (كميات)</div></div></div>
      <div class="stat k"><div class="s-ic">${IC.cash}</div><div><div class="s-val">${fmt(costVal)}</div><div class="s-lbl">قيمة المخزون بسعر الشراء</div></div></div>
      <div class="stat g"><div class="s-ic">${IC.chart}</div><div><div class="s-val">${fmt(sellVal)}</div><div class="s-lbl">قيمة المخزون بسعر البيع</div></div></div>
      <div class="stat"><div class="s-ic">${IC.star}</div><div><div class="s-val">${fmt(expProfit)}</div><div class="s-lbl">إجمالي الأرباح المتوقعة</div></div></div>
      <div class="stat ${outItems ? 'r' : 'k'}"><div class="s-ic">${IC.alert}</div><div><div class="s-val">${fmt0(outItems)}</div><div class="s-lbl">أصناف ناقصة (الكمية صفر)</div></div></div>
      <div class="stat ${lowItems ? 'r' : 'k'}"><div class="s-ic">${IC.alert}</div><div><div class="s-val">${fmt0(lowItems)}</div><div class="s-lbl">وصلت لحد الطلب (${fmtQ(lowLimit)})</div></div></div>`;
  }
  function renderTable(){
    const rows = sortedRows(filtered());
    const canCost = !flag('hideCost'), canProfit = !flag('hideProfit');
    const y = F.yellow || {};
    const body = rows.map((it, idx) => {
      const st = ITEM_STATUS_LABEL[it.status] || it.status;
      const stCls = it.status === 'in_stock' ? 'green' : it.status === 'sold' ? 'dark' : it.status === 'damaged' ? 'red' : 'gold';
      return `<tr data-rowid="${it.id}" class="${y[it.id] ? 'row-yellow' : ''}">
        <td class="num">${fmt0(it.id)}</td>
        <td>${it.kind === 'mobile' ? `<b style="direction:ltr;display:inline-block;letter-spacing:.4px">${esc(it.serial || '—')}</b>` : `<span class="badge gray" style="direction:ltr">${esc(it.code)}</span>`}</td>
        <td><div class="cellwrap"><span class="badge ${it.kind === 'mobile' ? 'blue' : 'gold'}">${it.kind === 'mobile' ? 'موبايل' : 'إكسسوار'}</span><b>${esc(it.name)}</b>${it.color ? `<span class="muted small">— ${esc(it.color)}</span>` : ''}</div></td>
        <td class="num">${it.memory ? fmtQ(it.memory) : '—'}</td>
        <td class="num">${it.ram ? fmtQ(it.ram) : '—'}</td>
        <td>${it.purchaseDate ? esc(arDate(it.purchaseDate)) : '—'}</td>
        <td class="num">${maskCell('cost', it.cost, canCost, F.showCost)}</td>
        <td class="num">${fmt(it.price)}</td>
        <td class="num">${maskCell('profit', it.profit, canProfit, F.showProfit)}</td>
        <td>${esc(it.supplierName || '—')}</td>
        <td>${it.kind === 'accessory' ? `<span class="badge ${num(it.qty) <= num(S().stock.lowLimit) ? 'red' : 'green'}">كمية: ${fmtQ(it.qty)}</span>` : `<span class="badge ${stCls}">${esc(st)}</span>`}</td>
        <td class="acts"><div class="act-row">
          <button class="gbtn green iconbtn" data-act="edit" data-id="${it.id}" title="تعديل">${IC.edit}</button>
          <button class="gbtn red iconbtn" data-act="del" data-id="${it.id}" title="حذف">${IC.trash}</button>
          <button class="gbtn gold iconbtn" data-act="move" data-id="${it.id}" title="متابعة حركة المنتج">${IC.swap}</button>
        </div></td>
      </tr>`;
    }).join('');
    const costTotal = rows.reduce((s, i) => s + num(i.cost) * (i.kind === 'mobile' ? 1 : num(i.qty)), 0);
    const sellTotal = rows.reduce((s, i) => s + num(i.price) * (i.kind === 'mobile' ? 1 : num(i.qty)), 0);
    const profTotal = sellTotal - costTotal;
    host.innerHTML = `<div class="tblwrap"><table class="dtbl">
      <thead><tr>
        ${thSort('id', 'م')}${thSort('serial', 'السيريال / الكود')}${thSort('name', 'اسم الصنف')}${thSort('memory', 'الذاكرة', 'num')}${thSort('ram', 'الرام', 'num')}${thSort('purchaseDate', 'تاريخ الشراء')}${thSort('cost', 'سعر الشراء', 'num')}${thSort('price', 'سعر البيع', 'num')}${thSort('profit', 'المكسب', 'num')}${thSort('supplierName', 'المورد')}<th>الحالة / الكمية</th><th>لوحة التحكم</th>
      </tr></thead><tbody>${body || `<tr><td colspan="12" class="empty">لا توجد أصناف مطابقة — أضف أصنافاً من شاشة الموبيلات أو الإكسسوارات أو فواتير الشراء</td></tr>`}</tbody></table></div>
      <div class="rep-note" id="invFoot">عدد الأصناف: <b>${fmt0(rows.length)}</b> — إجمالي قيمة البيع: <b>${fmt(sellTotal)}</b> ج.م — إجمالي التكلفة: <b>${canCost ? (F.showCost ? fmt(costTotal) : '••••••') : '••••••'}</b> — إجمالي المكسب: <b>${canProfit ? (F.showProfit ? fmt(profTotal) : '••••••') : '••••••'}</b> — <span class="muted">اضغط على أي صف لتلوينه بالأصفر، واضغط على التكلفة أو المكسب لإظهاره/إخفائه</span></div>`;
    $r.querySelector('#invCnt').textContent = `${fmt0(rows.length)} صنف`;
    if (typeof host._onAct !== 'function'){
      host._onAct = (act, id) => {
        const item = itemById(id); if (!item) return;
        if (act === 'edit') editItemModal(item, () => { refreshCards(); renderTable(); });
        else if (act === 'del') deleteItem(item);
        else if (act === 'move') openMovementModal(item.id);
      };
    }
  }
  bindMaskAndRowClicks(host, F.yellow);
  function deleteItem(it){
    if (!requirePerm('inventory', 'delete', 'الحذف')) return;
    const ref = state.invoices.some(v => v.status !== 'deleted' && (v.items || []).some(l => l.itemId === it.id)) || state.returns.some(r => r.status !== 'deleted' && (r.items || []).some(l => l.itemId === it.id));
    if (ref){ toast('لا يمكن حذف الصنف لارتباطه بفواتير أو مرتجعات — احذف الفواتير المرتبطة أولاً', 'err', 4500); return; }
    confirmDialog({ title:'حذف صنف', headline:'حذف «' + it.name + '»', text: 'كود: ' + it.code + (it.serial ? ' — سيريال: ' + it.serial : '') + '<br>سيتم حذف الصنف نهائياً من المخزون.', okText:'حذف', danger:true, icon:'trash' }).then(ok => {
      if (!ok) return;
      const idx = state.items.findIndex(x => x.id === it.id); if (idx < 0) return;
      const old = { ...state.items[idx] };
      state.items.splice(idx, 1);
      logOp('حذف', 'المخازن', `حذف صنف: ${it.name} — كود ${it.code}${it.serial ? ' — سيريال ' + it.serial : ''}`, old, '');
      playSound('delete'); toast('تم حذف الصنف', 'ok');
      refreshCards(); renderTable();
    });
  }
  function editItemModal(item, onDone){
    if (!requirePerm('inventory', 'edit', 'التعديل')) return;
    const lockCost = flag('noEditCost') || flag('hideCost');
    const lockSell = flag('noEditSell');
    openModal({
      title: 'تعديل الصنف — ' + item.name, icon: 'edit', size: 'lg',
      body: `<div class="fgrid">
        <div class="fld c4"><label>اسم الصنف <span class="req">*</span></label><input id="eiName" value="${esc(item.name)}" list="dl_itemName"></div>
        ${item.kind === 'mobile' ? `<div class="fld c4"><label>السيريال</label><input id="eiSerial" value="${esc(item.serial)}" class="big" style="height:44px;font-size:16px"></div>
        <div class="fld c2"><label>الذاكرة</label><input id="eiMem" type="number" value="${esc(item.memory)}"></div>
        <div class="fld c2"><label>الرام</label><input id="eiRam" type="number" value="${esc(item.ram)}"></div>` : `<div class="fld c4"><label>الكود</label><input value="${esc(item.code)}" readonly></div><div class="fld c4"><label>الكمية <span class="req">*</span></label><input id="eiQty" type="number" min="0" value="${esc(item.qty)}"></div>`}
        <div class="fld c4"><label>اللون</label><input id="eiColor" value="${esc(item.color || '')}" list="dl_color"></div>
        <div class="fld c4"><label>سعر الشراء ${lockCost ? '<span class="badge red">مقفل</span>' : ''}</label><input id="eiCost" type="number" step="0.01" value="${esc(item.cost)}" ${lockCost ? 'disabled' : ''}></div>
        <div class="fld c4"><label>سعر البيع ${lockSell ? '<span class="badge red">مقفل</span>' : ''}</label><input id="eiPrice" type="number" step="0.01" value="${esc(item.price)}" ${lockSell ? 'disabled' : ''}></div>
        <div class="fld c4"><label>المورد</label><select id="eiSup" data-party="supplier">${partyOptions('supplier', item.supplierId)}</select></div>
        ${item.kind === 'mobile' ? `<div class="fld c4"><label>حالة الجهاز</label><select id="eiCond">${COND_LIST.map(c => `<option ${item.condition === c ? 'selected' : ''}>${c}</option>`).join('')}</select></div>
        <div class="fld c4"><label>المشتملات</label><select id="eiBundle">${BUNDLE_LIST.map(c => `<option ${item.bundle === c ? 'selected' : ''}>${c}</option>`).join('')}</select></div>` : `<div class="fld c4"><label>القسم</label><select id="eiCat">${['إكسسوارات','موبايلات','قطع غيار','أخرى'].map(c => `<option ${item.category === c ? 'selected' : ''}>${c}</option>`).join('')}</select></div><div class="fld c4"><label>التصنيف</label><input id="eiClass" value="${esc(item.classification || '')}" list="dl_classification"></div>`}
        <div class="fld c12"><label>ملاحظات / توضيح الحالة</label><textarea id="eiNote">${esc(item.condNote || '')}</textarea></div>
        <div class="fld c12"><span class="hint">الحالة الحالية: <b>${esc(ITEM_STATUS_LABEL[item.status] || item.status)}</b>${item.kind === 'accessory' ? ' — الكميات تتغير تلقائياً بفواتير البيع والشراء والمرتجعات والجرد.' : ' — حالة الجهاز تتغير تلقائياً بفاتورة البيع والمرتجع.'}</span></div>
      </div>`,
      footer: `<button class="gbtn ghost sm" data-cancel type="button">إلغاء</button><button class="gbtn green sm" data-save type="button">${IC.save} حفظ التعديلات</button>`,
      onMount(ref){
        ref.foot.querySelector('[data-cancel]').onclick = () => ref.close();
        ref.foot.querySelector('[data-save]').onclick = () => {
          const name = ref.modal.querySelector('#eiName').value.trim();
          if (!name) return toast('اسم الصنف مطلوب', 'err');
          const old = { name: item.name, cost: item.cost, price: item.price, qty: item.qty, serial: item.serial, supplierName: item.supplierName, condition: item.condition, bundle: item.bundle };
          if (item.kind === 'mobile'){
            const ser = ref.modal.querySelector('#eiSerial').value.trim();
            if (!ser) return toast('السيريال مطلوب', 'err');
            const dup = findItemBySerial(ser);
            if (dup && dup.id !== item.id) return toast('السيريال مسجل لصنف آخر — يمنع تكرار السيريال', 'err');
            item.serial = ser;
            item.memory = num(ref.modal.querySelector('#eiMem').value); item.ram = num(ref.modal.querySelector('#eiRam').value);
            item.condition = ref.modal.querySelector('#eiCond').value; item.bundle = ref.modal.querySelector('#eiBundle').value;
          } else {
            const q = Math.floor(num(ref.modal.querySelector('#eiQty').value));
            if (q < 0) return toast('الكمية غير صحيحة', 'err');
            item.qty = q; item.category = ref.modal.querySelector('#eiCat').value; item.classification = ref.modal.querySelector('#eiClass').value.trim();
          }
          item.name = name; item.color = ref.modal.querySelector('#eiColor').value.trim();
          if (!lockCost){ const cv = ref.modal.querySelector('#eiCost').value; if (isNaN(num(cv))) return toast('سعر الشراء غير صحيح', 'err'); item.cost = round2(num(cv)); }
          if (!lockSell){ const pv = ref.modal.querySelector('#eiPrice').value; if (isNaN(num(pv))) return toast('سعر البيع غير صحيح', 'err'); item.price = round2(num(pv)); }
          const sid = +ref.modal.querySelector('#eiSup').value; if (sid){ item.supplierId = sid; item.supplierName = supById(sid) ? supById(sid).name : item.supplierName; }
          item.condNote = ref.modal.querySelector('#eiNote').value.trim();
          addSug('itemName', name);
          logOp('تعديل', 'المخازن', `تعديل صنف: ${item.name} — كود ${item.code}`, old, { name: item.name, cost: item.cost, price: item.price, qty: item.qty, serial: item.serial, condition: item.condition, bundle: item.bundle });
          playSound('save'); toast('تم حفظ التعديلات', 'ok');
          if (item.kind === 'accessory') hkStockAlert(item, { ref: 'تعديل صنف' });
          ref.close();
          if (onDone) onDone();
        };
      }
    });
  }
  function stocktakeModal(){
    if (!requirePerm('inventory', 'edit', 'الجرد')) return;
    const accs = state.items.filter(i => i.kind === 'accessory' && i.status === 'in_stock');
    const mobCount = state.items.filter(i => i.kind === 'mobile' && i.status === 'in_stock').length;
    openModal({
      title: 'جرد المخزون الفعلي', icon: 'list', size: 'lg',
      body: `<div class="party-chosen mb14">جرد الموبيلات: عدد الأجهزة المسجلة بالمخزون حالياً <b>${fmt0(mobCount)}</b> جهاز (الجرد التفصيلي للسيريالات من تقرير كشف السيريالات).<br>أدخل الكميات الفعلية للإكسسوارات ثم اضغط حفظ الجرد — يتم تسوية المخزون تلقائياً.</div>
        <div class="tblwrap" style="max-height:46vh"><table class="dtbl"><thead><tr><th>الكود</th><th>الصنف</th><th class="num">كمية الدفتر</th><th class="num">الكمية الفعلية</th><th class="num">الفرق</th></tr></thead>
        <tbody>${accs.map(i => `<tr><td><span class="badge gray">${esc(i.code)}</span></td><td>${esc(i.name)}</td><td class="num">${fmtQ(i.qty)}</td>
          <td class="num"><input class="qty-in st-qty" data-id="${i.id}" data-book="${i.qty}" type="number" min="0" value="${i.qty}"></td>
          <td class="num st-diff" data-for="${i.id}">0</td></tr>`).join('') || '<tr><td colspan="5" class="empty">لا توجد إكسسوارات بالمخزون</td></tr>'}</tbody></table></div>`,
      footer: `<button class="gbtn ghost sm" data-cancel type="button">إلغاء</button><button class="gbtn green sm" data-save type="button">${IC.save} حفظ وتسوية الجرد</button>`,
      onMount(ref){
        ref.modal.querySelectorAll('.st-qty').forEach(inp => {
          inp.addEventListener('input', () => { const d = num(inp.value) - num(inp.dataset.book); const cell = ref.modal.querySelector(`.st-diff[data-for="${inp.dataset.id}"]`); if (cell){ cell.textContent = (d > 0 ? '+' : '') + d; cell.style.color = d === 0 ? '' : d > 0 ? '#07542f' : '#b3261e'; } });
        });
        ref.foot.querySelector('[data-cancel]').onclick = () => ref.close();
        ref.foot.querySelector('[data-save]').onclick = () => {
          const diffs = [];
          ref.modal.querySelectorAll('.st-qty').forEach(inp => {
            const it = itemById(inp.dataset.id); if (!it) return;
            const actual = Math.floor(num(inp.value)); const book = num(inp.dataset.book);
            if (actual !== book){ diffs.push({ id: it.id, code: it.code, name: it.name, book, actual, diff: actual - book }); it.qty = actual; }
          });
          const st = { id: nid('stocktake'), ts: nowTs(), date: today(), by: curUser() ? curUser().name : '', mobCount, diffs };
          state.stocktakes.push(st);
          diffs.forEach(d => { const it = itemById(d.id); if (it) hkStockAlert(it, { ref: 'جرد المخزون' }); });
          if (diffs.length){
            logOp('جرد', 'المخازن', `جرد المخزون: تم تسوية ${diffs.length} صنف — صافي الفرق ${diffs.reduce((s, d) => s + d.diff, 0)}`, '', diffs);
            playSound('save'); toast('تم حفظ الجرد وتسوية ' + diffs.length + ' صنف', 'ok');
          } else { toast('لا توجد فروقات — المخزون مطابق للجرد الفعلي', 'info'); }
          ref.close(); refreshCards(); renderTable();
        };
      }
    });
  }
  // الأحداث
  $r.querySelector('#invQ').addEventListener('input', e => { F.q = e.target.value; renderTable(); });
  $r.querySelector('#invKind').addEventListener('change', e => { F.kind = e.target.value; renderTable(); });
  $r.querySelector('#invStatus').addEventListener('change', e => { F.status = e.target.value; renderTable(); });
  supSel.addEventListener('change', e => { F.supplier = e.target.value; renderTable(); });
  $r.querySelector('#invLow').addEventListener('click', () => { F.lowOnly = !F.lowOnly; $r.querySelector('#invLow').classList.toggle('gold', F.lowOnly); renderTable(); });
  $r.querySelector('#invToggleCost').addEventListener('click', () => { if (flag('hideCost')) return toast('ليس لديك صلاحية رؤية أسعار الشراء', 'err'); F.showCost = !F.showCost; renderTable(); });
  $r.querySelector('#invToggleProfit').addEventListener('click', () => { if (flag('hideProfit')) return toast('ليس لديك صلاحية رؤية الأرباح', 'err'); F.showProfit = !F.showProfit; renderTable(); });
  $r.querySelector('#invAddMob').addEventListener('click', () => go('mobiles'));
  $r.querySelector('#invAddAcc').addEventListener('click', () => go('accessories'));
  $r.querySelector('#invStocktake').addEventListener('click', stocktakeModal);
  $r.querySelector('#invCsv').addEventListener('click', () => {
    const rows = filtered();
    exportCSV('المخزون_' + today() + '.csv', ['م', 'الكود', 'السيريال', 'اسم الصنف', 'النوع', 'الذاكرة', 'الرام', 'تاريخ الشراء', 'سعر الشراء', 'سعر البيع', 'الكمية', 'الحالة', 'المورد'],
      rows.map(i => [i.id, i.code, i.serial || '', i.name, i.kind === 'mobile' ? 'موبايل' : 'إكسسوار', i.memory || '', i.ram || '', i.purchaseDate || '', i.cost, i.price, i.qty, ITEM_STATUS_LABEL[i.status] || i.status, i.supplierName || '']));
  });
  $r.querySelector('#invPrint').addEventListener('click', () => {
    const rows = filtered();
    const html = `<div style="padding:8px;font-family:Tahoma;direction:rtl"><h2 style="text-align:center">${esc(S().shopName)} — تقرير المخزون (${esc(arDate(today()))})</h2>
      <table border="1" cellspacing="0" cellpadding="4" style="width:100%;border-collapse:collapse;font-size:11px"><tr><th>م</th><th>الكود</th><th>السيريال</th><th>الصنف</th><th>الذاكرة</th><th>الرام</th><th>سعر الشراء</th><th>سعر البيع</th><th>الكمية</th><th>الحالة</th><th>المورد</th></tr>
      ${rows.map(i => `<tr><td>${i.id}</td><td>${esc(i.code)}</td><td>${esc(i.serial || '')}</td><td>${esc(i.name)}</td><td>${i.memory || ''}</td><td>${i.ram || ''}</td><td>${flag('hideCost') ? '•••' : fmt(i.cost)}</td><td>${fmt(i.price)}</td><td>${i.qty}</td><td>${esc(ITEM_STATUS_LABEL[i.status] || i.status)}</td><td>${esc(i.supplierName || '')}</td></tr>`).join('')}</table></div>`;
    printHTML(html, { width: 0, htmlMode: true });
  });
  ui.tblRefresh = renderTable;
  refreshCards(); renderTable();
};

/* ================= العملاء ================= */
VIEWS.customers = function(root){
  const F = ui.filters.customers = Object.assign({ q:'', editId: null }, ui.filters.customers || {});
  root.innerHTML = pageHead('customers') +
    `<div class="panel gold-line">
      <h3 class="sec" id="custFormTitle">${IC.users} إدخال بيانات عميل جديد</h3>
      <div class="fgrid">
        <div class="fld c4"><label>اسم العميل <span class="req">*</span></label><input id="cName" list="dl_customerName" autocomplete="off" placeholder="اكتب الاسم أو اختر من المسجلين"><span class="hint">اقتراحات تلقائية للأسماء المسجلة — وعند الاختيار تظهر بياناته</span></div>
        <div class="fld c3"><label>رقم الهاتف (رقم) <span class="req">*</span></label><input id="cPhone" inputmode="tel" placeholder="01xxxxxxxxx"></div>
        <div class="fld c5"><label>عنوان العميل</label><input id="cAddr" placeholder="العنوان"></div>
        <div class="fld c2"><label>المبلغ المستحق (رقم)</label><input id="cDue" type="number" step="0.01" min="0" placeholder="0.00"></div>
        <div class="fld c3"><label>نوع المستحق</label><div class="radio-row">
          <label class="radio-pill"><input type="radio" name="cDir" value="عليه" checked> عليه</label>
          <label class="radio-pill"><input type="radio" name="cDir" value="ليه"> ليه</label></div></div>
        <div class="fld c4"><label>المبلغ الظاهر</label><input id="cDueShow" readonly placeholder="0.00 ج.م"><span class="hint" id="cDueHint">عليه = مستحق على العميل لصالح المحل — ليه = مستحق للعميل</span></div>
      </div>
      <div class="form-actions">
        <button class="gbtn green lg" id="cSave" type="button">${IC.save} حفظ العميل</button>
        <button class="gbtn ghost" id="cCancel" type="button">تفريغ الخانات</button>
      </div>
    </div>
    <div class="panel tight">
      <div class="toolbar" style="margin-bottom:10px">
        <div class="search">${IC.search}<input id="cQ" placeholder="بحث بالاسم أو الهاتف أو العنوان" value="${esc(F.q)}"></div>
        <span class="spacer"></span><span class="cnt" id="cCnt"></span>
        <button class="gbtn blue sm" id="cCsv" type="button">${IC.download} Excel</button>
      </div>
      <div id="cHost"></div>
    </div>`;
  const $r = root, host = $r.querySelector('#cHost');
  refreshDatalist('customerName');
  const nameI = $r.querySelector('#cName'), phoneI = $r.querySelector('#cPhone'), addrI = $r.querySelector('#cAddr'), dueI = $r.querySelector('#cDue'), dueShow = $r.querySelector('#cDueShow');
  function updateDueShow(){
    const v = num(dueI.value); const d = ($r.querySelector('input[name=cDir]:checked') || {}).value || 'عليه';
    dueShow.value = v ? fmt(v) + ' ج.م — ' + d : '0.00 ج.م';
  }
  dueI.addEventListener('input', updateDueShow);
  $r.querySelectorAll('input[name=cDir]').forEach(r => r.addEventListener('change', updateDueShow));
  nameI.addEventListener('change', () => {
    const v = nameI.value.trim(); if (!v) return;
    const ex = state.customers.find(c => c.name.trim() === v);
    if (ex && ex.id !== F.editId){
      F.editId = ex.id;
      phoneI.value = ex.phone || ''; addrI.value = ex.address || '';
      const bal = num(ex.due); dueI.value = bal ? Math.abs(bal) : '';
      const dirEl = $r.querySelector(`input[name=cDir][value="${bal < 0 ? 'ليه' : 'عليه'}"]`); if (dirEl) dirEl.checked = true;
      updateDueShow();
      $r.querySelector('#custFormTitle').innerHTML = `${IC.edit} تعديل بيانات العميل: ${esc(ex.name)} <span class="badge gold">وضع التعديل</span>`;
      $r.querySelector('#cSave').innerHTML = `${IC.save} تحديث بيانات العميل`;
      toast('عميل مسجل — تم إظهار بياناته تلقائياً', 'info', 2400);
    }
  });
  function resetForm(){
    F.editId = null; nameI.value = ''; phoneI.value = ''; addrI.value = ''; dueI.value = '';
    $r.querySelector('input[name=cDir][value="عليه"]').checked = true; updateDueShow();
    $r.querySelector('#custFormTitle').innerHTML = `${IC.users} إدخال بيانات عميل جديد`;
    $r.querySelector('#cSave').innerHTML = `${IC.save} حفظ العميل`;
  }
  function refreshTable(){
    let arr = state.customers.slice();
    const q = F.q.trim().toLowerCase();
    if (q) arr = arr.filter(c => [c.name, c.phone, c.address].some(v => String(v || '').toLowerCase().includes(q)));
    const hideBal = flag('noCustBal');
    const rows = sortedRows(arr.map(c => ({ ...c, id: c.id, balance: customerBalance(c.id) })));
    host.innerHTML = `<div class="tblwrap"><table class="dtbl"><thead><tr>
        ${thSort('id', 'م')}${thSort('name', 'اسم العميل')}${thSort('phone', 'رقم الهاتف')}${thSort('address', 'العنوان')}${thSort('balance', 'المبلغ المستحق', 'num')}<th>لوحة التحكم</th>
      </tr></thead><tbody>${rows.map(c => `<tr>
        <td class="num">${fmt0(c.id)}</td><td><b>${esc(c.name)}</b></td>
        <td style="direction:ltr;text-align:right">${esc(c.phone || '—')}</td><td>${esc(c.address || '—')}</td>
        <td class="num">${balanceBadge(c.balance, hideBal)}</td>
        <td class="acts"><div class="act-row">
          <button class="gbtn gold sm" data-act="stmt" data-id="${c.id}" type="button">${IC.list} كشف حساب</button>
          <button class="gbtn green iconbtn" data-act="edit" data-id="${c.id}" title="تعديل" type="button">${IC.edit}</button>
          <button class="gbtn red iconbtn" data-act="del" data-id="${c.id}" title="حذف" type="button">${IC.trash}</button>
        </div></td></tr>`).join('') || `<tr><td colspan="6" class="empty">لا يوجد عملاء مسجلون بعد</td></tr>`}</tbody></table></div>`;
    $r.querySelector('#cCnt').textContent = `${fmt0(rows.length)} عميل`;
  }
  host.addEventListener('click', e => {
    const b = e.target.closest('[data-act]'); if (!b) return;
    const c = custById(b.dataset.id); if (!c) return;
    if (b.dataset.act === 'stmt') statementModal('customer', c.id, () => { refreshTable(); });
    else if (b.dataset.act === 'edit'){
      F.editId = c.id; nameI.value = c.name; phoneI.value = c.phone || ''; addrI.value = c.address || '';
      const bal = num(c.due); dueI.value = bal ? Math.abs(bal) : ''; const dirEl = $r.querySelector(`input[name=cDir][value="${bal < 0 ? 'ليه' : 'عليه'}"]`); if (dirEl) dirEl.checked = true; updateDueShow();
      $r.querySelector('#custFormTitle').innerHTML = `${IC.edit} تعديل بيانات العميل: ${esc(c.name)} <span class="badge gold">وضع التعديل</span>`;
      $r.querySelector('#cSave').innerHTML = `${IC.save} تحديث بيانات العميل`;
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else if (b.dataset.act === 'del'){
      if (!requirePerm('customers', 'delete', 'الحذف')) return;
      const hasRefs = state.invoices.some(v => v.status !== 'deleted' && (v.partyIds || []).includes(c.id)) || state.payments.some(p => p.partyType === 'customer' && p.partyId === c.id) || state.maintenance.some(m => m.customerId === c.id);
      if (hasRefs){ toast('لا يمكن حذف العميل لارتباطه بفواتير أو دفعات أو صيانة', 'err', 4200); return; }
      confirmDialog({ title:'حذف عميل', headline:'حذف العميل «' + c.name + '»', text: 'سيتم حذف بيانات العميل نهائياً.', okText:'حذف', danger:true, icon:'trash' }).then(ok => {
        if (!ok) return;
        const i = state.customers.findIndex(x => x.id === c.id); const old = { ...state.customers[i] }; state.customers.splice(i, 1);
        logOp('حذف', 'العملاء', `حذف عميل: ${c.name} — ${c.phone || ''}`, old, '');
        playSound('delete'); toast('تم حذف العميل', 'ok'); refreshTable();
      });
    }
  });
  function saveCust(){
    if (!requirePerm('customers', F.editId ? 'edit' : 'add', F.editId ? 'التعديل' : 'الإضافة')) return;
    const name = nameI.value.trim(), phone = phoneI.value.trim(), addr = addrI.value.trim();
    const dueVal = dueI.value.trim(); const dir = ($r.querySelector('input[name=cDir]:checked') || {}).value || 'عليه';
    if (!name) return toast('اسم العميل مطلوب', 'err');
    if (!phone) return toast('رقم الهاتف مطلوب', 'err');
    const dup = state.customers.find(c => c.name.trim() === name && c.id !== F.editId);
    if (dup){ toast('اسم العميل مسجل بالفعل — اختره من قائمة الاقتراحات لتعديله', 'err', 4000); return; }
    const dueSigned = round2(dueVal === '' ? 0 : (dir === 'عليه' ? Math.abs(num(dueVal)) : -Math.abs(num(dueVal))));
    if (F.editId){
      const c = custById(F.editId); if (!c) return;
      const old = { name: c.name, phone: c.phone, address: c.address, due: c.due };
      c.name = name; c.phone = phone; c.address = addr; c.due = dueSigned;
      addSug('customerName', name);
      logOp('تعديل', 'العملاء', `تعديل عميل: ${name} — ${phone}`, old, { name, phone, address: addr, due: dueSigned });
      toast('تم تحديث بيانات العميل', 'ok');
      notifyEvent('custUpdate', { 'الاسم': name }, { name, phone, type:'customer', id: c.id });
    } else {
      const newId = nid('customer');
      const c = { id: newId, code: 'C-' + String(idShort(newId)).padStart(4, '0'), name, phone, address: addr, due: dueSigned, createdAt: nowTs(), addedBy: curUser() ? curUser().name : '' };
      state.customers.push(c);
      addSug('customerName', name);
      logOp('إضافة', 'العملاء', `إضافة عميل: ${name} — ${phone}${dueSigned ? ' — مستحق: ' + fmt(Math.abs(dueSigned)) + (dueSigned > 0 ? ' عليه' : ' ليه') : ''}`, '', { name, phone, address: addr, due: dueSigned });
      toast('تم حفظ بيانات العميل', 'ok');
      if (dueSigned > 0) notifyEvent('debt', { 'الاسم': name, 'المبلغ': fmt(dueSigned) }, { name, phone, type:'customer', id: c.id });
    }
    playSound('save'); resetForm(); refreshTable();
  }
  $r.querySelector('#cSave').addEventListener('click', saveCust);
  $r.querySelector('#cCancel').addEventListener('click', resetForm);
  $r.querySelector('#cQ').addEventListener('input', e => { F.q = e.target.value; refreshTable(); });
  $r.querySelector('#cCsv').addEventListener('click', () => {
    exportCSV('العملاء_' + today() + '.csv', ['م', 'الاسم', 'الهاتف', 'العنوان', 'المستحق', 'الرصيد الحالي'], state.customers.map(c => [c.id, c.name, c.phone, c.address || '', c.due || 0, flag('noCustBal') ? '' : customerBalance(c.id)]));
  });
  setFab(saveCust, 'حفظ العميل');
  ui.tblRefresh = refreshTable;
  refreshTable();
};

/* ================= الموردون ================= */
VIEWS.suppliers = function(root){
  const F = ui.filters.suppliers = Object.assign({ q:'', editId: null }, ui.filters.suppliers || {});
  root.innerHTML = pageHead('suppliers') +
    `<div class="panel gold-line">
      <h3 class="sec" id="supFormTitle">${IC.truck} إدخال بيانات مورد جديد</h3>
      <div class="fgrid">
        <div class="fld c4"><label>اسم المورد <span class="req">*</span></label><input id="sName" list="dl_supplierName" autocomplete="off" placeholder="اكتب الاسم أو اختر من المسجلين"><span class="hint">اقتراحات تلقائية — وعند الاختيار تظهر بياناته</span></div>
        <div class="fld c3"><label>رقم الهاتف (رقم) <span class="req">*</span></label><input id="sPhone" inputmode="tel" placeholder="01xxxxxxxxx"></div>
        <div class="fld c5"><label>عنوان المورد</label><input id="sAddr" placeholder="العنوان"></div>
        <div class="fld c2"><label>المبلغ المستحق (رقم)</label><input id="sDue" type="number" step="0.01" min="0" placeholder="0.00"></div>
        <div class="fld c3"><label>نوع المستحق</label><div class="radio-row">
          <label class="radio-pill"><input type="radio" name="sDir" value="عليه" checked> عليه</label>
          <label class="radio-pill"><input type="radio" name="sDir" value="ليه"> ليه</label></div></div>
        <div class="fld c4"><label>المبلغ الظاهر</label><input id="sDueShow" readonly placeholder="0.00 ج.م"><span class="hint">عليه = المورد مدين لنا — ليه = مستحق للمورد علينا</span></div>
      </div>
      <div class="form-actions">
        <button class="gbtn green lg" id="sSave" type="button">${IC.save} حفظ المورد</button>
        <button class="gbtn ghost" id="sCancel" type="button">تفريغ الخانات</button>
      </div>
    </div>
    <div class="panel tight">
      <div class="toolbar" style="margin-bottom:10px">
        <div class="search">${IC.search}<input id="sQ" placeholder="بحث بالاسم أو الهاتف أو العنوان" value="${esc(F.q)}"></div>
        <span class="spacer"></span><span class="cnt" id="sCnt"></span>
        <button class="gbtn blue sm" id="sCsv" type="button">${IC.download} Excel</button>
      </div>
      <div id="sHost"></div>
    </div>`;
  const $r = root, host = $r.querySelector('#sHost');
  refreshDatalist('supplierName');
  const nameI = $r.querySelector('#sName'), phoneI = $r.querySelector('#sPhone'), addrI = $r.querySelector('#sAddr'), dueI = $r.querySelector('#sDue'), dueShow = $r.querySelector('#sDueShow');
  function updateDueShow(){
    const v = num(dueI.value); const d = ($r.querySelector('input[name=sDir]:checked') || {}).value || 'عليه';
    dueShow.value = v ? fmt(v) + ' ج.م — ' + d : '0.00 ج.م';
  }
  dueI.addEventListener('input', updateDueShow);
  $r.querySelectorAll('input[name=sDir]').forEach(r => r.addEventListener('change', updateDueShow));
  nameI.addEventListener('change', () => {
    const v = nameI.value.trim(); if (!v) return;
    const ex = state.suppliers.find(s => s.name.trim() === v);
    if (ex && ex.id !== F.editId){
      F.editId = ex.id; phoneI.value = ex.phone || ''; addrI.value = ex.address || '';
      const bal = num(ex.due); dueI.value = bal ? Math.abs(bal) : '';
      const dirEl = $r.querySelector(`input[name=sDir][value="${bal < 0 ? 'ليه' : 'عليه'}"]`); if (dirEl) dirEl.checked = true;
      updateDueShow();
      $r.querySelector('#supFormTitle').innerHTML = `${IC.edit} تعديل بيانات المورد: ${esc(ex.name)} <span class="badge gold">وضع التعديل</span>`;
      $r.querySelector('#sSave').innerHTML = `${IC.save} تحديث بيانات المورد`;
      toast('مورد مسجل — تم إظهار بياناته تلقائياً', 'info', 2400);
    }
  });
  function resetForm(){
    F.editId = null; nameI.value = ''; phoneI.value = ''; addrI.value = ''; dueI.value = '';
    $r.querySelector('input[name=sDir][value="عليه"]').checked = true; updateDueShow();
    $r.querySelector('#supFormTitle').innerHTML = `${IC.truck} إدخال بيانات مورد جديد`;
    $r.querySelector('#sSave').innerHTML = `${IC.save} حفظ المورد`;
  }
  function refreshTable(){
    let arr = state.suppliers.slice();
    const q = F.q.trim().toLowerCase();
    if (q) arr = arr.filter(s => [s.name, s.phone, s.address].some(v => String(v || '').toLowerCase().includes(q)));
    const hideBal = flag('noSupBal');
    const rows = sortedRows(arr.map(s => ({ ...s, balance: supplierBalance(s.id) })));
    host.innerHTML = `<div class="tblwrap"><table class="dtbl"><thead><tr>
        ${thSort('id', 'الرقم المسلسل')}${thSort('name', 'اسم المورد')}${thSort('phone', 'رقم الهاتف')}${thSort('address', 'العنوان')}${thSort('balance', 'المبلغ المستحق', 'num')}<th>لوحة التحكم</th>
      </tr></thead><tbody>${rows.map(s => `<tr>
        <td class="num">${fmt0(s.id)}</td><td><b>${esc(s.name)}</b></td>
        <td style="direction:ltr;text-align:right">${esc(s.phone || '—')}</td><td>${esc(s.address || '—')}</td>
        <td class="num">${balanceBadge(s.balance, hideBal)}</td>
        <td class="acts"><div class="act-row">
          <button class="gbtn gold sm" data-act="stmt" data-id="${s.id}" type="button">${IC.list} كشف حساب</button>
          <button class="gbtn green iconbtn" data-act="edit" data-id="${s.id}" title="تعديل" type="button">${IC.edit}</button>
          <button class="gbtn red iconbtn" data-act="del" data-id="${s.id}" title="حذف" type="button">${IC.trash}</button>
        </div></td></tr>`).join('') || `<tr><td colspan="6" class="empty">لا يوجد موردون مسجلون بعد</td></tr>`}</tbody></table></div>`;
    $r.querySelector('#sCnt').textContent = `${fmt0(rows.length)} مورد`;
  }
  host.addEventListener('click', e => {
    const b = e.target.closest('[data-act]'); if (!b) return;
    const s = supById(b.dataset.id); if (!s) return;
    if (b.dataset.act === 'stmt') statementModal('supplier', s.id, () => refreshTable());
    else if (b.dataset.act === 'edit'){
      F.editId = s.id; nameI.value = s.name; phoneI.value = s.phone || ''; addrI.value = s.address || '';
      const bal = num(s.due); dueI.value = bal ? Math.abs(bal) : ''; const dirEl = $r.querySelector(`input[name=sDir][value="${bal < 0 ? 'ليه' : 'عليه'}"]`); if (dirEl) dirEl.checked = true; updateDueShow();
      $r.querySelector('#supFormTitle').innerHTML = `${IC.edit} تعديل بيانات المورد: ${esc(s.name)} <span class="badge gold">وضع التعديل</span>`;
      $r.querySelector('#sSave').innerHTML = `${IC.save} تحديث بيانات المورد`;
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else if (b.dataset.act === 'del'){
      if (!requirePerm('suppliers', 'delete', 'الحذف')) return;
      const hasRefs = state.invoices.some(v => v.status !== 'deleted' && (v.partyIds || []).includes(s.id)) || state.payments.some(p => p.partyType === 'supplier' && p.partyId === s.id) || state.items.some(i => i.supplierId === s.id);
      if (hasRefs){ toast('لا يمكن حذف المورد لارتباطه بفواتير أو أصناف أو دفعات', 'err', 4200); return; }
      confirmDialog({ title:'حذف مورد', headline:'حذف المورد «' + s.name + '»', text: 'سيتم حذف بيانات المورد نهائياً.', okText:'حذف', danger:true, icon:'trash' }).then(ok => {
        if (!ok) return;
        const i = state.suppliers.findIndex(x => x.id === s.id); const old = { ...state.suppliers[i] }; state.suppliers.splice(i, 1);
        logOp('حذف', 'الموردين', `حذف مورد: ${s.name} — ${s.phone || ''}`, old, '');
        playSound('delete'); toast('تم حذف المورد', 'ok'); refreshTable();
      });
    }
  });
  function saveSup(){
    if (!requirePerm('suppliers', F.editId ? 'edit' : 'add', F.editId ? 'التعديل' : 'الإضافة')) return;
    const name = nameI.value.trim(), phone = phoneI.value.trim(), addr = addrI.value.trim();
    const dueVal = dueI.value.trim(); const dir = ($r.querySelector('input[name=sDir]:checked') || {}).value || 'عليه';
    if (!name) return toast('اسم المورد مطلوب', 'err');
    if (!phone) return toast('رقم الهاتف مطلوب', 'err');
    const dup = state.suppliers.find(s => s.name.trim() === name && s.id !== F.editId);
    if (dup){ toast('اسم المورد مسجل بالفعل — اختره من قائمة الاقتراحات لتعديله', 'err', 4000); return; }
    const dueSigned = round2(dueVal === '' ? 0 : (dir === 'عليه' ? Math.abs(num(dueVal)) : -Math.abs(num(dueVal))));
    if (F.editId){
      const s = supById(F.editId); if (!s) return;
      const old = { name: s.name, phone: s.phone, address: s.address, due: s.due };
      s.name = name; s.phone = phone; s.address = addr; s.due = dueSigned;
      addSug('supplierName', name);
      logOp('تعديل', 'الموردين', `تعديل مورد: ${name} — ${phone}`, old, { name, phone, address: addr, due: dueSigned });
      toast('تم تحديث بيانات المورد', 'ok');
      notifyEvent('supUpdate', { 'الاسم': name }, { name, phone, type:'supplier', id: s.id });
    } else {
      const newId = nid('supplier');
      const s = { id: newId, code: 'S-' + String(idShort(newId)).padStart(4, '0'), name, phone, address: addr, due: dueSigned, createdAt: nowTs(), addedBy: curUser() ? curUser().name : '' };
      state.suppliers.push(s);
      addSug('supplierName', name);
      logOp('إضافة', 'الموردين', `إضافة مورد: ${name} — ${phone}${dueSigned ? ' — مستحق: ' + fmt(Math.abs(dueSigned)) + (dueSigned > 0 ? ' عليه' : ' ليه') : ''}`, '', { name, phone, address: addr, due: dueSigned });
      toast('تم حفظ بيانات المورد', 'ok');
    }
    playSound('save'); resetForm(); refreshTable();
  }
  $r.querySelector('#sSave').addEventListener('click', saveSup);
  $r.querySelector('#sCancel').addEventListener('click', resetForm);
  $r.querySelector('#sQ').addEventListener('input', e => { F.q = e.target.value; refreshTable(); });
  $r.querySelector('#sCsv').addEventListener('click', () => {
    exportCSV('الموردين_' + today() + '.csv', ['م', 'الاسم', 'الهاتف', 'العنوان', 'المستحق', 'الرصيد الحالي'], state.suppliers.map(s => [s.id, s.name, s.phone, s.address || '', s.due || 0, flag('noSupBal') ? '' : supplierBalance(s.id)]));
  });
  setFab(saveSup, 'حفظ المورد');
  ui.tblRefresh = refreshTable;
  refreshTable();
};

/* ================= المصروفات ================= */
VIEWS.expenses = function(root){
  const F = ui.filters.expenses = Object.assign({ q:'', type:'all', editId: null }, ui.filters.expenses || {});
  const emps = () => Array.from(new Set([...(curUser() ? [curUser().name] : []), ...state.users.map(u => u.name)]));
  root.innerHTML = pageHead('expenses', `<button class="gbtn blue sm" id="expCsv" type="button">${IC.download} تصدير Excel</button>`) +
    `<div class="cards" id="expCards"></div>
    <div class="panel gold-line">
      <h3 class="sec" id="expFormTitle">${IC.wallet} تسجيل مصروف جديد <span class="sub">يرتبط تلقائياً بالخزنة والتقارير وصافي الأرباح</span></h3>
      <div class="fgrid">
        <div class="fld c3"><label>نوع المصروف <span class="req">*</span></label><select id="eType">${EXPENSE_TYPES.map(t => `<option>${t}</option>`).join('')}</select></div>
        <div class="fld c3" id="ePersonWrap" style="display:none"><label>اسم الشخص <span class="req">*</span></label><input id="ePerson" list="dl_personName" placeholder="اسم الشخص"></div>
        <div class="fld c2"><label>المبلغ (رقم) <span class="req">*</span></label><input id="eAmount" type="number" step="0.01" min="0" inputmode="decimal" placeholder="0.00"></div>
        <div class="fld c2"><label>تاريخ السحب (تلقائي)</label><input id="eDate" type="date" value="${today()}"><span class="hint" id="eDateHint">${esc(arDate(today()))}</span></div>
        <div class="fld c2"><label>اسم الموظف</label><select id="eEmp">${emps().map(n => `<option ${curUser() && n === curUser().name ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select></div>
        <div class="fld c12"><label>ملاحظات</label><input id="eNote" placeholder="ملاحظات على المصروف (اختياري)"></div>
      </div>
      <div class="form-actions">
        <button class="gbtn green lg" id="eSave" type="button">${IC.save} حفظ المصروف</button>
        <button class="gbtn ghost" id="eCancel" type="button">تفريغ الخانات</button>
      </div>
    </div>
    <div class="panel tight">
      <div class="toolbar" style="margin-bottom:10px">
        <div class="search">${IC.search}<input id="eQ" placeholder="بحث بالنوع أو الموظف أو الملاحظات" value="${esc(F.q)}"></div>
        <select id="eTypeF"><option value="all">كل الأنواع</option>${EXPENSE_TYPES.map(t => `<option>${t}</option>`).join('')}</select>
        <span class="spacer"></span><span class="cnt" id="eCnt"></span>
      </div>
      <div id="eHost"></div>
    </div>`;
  const $r = root, host = $r.querySelector('#eHost');
  refreshDatalist('personName');
  const typeSel = $r.querySelector('#eType'), personWrap = $r.querySelector('#ePersonWrap'), personI = $r.querySelector('#ePerson');
  const amtI = $r.querySelector('#eAmount'), dateI = $r.querySelector('#eDate'), empSel = $r.querySelector('#eEmp'), noteI = $r.querySelector('#eNote');
  typeSel.addEventListener('change', () => {
    const isPerson = typeSel.value === 'مصروف شخصي';
    personWrap.style.display = isPerson ? '' : 'none';
    if (isPerson){ personI.focus(); } else personI.value = '';
  });
  dateI.addEventListener('change', () => { $r.querySelector('#eDateHint').textContent = dateI.value ? arDate(dateI.value) : ''; });
  $r.querySelector('#eTypeF').addEventListener('change', e => { F.type = e.target.value; refreshTable(); });
  function refreshCards(){
    const t = today(), m = monthStart();
    const sum = arr => arr.reduce((s, x) => s + num(x.amount), 0);
    const all = state.expenses;
    $r.querySelector('#expCards').innerHTML = `
      <div class="stat k"><div class="s-ic">${IC.wallet}</div><div><div class="s-val">${fmt(sum(all))}</div><div class="s-lbl">إجمالي المصروفات</div></div></div>
      <div class="stat"><div class="s-ic">${IC.calendar}</div><div><div class="s-val">${fmt(sum(all.filter(x => x.date === t)))}</div><div class="s-lbl">مصروفات اليوم</div></div></div>
      <div class="stat g"><div class="s-ic">${IC.chart}</div><div><div class="s-val">${fmt(sum(all.filter(x => x.date >= m)))}</div><div class="s-lbl">مصروفات الشهر</div></div></div>
      <div class="stat r"><div class="s-ic">${IC.users}</div><div><div class="s-val">${fmt(sum(all.filter(x => x.type === 'مصروف شخصي')))}</div><div class="s-lbl">مصروفات شخصية</div></div></div>`;
  }
  function resetForm(){
    F.editId = null; typeSel.value = EXPENSE_TYPES[0]; personWrap.style.display = 'none'; personI.value = ''; amtI.value = ''; dateI.value = today();
    $r.querySelector('#eDateHint').textContent = arDate(today()); noteI.value = '';
    if (curUser()) empSel.value = curUser().name;
    $r.querySelector('#expFormTitle').innerHTML = `${IC.wallet} تسجيل مصروف جديد <span class="sub">يرتبط تلقائياً بالخزنة والتقارير وصافي الأرباح</span>`;
    $r.querySelector('#eSave').innerHTML = `${IC.save} حفظ المصروف`;
  }
  function refreshTable(){
    let arr = state.expenses.slice();
    if (F.type !== 'all') arr = arr.filter(x => x.type === F.type);
    const q = F.q.trim().toLowerCase();
    if (q) arr = arr.filter(x => [x.type, x.personName, x.employeeName, x.notes].some(v => String(v || '').toLowerCase().includes(q)));
    const rows = sortedRows(arr.map(x => ({ ...x, typeLabel: x.type + (x.personName ? ' — ' + x.personName : ''), notesShow: x.notes || '—', amount: num(x.amount) })));
    host.innerHTML = `<div class="tblwrap"><table class="dtbl"><thead><tr>
      ${thSort('id', 'م')}${thSort('typeLabel', 'نوع المصروف')}${thSort('amount', 'المبلغ', 'num')}${thSort('date', 'تاريخ السحب')}${thSort('employeeName', 'الموظف')}${thSort('notesShow', 'ملاحظات')}<th>لوحة التحكم</th>
      </tr></thead><tbody>${rows.map(x => `<tr>
        <td class="num">${fmt0(x.id)}</td><td><span class="badge gold">${esc(x.type)}</span>${x.personName ? ` <b>${esc(x.personName)}</b>` : ''}</td>
        <td class="num" style="font-weight:900;color:#b3261e">${fmt(x.amount)}</td><td>${esc(arDate(x.date))}</td><td>${esc(x.employeeName || '—')}</td><td>${esc(x.notes || '—')}</td>
        <td class="acts"><div class="act-row">
          <button class="gbtn green iconbtn" data-act="edit" data-id="${x.id}" title="تعديل" type="button">${IC.edit}</button>
          <button class="gbtn red iconbtn" data-act="del" data-id="${x.id}" title="حذف" type="button">${IC.trash}</button>
        </div></td></tr>`).join('') || `<tr><td colspan="7" class="empty">لا توجد مصروفات مسجلة</td></tr>`}</tbody>
        <tfoot><tr><td colspan="2">الإجمالي</td><td class="num">${fmt(rows.reduce((s, x) => s + x.amount, 0))}</td><td colspan="4"></td></tr></tfoot></table></div>`;
    $r.querySelector('#eCnt').textContent = `${fmt0(rows.length)} مصروف`;
  }
  host.addEventListener('click', e => {
    const b = e.target.closest('[data-act]'); if (!b) return;
    const x = state.expenses.find(v => v.id === +b.dataset.id); if (!x) return;
    if (b.dataset.act === 'edit'){
      if (!requirePerm('expenses', 'edit', 'التعديل')) return;
      F.editId = x.id; typeSel.value = x.type; personWrap.style.display = x.type === 'مصروف شخصي' ? '' : 'none'; personI.value = x.personName || '';
      amtI.value = x.amount; dateI.value = x.date; $r.querySelector('#eDateHint').textContent = arDate(x.date); noteI.value = x.notes || '';
      if (Array.from(empSel.options).some(o => o.text === x.employeeName)) empSel.value = x.employeeName;
      $r.querySelector('#expFormTitle').innerHTML = `${IC.edit} تعديل مصروف رقم ${x.id} <span class="badge gold">وضع التعديل</span>`;
      $r.querySelector('#eSave').innerHTML = `${IC.save} تحديث المصروف`;
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else if (b.dataset.act === 'del'){
      if (!requirePerm('expenses', 'delete', 'الحذف')) return;
      confirmDialog({ title:'حذف مصروف', headline:`حذف مصروف «${x.type}» بمبلغ ${fmt(x.amount)}`, text:'سيتم حذف المصروف وعكس أثره على الخزنة والتقارير.', okText:'حذف', danger:true, icon:'trash' }).then(ok => {
        if (!ok) return;
        const idx = state.expenses.findIndex(v => v.id === x.id); const old = { ...state.expenses[idx] };
        state.expenses.splice(idx, 1); removeTreasuryByRef(x.id, 'expense');
        logOp('حذف', 'المصروفات', `حذف مصروف: ${x.type} — ${fmt(x.amount)} ج.م`, old, '');
        playSound('delete'); toast('تم حذف المصروف وعكس أثره على الخزنة', 'ok'); refreshCards(); refreshTable();
      });
    }
  });
  function saveExp(){
    if (!requirePerm('expenses', F.editId ? 'edit' : 'add', F.editId ? 'التعديل' : 'الإضافة')) return;
    const type = typeSel.value, person = type === 'مصروف شخصي' ? personI.value.trim() : '';
    const amount = num(amtI.value), date = dateI.value || today(), emp = empSel.value, notes = noteI.value.trim();
    if (type === 'مصروف شخصي' && !person) return toast('اسم الشخص مطلوب للمصروف الشخصي', 'err');
    if (amount <= 0) return toast('أدخل مبلغاً صحيحاً أكبر من صفر', 'err');
    if (F.editId){
      const x = state.expenses.find(v => v.id === F.editId); if (!x) return;
      const old = { type: x.type, personName: x.personName, amount: x.amount, date: x.date, employeeName: x.employeeName, notes: x.notes };
      Object.assign(x, { type, personName: person, amount: round2(amount), date, employeeName: emp, notes });
      removeTreasuryByRef(x.id, 'expense');
      treasuryAdd({ dir:'out', amount, method:'cash', source:'expense', refId: x.id, refNo: 'EXP-' + x.id, desc: `مصروف: ${type}${person ? ' — ' + person : ''}${notes ? ' — ' + notes : ''}`, date });
      if (person) addSug('personName', person);
      logOp('تعديل', 'المصروفات', `تعديل مصروف: ${type} — ${fmt(amount)} ج.م`, old, { type, personName: person, amount, date, employeeName: emp, notes });
      toast('تم تحديث المصروف', 'ok');
    } else {
      const id = nid('expense');
      const x = { id, ts: nowTs(), type, personName: person, amount: round2(amount), date, employeeName: emp, notes, by: curUser() ? curUser().name : '' };
      state.expenses.push(x);
      treasuryAdd({ dir:'out', amount, method:'cash', source:'expense', refId: id, refNo: 'EXP-' + id, desc: `مصروف: ${type}${person ? ' — ' + person : ''}${notes ? ' — ' + notes : ''}`, date });
      if (person) addSug('personName', person);
      logOp('إضافة', 'المصروفات', `تسجيل مصروف: ${type}${person ? ' — ' + person : ''} — ${fmt(amount)} ج.م — ${arDate(date)}`, '', x);
      toast('تم حفظ المصروف وربطه بالخزنة والتقارير', 'ok');
    }
    playSound('save'); resetForm(); refreshCards(); refreshTable();
  }
  $r.querySelector('#eSave').addEventListener('click', saveExp);
  $r.querySelector('#eCancel').addEventListener('click', resetForm);
  $r.querySelector('#eQ').addEventListener('input', e => { F.q = e.target.value; refreshTable(); });
  $r.querySelector('#expCsv').addEventListener('click', () => {
    exportCSV('المصروفات_' + today() + '.csv', ['م', 'النوع', 'اسم الشخص', 'المبلغ', 'التاريخ', 'الموظف', 'ملاحظات'], state.expenses.map(x => [x.id, x.type, x.personName || '', x.amount, x.date, x.employeeName || '', x.notes || '']));
  });
  setFab(saveExp, 'حفظ المصروف');
  ui.tblRefresh = refreshTable;
  refreshCards(); refreshTable();
};
