/* ================= الرئيسية (لوحة التحكم) ================= */
VIEWS.dashboard = function(root){
  setFab(null);
  function compute(){
    const t = today();
    const salesT = state.invoices.filter(v => v.type === 'sale' && v.date === t);
    const purT = state.invoices.filter(v => v.type === 'purchase' && v.date === t);
    const expT = state.expenses.filter(e => e.date === t);
    const retT = state.returns.filter(r => r.date === t);
    const maintT = state.maintenance.filter(m => m.receiveDate === t);
    const b = treasuryBalance();
    const inStock = state.items.filter(i => i.status === 'in_stock' && num(i.qty) > 0);
    const mobiles = inStock.filter(i => i.kind !== 'accessory');
    const accs = inStock.filter(i => i.kind === 'accessory');
    const salesTotal = round2(salesT.reduce((s, v) => s + num(v.total), 0));
    const grossProfitT = round2(salesT.reduce((s, v) => s + invoiceProfit(v), 0) - retT.reduce((s, r) => s + returnProfit(r), 0));
    const expTotal = round2(expT.reduce((s, e) => s + num(e.amount), 0));
    const netProfit = round2(grossProfitT - expTotal);
    const custDebt = round2(state.customers.reduce((s, c) => { const x = customerBalance(c.id); return s + (x > 0 ? x : 0); }, 0));
    const supDue = round2(state.suppliers.reduce((s, c) => { const x = supplierBalance(c.id); return s + (x < 0 ? -x : 0); }, 0));
    const lowLim = num(S().stock.lowLimit);
    /* تنبيهات المخزون: إكسسوارات المتاح فقط — تشمل ما نفدت كميته (صفر) وما وصل لحد الطلب، مرتبة من الأقل */
    const low = state.items.filter(i => i.kind === 'accessory' && i.status === 'in_stock' && num(i.qty) <= lowLim).sort((x, y) => num(x.qty) - num(y.qty));
    const stockVal = round2(inStock.reduce((s, i) => s + num(i.cost) * num(i.qty), 0));
    return { t, salesT, purT, expT, retT, maintT, b, inStock, mobiles, accs, salesTotal, grossProfitT, expTotal, netProfit, custDebt, supDue, low, stockVal,
      purTotal: round2(purT.reduce((s, v) => s + num(v.total), 0)),
      allSales: state.invoices.filter(v => v.type === 'sale').length, allPur: state.invoices.filter(v => v.type === 'purchase').length };
  }
  function render(){
    const d = compute();
    const noProfit = flag('hideProfit');
    const noTreas = flag('noTreasuryBal'), noCust = flag('noCustBal'), noSup = flag('noSupBal'), noCost = flag('hideCost');
    const M = v => noProfit ? '••••' : fmt(v);
    const H = v => (noTreas || noCust || noSup) ? (noProfit ? '••••' : fmt(v)) : fmt(v);
    const last7 = [];
    for (let i = 6; i >= 0; i--){ const day = dateAddDays(today(), -i); const s = state.invoices.filter(v => v.type === 'sale' && v.date === day).reduce((x, v) => x + num(v.total), 0); last7.push({ label: day.slice(5), value: s, disp: fmt0(s) }); }
    const recent = state.invoices.slice().sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || '') || b.id - a.id).slice(0, 8);
    const u = curUser() || {};
    root.innerHTML = '<div class="dash">' + pageHead('dashboard', `<button class="gbtn green sm" id="dashSale" type="button">${IC.plus} فاتورة بيع جديدة</button><button class="gbtn gold sm" id="dashPur" type="button">${IC.plus} فاتورة شراء جديدة</button>`) +
      `<div class="panel gold-line" style="padding:14px 16px;background:linear-gradient(120deg,#fff 55%,#eaf1ff 100%)">
        <div style="display:flex;align-items:center;gap:12px;flex-wrap:wrap">
          <div class="dash-logo" style="width:108px;height:108px;border-radius:28px;display:grid;place-items:center;background:linear-gradient(135deg,#9cc2ff,#2f6fd6 60%,#173f85);color:#fff;box-shadow:0 10px 24px rgba(23,63,133,.34)">${IC.home}</div>
          <div style="flex:1;min-width:200px">
            <div style="font-weight:900;font-size:19px">أهلاً ${esc(u.name || '')} — ${esc(S().shopName)}</div>
            <div style="font-size:12.5px;color:var(--muted);font-weight:700">${esc(arDate(today()))} — ${esc(weekdayAr(today()))} — ${esc(S().mgmt)} — ${esc(S().phone)}</div>
          </div>
          <div class="row-flex" style="margin:0">
            <button class="gbtn green sm" id="qaSale" type="button">${IC.receiptIn} بيع</button>
            <button class="gbtn gold sm" id="qaPur" type="button">${IC.truck} شراء</button>
            <button class="gbtn blue sm" id="qaMobile" type="button">${IC.phone} موبايل</button>
            <button class="gbtn dark sm" id="qaExp" type="button">${IC.wallet} مصروف</button>
            <button class="gbtn green sm" id="qaMaint" type="button">${IC.wrench} صيانة</button>
          </div>
        </div>
      </div>
      <div class="cards">
        <div class="stat g"><div class="s-ic">${IC.cash}</div><div><div class="s-val">${fmt(d.salesTotal)}</div><div class="s-lbl">مبيعات اليوم (${fmt0(d.salesT.length)} فاتورة)</div></div></div>
        <div class="stat gold"><div class="s-ic">${IC.truck}</div><div><div class="s-val">${fmt(d.purTotal)}</div><div class="s-lbl">مشتريات اليوم (${fmt0(d.purT.length)} فاتورة)</div></div></div>
        <div class="stat g"><div class="s-ic">${IC.chart}</div><div><div class="s-val">${M(d.grossProfitT)}</div><div class="s-lbl">أرباح اليوم من المبيعات</div></div></div>
        <div class="stat ${d.netProfit >= 0 ? 'g' : 'r'}"><div class="s-ic">${IC.star}</div><div><div class="s-val">${M(d.netProfit)}</div><div class="s-lbl">صافي الربح اليوم (بعد المصروفات)</div></div></div>
        <div class="stat r"><div class="s-ic">${IC.wallet}</div><div><div class="s-val">${fmt(d.expTotal)}</div><div class="s-lbl">مصروفات اليوم</div></div></div>
        <div class="stat k"><div class="s-ic">${IC.safe}</div><div><div class="s-val">${noTreas ? '••••' : fmt(d.b.total)}</div><div class="s-lbl">رصيد الخزنة (نقدي ${noTreas ? '••' : fmt(d.b.cash)} — فودافون ${noTreas ? '••' : fmt(d.b.vodafone)})</div></div></div>
        <div class="stat"><div class="s-ic">${IC.phone}</div><div><div class="s-val">${fmt0(d.mobiles.reduce((s, i) => s + num(i.qty), 0))}</div><div class="s-lbl">موبايلات بالمخزون (${fmt0(d.mobiles.length)} صنف)</div></div></div>
        <div class="stat"><div class="s-ic">${IC.box}</div><div><div class="s-val">${fmt0(d.accs.reduce((s, i) => s + num(i.qty), 0))}</div><div class="s-lbl">إكسسوارات بالمخزون (${fmt0(d.accs.length)} صنف)</div></div></div>
        <div class="stat k"><div class="s-ic">${IC.receipt}</div><div><div class="s-val">${fmt0(d.allSales)} / ${fmt0(d.allPur)}</div><div class="s-lbl">إجمالي فواتير البيع / الشراء</div></div></div>
        <div class="stat r"><div class="s-ic">${IC.users}</div><div><div class="s-val">${noCust ? '••••' : fmt(d.custDebt)}</div><div class="s-lbl">مديونيات العملاء (عليه)</div></div></div>
        <div class="stat ${d.supDue ? 'r' : 'k'}"><div class="s-ic">${IC.truck}</div><div><div class="s-val">${noSup ? '••••' : fmt(d.supDue)}</div><div class="s-lbl">مستحقات الموردين (ليه)</div></div></div>
        <div class="stat ${d.low.length ? 'r' : 'k'}"><div class="s-ic">${IC.alert}</div><div><div class="s-val">${fmt0(d.low.length)}</div><div class="s-lbl">أصناف منخفضة المخزون</div></div></div>
        <div class="stat gold"><div class="s-ic">${IC.warehouse}</div><div><div class="s-val">${noCost ? '••••' : fmt(d.stockVal)}</div><div class="s-lbl">قيمة المخزون (تكلفة)</div></div></div>
      </div>
      <div class="split-2">
        <div class="panel gold-line">
          <h3 class="sec">${IC.chart} مبيعات آخر 7 أيام</h3>
          ${repBarsHTML(last7, 'green')}
          <h3 class="sec" style="margin-top:12px">${IC.clock} أحدث الفواتير</h3>
          <div class="tblwrap"><table class="dtbl"><thead><tr><th>الفاتورة</th><th>النوع</th><th>الطرف</th><th class="num">الإجمالي</th><th class="num">المتبقي</th><th>التاريخ</th></tr></thead><tbody>
            ${recent.map(v => `<tr><td><b>${esc(v.no)}</b></td><td><span class="badge ${v.type === 'sale' ? 'green' : 'gold'}">${v.type === 'sale' ? 'بيع' : 'شراء'}</span></td><td>${esc(v.partyName || '—')}</td><td class="num">${fmt(v.total)}</td><td class="num">${fmt(v.due)}</td><td class="small">${esc(arDate(v.date))}</td></tr>`).join('') || '<tr><td colspan="6" class="empty">لا توجد فواتير بعد</td></tr>'}
          </tbody></table></div>
        </div>
        <div>
          <div class="panel gold-line">
            <h3 class="sec">${IC.alert} تنبيهات المخزون المنخفض ${d.low.length ? `<span class="badge red">${fmt0(d.low.length)}</span>` : ''}</h3>
            ${d.low.length ? `<div class="tblwrap" style="max-height:230px"><table class="dtbl"><thead><tr><th>الصنف</th><th>النوع</th><th class="num">الكمية</th><th>الحالة</th></tr></thead><tbody>
              ${d.low.slice(0, 12).map(i => `<tr><td>${esc(i.name)}${i.serial ? ` <span class="small muted" style="direction:ltr">${esc(i.serial)}</span>` : ''}</td><td>إكسسوار</td><td class="num"><span class="badge ${num(i.qty) <= 0 ? 'red' : 'gold'}">${fmtQ(i.qty)}</span></td><td>${num(i.qty) <= 0 ? '<span class="badge red">نفد المخزون</span>' : '<span class="badge gold">عند حد الطلب</span>'}</td></tr>`).join('')}
            </tbody></table></div>` : `<div class="empty-state" style="padding:18px"><div class="es-ic">${IC.check}</div>المخزون بحالة جيدة — لا توجد أصناف عند حد التنبيه</div>`}
          </div>
          <div class="panel gold-line">
            <h3 class="sec">${IC.wrench} الصيانة اليوم</h3>
            <div class="cards" style="grid-template-columns:repeat(auto-fit,minmax(230px,1fr));margin:0">
              <div class="stat k"><div class="s-ic">${IC.wrench}</div><div><div class="s-val">${fmt0(d.maintT.length)}</div><div class="s-lbl">أجهزة مستلمة اليوم</div></div></div>
              <div class="stat gold"><div class="s-ic">${IC.clock}</div><div><div class="s-val">${fmt0(state.maintenance.filter(m => ['جاري إصلاح الجهاز','قيد الصيانة'].includes(m.status)).length)}</div><div class="s-lbl">قيد الإصلاح حالياً</div></div></div>
              <div class="stat g"><div class="s-ic">${IC.check}</div><div><div class="s-val">${fmt0(state.maintenance.filter(m => m.status === 'تم الإصلاح والانتهاء من الصيانة').length)}</div><div class="s-lbl">تم الإصلاح</div></div></div>
            </div>
          </div>
          <div class="panel gold-line">
            <h3 class="sec">${IC.clock} آخر العمليات</h3>
            <div class="tblwrap" style="max-height:220px;overflow:auto"><table class="dtbl"><thead><tr><th>الوقت</th><th>الموظف</th><th>العملية</th><th>التفاصيل</th></tr></thead><tbody>
              ${state.audit.slice(-14).reverse().map(a => `<tr><td class="small">${esc(arDate(a.ts, true))}</td><td class="small">${esc(a.userName || '')}</td><td><span class="badge ${a.action === 'حذف' ? 'red' : a.action === 'إضافة' ? 'green' : 'gold'}">${esc(a.action)}</span></td><td class="small" style="white-space:normal">${esc(String(a.text || '').slice(0, 90))}</td></tr>`).join('') || '<tr><td colspan="4" class="empty">لا توجد عمليات بعد</td></tr>'}
            </tbody></table></div>
          </div>
        </div>
      </div></div>`;
    const bind = (sel, fn) => { const el = root.querySelector(sel); if (el) el.addEventListener('click', fn); };
    bind('#dashSale', () => go('sale')); bind('#dashPur', () => go('purchase'));
    bind('#qaSale', () => go('sale')); bind('#qaPur', () => go('purchase')); bind('#qaMobile', () => go('mobiles')); bind('#qaExp', () => go('expenses')); bind('#qaMaint', () => go('maintenance'));
    ui.tblRefresh = render;
  }
  render();
};
