/* ================= الصيانة + الخزنة ================= */
const FAULTS = ['باغة', 'شاشة أوفريم', 'ظهر فون', 'بطارية', 'سوكت شاحن تايب', 'سوكت شاحن ميكرو عادي', 'هوس كامل (فريم بالظهر)', 'تغيير كاميرا أمامية', 'تغيير كاميرا خلفية (العدسة كاميرا)', 'سماعة أذن', 'مايك التحدث', 'مدخل سماعة أذن', 'أخرى'];
const MAINT_STATUS = ['تم استلام الجهاز', 'جاري إصلاح الجهاز', 'قيد الصيانة', 'تعذر الإصلاح', 'تم الإصلاح والانتهاء من الصيانة'];
const MAINT_STATUS_CLS = { 'تم استلام الجهاز':'blue', 'جاري إصلاح الجهاز':'gold', 'قيد الصيانة':'gold', 'تعذر الإصلاح':'red', 'تم الإصلاح والانتهاء من الصيانة':'green' };

function buildMaintReceipt(rec, mode){
  const st = S(), r = st.receipt || {};
  const phone = recField('phone', r.phone || st.phone);
  const isReceive = mode === 'receive';
  const rows = [
    ['رقم إيصال الصيانة', rec.no],
    ['التاريخ', arDate(isReceive ? rec.receiveDate : (rec.deliverDate || rec.receiveDate))],
    ['اسم العميل', rec.customerName], ['رقم الهاتف', rec.phone],
    ['نوع الجهاز', rec.deviceType + ' — ' + rec.model], ['السيريال', rec.serial || '—'],
    ['العطل', rec.fault + (rec.faultNote ? ' — ' + rec.faultNote : '')],
    ['حالة الجهاز', rec.status],
    ...(!isReceive ? [['سعر الخدمة', fmt(rec.servicePrice) + ' ج.م'], ['المدفوع', fmt(rec.paid) + ' ج.م'], ['المتبقي', fmt(rec.due) + ' ج.م'], ['مدة الضمان', (rec.warrantyDays || 0) + ' يوم'], ['تاريخ التسليم', rec.deliverDate ? arDate(rec.deliverDate) : '—']] : [])
  ];
  return `<div class="receipt-paper ${st.print.width === 58 ? 'w58' : 'w80'}">
    ${receiptHeaderHTML()}
    <hr class="r-hr2">
    <div class="r-center" style="font-weight:900;font-size:1.15em">${isReceive ? 'إيصال استلام جهاز للصيانة' : 'إيصال تسليم جهاز بعد الصيانة'}</div>
    <hr class="r-hr">
    ${rows.map(([l, v]) => `<div class="r-line"><span>${esc(l)}</span><span class="rl-v" style="max-width:60%;text-align:left;direction:rtl">${esc(v)}</span></div>`).join('')}
    <hr class="r-hr">
    <div class="r-note">${isReceive ? 'الجهاز في عهدة المحل ولا يتحمل المحل مسؤولية أي عطل مخفي غير المذكور — يُرجى إحضار هذا الإيصال عند الاستلام.' : 'تم تسليم الجهاز بعد الصيانة — الضمان يشمل نفس العطل فقط وليس سوء الاستخدام.'}</div>
    <hr class="r-hr">
    <div class="r-center" style="font-weight:800;font-size:.95em">رقم التواصل مع إدارة المحل</div>
    <div class="r-phone">${esc(phone)}</div>
  </div>`;
}
function previewMaintReceipt(rec, mode){
  const html = buildMaintReceipt(rec, mode);
  openModal({
    title: (mode === 'receive' ? 'معاينة إيصال الاستلام — ' : 'معاينة إيصال التسليم — ') + rec.no, icon: 'printer', size: 'sm', esc: false,
    body: `<div class="receipt-stage"><div class="receipt-paper ${S().print.width === 58 ? 'w58' : 'w80'}" style="max-height:56vh;overflow:auto">${html.replace(/^<div class="receipt-paper[^>]*>/, '').replace(/<\/div>$/, '')}</div></div>`,
    footer: `<button class="gbtn ghost sm" data-close type="button">إغلاق</button><button class="gbtn green sm" data-print type="button">${IC.printer} طباعة</button>`,
    onMount(ref){
      ref.foot.querySelector('[data-close]').onclick = () => ref.close();
      ref.foot.querySelector('[data-print]').onclick = () => printHTML(html, { width: S().print.width, fontSize: receiptFontSize() });
    }
  });
}
function maintSendNotification(rec, op){
  const party = { name: rec.customerName, phone: rec.phone, type: 'customer', id: rec.customerId || null };
  const vars = { 'الاسم': rec.customerName, 'الجهاز': rec.deviceType + ' ' + rec.model, 'العطل': rec.fault };
  notifyEvent(op, vars, party, { channel: rec.channel || 'wa' });
  return state.messages[state.messages.length - 1] || null;
}
function openMaintModal(existing, onDone){
  const m0 = existing || null;
  const types = Object.keys(state.models || {});
  const html = `<div class="fgrid">
    <div class="fld c4"><label>العميل (اختر من المسجلين أو اكتب يدوياً)</label><select id="mtCust"><option value="">— إدخال يدوي / غير مسجل —</option>${state.customers.map(c => `<option value="${c.id}" ${m0 && m0.customerId === c.id ? 'selected' : ''}>${esc(c.name)} — ${esc(c.phone || '')}</option>`).join('')}</select></div>
    <div class="fld c4"><label>اسم العميل <span class="req">*</span></label><input id="mtName" value="${esc(m0 ? m0.customerName : '')}" list="dl_customerName" placeholder="اسم العميل"><span class="hint">مرتبط بالعملاء — ويمكن الكتابة يدوياً</span></div>
    <div class="fld c4"><label>رقم الهاتف <span class="req">*</span></label><input id="mtPhone" value="${esc(m0 ? m0.phone : '')}" inputmode="tel" placeholder="01xxxxxxxxx"><span class="hint">يُملأ تلقائياً عند اختيار العميل ويمكن تعديله يدوياً</span></div>
    <div class="fld c3"><label>نوع الجهاز <span class="req">*</span></label>
      <div class="inrow"><select id="mtType">${types.map(t => `<option ${m0 && m0.deviceType === t ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select><button class="gbtn gold iconbtn" id="mtAddType" type="button" title="إضافة نوع جهاز جديد">${IC.plus}</button></div></div>
    <div class="fld c3"><label>موديل الجهاز <span class="req">*</span></label>
      <div class="inrow"><select id="mtModel"></select><button class="gbtn gold iconbtn" id="mtAddModel" type="button" title="إضافة موديل جديد لهذا النوع">${IC.plus}</button></div></div>
    <div class="fld c3"><label>السيريال (رقم) <span class="req">*</span></label><div class="inrow"><input id="mtSerial" class="big" style="height:44px;font-size:18px" value="${esc(m0 ? m0.serial : '')}" autocomplete="off"><button class="scan-btn" id="mtScan" type="button" style="width:44px;height:44px" title="مسح الباركود">${IC.scan}</button></div></div>
    <div class="fld c3"><label>العطل <span class="req">*</span></label><select id="mtFault">${FAULTS.map(f => `<option ${m0 && m0.fault === f ? 'selected' : ''}>${f}</option>`).join('')}</select></div>
    <div class="fld c6"><label>تفاصيل إضافية للعطل</label><input id="mtFaultNote" value="${esc(m0 ? m0.faultNote || '' : '')}" placeholder="وصف تفصيلي (اختياري)"></div>
    <div class="fld c3"><label>تاريخ الاستلام (تلقائي)</label><input id="mtReceive" type="date" value="${esc(m0 ? m0.receiveDate : today())}"></div>
    <div class="fld c3"><label>تاريخ التسليم (متوقع/فعلي)</label><input id="mtDeliver" type="date" value="${esc(m0 ? m0.deliverDate || '' : '')}"></div>
    <div class="fld c12"><hr class="divider" style="margin:4px 0"></div>
    <div class="fld c3"><label>نوع قطعة الغيار (إن وجدت)</label><input id="mtPartName" value="${esc(m0 ? m0.partName || '' : '')}" list="dl_partName" placeholder="مثال: شاشة أصلية — اتركه فارغاً إن لم توجد"><datalist id="dl_partName"><option value="شاشة"></option><option value="بطارية"></option><option value="سوكت شاحن"></option><option value="ظهر"></option><option value="كاميرا أمامية"></option><option value="كاميرا خلفية"></option><option value="سماعة"></option><option value="مايك"></option><option value="فريم / هوس"></option></datalist></div>
    <div class="fld c3" data-part><label>سعر القطعة</label><input id="mtPartCost" type="number" step="0.01" min="0" value="${esc(m0 ? m0.partCost || 0 : 0)}"></div>
    <div class="fld c3" data-part><label>المدفوع للقطعة</label><input id="mtPartPaid" type="number" step="0.01" min="0" value="${esc(m0 ? m0.partPaid || 0 : 0)}"></div>
    <div class="fld c3" data-part><label>المتبقي للقطعة (تلقائي)</label><input id="mtPartRemain" readonly value="0.00"></div>
    <div class="fld c3"><label>تكلفة الصيانة (إجمالي التكلفة)</label><input id="mtCost" type="number" step="0.01" min="0" value="${esc(m0 ? m0.repairCost || 0 : 0)}"></div>
    <div class="fld c3"><label>سعر الخدمة (من العميل)</label><input id="mtPrice" type="number" step="0.01" min="0" value="${esc(m0 ? m0.servicePrice || 0 : 0)}"></div>
    <div class="fld c3"><label>الربح (تلقائي)</label><input id="mtProfit" readonly value="0.00"></div>
    <div class="fld c3"><label>المدفوع من العميل</label><input id="mtPaid" type="number" step="0.01" min="0" value="${esc(m0 ? m0.paid || 0 : 0)}"></div>
    <div class="fld c3"><label>المتبقي على العميل (تلقائي)</label><input id="mtDue" readonly value="0.00"></div>
    <div class="fld c3"><label>اسم الفني</label><input id="mtTech" value="${esc(m0 ? m0.technician || '' : '')}" list="dl_technician"><datalist id="dl_technician"><option value="أحمد"></option><option value="محمد"></option><option value="محمود"></option></datalist></div>
    <div class="fld c3"><label>مدة الضمان (أيام)</label><input id="mtWarranty" type="number" min="0" value="${esc(m0 ? m0.warrantyDays || 0 : 0)}"></div>
    <div class="fld c3"><label>حالة الصيانة <span class="req">*</span></label><select id="mtStatus">${MAINT_STATUS.map(s => `<option ${m0 && m0.status === s ? 'selected' : ''}>${s}</option>`).join('')}</select></div>
    <div class="fld c12" id="mtFailWrap" style="display:none"><label>سبب تعذر الإصلاح <span class="req">*</span></label><input id="mtFail" value="${esc(m0 ? m0.failReason || '' : '')}" placeholder="اكتب سبب تعذر الإصلاح"></div>
    <div class="fld c6"><label>إرسال الإشعار عبر</label><div class="radio-row">
      <label class="radio-pill"><input type="radio" name="mtChannel" value="wa" checked> واتساب WhatsApp API</label>
      <label class="radio-pill"><input type="radio" name="mtChannel" value="sms"> رسالة SMS</label></div></div>
    <div class="fld c6"><label>ملاحظات</label><input id="mtNotes" value="${esc(m0 ? m0.notes || '' : '')}" placeholder="ملاحظات (اختياري)"></div>
  </div>`;
  openModal({
    title: existing ? 'تعديل عملية صيانة — ' + existing.no : 'استلام جهاز جديد للصيانة', icon: 'wrench', size: 'xl',
    body: html,
    footer: `<button class="gbtn ghost sm" data-cancel type="button">إلغاء</button><button class="gbtn green sm" data-save type="button">${IC.save} ${existing ? 'حفظ التعديلات' : 'حفظ وإرسال الإشعار فوراً'}</button>`,
    onMount(ref){
      const q = s => ref.modal.querySelector(s);
      const typeSel = q('#mtType'), modelSel = q('#mtModel');
      function fillModels(sel){
        const arr = (state.models[typeSel.value] || []).slice();
        if (sel && !arr.includes(sel)) arr.push(sel);
        modelSel.innerHTML = arr.map(x => `<option ${sel === x ? 'selected' : ''}>${esc(x)}</option>`).join('') || '<option>— أضف موديل —</option>';
      }
      fillModels(m0 ? m0.model : '');
      typeSel.addEventListener('change', () => fillModels(''));
      q('#mtAddType').onclick = () => {
        openModal({ title:'إضافة نوع جهاز جديد', icon:'plus', size:'sm', esc:false, body:`<div class="fld"><label>اسم النوع</label><input id="newType" placeholder="مثال: نوكيا"></div>`, footer:`<button class="gbtn green sm" id="newTypeOk" type="button">إضافة</button>`, onMount(r2){ r2.modal.querySelector('#newTypeOk').onclick = () => { const v = r2.modal.querySelector('#newType').value.trim(); if (!v) return toast('اكتب اسم النوع','err'); if (!state.models[v]) state.models[v] = []; typeSel.innerHTML = Object.keys(state.models).map(t => `<option ${t === v ? 'selected' : ''}>${esc(t)}</option>`).join(''); fillModels(''); ref.close(); openMaintModal(existing, onDone); toast('تمت إضافة النوع: ' + v, 'ok'); persist(); }; } });
      };
      q('#mtAddModel').onclick = () => {
        openModal({ title:'إضافة موديل جديد — ' + typeSel.value, icon:'plus', size:'sm', esc:false, body:`<div class="fld"><label>اسم الموديل</label><input id="newModel" placeholder="مثال: A95"></div>`, footer:`<button class="gbtn green sm" id="newModelOk" type="button">إضافة</button>`, onMount(r2){ r2.modal.querySelector('#newModelOk').onclick = () => { const v = r2.modal.querySelector('#newModel').value.trim(); if (!v) return toast('اكتب اسم الموديل','err'); const t = typeSel.value; if (!state.models[t]) state.models[t] = []; if (!state.models[t].includes(v)) state.models[t].push(v); fillModels(v); addSug('model', v); persist(); toast('تمت إضافة الموديل: ' + v, 'ok'); r2.close(); }; } });
      };
      q('#mtCust').onchange = () => { const c = custById(q('#mtCust').value); if (c){ q('#mtName').value = c.name; q('#mtPhone').value = c.phone || ''; } };
      q('#mtName').addEventListener('change', () => { const c = state.customers.find(x => x.name.trim() === q('#mtName').value.trim()); if (c){ q('#mtPhone').value = c.phone || ''; q('#mtCust').value = c.id; if (c.phone) toast('تم إظهار رقم هاتف العميل تلقائياً', 'info', 2000); } });
      bindScanButton(ref.modal, '#mtScan', '#mtSerial');
      const failWrap = q('#mtFailWrap');
      const syncStatus = () => { failWrap.style.display = q('#mtStatus').value === 'تعذر الإصلاح' ? '' : 'none'; };
      q('#mtStatus').addEventListener('change', syncStatus); syncStatus();
      const partInputs = Array.from(ref.modal.querySelectorAll('[data-part]'));
      const syncPart = () => { const has = q('#mtPartName').value.trim().length > 0; partInputs.forEach(el => el.style.display = has ? '' : 'none'); calc(); };
      q('#mtPartName').addEventListener('input', syncPart); syncPart();
      function calc(){
        const pc = num(q('#mtPartCost').value), pp = num(q('#mtPartPaid').value);
        q('#mtPartRemain').value = fmt(Math.max(0, pc - pp));
        const cost = num(q('#mtCost').value), price = num(q('#mtPrice').value), paid = num(q('#mtPaid').value);
        q('#mtProfit').value = fmt(price - cost);
        q('#mtDue').value = fmt(Math.max(0, price - paid));
      }
      ['#mtPartCost','#mtPartPaid','#mtCost','#mtPrice','#mtPaid'].forEach(s => q(s).addEventListener('input', calc)); calc();
      q('#mtPartCost').addEventListener('input', () => { if (!m0 && num(q('#mtCost').value) === 0) q('#mtCost').value = num(q('#mtPartCost').value); calc(); });
      ref.foot.querySelector('[data-cancel]').onclick = () => ref.close();
      ref.foot.querySelector('[data-save]').onclick = () => {
        const v = s => q(s).value.trim();
        const name = v('#mtName'), phone = v('#mtPhone'), serial = v('#mtSerial');
        if (!name) return toast('اسم العميل مطلوب', 'err');
        if (!phone) return toast('رقم الهاتف مطلوب', 'err');
        if (!serial) return toast('السيريال مطلوب', 'err');
        const status = q('#mtStatus').value, failReason = v('#mtFail');
        if (status === 'تعذر الإصلاح' && !failReason) return toast('اكتب سبب تعذر الإصلاح', 'err');
        const price = num(q('#mtPrice').value), paid = num(q('#mtPaid').value);
        if (paid > price + 0.001) return toast('المدفوع من العميل أكبر من سعر الخدمة', 'err');
        const rec = {
          customerId: +q('#mtCust').value || null, customerName: name, phone, deviceType: typeSel.value, model: modelSel.value, serial,
          fault: q('#mtFault').value, faultNote: v('#mtFaultNote'), partName: v('#mtPartName'), partCost: num(q('#mtPartCost').value), partPaid: num(q('#mtPartPaid').value),
          repairCost: num(q('#mtCost').value), servicePrice: price, profit: round2(price - num(q('#mtCost').value)), paid, due: round2(Math.max(0, price - paid)),
          technician: v('#mtTech'), receiveDate: q('#mtReceive').value || today(), deliverDate: q('#mtDeliver').value || '',
          warrantyDays: Math.floor(num(q('#mtWarranty').value)), status, failReason, channel: (ref.modal.querySelector('input[name=mtChannel]:checked') || {}).value || 'wa',
          notes: v('#mtNotes')
        };
        if (rec.customerId){ const c = custById(rec.customerId); if (c) rec.customerName = c.name; }
        else { const c = state.customers.find(x => x.name.trim() === name); if (c){ rec.customerId = c.id; if (c.phone && !phone) rec.phone = c.phone; } }
        let saved;
        if (existing){
          const old = JSON.parse(JSON.stringify(existing));
          Object.assign(existing, rec, { editedAt: nowTs(), editedBy: curUser() ? curUser().name : '' });
          saved = existing;
          removeTreasuryByRef(saved.id, 'maintenance');
          removeTreasuryByRef(saved.id, 'maintenance-part');
          logOp('تعديل', 'الصيانة', `تعديل عملية صيانة ${saved.no} — ${saved.customerName} — ${saved.deviceType} ${saved.model} — الحالة: ${saved.status}`, old, rec);
        } else {
          const id = nid('maint');
          saved = Object.assign({ id, no: 'MT-' + String(idShort(id)).padStart(4, '0'), ts: nowTs(), createdAt: nowTs(), employeeName: curUser() ? curUser().name : '' }, rec);
          state.maintenance.push(saved);
          logOp('إضافة', 'الصيانة', `استلام جهاز للصيانة ${saved.no} — ${saved.customerName} (${saved.phone}) — ${saved.deviceType} ${saved.model} — العطل: ${saved.fault} — الحالة: ${saved.status}`, '', { no: saved.no, customer: saved.customerName, device: saved.deviceType + ' ' + saved.model, fault: saved.fault, status: saved.status });
        }
        if (saved.partPaid > 0) treasuryAdd({ dir:'out', amount: saved.partPaid, method:'cash', source:'maintenance-part', refId: saved.id, refNo: saved.no, desc: `دفع قطعة غيار — صيانة ${saved.no} — ${saved.customerName}`, date: saved.receiveDate });
        if (saved.paid > 0) treasuryAdd({ dir:'in', amount: saved.paid, method:'cash', source:'maintenance', refId: saved.id, refNo: saved.no, desc: `تحصيل صيانة ${saved.no} — ${saved.customerName}`, date: saved.receiveDate });
        addSug('customerName', saved.customerName); addSug('technician', saved.technician);
        const op = saved.status === 'تم الإصلاح والانتهاء من الصيانة' ? 'maintDone' : 'maintAdd';
        const queued = maintSendNotification(saved, op);
        playSound('save'); toast(existing ? 'تم حفظ تعديلات الصيانة' : 'تم حفظ عملية الصيانة', 'ok');
        ref.close();
        if (onDone) onDone();
        const channelLabel = saved.channel === 'sms' ? 'رسالة SMS' : 'واتساب WhatsApp Business API';
        const msgState = queued ? msgStatusLabel(queued.status) : '—';
        centerDialog({
          icon: 'check', title: existing ? 'تم حفظ عملية الصيانة' : 'تم استلام الجهاز وحفظ عملية الصيانة', winTitle: 'الصيانة — ' + saved.no, size: 'sm',
          html: `<div class="cd-box">
              <b>رقم العملية:</b> ${esc(saved.no)} — <b>العميل:</b> ${esc(saved.customerName)} — <b>الهاتف:</b> <span style="direction:ltr;display:inline-block">${esc(saved.phone)}</span><br>
              <b>الجهاز:</b> ${esc(saved.deviceType)} — ${esc(saved.model)} — <b>السيريال:</b> <span style="direction:ltr;display:inline-block">${esc(saved.serial)}</span><br>
              <b>العطل:</b> ${esc(saved.fault)}${saved.partName ? ` — <b>قطعة الغيار:</b> ${esc(saved.partName)} (${fmt(saved.partCost)} / مدفوع ${fmt(saved.partPaid)} / متبقي ${fmt(Math.max(0, saved.partCost - saved.partPaid))})` : ''}<br>
              <b>سعر الخدمة:</b> ${fmt(saved.servicePrice)} — <b>المدفوع:</b> ${fmt(saved.paid)} — <b>المتبقي:</b> ${fmt(saved.due)} — <b>الربح:</b> ${fmt(saved.profit)}<br>
              <b>الحالة:</b> ${esc(saved.status)}${saved.failReason ? ' — السبب: ' + esc(saved.failReason) : ''}${saved.deliverDate ? ' — <b>التسليم:</b> ' + esc(arDate(saved.deliverDate)) : ''}<br>
              <b>الإشعار:</b> تم إرساله فوراً للعميل عبر ${esc(channelLabel)} — الحالة: <b>${esc(msgState)}</b>
            </div>`,
          buttons: [
            { label:'إيصال استلام', cls:'green', icon:'printer', onClick: () => previewMaintReceipt(saved, 'receive') },
            { label:'إيصال تسليم', cls:'gold', icon:'printer', onClick: () => previewMaintReceipt(saved, 'deliver') },
            { label:'عرض جدول الصيانة', cls:'ghost', icon:'list', onClick: () => go('maintenance') }
          ]
        });
      };
    }
  });
}
VIEWS.maintenance = function(root){
  const F = ui.filters.maintenance = Object.assign({ q:'', status:'all' }, ui.filters.maintenance || {});
  root.innerHTML = pageHead('maintenance', `<button class="gbtn green sm" id="mtNew" type="button">${IC.plus} استلام جهاز جديد</button><button class="gbtn blue sm" id="mtCsv" type="button">${IC.download} تصدير Excel</button>`) +
    `<div class="cards" id="mtCards"></div>
    <div class="panel tight">
      <div class="toolbar" style="margin-bottom:10px">
        <div class="search">${IC.search}<input id="mtQ" placeholder="بحث بالاسم أو الهاتف أو السيريال أو العطل أو الموديل" value="${esc(F.q)}"></div>
        <select id="mtStatusF"><option value="all">كل الحالات</option>${MAINT_STATUS.map(s => `<option>${s}</option>`).join('')}</select>
        <span class="spacer"></span><span class="cnt" id="mtCnt"></span>
      </div>
      <div id="mtHost"></div>
    </div>`;
  const $r = root, host = $r.querySelector('#mtHost');
  $r.querySelector('#mtStatusF').value = F.status;
  function refreshCards(){
    const arr = state.maintenance;
    const t = today();
    const w = arr.filter(x => ['جاري إصلاح الجهاز','قيد الصيانة'].includes(x.status)).length;
    const done = arr.filter(x => x.status === 'تم الإصلاح والانتهاء من الصيانة').length;
    const failed = arr.filter(x => x.status === 'تعذر الإصلاح').length;
    const revenue = arr.reduce((s, x) => s + num(x.servicePrice), 0);
    const profit = arr.reduce((s, x) => s + num(x.profit), 0);
    const todayCount = arr.filter(x => x.receiveDate === t).length;
    $r.querySelector('#mtCards').innerHTML = `
      <div class="stat"><div class="s-ic">${IC.wrench}</div><div><div class="s-val">${fmt0(arr.length)}</div><div class="s-lbl">إجمالي عمليات الصيانة</div></div></div>
      <div class="stat gold"><div class="s-ic">${IC.calendar}</div><div><div class="s-val">${fmt0(todayCount)}</div><div class="s-lbl">استلام اليوم</div></div></div>
      <div class="stat k"><div class="s-ic">${IC.clock}</div><div><div class="s-val">${fmt0(w)}</div><div class="s-lbl">قيد الإصلاح / جاري</div></div></div>
      <div class="stat g"><div class="s-ic">${IC.check}</div><div><div class="s-val">${fmt0(done)}</div><div class="s-lbl">تم الإصلاح والانتهاء</div></div></div>
      <div class="stat r"><div class="s-ic">${IC.alert}</div><div><div class="s-val">${fmt0(failed)}</div><div class="s-lbl">تعذر الإصلاح</div></div></div>
      <div class="stat"><div class="s-ic">${IC.cash}</div><div><div class="s-val">${fmt(revenue)}</div><div class="s-lbl">إيرادات الصيانة</div></div></div>
      <div class="stat g"><div class="s-ic">${IC.chart}</div><div><div class="s-val">${fmt(profit)}</div><div class="s-lbl">أرباح الصيانة</div></div></div>`;
  }
  function refresh(){
    let arr = state.maintenance.slice();
    if (F.status !== 'all') arr = arr.filter(x => x.status === F.status);
    const q = F.q.trim().toLowerCase();
    if (q) arr = arr.filter(x => [x.no, x.customerName, x.phone, x.serial, x.fault, x.model, x.deviceType, x.technician].some(v => String(v || '').toLowerCase().includes(q)));
    const rows = sortedRows(arr.map(x => ({ ...x, device: x.deviceType + ' — ' + x.model })));
    host.innerHTML = `<div class="tblwrap"><table class="dtbl"><thead><tr>
        ${thSort('no', 'رقم مسلسل')}${thSort('customerName', 'اسم العميل')}${thSort('phone', 'الهاتف')}${thSort('device', 'الجهاز')}${thSort('serial', 'السيريال')}${thSort('fault', 'العطل')}${thSort('status', 'الحالة')}${thSort('receiveDate', 'تاريخ الاستلام')}${thSort('deliverDate', 'تاريخ التسليم')}<th>الإجراءات</th>
      </tr></thead><tbody>
      ${rows.map(x => `<tr>
        <td><b>${esc(x.no)}</b></td><td>${esc(x.customerName)}</td><td style="direction:ltr;text-align:right">${esc(x.phone || '—')}</td>
        <td>${esc(x.deviceType)} <span class="muted small">${esc(x.model)}</span></td><td style="direction:ltr">${esc(x.serial || '—')}</td>
        <td>${esc(x.fault)}${x.partName ? `<br><span class="badge gold">قطعة: ${esc(x.partName)}</span>` : ''}</td>
        <td><span class="badge ${MAINT_STATUS_CLS[x.status] || 'gray'}">${esc(x.status)}</span>${x.failReason ? `<br><span class="small muted">${esc(x.failReason)}</span>` : ''}</td>
        <td>${esc(arDate(x.receiveDate))}</td><td>${x.deliverDate ? esc(arDate(x.deliverDate)) : '—'}</td>
        <td class="acts"><div class="act-row">
          <button class="gbtn green iconbtn" data-act="edit" data-id="${x.id}" title="تعديل" type="button">${IC.edit}</button>
          <button class="gbtn red iconbtn" data-act="del" data-id="${x.id}" title="حذف" type="button">${IC.trash}</button>
          <button class="gbtn green sm" data-act="print" data-id="${x.id}" title="طباعة إيصال استلام / تسليم" type="button">${IC.printer} طباعة</button>
        </div></td></tr>`).join('') || `<tr><td colspan="10" class="empty">لا توجد عمليات صيانة — اضغط «استلام جهاز جديد»</td></tr>`}
      </tbody></table></div>`;
    $r.querySelector('#mtCnt').textContent = `${fmt0(rows.length)} عملية`;
  }
  host.addEventListener('click', e => {
    const b = e.target.closest('[data-act]'); if (!b) return;
    const rec = state.maintenance.find(x => x.id === +b.dataset.id); if (!rec) return;
    if (b.dataset.act === 'edit') openMaintModal(rec, () => { refreshCards(); refresh(); });
    else if (b.dataset.act === 'del'){
      if (!requirePerm('maintenance', 'delete', 'الحذف')) return;
      confirmDialog({ title:'حذف عملية صيانة', headline:'حذف ' + rec.no + ' — ' + rec.customerName, danger:true, icon:'trash', okText:'حذف', text:'سيتم حذف العملية وعكس أثر المدفوعات على الخزنة.' }).then(ok => {
        if (!ok) return;
        removeTreasuryByRef(rec.id, 'maintenance'); removeTreasuryByRef(rec.id, 'maintenance-part');
        const idx = state.maintenance.findIndex(x => x.id === rec.id); const old = { ...state.maintenance[idx] }; state.maintenance.splice(idx, 1);
        logOp('حذف', 'الصيانة', `حذف عملية صيانة ${rec.no} — ${rec.customerName} — ${rec.deviceType} ${rec.model}`, old, '');
        playSound('delete'); toast('تم حذف عملية الصيانة', 'ok'); refreshCards(); refresh();
      });
    } else if (b.dataset.act === 'print'){
      openModal({
        title: 'طباعة إيصال — ' + rec.no, icon: 'printer', size: 'sm',
        body: `<div class="cdialog"><div class="cd-ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><path d="M6.5 9V3.5h11V9"/><rect x="3" y="9" width="18" height="7.5" rx="1.6"/><rect x="6.5" y="13.5" width="11" height="7" rx="1"/></svg></div><h3>اختر نوع الإيصال</h3><p>${esc(rec.customerName)} — ${esc(rec.deviceType)} ${esc(rec.model)}</p>
          <div class="cd-acts"><button class="gbtn green sm" data-r="receive" type="button">${IC.printer} إيصال استلام</button><button class="gbtn gold sm" data-r="deliver" type="button">${IC.printer} إيصال تسليم</button></div></div>`,
        footer: false,
        onMount(ref2){ ref2.modal.querySelectorAll('[data-r]').forEach(x => x.onclick = () => { ref2.close(); previewMaintReceipt(rec, x.dataset.r); }); }
      });
    }
  });
  $r.querySelector('#mtNew').addEventListener('click', () => openMaintModal(null, () => { refreshCards(); refresh(); }));
  $r.querySelector('#mtQ').addEventListener('input', e => { F.q = e.target.value; refresh(); });
  $r.querySelector('#mtStatusF').addEventListener('change', e => { F.status = e.target.value; refresh(); });
  $r.querySelector('#mtCsv').addEventListener('click', () => exportCSV('الصيانة_' + today() + '.csv', ['رقم', 'العميل', 'الهاتف', 'الجهاز', 'الموديل', 'السيريال', 'العطل', 'الحالة', 'قطع الغيار', 'سعر الخدمة', 'المدفوع', 'المتبقي', 'الربح', 'الفني', 'الاستلام', 'التسليم', 'الضمان'],
    state.maintenance.map(x => [x.no, x.customerName, x.phone, x.deviceType, x.model, x.serial, x.fault, x.status, x.partName || '', x.servicePrice, x.paid, x.due, x.profit, x.technician || '', x.receiveDate, x.deliverDate || '', x.warrantyDays || 0])));
  refreshDatalist('customerName');
  ui.tblRefresh = refresh;
  refreshCards(); refresh();
};

/* ================= الخزنة ================= */
VIEWS.treasury = function(root){
  const F = ui.filters.treasury = Object.assign({ q:'', dir:'all', method:'all', from:'', to:'' }, ui.filters.treasury || {});
  const hide = flag('noTreasuryBal');
  root.innerHTML = pageHead('treasury', `<button class="gbtn green sm" id="trIn" type="button">${IC.plus} إيداع</button><button class="gbtn red sm" id="trOut" type="button">${IC.minus || IC.download} سحب</button><button class="gbtn gold sm" id="trTransfer" type="button">${IC.swap} تحويل بين وسائل الدفع</button><button class="gbtn blue sm" id="trCollect" type="button">${IC.cash} تسجيل دفعة عميل</button><button class="gbtn dark sm" id="trPaySup" type="button">${IC.truck} سداد لمورد</button><button class="gbtn ghost sm" id="trClose" type="button">${IC.lock} إقفال اليومية</button>`) +
    `<div class="cards" id="trCards"></div>
    <div class="panel tight">
      <div class="toolbar" style="margin-bottom:10px">
        <div class="search">${IC.search}<input id="trQ" placeholder="بحث في البيان أو المرجع أو الموظف" value="${esc(F.q)}"></div>
        <select id="trDir"><option value="all">الكل</option><option value="in">داخل (قبض)</option><option value="out">خارج (صرف)</option></select>
        <select id="trMethod"><option value="all">كل الوسائل</option><option value="cash">نقدي</option><option value="vodafone">فودافون كاش</option></select>
        <input type="date" id="trFrom" class="mini-input" value="${esc(F.from)}" title="من">
        <input type="date" id="trTo" class="mini-input" value="${esc(F.to)}" title="إلى">
        <span class="spacer"></span><span class="cnt" id="trCnt"></span>
      </div>
      <div id="trHost"></div>
    </div>`;
  const $r = root, host = $r.querySelector('#trHost');
  $r.querySelector('#trDir').value = F.dir; $r.querySelector('#trMethod').value = F.method;
  function refreshCards(){
    const b = treasuryBalance();
    const all = state.treasury;
    const sumIn = all.filter(t => t.dir === 'in').reduce((s, t) => s + num(t.amount), 0);
    const sumOut = all.filter(t => t.dir === 'out').reduce((s, t) => s + num(t.amount), 0);
    const todayB = all.filter(t => t.date === today());
    const tIn = todayB.filter(t => t.dir === 'in').reduce((s, t) => s + num(t.amount), 0);
    const tOut = todayB.filter(t => t.dir === 'out').reduce((s, t) => s + num(t.amount), 0);
    const show = v => hide ? '••••••' : fmt(v);
    $r.querySelector('#trCards').innerHTML = `
      <div class="stat g"><div class="s-ic">${IC.safe}</div><div><div class="s-val">${show(b.total)}</div><div class="s-lbl">إجمالي رصيد الخزنة</div></div></div>
      <div class="stat"><div class="s-ic">${IC.cash}</div><div><div class="s-val">${show(b.cash)}</div><div class="s-lbl">الرصيد النقدي</div></div></div>
      <div class="stat r"><div class="s-ic">${IC.phone}</div><div><div class="s-val">${show(b.vodafone)}</div><div class="s-lbl">فودافون كاش</div></div></div>
      <div class="stat k"><div class="s-ic">${IC.download}</div><div><div class="s-val">${show(sumIn)}</div><div class="s-lbl">إجمالي المقبوضات</div></div></div>
      <div class="stat k"><div class="s-ic">${IC.upload}</div><div><div class="s-val">${show(sumOut)}</div><div class="s-lbl">إجمالي المدفوعات</div></div></div>
      <div class="stat"><div class="s-ic">${IC.calendar}</div><div><div class="s-val">${show(tIn - tOut)}</div><div class="s-lbl">صافي حركة اليوم (داخل ${show(tIn)} / خارج ${show(tOut)})</div></div></div>`;
  }
  function refresh(){
    let rows = state.treasury.slice();
    if (F.dir !== 'all') rows = rows.filter(t => t.dir === F.dir);
    if (F.method !== 'all') rows = rows.filter(t => t.method === F.method);
    if (F.from) rows = rows.filter(t => t.date >= F.from);
    if (F.to) rows = rows.filter(t => t.date <= F.to);
    const q = F.q.trim().toLowerCase();
    if (q) rows = rows.filter(t => [t.desc, t.refNo, t.by, t.source, srcLabel(t.source), String(t.amount)].some(v => String(v || '').toLowerCase().includes(q)));
    rows.sort((a, b) => (a.ts || '').localeCompare(b.ts || '') || a.id - b.id);
    // running balance
    let run = num(S().treasury.openCash) + num(S().treasury.openVodafone);
    rows.forEach(t => { run += (t.dir === 'in' ? num(t.amount) : -num(t.amount)); t._run = round2(run); });
    rows.reverse();
    const hideTxt = hide ? '••••••' : null;
    host.innerHTML = `<div class="tblwrap"><table class="dtbl"><thead><tr>
        ${thSort('date', 'التاريخ')}${thSort('dir', 'النوع')}${thSort('desc', 'البيان')}${thSort('source', 'الارتباط')}${thSort('method', 'الوسيلة')}<th class="num">داخل</th><th class="num">خارج</th><th class="num">الرصيد الجاري</th>${thSort('by', 'الموظف')}
      </tr></thead><tbody>
      ${rows.map(t => `<tr>
        <td>${esc(arDate(t.date))} <span class="small muted">${esc(t.ts ? arTime(t.ts) : '')}</span></td>
        <td><span class="badge ${t.dir === 'in' ? 'green' : 'red'}">${t.dir === 'in' ? 'قبض / داخل' : 'صرف / خارج'}</span></td>
        <td>${esc(t.desc || '—')}</td>
        <td><span class="badge gray">${esc(srcLabel(t.source))}</span> ${t.refNo ? `<span class="small muted" style="direction:ltr;display:inline-block">${esc(t.refNo)}</span>` : ''}</td>
        <td>${t.method === 'vodafone' ? '<span class="badge red">فودافون كاش</span>' : '<span class="badge green">نقدي</span>'}</td>
        <td class="num" style="color:#07542f;font-weight:900">${t.dir === 'in' ? (hideTxt || fmt(t.amount)) : '—'}</td>
        <td class="num" style="color:#b3261e;font-weight:900">${t.dir === 'out' ? (hideTxt || fmt(t.amount)) : '—'}</td>
        <td class="num" style="font-weight:900">${hideTxt || fmt(t._run)}</td>
        <td>${esc(t.by || '—')}</td></tr>`).join('') || `<tr><td colspan="9" class="empty">لا توجد حركات خزنة مطابقة</td></tr>`}
      </tbody></table></div>
      <div class="rep-note">الرصيد يُحسب تلقائياً من الرصيد الافتتاحي + المقبوضات − المدفوعات — كل حركة مرتبطة بالمصدر (فاتورة / مصروف / دفعة / صيانة / مرتجع) — غير مسموح بتعديل الأرصدة السابقة دون صلاحية وسجل مراجعة.</div>`;
    $r.querySelector('#trCnt').textContent = `${fmt0(rows.length)} حركة`;
  }
  function simpleEntry(dir){
    openModal({
      title: dir === 'in' ? 'إيداع بالخزنة' : 'سحب من الخزنة', icon: dir === 'in' ? 'download' : 'upload', size: 'sm', esc: false,
      body: `<div class="fgrid">
        <div class="fld c6"><label>المبلغ <span class="req">*</span></label><input id="teAmount" type="number" step="0.01" min="0" class="big"></div>
        <div class="fld c6"><label>الوسيلة</label><select id="teMethod"><option value="cash">نقدي</option><option value="vodafone">فودافون كاش</option></select></div>
        <div class="fld c6"><label>التاريخ</label><input id="teDate" type="date" value="${today()}"></div>
        <div class="fld c12"><label>البيان</label><input id="teDesc" placeholder="${dir === 'in' ? 'سبب الإيداع' : 'سبب السحب'}"></div>
      </div>`,
      footer: `<button class="gbtn ghost sm" data-cancel type="button">إلغاء</button><button class="gbtn ${dir === 'in' ? 'green' : 'red'} sm" data-save type="button">${IC.save} حفظ</button>`,
      onMount(ref){
        ref.foot.querySelector('[data-cancel]').onclick = () => ref.close();
        ref.foot.querySelector('[data-save]').onclick = () => {
          if (!requirePerm('treasury', 'add', 'الإضافة')) return;
          const amount = num(ref.modal.querySelector('#teAmount').value);
          if (amount <= 0) return toast('أدخل مبلغاً صحيحاً', 'err');
          const method = ref.modal.querySelector('#teMethod').value;
          const desc = ref.modal.querySelector('#teDesc').value.trim() || (dir === 'in' ? 'إيداع بالخزنة' : 'سحب من الخزنة');
          treasuryAdd({ dir, amount, method, source: dir === 'in' ? 'إيداع' : 'سحب', refNo: '', desc, date: ref.modal.querySelector('#teDate').value || today() });
          logOp(dir === 'in' ? 'إيداع' : 'سحب', 'الخزنة', `${dir === 'in' ? 'إيداع' : 'سحب'} ${fmt(amount)} ج.م (${method === 'vodafone' ? 'فودافون كاش' : 'نقدي'}) — ${desc}`, '', { amount, method, desc });
          playSound('save'); toast('تم تسجيل الحركة وتحديث رصيد الخزنة', 'ok'); ref.close(); refreshCards(); refresh();
        };
      }
    });
  }
  function transferModal(){
    openModal({
      title: 'تحويل بين وسائل الدفع', icon: 'swap', size: 'sm', esc: false,
      body: `<div class="fgrid">
        <div class="fld c6"><label>من وسيلة</label><select id="tfFrom"><option value="cash">نقدي</option><option value="vodafone">فودافون كاش</option></select></div>
        <div class="fld c6"><label>إلى وسيلة</label><select id="tfTo"><option value="vodafone">فودافون كاش</option><option value="cash">نقدي</option></select></div>
        <div class="fld c6"><label>المبلغ <span class="req">*</span></label><input id="tfAmount" type="number" step="0.01" min="0" class="big"></div>
        <div class="fld c6"><label>التاريخ</label><input id="tfDate" type="date" value="${today()}"></div>
        <div class="fld c12"><label>ملاحظات</label><input id="tfDesc" placeholder="مثال: تحويل من الكاش إلى المحفظة"></div>
      </div>`,
      footer: `<button class="gbtn ghost sm" data-cancel type="button">إلغاء</button><button class="gbtn gold sm" data-save type="button">${IC.swap} تنفيذ التحويل</button>`,
      onMount(ref){
        ref.foot.querySelector('[data-cancel]').onclick = () => ref.close();
        ref.foot.querySelector('[data-save]').onclick = () => {
          const from = ref.modal.querySelector('#tfFrom').value, to = ref.modal.querySelector('#tfTo').value;
          const amount = num(ref.modal.querySelector('#tfAmount').value);
          if (from === to) return toast('اختر وسيلتين مختلفتين', 'err');
          if (amount <= 0) return toast('أدخل مبلغاً صحيحاً', 'err');
          const date = ref.modal.querySelector('#tfDate').value || today();
          const desc = ref.modal.querySelector('#tfDesc').value.trim();
          const label = { cash: 'نقدي', vodafone: 'فودافون كاش' };
          const gid = 'TRF-' + Date.now();
          treasuryAdd({ dir:'out', amount, method: from, source:'تحويل', refId: gid, refNo: gid, desc: `تحويل من ${label[from]} إلى ${label[to]}${desc ? ' — ' + desc : ''}`, date });
          treasuryAdd({ dir:'in', amount, method: to, source:'تحويل', refId: gid, refNo: gid, desc: `تحويل من ${label[from]} إلى ${label[to]}${desc ? ' — ' + desc : ''}`, date });
          logOp('تحويل', 'الخزنة', `تحويل ${fmt(amount)} ج.م من ${label[from]} إلى ${label[to]}`, '', { amount, from, to });
          playSound('save'); toast('تم تنفيذ التحويل بين وسيلتي الدفع', 'ok'); ref.close(); refreshCards(); refresh();
        };
      }
    });
  }
  function closeDayModal(){
    const t = today();
    const b = treasuryBalance();
    const dayMoves = state.treasury.filter(x => x.date === t);
    const inSum = dayMoves.filter(x => x.dir === 'in').reduce((s, x) => s + num(x.amount), 0);
    const outSum = dayMoves.filter(x => x.dir === 'out').reduce((s, x) => s + num(x.amount), 0);
    const openBal = round2(b.total - (inSum - outSum));
    openModal({
      title: 'إقفال اليومية — ' + arDate(t), icon: 'lock', size: 'lg', esc: false,
      body: `<div class="cards" style="grid-template-columns:repeat(4,1fr)">
          <div class="stat k"><div class="s-ic">${IC.safe}</div><div><div class="s-val">${fmt(openBal)}</div><div class="s-lbl">رصيد بداية اليوم</div></div></div>
          <div class="stat g"><div class="s-ic">${IC.download}</div><div><div class="s-val">${fmt(inSum)}</div><div class="s-lbl">إجمالي المقبوضات</div></div></div>
          <div class="stat r"><div class="s-ic">${IC.upload}</div><div><div class="s-val">${fmt(outSum)}</div><div class="s-lbl">إجمالي المدفوعات</div></div></div>
          <div class="stat"><div class="s-ic">${IC.cash}</div><div><div class="s-val">${fmt(b.total)}</div><div class="s-lbl">رصيد نهاية اليوم (البرنامج)</div></div></div>
        </div>
        <div class="tblwrap mb14" style="max-height:36vh"><table class="dtbl"><thead><tr><th>البيان</th><th>الارتباط</th><th>الوسيلة</th><th class="num">داخل</th><th class="num">خارج</th><th>الموظف</th></tr></thead>
        <tbody>${dayMoves.map(x => `<tr><td>${esc(x.desc || '—')}</td><td>${esc(srcLabel(x.source))} ${x.refNo ? '— ' + esc(x.refNo) : ''}</td><td>${x.method === 'vodafone' ? 'فودافون كاش' : 'نقدي'}</td><td class="num">${x.dir === 'in' ? fmt(x.amount) : '—'}</td><td class="num">${x.dir === 'out' ? fmt(x.amount) : '—'}</td><td>${esc(x.by || '')}</td></tr>`).join('') || '<tr><td colspan="6" class="empty">لا توجد حركات اليوم</td></tr>'}</tbody></table></div>
        <div class="fgrid">
          <div class="fld c4"><label>النقدي الفعلي (جرد الخزنة)</label><input id="cdCash" type="number" step="0.01" value="${b.cash}"></div>
          <div class="fld c4"><label>فودافون كاش الفعلي</label><input id="cdVod" type="number" step="0.01" value="${b.vodafone}"></div>
          <div class="fld c4"><label>فرق الجرد الفعلي عن البرنامج</label><input id="cdDiff" readonly value="0.00"></div>
          <div class="fld c12"><label>ملاحظات الإقفال</label><input id="cdNote" placeholder="ملاحظات (اختياري)"></div>
        </div>`,
      footer: `<button class="gbtn ghost sm" data-cancel type="button">إلغاء</button><button class="gbtn green sm" data-save type="button">${IC.save} إقفال اليومية وحفظ الجرد</button>`,
      onMount(ref){
        const calc = () => { const diff = round2((num(ref.modal.querySelector('#cdCash').value) - b.cash) + (num(ref.modal.querySelector('#cdVod').value) - b.vodafone)); ref.modal.querySelector('#cdDiff').value = fmt(diff); return diff; };
        ['#cdCash','#cdVod'].forEach(s => ref.modal.querySelector(s).addEventListener('input', calc));
        ref.foot.querySelector('[data-cancel]').onclick = () => ref.close();
        ref.foot.querySelector('[data-save]').onclick = () => {
          const cashActual = num(ref.modal.querySelector('#cdCash').value), vodActual = num(ref.modal.querySelector('#cdVod').value);
          const diff = calc();
          const rec = { id: nid('stocktake'), type: 'close', date: t, ts: nowTs(), by: curUser() ? curUser().name : '', openBal, inSum, outSum, bookTotal: b.total, bookCash: b.cash, bookVod: b.vodafone, cashActual, vodActual, diff, note: ref.modal.querySelector('#cdNote').value.trim() };
          state.closes.push(rec);
          if (diff !== 0 && isAdmin()){
            if (cashActual !== b.cash) treasuryAdd({ dir: cashActual > b.cash ? 'in' : 'out', amount: Math.abs(cashActual - b.cash), method:'cash', source:'تسوية جرد خزنة', refNo: 'CLOSE-' + rec.id, desc: 'فرق جرد الخزنة النقدي — إقفال يومية', date: t });
            if (vodActual !== b.vodafone) treasuryAdd({ dir: vodActual > b.vodafone ? 'in' : 'out', amount: Math.abs(vodActual - b.vodafone), method:'vodafone', source:'تسوية جرد خزنة', refNo: 'CLOSE-' + rec.id, desc: 'فرق جرد فودافون كاش — إقفال يومية', date: t });
          }
          logOp('إقفال يومية', 'الخزنة', `إقفال يومية ${t} — رصيد البرنامج ${fmt(b.total)} — النقدي الفعلي ${fmt(cashActual)} — فودافون الفعلي ${fmt(vodActual)} — الفرق ${fmt(diff)}`, '', rec);
          playSound('save'); toast('تم إقفال اليومية وحفظ بيانات الجرد', 'ok'); ref.close(); refreshCards(); refresh();
        };
      }
    });
  }
  $r.querySelector('#trIn').addEventListener('click', () => simpleEntry('in'));
  $r.querySelector('#trOut').addEventListener('click', () => simpleEntry('out'));
  $r.querySelector('#trTransfer').addEventListener('click', transferModal);
  $r.querySelector('#trClose').addEventListener('click', closeDayModal);
  $r.querySelector('#trCollect').addEventListener('click', () => {
    if (!state.customers.length) return toast('لا يوجد عملاء مسجلون', 'warn');
    openModal({ title:'تسجيل دفعة عميل', icon:'cash', size:'sm', body:`<div class="fld"><label>اختر العميل</label><select id="tcCust">${state.customers.map(c => `<option value="${c.id}">${esc(c.name)} — ${esc(c.phone || '')}</option>`).join('')}</select></div>`, footer:`<button class="gbtn green sm" id="tcGo" type="button">متابعة</button>`, onMount(ref){ ref.modal.querySelector('#tcGo').onclick = () => { const id = +ref.modal.querySelector('#tcCust').value; ref.close(); paymentModal('customer', id, () => { refreshCards(); refresh(); }); }; } });
  });
  $r.querySelector('#trPaySup').addEventListener('click', () => {
    if (!state.suppliers.length) return toast('لا يوجد موردون مسجلون', 'warn');
    openModal({ title:'سداد لمورد', icon:'truck', size:'sm', body:`<div class="fld"><label>اختر المورد</label><select id="tsSup">${state.suppliers.map(s => `<option value="${s.id}">${esc(s.name)} — ${esc(s.phone || '')}</option>`).join('')}</select></div>`, footer:`<button class="gbtn green sm" id="tsGo" type="button">متابعة</button>`, onMount(ref){ ref.modal.querySelector('#tsGo').onclick = () => { const id = +ref.modal.querySelector('#tsSup').value; ref.close(); paymentModal('supplier', id, () => { refreshCards(); refresh(); }); }; } });
  });
  $r.querySelector('#trQ').addEventListener('input', e => { F.q = e.target.value; refresh(); });
  $r.querySelector('#trDir').addEventListener('change', e => { F.dir = e.target.value; refresh(); });
  $r.querySelector('#trMethod').addEventListener('change', e => { F.method = e.target.value; refresh(); });
  $r.querySelector('#trFrom').addEventListener('change', e => { F.from = e.target.value; refresh(); });
  $r.querySelector('#trTo').addEventListener('change', e => { F.to = e.target.value; refresh(); });
  ui.tblRefresh = refresh;
  refreshCards(); refresh();
};
