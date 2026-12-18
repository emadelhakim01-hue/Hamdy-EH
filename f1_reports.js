/* ================= التقارير ================= */
const REPORT_DEFS = [
  { id:'sales', t:'تقرير المبيعات', ic:'receipt', q:true },
  { id:'profit', t:'تقرير الأرباح', ic:'chart' },
  { id:'inventory', t:'تقرير المخزون', ic:'warehouse', noPeriod:true, q:true },
  { id:'purchases', t:'تقرير المشتريات', ic:'truck', q:true },
  { id:'debts', t:'مديونيات العملاء وأعمار الديون', ic:'users' },
  { id:'collections', t:'تقرير التحصيلات', ic:'cash' },
  { id:'suppliers', t:'حسابات الموردين', ic:'truck' },
  { id:'expenses', t:'تقرير المصروفات', ic:'wallet' },
  { id:'cashbox', t:'تقرير الخزنة', ic:'safe' },
  { id:'returns', t:'تقرير المرتجعات', ic:'return' },
  { id:'employees', t:'تقرير الموظفين', ic:'idcard' },
  { id:'maintenance', t:'تقرير الصيانة', ic:'wrench' },
  { id:'lifecycle', t:'دورة حياة الجهاز وتتبع السيريال', ic:'scan', noPeriod:true, q:true },
  { id:'daily', t:'التقرير اليومي الشامل', ic:'calendar', single:true },
  { id:'compare', t:'المقارنات وأفضل 10', ic:'chart' },
  { id:'accounting', t:'التقرير المحاسبي الشامل', ic:'db' },
  { id:'accessories', t:'تقرير الإكسسوارات', ic:'box', q:true },
  { id:'msgs', t:'تقرير الرسائل', ic:'send' }
];
let _repCsv = null, _repPrint = '';
function repInR(d, F){ d = String(d || ''); return (!F.from || d >= F.from) && (!F.to || d <= F.to); }
function repSum(arr, k){ return round2((arr || []).reduce((s, x) => s + num(typeof k === 'function' ? k(x) : x[k]), 0)); }
function repCards(list){
  return `<div class="cards">${list.map(c => `<div class="stat ${c[2] || ''}"><div class="s-ic">${c[3] || IC.chart}</div><div><div class="s-val">${c[0]}</div><div class="s-lbl">${c[1]}</div></div></div>`).join('')}</div>`;
}
function repTable(headers, rows, numIdx, empty){
  const isN = i => (numIdx || []).includes(i);
  return `<div class="tblwrap"><table class="dtbl"><thead><tr>${headers.map((h, i) => `<th class="${isN(i) ? 'num' : ''}">${h}</th>`).join('')}</tr></thead><tbody>
    ${(rows || []).map(r => `<tr>${r.map((c, i) => `<td class="${isN(i) ? 'num' : ''}">${c === '' || c === undefined || c === null ? '—' : c}</td>`).join('')}</tr>`).join('') || `<tr><td colspan="${headers.length}" class="empty">${empty || 'لا توجد بيانات في الفترة المحددة'}</td></tr>`}
  </tbody></table></div>`;
}
function repBarsHTML(data, cls){
  if (!data || !data.length) return '';
  const max = Math.max(1, ...data.map(d => Math.abs(num(d.value))));
  return `<div class="chart-bars">${data.map(d => `<div class="cbar ${d.cls || cls || ''}" title="${esc(d.label)}"><span class="cb-val">${esc(d.disp !== undefined ? d.disp : fmt0(d.value))}</span><span class="cb-fill" style="height:${Math.max(3, Math.round(Math.abs(num(d.value)) / max * 100))}%"></span><span class="cb-lab">${esc(d.label)}</span></div>`).join('')}</div>`;
}
function repTimeBars(items, F, valFn, cls){
  const map = {};
  const span = (F.from && F.to) ? daysBetween(F.from, F.to) : 999;
  const byMonth = span > 40;
  items.forEach(it => { const k = byMonth ? String(it.date || '').slice(0, 7) : String(it.date || ''); if (!k) return; map[k] = (map[k] || 0) + num(valFn(it)); });
  const keys = Object.keys(map).sort().slice(-14);
  return repBarsHTML(keys.map(k => ({ label: byMonth ? k.slice(5) + '/' + k.slice(2, 4) : k.slice(5), value: map[k], cls })));
}
function repSection(t){ return `<h4 style="margin:16px 2px 6px;font-size:14.5px;font-weight:900;color:#1b222c">${t}</h4>`; }
function printReport(title){
  const st = S();
  const u = curUser();
  const html = `<div dir="rtl" style="font-family:Tahoma,Arial,sans-serif;color:#000;padding:6px 10px;font-size:12px">
    <style>
      table{border-collapse:collapse;width:100%;font-size:10.5px;margin:4px 0}
      th,td{border:1px solid #444;padding:2px 4px;text-align:right}
      th{background:#eee;font-weight:900}
      .num{direction:ltr;text-align:left}
      .cards{display:flex;flex-wrap:wrap;gap:5px;margin:5px 0}
      .stat{display:inline-block;border:1px solid #444;border-radius:6px;padding:3px 8px;min-width:110px}
      .stat .s-val{font-size:13px;font-weight:900}
      .stat .s-lbl{font-size:9.5px}
      .s-ic{display:none}
      .badge{border:1px solid #444;border-radius:4px;padding:0 3px;font-size:9px;display:inline-block}
      .chart-bars,.cbar,.toolbar,.tabs,.gbtn,.empty{display:none!important}
      h3,h4{font-size:12.5px;margin:8px 2px 3px}
      .muted{color:#333}
    </style>
    <div style="text-align:center;border-bottom:2.5px solid #000;padding-bottom:5px;margin-bottom:7px">
      <div style="font-size:19px;font-weight:900">${esc(st.shopName)}</div>
      <div style="font-size:11px">${esc(st.shopSub)} — ${esc(st.mgmt)}</div>
      <div style="font-size:10.5px">${esc(st.address1)} — ${esc(st.address2)} — ${esc(st.phone)}</div>
      <div style="font-size:15px;font-weight:900;margin-top:5px">${esc(title)}</div>
      <div style="font-size:10px">تاريخ الطباعة: ${esc(arDate(nowTs(), true))} — بواسطة: ${esc(u ? u.name : '')}</div>
    </div>
    ${_repPrint}
    <div style="margin-top:10px;font-size:10px;text-align:center;border-top:1px solid #000;padding-top:4px">${esc(st.shopName)} — ${esc(st.mgmt)} — ${esc(st.phone)} — ${esc(st.address1)}</div>
  </div>`;
  printHTML(html, { htmlMode: true });
}
function repPdf(){ toast('اختر «حفظ كملف PDF» من نافذة الطباعة التي ستظهر الآن', 'info', 3500); printReport((REPORT_DEFS.find(r => r.id === ui.filters.reports.id) || {}).t || 'تقرير'); }

/* ================= بناة التقارير ================= */
const REP_BUILD = {};

/* ----- المبيعات ----- */
REP_BUILD.sales = function(F){
  const invs = state.invoices.filter(v => v.type === 'sale' && repInR(v.date, F) && (!F.q || [v.no, v.partyName, v.employeeName].some(x => String(x || '').toLowerCase().includes(F.q.toLowerCase()))));
  const rets = state.returns.filter(r => r.kind === 'sale' && repInR(r.date, F));
  const gross = repSum(invs, 'total'), disc = repSum(invs, 'discount'), retSum = repSum(rets, 'refund');
  const net = round2(gross - retSum), paid = repSum(invs, 'paid'), due = repSum(invs, 'due');
  const qty = invs.reduce((s, v) => s + invoiceQty(v), 0);
  const noProfit = flag('hideProfit') || flag('noInvoiceProfit') || flag('salesNoProfit');
  const profit = round2(invs.reduce((s, v) => s + invoiceProfit(v), 0) - rets.reduce((s, r) => s + returnProfit(r), 0));
  const M = v => noProfit ? '••••' : fmt(v);
  const cards = repCards([
    [fmt0(invs.length), 'عدد فواتير البيع', 'k', IC.receipt],
    [fmt(gross), 'إجمالي المبيعات', 'g', IC.cash],
    [fmt(disc), 'إجمالي الخصومات', 'gold', IC.percent],
    [fmt(retSum), 'قيمة مرتجعات المبيعات', 'r', IC['return']],
    [fmt(net), 'صافي المبيعات بعد المرتجعات', 'g', IC.chart],
    [fmt(paid), 'المحصل من الفواتير', 'k', IC.cash],
    [fmt(due), 'المتبقي آجل على العملاء', 'r', IC.clock],
    [fmt0(qty), 'عدد الأصناف المباعة', 'k', IC.box],
    [M(profit), 'ربح المبيعات (من الفواتير)', 'g', IC.chart]
  ]);
  const chart = repTimeBars(invs, F, v => v.total, 'green');
  const grp = ['invoices','items','employee','customer','payment','kind'].includes(F.grp) ? F.grp : 'invoices';
  let headers, rows, csvH, csvR;
  if (grp === 'items'){
    const map = {};
    invs.forEach(v => (v.items || []).forEach(l => { const k = l.itemId || l.name; if (!map[k]) map[k] = { name: l.name, code: l.code || '', kind: l.kind === 'accessory' ? 'إكسسوار' : 'موبايل', qty: 0, total: 0, cost: 0 }; map[k].qty += num(l.qty); map[k].total += num(l.total); map[k].cost += num(l.cost) * num(l.qty); }));
    const arr = Object.values(map).sort((a, b) => b.total - a.total);
    headers = ['الصنف','الكود','النوع','الكمية','إجمالي البيع','التكلفة','الربح'];
    rows = arr.map(x => [esc(x.name), esc(x.code), x.kind, fmtQ(x.qty), fmt(x.total), noProfit ? '••••' : fmt(x.cost), noProfit ? '••••' : fmt(x.total - x.cost)]);
    csvH = ['الصنف','الكود','النوع','الكمية','إجمالي البيع','التكلفة','الربح']; csvR = arr.map(x => [x.name, x.code, x.kind, x.qty, x.total, x.cost, round2(x.total - x.cost)]);
  } else if (grp === 'employee'){
    const map = {};
    invs.forEach(v => { const k = v.employeeName || 'غير محدد'; if (!map[k]) map[k] = { n: 0, total: 0, profit: 0, due: 0 }; map[k].n++; map[k].total += num(v.total); map[k].profit += invoiceProfit(v); map[k].due += num(v.due); });
    const arr = Object.entries(map).sort((a, b) => b[1].total - a[1].total);
    headers = ['الموظف','عدد الفواتير','إجمالي المبيعات','المحصل','المتبقي','ربح المبيعات'];
    rows = arr.map(([k, x]) => [esc(k), fmt0(x.n), fmt(x.total), fmt(x.total - x.due), fmt(x.due), noProfit ? '••••' : fmt(x.profit)]);
    csvH = headers; csvR = arr.map(([k, x]) => [k, x.n, x.total, round2(x.total - x.due), x.due, x.profit]);
  } else if (grp === 'customer'){
    const map = {};
    invs.forEach(v => { const k = v.partyName || 'عميل نقدي'; if (!map[k]) map[k] = { n: 0, total: 0, paid: 0, due: 0 }; map[k].n++; map[k].total += num(v.total); map[k].paid += num(v.paid); map[k].due += num(v.due); });
    const arr = Object.entries(map).sort((a, b) => b[1].total - a[1].total);
    headers = ['العميل','عدد الفواتير','إجمالي المبيعات','المدفوع','المتبقي'];
    rows = arr.map(([k, x]) => [esc(k), fmt0(x.n), fmt(x.total), fmt(x.paid), fmt(x.due)]);
    csvH = headers; csvR = arr.map(([k, x]) => [k, x.n, x.total, x.paid, x.due]);
  } else if (grp === 'payment'){
    const map = {};
    invs.forEach(v => { const k = v.paymentLabel || PAY_LABEL[v.payment] || 'غير محدد'; if (!map[k]) map[k] = { n: 0, total: 0, paid: 0 }; map[k].n++; map[k].total += num(v.total); map[k].paid += num(v.paid); });
    const arr = Object.entries(map).sort((a, b) => b[1].total - a[1].total);
    headers = ['وسيلة الدفع','عدد الفواتير','إجمالي المبيعات','المحصل'];
    rows = arr.map(([k, x]) => [esc(k), fmt0(x.n), fmt(x.total), fmt(x.paid)]);
    csvH = headers; csvR = arr.map(([k, x]) => [k, x.n, x.total, x.paid]);
  } else if (grp === 'kind'){
    const map = { 'موبايل': { qty: 0, total: 0, cost: 0 }, 'إكسسوار': { qty: 0, total: 0, cost: 0 } };
    invs.forEach(v => (v.items || []).forEach(l => { const k = l.kind === 'accessory' ? 'إكسسوار' : 'موبايل'; map[k].qty += num(l.qty); map[k].total += num(l.total); map[k].cost += num(l.cost) * num(l.qty); }));
    const arr = Object.entries(map);
    headers = ['نوع الصنف','الكمية','إجمالي البيع','التكلفة','الربح'];
    rows = arr.map(([k, x]) => [k, fmtQ(x.qty), fmt(x.total), noProfit ? '••••' : fmt(x.cost), noProfit ? '••••' : fmt(x.total - x.cost)]);
    csvH = headers; csvR = arr.map(([k, x]) => [k, x.qty, x.total, x.cost, round2(x.total - x.cost)]);
  } else {
    headers = ['رقم الفاتورة','التاريخ','العميل','عدد الأصناف','الإجمالي','الخصم','الصافي','المدفوع','المتبقي','الدفع','الموظف'];
    rows = invs.slice().sort((a, b) => (b.date || '').localeCompare(a.date || '') || b.id - a.id).map(v => [esc(v.no), esc(arDate(v.date)), esc(v.partyName || '—'), fmt0(invoiceQty(v)), fmt(v.subtotal), fmt(v.discount), fmt(v.total), fmt(v.paid), fmt(v.due), esc(v.paymentLabel || PAY_LABEL[v.payment] || '—'), esc(v.employeeName || '—')]);
    csvH = ['رقم الفاتورة','التاريخ','العميل','عدد الأصناف','الإجمالي','الخصم','الصافي','المدفوع','المتبقي','الدفع','الموظف'];
    csvR = invs.map(v => [v.no, v.date, v.partyName || '', invoiceQty(v), v.subtotal, v.discount, v.total, v.paid, v.due, v.paymentLabel || PAY_LABEL[v.payment] || '', v.employeeName || '']);
  }
  _repCsv = { name: 'تقرير_المبيعات_' + today() + '.csv', headers: csvH, rows: csvR };
  const html = cards + chart + repSection('تفاصيل المبيعات') + repTable(headers, rows, [3, 4, 5, 6, 7, 8]);
  return { html, grp: { val: grp, opts: [['invoices','الفواتير'],['items','الأصناف'],['employee','الموظفون'],['customer','العملاء'],['payment','وسيلة الدفع'],['kind','نوع الصنف']] }, note: 'جميع الأرقام محسوبة من قاعدة البيانات مباشرة — صافي المبيعات = إجمالي الفواتير − مرتجعات المبيعات خلال الفترة.' + (noProfit ? ' — الأرباح مخفية حسب صلاحياتك.' : '') };
};

/* ----- الأرباح ----- */
REP_BUILD.profit = function(F){
  const invs = state.invoices.filter(v => v.type === 'sale' && repInR(v.date, F));
  const rets = state.returns.filter(r => r.kind === 'sale' && repInR(r.date, F));
  const exps = state.expenses.filter(e => repInR(e.date, F));
  const payrolls = state.payrolls.filter(p => repInR(p.date, F) && p.type === 'راتب');
  const noProfit = flag('hideProfit') || flag('noInvoiceProfit') || flag('salesNoProfit');
  const grossProfit = round2(invs.reduce((s, v) => s + invoiceProfit(v), 0));
  const retProfit = round2(rets.reduce((s, r) => s + returnProfit(r), 0));
  const expSum = repSum(exps, 'amount'), paySum = repSum(payrolls, 'amount');
  const netProfit = round2(grossProfit - retProfit - expSum - paySum);
  const salesNet = round2(repSum(invs, 'total') - repSum(rets, 'refund'));
  const margin = salesNet > 0 ? (netProfit / salesNet * 100).toFixed(1) + '%' : '—';
  const M = v => noProfit ? '••••' : fmt(v);
  const cards = repCards([
    [M(grossProfit), 'إجمالي ربح المبيعات', 'g', IC.chart],
    [M(retProfit), 'أرباح المرتجعات (تُخصم)', 'r', IC['return']],
    [M(expSum), 'المصروفات خلال الفترة', 'r', IC.wallet],
    [M(paySum), 'المرتبات المصروفة خلال الفترة', 'r', IC.users],
    [M(netProfit), 'صافي الربح النهائي', netProfit >= 0 ? 'g' : 'r', IC.star],
    [margin, 'هامش صافي الربح', 'k', IC.percent]
  ]);
  const arr = invs.slice().sort((a, b) => (b.date || '').localeCompare(a.date || '') || b.id - a.id).map(v => {
    const cost = round2((v.items || []).reduce((s, l) => s + num(l.cost) * num(l.qty), 0));
    const pr = invoiceProfit(v);
    return [esc(v.no), esc(arDate(v.date)), esc(v.partyName || '—'), fmt(v.total), noProfit ? '••••' : fmt(cost), noProfit ? '••••' : fmt(pr), (noProfit || !v.total) ? '—' : (pr / num(v.total) * 100).toFixed(1) + '%', esc(v.employeeName || '—')];
  });
  _repCsv = { name: 'تقرير_الأرباح_' + today() + '.csv', headers: ['رقم الفاتورة','التاريخ','العميل','إجمالي البيع','التكلفة','الربح','نسبة الربح','الموظف'], rows: invs.map(v => { const cost = (v.items || []).reduce((s, l) => s + num(l.cost) * num(l.qty), 0); return [v.no, v.date, v.partyName || '', v.total, round2(cost), invoiceProfit(v), v.total ? (invoiceProfit(v) / v.total * 100).toFixed(1) + '%' : '', v.employeeName || '']; }) };
  const chart = repTimeBars(invs, F, v => invoiceProfit(v), '');
  const html = cards + (noProfit ? `<div class="card-warn">${IC.lock} الأرباح والتكاليف مخفية حسب صلاحيات حسابك — الأرقام الظاهرة تقديرية فقط.</div>` : '') + chart +
    repSection('أرباح الفواتير تفصيلياً') + repTable(['رقم الفاتورة','التاريخ','العميل','إجمالي البيع','التكلفة','الربح','نسبة الربح','الموظف'], arr, [3, 4, 5, 6]) +
    `<div class="rep-note">المعادلة: ربح الفاتورة = (الإجمالي − الخصم) − تكلفة الأصناف — صافي الربح = أرباح المبيعات − أرباح المرتجعات − المصروفات − المرتبات المصروفة. (السلف لا تُعد مصروفاً لأنها عهدة على الموظف).</div>`;
  return { html, note: 'تقرير الأرباح محسوب من قاعدة البيانات — التكلفة المسجلة لكل صنف وقت البيع.' };
};

/* ----- المخزون ----- */
REP_BUILD.inventory = function(F){
  const noCost = flag('hideCost'), noProfit = flag('hideProfit') || noCost;
  const q = (F.q || '').trim().toLowerCase();
  let arr = state.items.slice();
  if (q) arr = arr.filter(i => [i.name, i.serial, i.code, i.model, i.supplierName, i.category].some(x => String(x || '').toLowerCase().includes(q)));
  const stock = arr.filter(i => i.status === 'in_stock' && num(i.qty) > 0);
  const costVal = round2(stock.reduce((s, i) => s + num(i.cost) * num(i.qty), 0));
  const saleVal = round2(stock.reduce((s, i) => s + num(i.price) * num(i.qty), 0));
  const low = arr.filter(i => i.kind === 'accessory' && i.status === 'in_stock' && num(i.qty) <= (+S().stock.lowLimit || 3));   /* إكسسوارات المتاح عند حد الطلب أو نفدت (صفر) */
  const mobiles = stock.filter(i => i.kind !== 'accessory'), accs = stock.filter(i => i.kind === 'accessory');
  const cards = repCards([
    [fmt0(arr.length), 'إجمالي الأصناف', 'k', IC.box],
    [fmt0(stock.reduce((s, i) => s + num(i.qty), 0)), 'الوحدات المتاحة بالمخزون', 'k', IC.warehouse],
    [noCost ? '••••' : fmt(costVal), 'قيمة المخزون (تكلفة)', 'gold', IC.cash],
    [fmt(saleVal), 'قيمة المخزون (بيع)', 'g', IC.cash],
    [noProfit ? '••••' : fmt(saleVal - costVal), 'الربح المتوقع', 'g', IC.chart],
    [fmt0(low.length), 'أصناف عند حد التنبيه', low.length ? 'r' : 'k', IC.alert],
    [fmt0(mobiles.reduce((s, i) => s + num(i.qty), 0)), 'موبايلات متاحة', 'k', IC.phone],
    [fmt0(accs.reduce((s, i) => s + num(i.qty), 0)), 'إكسسوارات متاحة', 'k', IC.box]
  ]);
  const headers = ['النوع','الكود','الصنف','السيريال','الحالة','الكمية','التكلفة','سعر البيع','الربح المتوقع','المورد','تاريخ الإدخال'];
  const rows = arr.sort((a, b) => (a.status === 'in_stock' ? 0 : 1) - (b.status === 'in_stock' ? 0 : 1)).map(i => [
    i.kind === 'accessory' ? 'إكسسوار' : 'موبايل', esc(i.code), esc(i.name) + (i.memory ? ' — ' + esc(i.memory) : '') + (i.color ? ' — ' + esc(i.color) : ''), `<span style="direction:ltr">${esc(i.serial || '—')}</span>`, esc(ITEM_STATUS_LABEL[i.status] || i.status), fmtQ(i.qty), noCost ? '••••' : fmt(i.cost), fmt(i.price), noProfit ? '••••' : fmt((num(i.price) - num(i.cost)) * num(i.qty)), esc(i.supplierName || '—'), esc(arDate(i.purchaseDate || i.createdAt))
  ]);
  _repCsv = { name: 'تقرير_المخزون_' + today() + '.csv', headers, rows: arr.map(i => [i.kind === 'accessory' ? 'إكسسوار' : 'موبايل', i.code, i.name, i.serial || '', ITEM_STATUS_LABEL[i.status] || i.status, i.qty, i.cost, i.price, round2((num(i.price) - num(i.cost)) * num(i.qty)), i.supplierName || '', i.purchaseDate || '']) };
  return { html: cards + repTable(headers, rows, [5, 6, 7, 8]), note: 'تقرير المخزون يعرض الحالة الحالية للمخزون (وليس فترة زمنية) — يشمل الموبيلات والإكسسوارات.' };
};

/* ----- المشتريات ----- */
REP_BUILD.purchases = function(F){
  const invs = state.invoices.filter(v => v.type === 'purchase' && repInR(v.date, F) && (!F.q || [v.no, v.partyName, v.employeeName].some(x => String(x || '').toLowerCase().includes(F.q.toLowerCase()))));
  const gross = repSum(invs, 'total'), paid = repSum(invs, 'paid'), due = repSum(invs, 'due');
  const cards = repCards([
    [fmt0(invs.length), 'عدد فواتير الشراء', 'k', IC.truck],
    [fmt(gross), 'إجمالي المشتريات', 'gold', IC.cash],
    [fmt(paid), 'المدفوع للموردين', 'g', IC.cash],
    [fmt(due), 'المتبقي على المحل للموردين', due > 0 ? 'r' : 'k', IC.clock],
    [fmt0(invs.reduce((s, v) => s + invoiceQty(v), 0)), 'عدد الأصناف المشتراة', 'k', IC.box]
  ]);
  const chart = repTimeBars(invs, F, v => v.total, 'dark');
  const headers = ['رقم الفاتورة','التاريخ','المورد','عدد الأصناف','الإجمالي','المدفوع','المتبقي','الدفع','الموظف'];
  const rows = invs.slice().sort((a, b) => (b.date || '').localeCompare(a.date || '')).map(v => [esc(v.no), esc(arDate(v.date)), esc(v.partyName || '—'), fmt0(invoiceQty(v)), fmt(v.total), fmt(v.paid), fmt(v.due), esc(v.paymentLabel || PAY_LABEL[v.payment] || '—'), esc(v.employeeName || '—')]);
  const map = {};
  invs.forEach(v => { const k = v.partyName || 'غير محدد'; if (!map[k]) map[k] = { n: 0, total: 0, paid: 0, due: 0 }; map[k].n++; map[k].total += num(v.total); map[k].paid += num(v.paid); map[k].due += num(v.due); });
  const bySup = Object.entries(map).sort((a, b) => b[1].total - a[1].total).map(([k, x]) => [esc(k), fmt0(x.n), fmt(x.total), fmt(x.paid), fmt(x.due)]);
  _repCsv = { name: 'تقرير_المشتريات_' + today() + '.csv', headers, rows: invs.map(v => [v.no, v.date, v.partyName || '', invoiceQty(v), v.total, v.paid, v.due, v.paymentLabel || PAY_LABEL[v.payment] || '', v.employeeName || '']) };
  return { html: cards + chart + repSection('فواتير الشراء') + repTable(headers, rows, [3, 4, 5, 6]) + repSection('المشتريات حسب المورد') + repTable(['المورد','عدد الفواتير','إجمالي المشتريات','المدفوع','المتبقي'], bySup, [1, 2, 3, 4]), note: 'المشتريات تُضاف للمخزون تلقائياً وتُسجل في حساب المورد وفي الخزنة عند الدفع.' };
};

/* ----- المديونيات وأعمار الديون ----- */
REP_BUILD.debts = function(F){
  if (flag('noCustBal')) return { html: `<div class="lock-screen"><div class="lock">${IC.lock}</div><b>لا تملك صلاحية مشاهدة أرصدة العملاء</b><div class="mt8">تواصل مع مدير النظام لمنحك صلاحية عرض الأرصدة.</div></div>` };
  const todayS = today();
  const custs = state.customers.map(c => ({ c, bal: customerBalance(c.id) })).filter(x => Math.abs(x.bal) > 0.005);
  const debtors = custs.filter(x => x.bal > 0), creditors = custs.filter(x => x.bal < 0);
  const totalDebt = round2(debtors.reduce((s, x) => s + x.bal, 0)), totalCredit = round2(creditors.reduce((s, x) => s + Math.abs(x.bal), 0));
  // aging by invoices due
  const aging = {}; // custId -> [b0,b1,b2]
  state.invoices.filter(v => v.type === 'sale' && num(v.due) > 0.005).forEach(v => {
    const pid = pd(v); if (!pid) return;
    const invDate = v.date || todayS; const age = Math.max(0, daysBetween(invDate, todayS));
    if (!aging[pid]) aging[pid] = [0, 0, 0];
    if (age <= 30) aging[pid][0] += num(v.due); else if (age <= 60) aging[pid][1] += num(v.due); else aging[pid][2] += num(v.due);
  });
  function pd(v){ return (v.partyIds && v.partyIds[0]) || v.partyId || null; }
  const cards = repCards([
    [fmt(totalDebt), 'إجمالي المديونيات على العملاء', 'r', IC.users],
    [fmt0(debtors.length), 'عدد العملاء المدينين', 'r', IC.users],
    [fmt(totalCredit), 'أرصدة لصالح العملاء (ليه)', 'k', IC.cash],
    [fmt(totalDebt - totalCredit), 'صافي أرصدة العملاء', 'g', IC.chart],
    [fmt(sumAge(0)), 'ديون 0 – 30 يوم', 'gold', IC.clock],
    [fmt(sumAge(1)), 'ديون 31 – 60 يوم', 'gold', IC.clock],
    [fmt(sumAge(2)), 'ديون أكثر من 60 يوم', 'r', IC.alert]
  ]);
  function sumAge(i){ return round2(Object.values(aging).reduce((s, a) => s + a[i], 0)); }
  const rows = custs.sort((a, b) => b.bal - a.bal).map(({ c, bal }) => {
    const a = aging[c.id] || [0, 0, 0];
    return [esc(c.name), `<span style="direction:ltr">${esc(c.phone || '—')}</span>`, `<span class="badge ${bal > 0 ? 'red' : 'blue'}">${bal > 0 ? 'عليه ' : 'ليه '}${fmt(Math.abs(bal))}</span>`, fmt(a[0]), fmt(a[1]), fmt(a[2]), fmt(bal > 0 ? a[0] + a[1] + a[2] : 0)];
  });
  _repCsv = { name: 'مديونيات_العملاء_' + todayS + '.csv', headers: ['العميل','الهاتف','الرصيد','0-30','31-60','أكثر من 60','إجمالي الأعمار'], rows: custs.map(({ c, bal }) => { const a = aging[c.id] || [0, 0, 0]; return [c.name, c.phone || '', bal, a[0], a[1], a[2], a[0] + a[1] + a[2]]; }) };
  return { html: cards + repTable(['العميل','الهاتف','الرصيد','0 – 30 يوم','31 – 60 يوم','أكثر من 60 يوم','إجمالي الأعمار'], rows, [3, 4, 5, 6]) + `<div class="rep-note">أعمار الديون محسوبة على أساس تاريخ كل فاتورة بيع ومتبقيها المسجل — الديون الأقدم من 60 يوماً تحتاج متابعة تحصيل عاجلة. الأرصدة محسوبة من الفواتير والدفعات المسجلة لحظياً.</div>`, note: 'المديونيات = متبقي فواتير البيع − الدفعات المسددة لكل عميل.' };
};

/* ----- التحصيلات ----- */
REP_BUILD.collections = function(F){
  const pays = state.payments.filter(p => repInR(p.date, F) && p.dir !== 'out');
  const invs = state.invoices.filter(v => v.type === 'sale' && repInR(v.date, F));
  const cardPays = pays.filter(p => !p.isInvoicePayment);
  const sum = repSum(cardPays, 'amount');
  const cashSum = repSum(cardPays.filter(p => p.method !== 'vodafone'), 'amount'), vodSum = repSum(cardPays.filter(p => p.method === 'vodafone'), 'amount');
  const invPaid = repSum(invs, 'paid');
  const cards = repCards([
    [fmt(sum), 'إجمالي الدفعات المحصلة من العملاء', 'g', IC.cash],
    [fmt(cashSum), 'منها نقدي', 'g', IC.cash],
    [fmt(vodSum), 'منها فودافون كاش', 'r', IC.phone],
    [fmt0(cardPays.length), 'عدد الدفعات', 'k', IC.receipt],
    [fmt(invPaid), 'المحصل المباشر مع الفواتير', 'k', IC.receipt],
    [fmt(sum + invPaid), 'إجمالي التحصيلات الفعلية', 'gold', IC.chart]
  ]);
  const tIn = state.treasury.filter(t => t.dir === 'in' && repInR(t.date, F));
  const chart = repTimeBars(tIn, F, t => t.amount, 'green');
  const rows = cardPays.slice().sort((a, b) => String(b.date || '').localeCompare(String(a.date || ''))).map(p => [esc(arDate(p.date)), esc(p.name || '—'), `<span style="direction:ltr">${esc(p.phone || '—')}</span>`, esc(p.method === 'vodafone' ? 'فودافون كاش' : 'نقدي'), fmt(p.amount), esc(p.note || p.by || '—')]);
  _repCsv = { name: 'تقرير_التحصيلات_' + today() + '.csv', headers: ['التاريخ','العميل','الهاتف','الوسيلة','المبلغ','ملاحظات'], rows: cardPays.map(p => [p.date, p.name || '', p.phone || '', p.method === 'vodafone' ? 'فودافون كاش' : 'نقدي', p.amount, p.note || '']) };
  return { html: cards + chart + repSection('الدفعات المحصلة') + repTable(['التاريخ','العميل','الهاتف','الوسيلة','المبلغ','ملاحظات'], rows, [4]) + repSection('المقبوضات حسب مصدر الحركة في الخزنة') + repTable(['المصدر','عدد الحركات','الإجمالي'], (() => { const m = {}; tIn.forEach(t => { const k = t.source || 'عام'; if (!m[k]) m[k] = { n: 0, v: 0 }; m[k].n++; m[k].v += num(t.amount); }); return Object.entries(m).map(([k, x]) => [esc(srcLabel(k)), fmt0(x.n), fmt(x.v)]); })(), [1, 2]), note: 'التحصيلات تشمل الدفعات المسجلة على حسابات العملاء + المدفوع مع فواتير البيع. حركات الخزنة الداخلة تشمل البيع النقدي والتحصيلات والإيداعات.' };
};

/* ----- حسابات الموردين ----- */
REP_BUILD.suppliers = function(F){
  if (flag('noSupBal')) return { html: `<div class="lock-screen"><div class="lock">${IC.lock}</div><b>لا تملك صلاحية مشاهدة أرصدة الموردين</b><div class="mt8">تواصل مع مدير النظام لمنحك صلاحية عرض الأرصدة.</div></div>` };
  const sups = state.suppliers.map(s => ({ s, bal: supplierBalance(s.id) })).filter(x => Math.abs(x.bal) > 0.005);
  const dueTo = sups.filter(x => x.bal < 0), dueFrom = sups.filter(x => x.bal > 0);
  const purIn = state.invoices.filter(v => v.type === 'purchase' && repInR(v.date, F));
  const totalPur = repSum(purIn, 'total');
  const cards = repCards([
    [fmt(round2(dueTo.reduce((s, x) => s + Math.abs(x.bal), 0))), 'إجمالي المستحق للموردين (ليه)', 'r', IC.truck],
    [fmt0(dueTo.length), 'عدد الموردين المستحق لهم', 'r', IC.truck],
    [fmt(round2(dueFrom.reduce((s, x) => s + x.bal, 0))), 'أرصدة لنا عند الموردين (عليه)', 'k', IC.cash],
    [fmt(totalPur), 'مشتريات الفترة', 'gold', IC.cash],
    [fmt(repSum(purIn, 'paid')), 'المدفوع للموردين في الفترة', 'g', IC.cash]
  ]);
  const rows = sups.sort((a, b) => a.bal - b.bal).map(({ s, bal }) => [esc(s.name), `<span style="direction:ltr">${esc(s.phone || '—')}</span>`, `<span class="badge ${bal < 0 ? 'red' : 'blue'}">${bal > 0 ? 'عليه ' : 'ليه '}${fmt(Math.abs(bal))}</span>`, esc(s.address || '—')]);
  const map = {};
  purIn.forEach(v => { const k = v.partyName || 'غير محدد'; if (!map[k]) map[k] = { n: 0, total: 0, paid: 0, due: 0 }; map[k].n++; map[k].total += num(v.total); map[k].paid += num(v.paid); map[k].due += num(v.due); });
  const bySup = Object.entries(map).sort((a, b) => b[1].total - a[1].total).map(([k, x]) => [esc(k), fmt0(x.n), fmt(x.total), fmt(x.paid), fmt(x.due)]);
  _repCsv = { name: 'حسابات_الموردين_' + today() + '.csv', headers: ['المورد','الهاتف','الرصيد','العنوان'], rows: sups.map(({ s, bal }) => [s.name, s.phone || '', bal, s.address || '']) };
  return { html: cards + repSection('أرصدة الموردين الحالية') + repTable(['المورد','الهاتف','الرصيد','العنوان'], rows, [2]) + repSection('مشتريات الفترة حسب المورد') + repTable(['المورد','عدد الفواتير','إجمالي المشتريات','المدفوع','المتبقي'], bySup, [1, 2, 3, 4]), note: 'رصيد المورد = متبقي فواتير الشراء − المدفوعات المسجلة له. «ليه» تعني مستحق للمورد و«عليه» تعني رصيد لنا عنده.' };
};

/* ----- المصروفات ----- */
REP_BUILD.expenses = function(F){
  const arr = state.expenses.filter(e => repInR(e.date, F) && (!F.q || [e.type, e.notes, e.employeeName, e.person].some(x => String(x || '').toLowerCase().includes(F.q.toLowerCase()))));
  const total = repSum(arr, 'amount');
  const map = {};
  arr.forEach(e => { const k = e.type || 'أخرى'; map[k] = (map[k] || 0) + num(e.amount); });
  const entries = Object.entries(map).sort((a, b) => b[1] - a[1]);
  const payrolls = state.payrolls.filter(p => repInR(p.date, F) && p.type === 'راتب');
  const paySum = repSum(payrolls, 'amount');
  const cards = repCards([
    [fmt(total), 'إجمالي المصروفات', 'r', IC.wallet],
    [fmt0(arr.length), 'عدد المصروفات', 'k', IC.list],
    [entries.length ? fmt(entries[0][1]) : fmt(0), entries.length ? 'أكبر بند: ' + esc(entries[0][0]) : 'أكبر بند', 'gold', IC.chart],
    [fmt(total / (arr.length || 1)), 'متوسط المصروف', 'k', IC.percent],
    [fmt(paySum), 'المرتبات المصروفة في الفترة', 'gold', IC.users],
    [fmt(total + paySum), 'إجمالي المصروفات + المرتبات', 'r', IC.cash]
  ]);
  const chart = repBarsHTML(entries.slice(0, 10).map(([k, v]) => ({ label: k.length > 9 ? k.slice(0, 9) + '…' : k, value: v })), 'dark');
  const rows = arr.slice().sort((a, b) => String(b.date || '').localeCompare(String(a.date || ''))).map(e => [esc(arDate(e.date)), esc(e.type || '—'), esc(e.person ? e.person + (e.notes ? ' — ' + e.notes : '') : (e.notes || '—')), fmt(e.amount), esc(e.employeeName || '—')]);
  _repCsv = { name: 'تقرير_المصروفات_' + today() + '.csv', headers: ['التاريخ','النوع','البيان','المبلغ','الموظف'], rows: arr.map(e => [e.date, e.type || '', e.person ? e.person + ' — ' + (e.notes || '') : (e.notes || ''), e.amount, e.employeeName || '']) };
  return { html: cards + chart + repSection('المصروفات حسب النوع') + repTable(['النوع','عدد الحركات','الإجمالي','النسبة'], entries.map(([k, v]) => [esc(k), fmt0(arr.filter(e => (e.type || 'أخرى') === k).length), fmt(v), total ? (v / total * 100).toFixed(1) + '%' : '—']), [1, 2, 3]) + repSection('تفاصيل المصروفات') + repTable(['التاريخ','النوع','البيان','المبلغ','الموظف'], rows, [3]), note: 'المصروفات تُخصم تلقائياً من رصيد الخزنة وتظهر في صافي الربح. المرتبات المصروفة تُعرض بشكل مستقل لأنها مسجلة في شاشة الموظفين.' };
};

/* ----- الخزنة ----- */
REP_BUILD.cashbox = function(F){
  if (flag('noTreasuryBal')) return { html: `<div class="lock-screen"><div class="lock">${IC.lock}</div><b>لا تملك صلاحية مشاهدة رصيد الخزنة</b><div class="mt8">تواصل مع مدير النظام لمنحك صلاحية عرض الخزنة.</div></div>` };
  const all = state.treasury.filter(t => repInR(t.date, F));
  const ins = all.filter(t => t.dir === 'in'), outs = all.filter(t => t.dir === 'out');
  const inSum = repSum(ins, 'amount'), outSum = repSum(outs, 'amount');
  const b = treasuryBalance();
  const openBal = round2(b.total - state.treasury.reduce((s, t) => s + (t.dir === 'in' ? num(t.amount) : -num(t.amount)), 0));
  const openInRange = round2(b.total - (state.treasury.filter(t => (t.date || '') > (F.to || '9999')).reduce((s, t) => s + (t.dir === 'in' ? num(t.amount) : -num(t.amount)), 0) + (inSum - outSum)) );
  const cards = repCards([
    [fmt(openBal), 'رصيد افتتاحي (قبل كل الحركات)', 'k', IC.safe],
    [fmt(inSum), 'إجمالي المقبوضات في الفترة', 'g', IC.download],
    [fmt(outSum), 'إجمالي المدفوعات في الفترة', 'r', IC.upload],
    [fmt(inSum - outSum), 'صافي الحركة في الفترة', (inSum - outSum) >= 0 ? 'g' : 'r', IC.chart],
    [fmt(b.cash), 'الرصيد النقدي الحالي', 'k', IC.cash],
    [fmt(b.vodafone), 'رصيد فودافون كاش الحالي', 'r', IC.phone],
    [fmt(b.total), 'إجمالي رصيد الخزنة الآن', 'g', IC.safe]
  ]);
  const srcMap = {};
  all.forEach(t => { const k = t.source || 'عام'; if (!srcMap[k]) srcMap[k] = { in: 0, out: 0, n: 0 }; srcMap[k][t.dir === 'in' ? 'in' : 'out'] += num(t.amount); srcMap[k].n++; });
  const srcRows = Object.entries(srcMap).sort((a, b) => (b[1].in + b[1].out) - (a[1].in + a[1].out)).map(([k, x]) => [esc(srcLabel(k)), fmt0(x.n), fmt(x.in), fmt(x.out), fmt(x.in - x.out)]);
  const dayMap = {};
  all.forEach(t => { const k = t.date || ''; if (!dayMap[k]) dayMap[k] = { in: 0, out: 0 }; dayMap[k][t.dir === 'in' ? 'in' : 'out'] += num(t.amount); });
  const dayKeys = Object.keys(dayMap).sort().slice(-14);
  const chart = repBarsHTML(dayKeys.map(k => ({ label: k.slice(5), value: dayMap[k].in - dayMap[k].out, disp: fmt0(dayMap[k].in - dayMap[k].out) })), 'green');
  const rows = all.slice().sort((a, b2) => String(b2.ts || b2.date).localeCompare(String(a.ts || a.date))).map(t => [esc(arDate(t.date)), `<span class="badge ${t.dir === 'in' ? 'green' : 'red'}">${t.dir === 'in' ? 'داخل' : 'خارج'}</span>`, esc(t.desc || '—'), esc(srcLabel(t.source)), esc(t.method === 'vodafone' ? 'فودافون كاش' : 'نقدي'), t.dir === 'in' ? fmt(t.amount) : '—', t.dir === 'out' ? fmt(t.amount) : '—', esc(t.by || '—')]);
  _repCsv = { name: 'تقرير_الخزنة_' + today() + '.csv', headers: ['التاريخ','النوع','البيان','المصدر','الوسيلة','داخل','خارج','الموظف'], rows: all.map(t => [t.date, t.dir === 'in' ? 'داخل' : 'خارج', t.desc || '', srcLabel(t.source), t.method === 'vodafone' ? 'فودافون كاش' : 'نقدي', t.dir === 'in' ? t.amount : '', t.dir === 'out' ? t.amount : '', t.by || '']) };
  return { html: cards + chart + repSection('حركة الخزنة حسب المصدر') + repTable(['المصدر','عدد الحركات','داخل','خارج','الصافي'], srcRows, [1, 2, 3, 4]) + repSection('حركات الخزنة تفصيلياً') + repTable(['التاريخ','النوع','البيان','المصدر','الوسيلة','داخل','خارج','الموظف'], rows, [5, 6]), note: 'كل حركة خزنة مرتبطة بمصدرها (فاتورة بيع/شراء — مصروف — دفعة — صيانة — مرتجع — إيداع/سحب — تحويل). الرصيد = الافتتاحي + المقبوضات − المدفوعات.' };
};

/* ----- المرتجعات ----- */
REP_BUILD.returns = function(F){
  const arr = state.returns.filter(r => repInR(r.date, F));
  const saleRets = arr.filter(r => r.kind === 'sale'), purRets = arr.filter(r => r.kind === 'purchase');
  const cashBack = round2(arr.filter(r => num(r.cashRefund) > 0).reduce((s, r) => s + num(r.cashRefund), 0));
  const offset = round2(arr.reduce((s, r) => s + num(r.dueOffset), 0));
  const cards = repCards([
    [fmt0(arr.length), 'عدد المرتجعات', 'k', IC['return']],
    [fmt(repSum(saleRets, 'refund')), 'قيمة مرتجعات المبيعات', 'r', IC.receipt],
    [fmt(repSum(purRets, 'refund')), 'قيمة مرتجعات المشتريات', 'gold', IC.truck],
    [fmt(cashBack), 'المسترد نقداً / فودافون', 'r', IC.cash],
    [fmt(offset), 'المخصوم من حسابات العملاء', 'k', IC.users],
    [fmt0(arr.reduce((s, r) => s + (r.items || []).reduce((x, l) => x + num(l.qty), 0), 0)), 'عدد الأصناف المرتجعة', 'k', IC.box]
  ]);
  const chart = repTimeBars(arr, F, r => r.refund, '');
  const rows = arr.slice().sort((a, b) => String(b.date || '').localeCompare(String(a.date || ''))).map(r => [esc(r.no), esc(arDate(r.date)), esc(r.kind === 'sale' ? 'مرتجع بيع' : 'مرتجع شراء'), esc(r.partyName || '—'), esc((r.items || []).map(l => l.name + ' ×' + fmtQ(l.qty)).join('، ')), fmt(r.refund), esc(r.condition || '—'), esc(r.reason || '—'), esc(r.refundMethod === 'vodafone' ? 'فودافون كاش' : (num(r.cashRefund) > 0 ? 'نقدي' : 'خصم من الحساب')), esc(r.employeeName || '—')]);
  _repCsv = { name: 'تقرير_المرتجعات_' + today() + '.csv', headers: ['رقم المرتجع','التاريخ','النوع','الطرف','الأصناف','القيمة','الحالة','السبب','طريقة الرد','الموظف'], rows: arr.map(r => [r.no, r.date, r.kind === 'sale' ? 'مرتجع بيع' : 'مرتجع شراء', r.partyName || '', (r.items || []).map(l => l.name + ' ×' + l.qty).join('، '), r.refund, r.condition || '', r.reason || '', num(r.cashRefund) > 0 ? (r.refundMethod === 'vodafone' ? 'فودافون كاش' : 'نقدي') : 'خصم من الحساب', r.employeeName || '']) };
  return { html: cards + chart + repTable(['رقم المرتجع','التاريخ','النوع','الطرف','الأصناف','القيمة','الحالة','السبب','طريقة الرد','الموظف'], rows, [5]), note: 'مرتجع المبيعات (الصالح للمخزون) ومرتجع المشتريات يضيفان الكمية للمخزون تلقائياً — قيمة المرتجع تُخصم من أرباح الفترة، ورد النقد من الخزنة حسب المستحق.' };
};

/* ----- الموظفون ----- */
REP_BUILD.employees = function(F){
  const invs = state.invoices.filter(v => v.type === 'sale' && repInR(v.date, F));
  const noProfit = flag('hideProfit') || flag('noInvoiceProfit');
  const att = state.attendance.filter(a => repInR(a.date, F));
  const pay = state.payrolls.filter(p => repInR(p.date, F));
  const rows = state.users.map(u => {
    const my = invs.filter(v => v.employeeId === u.id);
    const myAtt = att.filter(a => a.userId === u.id);
    const late = myAtt.reduce((s, a) => s + num(a.lateMin), 0);
    const hours = myAtt.filter(a => a.outTs).reduce((s, a) => s + (new Date(a.outTs) - new Date(a.inTs)) / 3600000, 0);
    const sal = pay.filter(p => p.userId === u.id && p.type === 'راتب').reduce((s, p) => s + num(p.amount), 0);
    const adv = pay.filter(p => p.userId === u.id && p.type === 'سلفة').reduce((s, p) => s + num(p.amount), 0);
    return [esc(u.name), esc(u.job || '—'), `${fmt0(my.length)} / ${fmt(repSum(my, 'total'))}`, noProfit ? '••••' : fmt(round2(my.reduce((s, v) => s + invoiceProfit(v), 0))), fmt0(myAtt.length), fmt0(late), hours.toFixed(1), fmt(sal), fmt(adv), esc(u.level || '—')];
  });
  const cards = repCards([
    [fmt0(state.users.length), 'عدد الموظفين', 'k', IC.users],
    [fmt(repSum(invs, 'total')), 'إجمالي مبيعات الفريق', 'g', IC.cash],
    [fmt(repSum(pay.filter(p => p.type === 'راتب'), 'amount')), 'المرتبات المصروفة', 'gold', IC.cash],
    [fmt(repSum(pay.filter(p => p.type === 'سلفة'), 'amount')), 'السلف', 'k', IC.wallet],
    [fmt(repSum(pay.filter(p => p.type === 'خصم'), 'amount')), 'الخصومات', 'r', IC.percent],
    [fmt0(att.reduce((s, a) => s + num(a.lateMin), 0)), 'إجمالي دقائق التأخير', 'r', IC.clock]
  ]);
  _repCsv = { name: 'تقرير_الموظفين_' + today() + '.csv', headers: ['الموظف','الوظيفة','عدد الفواتير','إجمالي المبيعات','ربح المبيعات','أيام الحضور','دقائق التأخير','ساعات العمل','المرتبات','السلف','المستوى'], rows: state.users.map(u => { const my = invs.filter(v => v.employeeId === u.id); const myAtt = att.filter(a => a.userId === u.id); return [u.name, u.job || '', my.length, repSum(my, 'total'), round2(my.reduce((s, v) => s + invoiceProfit(v), 0)), myAtt.length, myAtt.reduce((s, a) => s + num(a.lateMin), 0), myAtt.filter(a => a.outTs).reduce((s, a) => s + (new Date(a.outTs) - new Date(a.inTs)) / 3600000, 0).toFixed(1), repSum(pay.filter(p => p.userId === u.id && p.type === 'راتب'), 'amount'), repSum(pay.filter(p => p.userId === u.id && p.type === 'سلفة'), 'amount'), u.level || '']; }) };
  return { html: cards + repTable(['الموظف','الوظيفة','الفواتير / المبيعات','ربح المبيعات','أيام الحضور','دقائق التأخير','ساعات العمل','المرتبات','السلف','المستوى'], rows, [2, 3, 4, 5, 6, 7, 8]), note: 'أداء الموظفين محسوب من الفواتير المسجلة باسم كل موظف + سجلات الحضور والمرتبات خلال الفترة المحددة.' };
};

/* ----- الصيانة ----- */
REP_BUILD.maintenance = function(F){
  const arr = state.maintenance.filter(m => repInR(m.receiveDate, F));
  const rev = round2(arr.reduce((s, m) => s + num(m.servicePrice), 0));
  const cost = round2(arr.reduce((s, m) => s + num(m.repairCost), 0));
  const done = arr.filter(m => m.status === 'تم الإصلاح والانتهاء من الصيانة').length;
  const failed = arr.filter(m => m.status === 'تعذر الإصلاح').length;
  const cards = repCards([
    [fmt0(arr.length), 'عدد عمليات الصيانة', 'k', IC.wrench],
    [fmt(rev), 'إيرادات الصيانة', 'g', IC.cash],
    [fmt(cost), 'تكاليف الصيانة وقطع الغيار', 'r', IC.wallet],
    [fmt(rev - cost), 'أرباح الصيانة', 'g', IC.chart],
    [fmt0(done), 'تم الإصلاح', 'g', IC.check],
    [fmt0(failed), 'تعذر الإصلاح', failed ? 'r' : 'k', IC.alert],
    [fmt0(arr.length - done - failed), 'قيد الإصلاح / استلام', 'gold', IC.clock],
    [fmt(repSum(arr.filter(m => num(m.partCost) > 0), 'partCost')), 'قيمة قطع الغيار', 'k', IC.box]
  ]);
  const chart = repTimeBars(arr, F, m => m.servicePrice, 'green');
  const rows = arr.slice().sort((a, b) => String(b.receiveDate || '').localeCompare(String(a.receiveDate || ''))).map(m => [esc(m.no), esc(arDate(m.receiveDate)), esc(m.customerName), esc(m.deviceType + ' ' + m.model), esc(m.fault), `<span class="badge ${MAINT_STATUS_CLS[m.status] || 'gray'}">${esc(m.status)}</span>`, fmt(m.partCost), fmt(m.repairCost), fmt(m.servicePrice), fmt(m.profit), esc(m.technician || '—')]);
  _repCsv = { name: 'تقرير_الصيانة_' + today() + '.csv', headers: ['رقم','تاريخ الاستلام','العميل','الجهاز','العطل','الحالة','قطعة الغيار','التكلفة','سعر الخدمة','الربح','الفني'], rows: arr.map(m => [m.no, m.receiveDate, m.customerName, m.deviceType + ' ' + m.model, m.fault, m.status, m.partCost || 0, m.repairCost || 0, m.servicePrice || 0, m.profit || 0, m.technician || '']) };
  return { html: cards + chart + repTable(['رقم','تاريخ الاستلام','العميل','الجهاز','العطل','الحالة','قطعة الغيار','التكلفة','سعر الخدمة','الربح','الفني'], rows, [6, 7, 8, 9]), note: 'تقرير الصيانة يشمل كل الأجهزة المستلمة خلال الفترة بحالتها الحالية — الأرباح = سعر الخدمة − تكلفة الصيانة.' };
};

/* ----- دورة حياة الجهاز ----- */
REP_BUILD.lifecycle = function(F){
  const q = (F.q || '').trim().toLowerCase();
  if (!q){
    const mobiles = state.items.filter(i => i.kind !== 'accessory');
    const rows = mobiles.slice().sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || '')).slice(0, 300).map(i => [esc(i.code), esc(i.name), `<span style="direction:ltr">${esc(i.serial || '—')}</span>`, esc(i.condition || '—'), esc(ITEM_STATUS_LABEL[i.status] || i.status), fmt(i.cost), fmt(i.price), esc(arDate(i.purchaseDate || i.createdAt)), esc(i.supplierName || '—')]);
    _repCsv = { name: 'دورة_حياة_الأجهزة_' + today() + '.csv', headers: ['الكود','الجهاز','السيريال','الحالة','الحالة بالمخزون','التكلفة','البيع','تاريخ الإدخال','المورد'], rows: mobiles.map(i => [i.code, i.name, i.serial || '', i.condition || '', ITEM_STATUS_LABEL[i.status] || i.status, i.cost, i.price, i.purchaseDate || '', i.supplierName || '']) };
    return { html: `<div class="card-warn">${IC.search} اكتب رقم السيريال أو الكود أو اسم الجهاز في خانة البحث لعرض مسار الجهاز الكامل (دخول المخزون ← البيع ← المرتجعات ← الصيانة) — الأجهزة المسجلة: ${fmt0(mobiles.length)}</div>` + repTable(['الكود','الجهاز','السيريال','الحالة','المخزون','التكلفة','سعر البيع','تاريخ الإدخال','المورد'], rows, [5, 6]), note: 'اضغط بحث لعرض الخط الزمني الكامل لأي جهاز.' };
  }
  const hits = state.items.filter(i => [i.serial, i.code, i.name].some(x => String(x || '').toLowerCase().includes(q)));
  if (!hits.length) return { html: `<div class="empty-state"><div class="es-ic">${IC.scan}</div><b>لا يوجد جهاز مطابق لـ «${esc(F.q)}»</b><div class="mt8">جرّب السيريال كاملاً أو جزءاً منه أو كود الصنف.</div></div>`, note: '' };
  let html = '', csv = [];
  hits.slice(0, 6).forEach(item => {
    const ev = itemTimeline(item);
    html += `<div class="panel tight" style="margin-bottom:12px"><h3 class="sec">${IC.phone} ${esc(item.name)} — <span style="direction:ltr">${esc(item.serial || item.code)}</span> <span class="badge ${item.status === 'in_stock' ? 'green' : item.status === 'sold' ? 'gold' : 'red'}">${esc(ITEM_STATUS_LABEL[item.status] || item.status)}</span></h3>
      <div class="cards" style="grid-template-columns:repeat(4,1fr)">
        <div class="stat k"><div class="s-ic">${IC.cash}</div><div><div class="s-val">${fmt(item.cost)}</div><div class="s-lbl">سعر الشراء</div></div></div>
        <div class="stat g"><div class="s-ic">${IC.cash}</div><div><div class="s-val">${fmt(item.price)}</div><div class="s-lbl">سعر البيع</div></div></div>
        <div class="stat"><div class="s-ic">${IC.box}</div><div><div class="s-val">${fmtQ(item.qty)}</div><div class="s-lbl">الكمية الحالية</div></div></div>
        <div class="stat gold"><div class="s-ic">${IC.users}</div><div><div class="s-val" style="font-size:14px">${esc(item.supplierName || '—')}</div><div class="s-lbl">المورد — ${esc(item.condition || '')} ${esc(item.memory || '')} ${esc(item.color || '')}</div></div></div>
      </div>
      ${repTable(['التاريخ','الحركة','المرجع','الطرف','داخل','خارج','السعر','بواسطة'], ev.map(e => [esc(arDate(e.date)), `<span class="badge ${e.type === 'بيع' ? 'gold' : e.type === 'شراء' ? 'blue' : String(e.type).indexOf('مرتجع') === 0 ? 'red' : e.type === 'صيانة' ? 'dark' : 'green'}">${esc(e.type)}</span>`, esc(e.ref || ''), esc(e.party || '—'), e.in ? fmtQ(e.in) : '—', e.out ? fmtQ(e.out) : '—', e.price !== undefined ? fmt(e.price) : '—', esc(e.by || '—')]), [4, 5, 6])}</div>`;
    ev.forEach(e => csv.push([item.serial || item.code, item.name, e.date, e.type, e.ref || '', e.party || '', e.in || 0, e.out || 0, e.price || '', e.by || '']));
  });
  _repCsv = { name: 'تتبع_السيريال_' + today() + '.csv', headers: ['السيريال','الجهاز','التاريخ','الحركة','المرجع','الطرف','داخل','خارج','السعر','بواسطة'], rows: csv };
  return { html, note: 'المسار يشمل: الإدخال للمخزون — فواتير البيع والشراء — المرتجعات — عمليات الصيانة المرتبطة بنفس السيريال.' };
};

/* ----- التقرير اليومي الشامل ----- */
REP_BUILD.daily = function(F){
  const day = F.day || today();
  const F2 = { from: day, to: day };
  const sales = state.invoices.filter(v => v.type === 'sale' && v.date === day);
  const purs = state.invoices.filter(v => v.type === 'purchase' && v.date === day);
  const exps = state.expenses.filter(e => e.date === day);
  const rets = state.returns.filter(r => r.date === day);
  const mains = state.maintenance.filter(m => m.receiveDate === day);
  const tre = state.treasury.filter(t => t.date === day);
  const pays = state.payments.filter(p => p.date === day);
  const profit = round2(sales.reduce((s, v) => s + invoiceProfit(v), 0) - rets.reduce((s, r) => s + returnProfit(r), 0) - repSum(exps, 'amount'));
  const tIn = repSum(tre.filter(t => t.dir === 'in'), 'amount'), tOut = repSum(tre.filter(t => t.dir === 'out'), 'amount');
  const b = treasuryBalance();
  const cards = repCards([
    [fmt(repSum(sales, 'total')), 'مبيعات اليوم', 'g', IC.cash],
    [fmt(repSum(purs, 'total')), 'مشتريات اليوم', 'gold', IC.truck],
    [fmt(repSum(exps, 'amount')), 'مصروفات اليوم', 'r', IC.wallet],
    [fmt(profit), 'صافي ربح اليوم', profit >= 0 ? 'g' : 'r', IC.chart],
    [fmt(repSum(rets, 'refund')), 'مرتجعات اليوم', 'r', IC['return']],
    [fmt(tIn), 'مقبوضات الخزنة اليوم', 'g', IC.download],
    [fmt(tOut), 'مدفوعات الخزنة اليوم', 'r', IC.upload],
    [fmt(b.total), 'رصيد الخزنة الآن', 'k', IC.safe],
    [fmt0(mains.length), 'أجهزة صيانة مستلمة اليوم', 'k', IC.wrench],
    [fmt0(pays.length), 'عدد الدفعات اليوم', 'k', IC.receipt]
  ]);
  const sec = (t, h, rows, num) => repSection(t) + repTable(h, rows, num, 'لا يوجد في هذا اليوم');
  let html = cards;
  html += sec('فواتير البيع', ['رقم','العميل','الأصناف','الإجمالي','المدفوع','المتبقي','الدفع','الموظف'], sales.map(v => [esc(v.no), esc(v.partyName || '—'), fmt0(invoiceQty(v)), fmt(v.total), fmt(v.paid), fmt(v.due), esc(v.paymentLabel || PAY_LABEL[v.payment] || ''), esc(v.employeeName || '')]), [2, 3, 4, 5]);
  html += sec('فواتير الشراء', ['رقم','المورد','الأصناف','الإجمالي','المدفوع','المتبقي','الموظف'], purs.map(v => [esc(v.no), esc(v.partyName || '—'), fmt0(invoiceQty(v)), fmt(v.total), fmt(v.paid), fmt(v.due), esc(v.employeeName || '')]), [2, 3, 4, 5]);
  html += sec('المصروفات', ['النوع','البيان','المبلغ','الموظف'], exps.map(e => [esc(e.type || ''), esc(e.person ? e.person + ' — ' + (e.notes || '') : (e.notes || '')), fmt(e.amount), esc(e.employeeName || '')]), [2]);
  html += sec('المرتجعات', ['رقم','النوع','الطرف','القيمة','السبب'], rets.map(r => [esc(r.no), r.kind === 'sale' ? 'بيع' : 'شراء', esc(r.partyName || ''), fmt(r.refund), esc(r.reason || '')]), [3]);
  html += sec('حركات الخزنة', ['البيان','المصدر','الوسيلة','داخل','خارج','الموظف'], tre.map(t => [esc(t.desc || ''), esc(srcLabel(t.source)), t.method === 'vodafone' ? 'فودافون كاش' : 'نقدي', t.dir === 'in' ? fmt(t.amount) : '—', t.dir === 'out' ? fmt(t.amount) : '—', esc(t.by || '')]), [3, 4]);
  html += sec('الصيانة', ['رقم','العميل','الجهاز','العطل','الحالة','سعر الخدمة'], mains.map(m => [esc(m.no), esc(m.customerName), esc(m.deviceType + ' ' + m.model), esc(m.fault), esc(m.status), fmt(m.servicePrice)]), [5]);
  const closing = state.closes.find(c => c.date === day);
  if (closing) html += `<div class="rep-note">تم إقفال يومية هذا اليوم بواسطة ${esc(closing.by || '—')} — رصيد البرنامج: ${fmt(closing.bookTotal)} — النقدي الفعلي: ${fmt(closing.cashActual)} — فودافون الفعلي: ${fmt(closing.vodActual)} — فرق الجرد: ${fmt(closing.diff)}</div>`;
  _repCsv = { name: 'التقرير_اليومي_' + day + '.csv', headers: ['القسم','البيان','القيمة'], rows: [['مبيعات اليوم', '', repSum(sales, 'total')], ['مشتريات اليوم', '', repSum(purs, 'total')], ['مصروفات اليوم', '', repSum(exps, 'amount')], ['صافي ربح اليوم', '', profit], ['مرتجعات اليوم', '', repSum(rets, 'refund')], ['مقبوضات الخزنة', '', tIn], ['مدفوعات الخزنة', '', tOut], ['رصيد الخزنة الآن', '', b.total]] };
  return { html, note: `تقرير شامل لكل حركات يوم ${arDate(day)} (${weekdayAr(day)}) — كل الأرقام محسوبة من قاعدة البيانات لحظياً.`, noCsvBtn: false };
};

/* ----- المقارنات وأفضل 10 ----- */
REP_BUILD.compare = function(F){
  const from = F.from || monthStart(), to = F.to || today();
  const span = Math.max(1, daysBetween(from, to) + 1);
  const prevTo = dateAddDays(from, -1), prevFrom = dateAddDays(prevTo, -(span - 1));
  function stats(f, t){
    const Fx = { from: f, to: t };
    const s = state.invoices.filter(v => v.type === 'sale' && repInR(v.date, Fx));
    const p = state.invoices.filter(v => v.type === 'purchase' && repInR(v.date, Fx));
    const e = state.expenses.filter(x => repInR(x.date, Fx));
    const r = state.returns.filter(x => repInR(x.date, Fx));
    const profit = round2(s.reduce((a, v) => a + invoiceProfit(v), 0) - r.reduce((a, x) => a + returnProfit(x), 0) - repSum(e, 'amount'));
    return { sales: repSum(s, 'total'), purchases: repSum(p, 'total'), expenses: repSum(e, 'amount'), returns: repSum(r, 'refund'), profit, nInv: s.length };
  }
  const cur = stats(from, to), prev = stats(prevFrom, prevTo);
  const pct = (a, b) => b ? ((a - b) / Math.abs(b) * 100).toFixed(1) + '%' : '—';
  const cmp = [
    ['المبيعات', cur.sales, prev.sales, pct(cur.sales, prev.sales)],
    ['المشتريات', cur.purchases, prev.purchases, pct(cur.purchases, prev.purchases)],
    ['المصروفات', cur.expenses, prev.expenses, pct(cur.expenses, prev.expenses)],
    ['المرتجعات', cur.returns, prev.returns, pct(cur.returns, prev.returns)],
    ['صافي الربح', cur.profit, prev.profit, pct(cur.profit, prev.profit)],
    ['عدد فواتير البيع', cur.nInv, prev.nInv, pct(cur.nInv, prev.nInv)]
  ];
  const cards = repCards([
    [fmt(cur.sales), 'مبيعات الفترة الحالية', 'g', IC.cash],
    [fmt(prev.sales), 'مبيعات الفترة السابقة', 'k', IC.cash],
    [pct(cur.sales, prev.sales), 'نسبة التغير في المبيعات', cur.sales >= prev.sales ? 'g' : 'r', IC.chart],
    [fmt(cur.profit), 'ربح الفترة الحالية', 'g', IC.star],
    [fmt(prev.profit), 'ربح الفترة السابقة', 'k', IC.star],
    [pct(cur.profit, prev.profit), 'نسبة التغير في الربح', cur.profit >= prev.profit ? 'g' : 'r', IC.chart]
  ]);
  const Fx = { from, to };
  const sales = state.invoices.filter(v => v.type === 'sale' && repInR(v.date, Fx));
  const topItems = {}, topCust = {}, topEmp = {}, topSup = {};
  sales.forEach(v => { (v.items || []).forEach(l => { const k = l.name; if (!topItems[k]) topItems[k] = { q: 0, v: 0 }; topItems[k].q += num(l.qty); topItems[k].v += num(l.total); }); const c = v.partyName || 'عميل نقدي'; if (!topCust[c]) topCust[c] = { n: 0, v: 0 }; topCust[c].n++; topCust[c].v += num(v.total); const e = v.employeeName || '—'; if (!topEmp[e]) topEmp[e] = { n: 0, v: 0 }; topEmp[e].n++; topEmp[e].v += num(v.total); });
  state.invoices.filter(v => v.type === 'purchase' && repInR(v.date, Fx)).forEach(v => { const s = v.partyName || '—'; if (!topSup[s]) topSup[s] = { n: 0, v: 0 }; topSup[s].n++; topSup[s].v += num(v.total); });
  const top = (obj, k1, k2) => Object.entries(obj).sort((a, b) => b[1].v - a[1].v).slice(0, 10).map(([k, x], i) => [`${i + 1} — ${esc(k)}`, k1 === 'q' ? fmtQ(x.q) : fmt0(x.n), fmt(x.v)]);
  const html = cards + repSection(`مقارنة الفترة (${arDate(from)} → ${arDate(to)}) بالفترة السابقة (${arDate(prevFrom)} → ${arDate(prevTo)})`) +
    repTable(['البند','الفترة الحالية','الفترة السابقة','نسبة التغير'], cmp.map(r => [r[0], fmt(r[1]), fmt(r[2]), r[3]]), [1, 2, 3]) +
    repSection('أفضل 10 أصناف مبيعاً (كمية)') + repTable(['الصنف','الكمية','إجمالي البيع'], top(topItems, 'q'), [1, 2]) +
    repSection('أفضل 10 عملاء (قيمة مشتريات)') + repTable(['العميل','عدد الفواتير','إجمالي المبيعات'], top(topCust), [1, 2]) +
    repSection('أفضل 10 موظفين (مبيعات)') + repTable(['الموظف','عدد الفواتير','إجمالي المبيعات'], top(topEmp), [1, 2]) +
    repSection('أفضل 10 موردين (مشتريات)') + repTable(['المورد','عدد الفواتير','إجمالي المشتريات'], top(topSup), [1, 2]) +
    repBarsHTML(Object.entries(topEmp).sort((a, b) => b[1].v - a[1].v).slice(0, 8).map(([k, x]) => ({ label: k.length > 8 ? k.slice(0, 8) + '…' : k, value: x.v, disp: fmt0(x.v) })), 'green');
  _repCsv = { name: 'المقارنات_' + today() + '.csv', headers: ['البند','الفترة الحالية','الفترة السابقة','نسبة التغير'], rows: cmp };
  return { html, note: `الفترة الحالية ${span} يوم — الفترة السابقة نفس الطول قبلها مباشرة.` };
};

/* ----- التقرير المحاسبي ----- */
REP_BUILD.accounting = function(F){
  if (flag('noTreasuryBal')) return { html: `<div class="lock-screen"><div class="lock">${IC.lock}</div><b>لا تملك صلاحية مشاهدة التقرير المحاسبي</b><div class="mt8">يتضمن رصيد الخزنة — تواصل مع مدير النظام.</div></div>` };
  const b = treasuryBalance();
  const inStock = state.items.filter(i => i.status === 'in_stock' && num(i.qty) > 0);
  const stockCost = round2(inStock.reduce((s, i) => s + num(i.cost) * num(i.qty), 0));
  const custDebt = round2(state.customers.reduce((s, c) => { const x = customerBalance(c.id); return s + (x > 0 ? x : 0); }, 0));
  const custCredit = round2(state.customers.reduce((s, c) => { const x = customerBalance(c.id); return s + (x < 0 ? -x : 0); }, 0));
  const supDue = round2(state.suppliers.reduce((s, c) => { const x = supplierBalance(c.id); return s + (x < 0 ? -x : 0); }, 0));
  const supAdvance = round2(state.suppliers.reduce((s, c) => { const x = supplierBalance(c.id); return s + (x > 0 ? x : 0); }, 0));
  const assets = round2(b.total + stockCost + custDebt + supAdvance);
  const liab = round2(supDue + custCredit);
  const equity = round2(assets - liab);
  const invs = state.invoices.filter(v => v.type === 'sale' && repInR(v.date, F));
  const rets = state.returns.filter(r => r.kind === 'sale' && repInR(r.date, F));
  const purIn = state.invoices.filter(v => v.type === 'purchase' && repInR(v.date, F));
  const exps = state.expenses.filter(e => repInR(e.date, F));
  const payrolls = state.payrolls.filter(p => repInR(p.date, F) && p.type === 'راتب');
  const grossSales = repSum(invs, 'total'), retSale = repSum(rets, 'refund');
  const netSales = round2(grossSales - retSale);
  const cogs = round2(invs.reduce((s, v) => s + (v.items || []).reduce((x, l) => x + num(l.cost) * num(l.qty), 0), 0) - rets.reduce((s, r) => s + (r.items || []).reduce((x, l) => x + num(l.cost) * num(l.qty), 0), 0));
  const grossProfit = round2(netSales - cogs);
  const expSum = repSum(exps, 'amount'), paySum = repSum(payrolls, 'amount');
  const netProfit = round2(grossProfit - expSum - paySum);
  // trial balance
  const trIn = state.treasury.reduce((s, t) => s + (t.dir === 'in' ? num(t.amount) : 0), 0);
  const trOut = state.treasury.reduce((s, t) => s + (t.dir === 'out' ? num(t.amount) : 0), 0);
  const allCogs = round2(state.invoices.filter(v => v.type === 'sale').reduce((s, v) => s + (v.items || []).reduce((x, l) => x + num(l.cost) * num(l.qty), 0), 0) - state.returns.filter(r => r.kind === 'sale').reduce((s, r) => s + (r.items || []).reduce((x, l) => x + num(l.cost) * num(l.qty), 0), 0));
  const tbDebit = [['الخزنة (نقدية + فودافون كاش)', b.total], ['المخزون (بالتكلفة)', stockCost], ['مديونيات العملاء', custDebt], ['دفعات مقدمة للموردين', supAdvance], ['تكلفة المبيعات (كل الفترات)', allCogs], ['المصروفات (كل الفترات)', round2(repSum(state.expenses, 'amount') + repSum(state.payrolls.filter(p => p.type === 'راتب'), 'amount'))]].filter(x => Math.abs(x[1]) > 0.005);
  const tbCredit = [['مستحقات الموردين', supDue], ['أرصدة لصالح العملاء', custCredit], ['إيرادات المبيعات (كل الفترات)', round2(repSum(state.invoices.filter(v => v.type === 'sale'), 'total'))]].filter(x => Math.abs(x[1]) > 0.005);
  const dSum = round2(tbDebit.reduce((s, x) => s + x[1], 0)), cSum = round2(tbCredit.reduce((s, x) => s + x[1], 0));
  const capitalPlug = round2(dSum - cSum);
  const cards = repCards([
    [fmt(b.total), 'النقدية والوسائل (الخزنة)', 'g', IC.safe],
    [fmt(stockCost), 'قيمة المخزون بالتكلفة', 'gold', IC.box],
    [fmt(custDebt), 'مديونيات العملاء', 'r', IC.users],
    [fmt(assets), 'إجمالي الأصول', 'k', IC.db],
    [fmt(liab), 'إجمالي الخصوم', 'r', IC.upload],
    [fmt(equity), 'صافي حقوق الملكية (رأس المال + الأرباح)', 'g', IC.star],
    [fmt(netSales), 'صافي مبيعات الفترة', 'k', IC.receipt],
    [fmt(grossProfit), 'مجمل ربح الفترة', 'g', IC.chart],
    [fmt(netProfit), 'صافي ربح الفترة', netProfit >= 0 ? 'g' : 'r', IC.star]
  ]);
  const cfRows = (() => { const m = {}; state.treasury.filter(t => repInR(t.date, F)).forEach(t => { const k = t.source || 'عام'; if (!m[k]) m[k] = { in: 0, out: 0 }; m[k][t.dir === 'in' ? 'in' : 'out'] += num(t.amount); }); return Object.entries(m).sort((a, b2) => (b2[1].in + b2[1].out) - (a[1].in + a[1].out)).map(([k, x]) => [esc(srcLabel(k)), fmt(x.in), fmt(x.out), fmt(x.in - x.out)]); })();
  const cfIn = repSum(state.treasury.filter(t => t.dir === 'in' && repInR(t.date, F)), 'amount'), cfOut = repSum(state.treasury.filter(t => t.dir === 'out' && repInR(t.date, F)), 'amount');
  const html = cards +
    repSection('قائمة المركز المالي (الأصول والخصوم وحقوق الملكية)') +
    repTable(['البند','المبلغ'], [['الأصول:', ''], ['الخزنة (نقدية + فودافون كاش)', fmt(b.total)], ['المخزون بالتكلفة', fmt(stockCost)], ['مديونيات العملاء (عليه)', fmt(custDebt)], ['دفعات مقدمة للموردين (عليه)', fmt(supAdvance)], ['<b>إجمالي الأصول</b>', '<b>' + fmt(assets) + '</b>'], ['الخصوم:', ''], ['مستحقات الموردين (ليه)', fmt(supDue)], ['أرصدة لصالح العملاء (ليه)', fmt(custCredit)], ['<b>إجمالي الخصوم</b>', '<b>' + fmt(liab) + '</b>'], ['<b>صافي حقوق الملكية = الأصول − الخصوم</b>', '<b>' + fmt(equity) + '</b>']], [1]) +
    repSection('قائمة الدخل لفترة التقرير') +
    repTable(['البند','المبلغ'], [['إيرادات المبيعات', fmt(grossSales)], ['(−) مرتجعات المبيعات', fmt(retSale)], ['<b>صافي الإيرادات</b>', '<b>' + fmt(netSales) + '</b>'], ['(−) تكلفة المبيعات', fmt(cogs)], ['<b>مجمل الربح</b>', '<b>' + fmt(grossProfit) + '</b>'], ['(−) المصروفات', fmt(expSum)], ['(−) المرتبات المصروفة', fmt(paySum)], ['<b>صافي ربح الفترة</b>', '<b>' + fmt(netProfit) + '</b>']], [1]) +
    repSection('التدفق النقدي (الخزنة) خلال الفترة') +
    repTable(['المصدر','داخل','خارج','الصافي'], cfRows.concat([['<b>الإجمالي</b>', '<b>' + fmt(cfIn) + '</b>', '<b>' + fmt(cfOut) + '</b>', '<b>' + fmt(cfIn - cfOut) + '</b>']]), [1, 2, 3]) +
    repSection('ميزان المراجعة (أرصدة تراكمية حتى تاريخ التقرير)') +
    repTable(['الحساب','مدين','دائن'], tbDebit.map(x => [esc(x[0]), fmt(x[1]), '']).concat(tbCredit.map(x => [esc(x[0]), '', fmt(x[1])])).concat([['رصيد حقوق الملكية (رأس المال والأرباح المحتجزة)', '', fmt(capitalPlug)], ['<b>الإجمالي</b>', '<b>' + fmt(Math.max(dSum, cSum + capitalPlug)) + '</b>', '<b>' + fmt(cSum + capitalPlug) + '</b>']]), [1, 2]) +
    `<div class="rep-note">ملاحظات: — رأس المال = الأصول − الخصوم (حقوق الملكية الفعلية من البيانات). — تكلفة المبيعات في قائمة الدخل خاصة بالفترة المحددة. — ميزان المراجعة تراكمي (كل الفترات) ويوازن بإضافة رصيد حقوق الملكية كرصيد دائن. — السلف للموظفين لا تُعد مصروفاً.</div>`;
  _repCsv = { name: 'التقرير_المحاسبي_' + today() + '.csv', headers: ['البند','المبلغ'], rows: [['الخزنة', b.total], ['المخزون بالتكلفة', stockCost], ['مديونيات العملاء', custDebt], ['مستحقات الموردين', supDue], ['إجمالي الأصول', assets], ['إجمالي الخصوم', liab], ['صافي حقوق الملكية', equity], ['صافي المبيعات', netSales], ['تكلفة المبيعات', cogs], ['مجمل الربح', grossProfit], ['المصروفات', expSum], ['المرتبات', paySum], ['صافي ربح الفترة', netProfit]] };
  return { html, note: 'التقرير المحاسبي يُحسب لحظياً من قاعدة البيانات: المركز المالي تراكمي — قائمة الدخل والتدفقات للفترة المحددة — ميزان المراجعة تراكمي.' };
};

/* ----- تقرير الإكسسوارات ----- */
REP_BUILD.accessories = function(F){
  const noCost = flag('hideCost'), noProfit = flag('hideProfit') || noCost;
  const q = (F.q || '').trim().toLowerCase();
  let all = state.items.filter(i => i.kind === 'accessory');
  if (q) all = all.filter(i => [i.name, i.code, i.category, i.supplierName].some(x => String(x || '').toLowerCase().includes(q)));
  const stock = all.filter(i => i.status === 'in_stock' && num(i.qty) > 0);
  const soldIn = state.invoices.filter(v => v.type === 'sale' && repInR(v.date, F));
  const soldMap = {};
  soldIn.forEach(v => (v.items || []).forEach(l => { if (l.kind !== 'accessory') return; if (!soldMap[l.itemId]) soldMap[l.itemId] = { q: 0, v: 0, c: 0 }; soldMap[l.itemId].q += num(l.qty); soldMap[l.itemId].v += num(l.total); soldMap[l.itemId].c += num(l.cost) * num(l.qty); }));
  const soldQ = Object.values(soldMap).reduce((s, x) => s + x.q, 0), soldV = Object.values(soldMap).reduce((s, x) => s + x.v, 0), soldC = Object.values(soldMap).reduce((s, x) => s + x.c, 0);
  const cards = repCards([
    [fmt0(all.length), 'عدد أصناف الإكسسوارات', 'k', IC.box],
    [fmt0(stock.reduce((s, i) => s + num(i.qty), 0)), 'الوحدات المتاحة', 'k', IC.warehouse],
    [noCost ? '••••' : fmt(round2(stock.reduce((s, i) => s + num(i.cost) * num(i.qty), 0))), 'قيمة المخزون (تكلفة)', 'gold', IC.cash],
    [fmt(round2(stock.reduce((s, i) => s + num(i.price) * num(i.qty), 0))), 'قيمة المخزون (بيع)', 'g', IC.cash],
    [fmt0(soldQ), 'الكمية المباعة في الفترة', 'k', IC.receipt],
    [fmt(soldV), 'مبيعات الإكسسوارات في الفترة', 'g', IC.receipt],
    [noProfit ? '••••' : fmt(round2(soldV - soldC)), 'ربح الإكسسوارات في الفترة', 'g', IC.chart],
    [fmt0(all.filter(i => i.status === 'in_stock' && num(i.qty) <= (+S().stock.lowLimit || 3)).length), 'أصناف منخفضة المخزون', 'r', IC.alert]
  ]);
  const catMap = {};
  all.forEach(i => { const k = i.category || 'بدون قسم'; if (!catMap[k]) catMap[k] = { n: 0, q: 0, v: 0 }; catMap[k].n++; catMap[k].q += num(i.status === 'in_stock' ? i.qty : 0); catMap[k].v += num(i.price) * num(i.status === 'in_stock' ? i.qty : 0); });
  const headers = ['الكود','الصنف','القسم','الكمية','التكلفة','سعر البيع','الربح المتوقع','المباع في الفترة','قيمة المباع','المورد','الحالة'];
  const rows = all.slice().sort((a, b) => (b.status === 'in_stock' ? 1 : 0) - (a.status === 'in_stock' ? 1 : 0)).map(i => { const s = soldMap[i.id] || { q: 0, v: 0, c: 0 }; return [esc(i.code), esc(i.name), esc(i.category || '—'), fmtQ(i.qty), noCost ? '••••' : fmt(i.cost), fmt(i.price), noProfit ? '••••' : fmt(num(i.price) - num(i.cost)), fmtQ(s.q), fmt(s.v), esc(i.supplierName || '—'), `<span class="badge ${i.status === 'in_stock' ? 'green' : 'gray'}">${esc(ITEM_STATUS_LABEL[i.status] || i.status)}</span>`]; });
  _repCsv = { name: 'تقرير_الإكسسوارات_' + today() + '.csv', headers, rows: all.map(i => { const s = soldMap[i.id] || { q: 0, v: 0 }; return [i.code, i.name, i.category || '', i.qty, i.cost, i.price, round2(num(i.price) - num(i.cost)), s.q, s.v, i.supplierName || '', ITEM_STATUS_LABEL[i.status] || i.status]; }) };
  return { html: cards + repSection('جرد الإكسسوارات الحالي') + repTable(headers, rows, [3, 4, 5, 6, 7, 8]) + repSection('الإكسسوارات حسب القسم') + repTable(['القسم','عدد الأصناف','الوحدات المتاحة','قيمة البيع'], Object.entries(catMap).sort((a, b) => b[1].v - a[1].v).map(([k, x]) => [esc(k), fmt0(x.n), fmtQ(x.q), fmt(x.v)]), [1, 2, 3]), note: 'جرد الإكسسوارات: الأصناف — الكميات — الأسعار — الأرباح — حركة البيع خلال الفترة. هذه هي شاشة جدول الإكسسوارات الكامل (بديل الجدول في شاشة الإدخال).' };
};

/* ----- تقرير الرسائل ----- */
REP_BUILD.msgs = function(F){
  const arr = state.messages.filter(m => repInR(m.date, F) && (!F.q || [m.toName, m.phone, m.text, m.opLabel].some(x => String(x || '').toLowerCase().includes(F.q.toLowerCase()))));
  const sent = arr.filter(m => m.status === 'sent').length, failed = arr.filter(m => m.status === 'failed').length, pend = arr.filter(m => m.status === 'pending').length;
  const cards = repCards([
    [fmt0(arr.length), 'إجمالي الرسائل', 'k', IC.send],
    [fmt0(sent), 'تم إرسالها بنجاح', 'g', IC.check],
    [fmt0(failed), 'فشل إرسالها', 'r', IC.alert],
    [fmt0(pend), 'قيد الانتظار', 'gold', IC.clock],
    [fmt0(arr.filter(m => m.channel === 'wa').length), 'رسائل واتساب', 'g', IC.whatsapp],
    [fmt0(arr.filter(m => m.channel === 'sms').length), 'رسائل SMS', 'k', IC.sms],
    [fmt0(arr.filter(m => m.auto).length), 'رسائل تلقائية', 'gold', IC.gear],
    [fmt0(arr.filter(m => !m.auto).length), 'رسائل يدوية', 'k', IC.edit]
  ]);
  const opMap = {};
  arr.forEach(m => { const k = m.opLabel || OP_LABELS[m.op] || m.op || '—'; if (!opMap[k]) opMap[k] = { n: 0, s: 0, f: 0, p: 0 }; opMap[k].n++; if (m.status === 'sent') opMap[k].s++; else if (m.status === 'failed') opMap[k].f++; else opMap[k].p++; });
  const rows = arr.slice().reverse().slice(0, 300).map(m => [esc(arDate(m.ts, true)), esc(m.toName || '—'), `<span style="direction:ltr">${esc(m.phone || '—')}</span>`, esc(m.opLabel || OP_LABELS[m.op] || '—'), m.channel === 'sms' ? 'SMS' : 'واتساب', `<span class="badge ${m.status === 'sent' ? 'green' : m.status === 'failed' ? 'red' : 'gold'}">${esc(msgStatusLabel(m.status))}</span>`, m.auto ? 'تلقائي' : 'يدوي', esc(String(m.text || '').slice(0, 80))]);
  _repCsv = { name: 'تقرير_الرسائل_' + today() + '.csv', headers: ['التاريخ','المستلم','الهاتف','نوع العملية','القناة','الحالة','النوع','النص'], rows: arr.map(m => [m.date, m.toName || '', m.phone || '', m.opLabel || '', m.channel === 'sms' ? 'SMS' : 'واتساب', msgStatusLabel(m.status), m.auto ? 'تلقائي' : 'يدوي', m.text || '']) };
  const chart = repTimeBars(arr, F, () => 1, 'dark');
  return { html: cards + chart + repSection('الرسائل حسب نوع العملية') + repTable(['نوع العملية','الإجمالي','تم الإرسال','فشل','قيد الانتظار'], Object.entries(opMap).sort((a, b) => b[1].n - a[1].n).map(([k, x]) => [esc(k), fmt0(x.n), fmt0(x.s), fmt0(x.f), fmt0(x.p)]), [1, 2, 3, 4]) + repSection('سجل الرسائل (آخر 300)') + repTable(['التاريخ والوقت','المستلم','الهاتف','نوع العملية','القناة','حالة الإرسال','النوع','النص'], rows), note: 'حالات الإرسال حقيقية من مزود الخدمة: «تم الإرسال» = استجابة ناجحة من الـ API.' };
};

/* ================= شاشة التقارير ================= */
VIEWS.reports = function(root){
  const F = ui.filters.reports = Object.assign({ id:'sales', from: monthStart(), to: today(), day: today(), q:'', grp:'invoices' }, ui.filters.reports || {});
  if (ui.params && ui.params.report){ const map = { accessoriesTable: 'accessories' }; F.id = map[ui.params.report] || ui.params.report; ui.params = {}; }
  if (!REPORT_DEFS.some(r => r.id === F.id)) F.id = 'sales';
  root.innerHTML = pageHead('reports') + `<div class="rep-layout">
      <div class="rep-side" id="repSide"></div>
      <div id="repMain"></div>
    </div>`;
  const $r = root, main = $r.querySelector('#repMain'), side = $r.querySelector('#repSide');
  setFab(null);
  function renderSide(){
    side.innerHTML = `<div style="font-weight:900;font-size:13px;padding:6px 8px;color:#7c5d0d">${IC.chart} قائمة التقارير — ${REPORT_DEFS.length} تقرير</div>` +
      REPORT_DEFS.map(r => `<button class="rep-item ${r.id === F.id ? 'active' : ''}" data-rep="${r.id}" type="button">${IC[r.ic] || IC.chart}<span>${r.t}</span></button>`).join('') +
      `<div class="rep-note" style="margin:8px 6px">جميع التقارير تُحسب من قاعدة البيانات لحظياً — بدون أي بيانات تجريبية.</div>`;
    side.querySelectorAll('[data-rep]').forEach(b => b.addEventListener('click', () => { F.id = b.dataset.rep; F.q = ''; F.grp = 'invoices'; renderSide(); renderMain(); }));
  }
  function quickBtn(label, f, t){ return `<button class="gbtn ghost sm" data-quick="${label}" data-f="${f || ''}" data-t="${t || ''}" type="button">${label}</button>`; }
  function renderMain(){
    const def = REPORT_DEFS.find(r => r.id === F.id) || REPORT_DEFS[0];
    let res;
    try{ res = REP_BUILD[F.id](F || {}); }catch(e){ console.error(e); res = { html: `<div class="empty-state">تعذر بناء التقرير: ${esc(e.message || e)}</div>` }; }
    _repPrint = res.html || '';
    const periodCtl = def.single
      ? `<div class="fld" style="margin:0"><label>اليوم</label><input type="date" id="repDay" value="${esc(F.day || today())}"></div>`
      : (def.noPeriod ? '' : `<div class="fld" style="margin:0"><label>من</label><input type="date" id="repFrom" value="${esc(F.from || '')}"></div><div class="fld" style="margin:0"><label>إلى</label><input type="date" id="repTo" value="${esc(F.to || '')}"></div>
        <div class="row-flex" style="margin:0">${quickBtn('اليوم', today(), today())}${quickBtn('أمس', dateAddDays(today(), -1), dateAddDays(today(), -1))}${quickBtn('آخر 7 أيام', dateAddDays(today(), -6), today())}${quickBtn('هذا الشهر', monthStart(), today())}${quickBtn('الشهر السابق', (() => { const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() - 1); return ymd(d); })(), (() => { const d = new Date(); d.setDate(0); return ymd(d); })())}${quickBtn('هذه السنة', yearStart(), today())}${quickBtn('كل الفترات', '', '')}</div>`);
    main.innerHTML = `<div class="panel gold-line">
      <div class="rep-head"><h2>${IC[def.ic] || IC.chart} ${def.t}</h2>
        <div class="rh-acts">
          <button class="gbtn green sm" id="repPrintBtn" type="button">${IC.printer} طباعة</button>
          <button class="gbtn blue sm" id="repPdfBtn" type="button">${IC.download} PDF</button>
          <button class="gbtn gold sm" id="repCsvBtn" type="button">${IC.download} Excel / CSV</button>
        </div></div>
      <div class="toolbar" style="margin-bottom:6px">
        ${periodCtl}
        ${def.q ? `<div class="search">${IC.search}<input id="repQ" placeholder="بحث داخل التقرير…" value="${esc(F.q || '')}"></div>` : ''}
        ${res.grp ? `<select id="repGrp">${res.grp.opts.map(o => `<option value="${o[0]}" ${res.grp.val === o[0] ? 'selected' : ''}>تجميع حسب: ${o[1]}</option>`).join('')}</select>` : ''}
      </div>
      ${res.note ? `<div class="rep-note" style="margin-top:0">${IC.info} ${res.note}</div>` : ''}
      <div id="repContent">${res.html || ''}</div>
    </div>`;
    const q = s => main.querySelector(s);
    if (q('#repFrom')) q('#repFrom').addEventListener('change', e => { F.from = e.target.value; renderMain(); });
    if (q('#repTo')) q('#repTo').addEventListener('change', e => { F.to = e.target.value; renderMain(); });
    if (q('#repDay')) q('#repDay').addEventListener('change', e => { F.day = e.target.value; renderMain(); });
    main.querySelectorAll('[data-quick]').forEach(b => b.addEventListener('click', () => { F.from = b.dataset.f; F.to = b.dataset.t; renderMain(); }));
    if (q('#repQ')) q('#repQ').addEventListener('input', e => { F.q = e.target.value; const pos = e.target.selectionStart; renderMain(); const el = main.querySelector('#repQ'); if (el){ el.focus(); try{ el.setSelectionRange(pos, pos); }catch(x){} } });
    if (q('#repGrp')) q('#repGrp').addEventListener('change', e => { F.grp = e.target.value; renderMain(); });
    q('#repPrintBtn').onclick = () => { _repPrint = (REP_BUILD[F.id](F) || {}).html || ''; printReport(def.t + (def.single ? ' — ' + arDate(F.day || today()) : (F.from || F.to) ? ' — من ' + (F.from ? arDate(F.from) : 'البداية') + ' إلى ' + (F.to ? arDate(F.to) : 'الآن') : '')); };
    q('#repPdfBtn').onclick = () => { _repPrint = (REP_BUILD[F.id](F) || {}).html || ''; toast('اختر «حفظ كملف PDF» من نافذة الطباعة', 'info', 3500); printReport(def.t); };
    q('#repCsvBtn').onclick = () => { REP_BUILD[F.id](F); if (_repCsv) exportCSV(_repCsv.name, _repCsv.headers, _repCsv.rows); else toast('لا توجد بيانات للتصدير', 'warn'); };
  }
  renderSide(); renderMain();
};
