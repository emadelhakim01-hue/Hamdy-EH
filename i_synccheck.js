/* ================= شاشة فحص المزامنة =================
   شاشة مباشرة (تتحدث كل ثانية) تعرض: حالة الاتصال — وضع المزامنة — آخر مزامنة —
   عدد التعديلات المعلّقة — حالة قناة البث المباشر — التخزين المحلي والنسخة الاحتياطية —
   مع زر «مزامنة الآن» وزر «محاكاة انقطاع الإنترنت / عودة الاتصال» لاختبار العمل بدون نت. */
VIEWS.synccheck = function(root){
  const $ = id => root.querySelector('#' + id);
  const ACT_LBL = {
    created:'إنشاء النسخة السحابية', merged:'دمج ثنائي الاتجاه (رفع + تنزيل)', pulled:'تنزيل تعديلات من أجهزة أخرى',
    uptodate:'محدّثة — لا يوجد جديد', forcedpush:'رفع قسري', forcedpull:'تنزيل قسري', cancel:'أُلغيت المزامنة'
  };
  root.innerHTML = pageHead('synccheck', `<button class="gbtn blue" id="scSyncNow" type="button">${IC.refresh} مزامنة الآن</button>`)
  + `<div class="cards">
      <div class="stat" id="scNetCard"><div class="s-ic">${IC.wifi}</div><div><div class="s-val" id="scNet" style="font-size:15px">—</div><div class="s-lbl" id="scNetSub">حالة الاتصال</div></div></div>
      <div class="stat" id="scModeCard"><div class="s-ic">${IC.db}</div><div><div class="s-val" id="scMode" style="font-size:14px">—</div><div class="s-lbl" id="scModeSub">وضع المزامنة</div></div></div>
      <div class="stat" id="scLastCard"><div class="s-ic">${IC.clock}</div><div><div class="s-val" id="scLast" style="font-size:14px">—</div><div class="s-lbl" id="scLastSub">آخر مزامنة</div></div></div>
      <div class="stat" id="scPendCard"><div class="s-ic">${IC.upload}</div><div><div class="s-val" id="scPend" style="font-size:14px">—</div><div class="s-lbl" id="scPendSub">تعديلات بانتظار الرفع</div></div></div>
    </div>
    <div class="panel gold-line">
      <h3 class="sec">${IC.db} تفاصيل المزامنة — اللحظة الحالية <span class="sub">تتحدث تلقائياً كل ثانية</span></h3>
      <div class="tblwrap"><table class="dtbl"><tbody id="scRows"></tbody></table></div>
    </div>
    <div class="panel gold-line">
      <h3 class="sec">${IC.gear} أدوات الفحص — جرّب انقطاع الإنترنت بنفسك <span class="sub">بدون الحاجة لأدوات المطوّر</span></h3>
      <div class="row-flex mb14">
        <button class="gbtn blue" id="scSyncNow2" type="button">${IC.refresh} مزامنة الآن</button>
        <button class="gbtn gold" id="scSim" type="button">${IC.wifi} محاكاة انقطاع الإنترنت</button>
      </div>
      <div class="cd-box" id="scSimNote"></div>
      <div class="rep-note" style="margin-top:8px"><b>خطوات الاختبار:</b> 1) اضغط «محاكاة انقطاع الإنترنت» → تتحول شارة الاتصال للأحمر ويظهر تنبيه، والبرنامج يتصرف تماماً كأن النت مقطوع. 2) اعمل أي عملية (فاتورة بيع/شراء أو عميل جديد). 3) لاحظ أن «تعديلات بانتظار الرفع» زادت وأن العملية محفوظة على الجهاز. 4) اضغط «إلغاء المحاكاة — عودة الاتصال» → خلال أقل من ثانية تُرفع التعديلات وتُنزَّل تعديلات الأجهزة الأخرى وتعود الشارة خضراء. نفس المسار يعمل تلقائياً عند انقطاع النت الحقيقي وعودته.</div>
    </div>
    <div class="panel gold-line">
      <h3 class="sec">${IC.archive} آخر عمليات المزامنة <span class="sub">من سجل العمليات</span></h3>
      <div id="scLog" class="rep-note"></div>
    </div>`;

  function paint(){
    try{
      const m = state.meta || {}, cfg = S().sync || {};
      const hosted = cfg.provider === 'hosted';
      const on = isOnline();
      const sim = (typeof hkSimOfflineActive === 'function') && hkSimOfflineActive();
      const act = (typeof hkHostedActive === 'function') ? hkHostedActive() : false;
      const rev = num(m.rev), synced = num(m.syncedRevAt), cloud = num(m.cloudRev);
      const pending = Math.max(0, rev - synced);
      const everSynced = !!(m.lastSync || cloud > 0);       /* هل تمت أي مزامنة من قبل؟ */
      const dirty = everSynced && (!!m.dirty || pending > 0);

      /* 1) حالة الاتصال */
      const netEl = $('scNet'); if (netEl) netEl.textContent = on ? 'متصل بالإنترنت' : (sim ? 'انقطاع مُحاكى (تجريبي)' : 'غير متصل بالإنترنت');
      const netCard = $('scNetCard'); if (netCard) netCard.className = 'stat ' + (on ? 'g' : 'r');
      const netSub = $('scNetSub'); if (netSub) netSub.textContent = on ? 'الاتصال يعمل — المزامنة نشطة' : 'العمل محلي — تُرسل التعديلات فور العودة';

      /* 2) وضع المزامنة */
      const provName = hosted ? 'سيرفر الاستضافة — تلقائي'
        : cfg.provider === 'supabase' ? 'سحابة Supabase'
        : cfg.provider === 'custom' ? 'رابط مزامنة خاص (POST)' : 'غير مُعدّة';
      const modeEl = $('scMode'); if (modeEl) modeEl.textContent = provName;
      const modeCard = $('scModeCard');
      if (modeCard) modeCard.className = 'stat ' + ((hosted && act) || (cfg.provider === 'supabase' && cfg.url && cfg.key) ? 'g' : (hosted ? 'gold' : ''));
      const modeSub = $('scModeSub');
      if (modeSub) modeSub.textContent = hosted ? (act ? '● المزامنة التلقائية متصلة' : 'المزامنة التلقائية غير متصلة بعد')
        : (cfg.auto !== false ? 'المزامنة التلقائية مفعّلة' : 'المزامنة التلقائية متوقفة');

      /* 3) آخر مزامنة */
      const info = m.lastSyncInfo || null;
      const lastEl = $('scLast'); if (lastEl) lastEl.textContent = m.lastSync ? arDate(m.lastSync, true) : 'لم تتم مزامنة بعد';
      const lastCard = $('scLastCard'); if (lastCard) lastCard.className = 'stat' + (dirty ? ' gold' : (everSynced ? ' g' : ''));
      const lastSub = $('scLastSub'); if (lastSub) lastSub.textContent = 'آخر مزامنة' + (m.lastCloudDevice ? ' — من ' + m.lastCloudDevice : '');

      /* 4) تعديلات بانتظار الرفع */
      const pendEl = $('scPend');
      if (pendEl) pendEl.textContent = !everSynced ? 'لم تتم مزامنة بعد' : (dirty ? (fmt0(pending) + ' تعديل بانتظار الرفع') : 'لا يوجد');
      const pendCard = $('scPendCard'); if (pendCard) pendCard.className = 'stat ' + (dirty ? 'gold' : (everSynced ? 'g' : ''));
      const pendSub = $('scPendSub');
      if (pendSub) pendSub.textContent = everSynced ? ('Rev المحلي ' + fmt0(rev) + ' — آخر رفع ' + fmt0(synced)) : ('Rev المحلي ' + fmt0(rev) + ' — لم يُرفع شيء بعد');

      /* جدول التفاصيل */
      const rows = [];
      const addRow = (k, v) => rows.push(`<tr><td style="width:230px"><b>${k}</b></td><td>${v}</td></tr>`);
      addRow('معرّف المحل', hosted ? `<b style="direction:ltr;display:inline-block">${esc(cfg.shopId || 'main')}</b>` : '—');
      const linkTxt = hosted ? ((typeof hkHostedBase === 'function' && hkHostedBase()) || location.origin || '')
        : cfg.provider === 'supabase' ? (cfg.url || '')
        : (cfg.endpoint || '');
      addRow(hosted ? 'سيرفر المزامنة' : 'رابط المزامنة', linkTxt ? `<span style="direction:ltr;display:inline-block">${esc(linkTxt)}</span>` : '— لم يُضبط —');
      addRow('المزامنة التلقائية', cfg.auto !== false ? '<span class="badge green">مفعّلة</span>' : '<span class="badge gold">متوقفة (يدوية)</span>');
      addRow('الاتصال التلقائي (سيرفر الاستضافة)', hosted ? (act ? '<span class="badge green">● متصلة تلقائياً</span>' : '<span class="badge red">غير متصلة</span>') : '—');
      let sseTxt = '— غير مستخدمة —';
      if (hosted){
        if (typeof EventSource === 'undefined') sseTxt = 'غير مدعومة في هذا المتصفح — الفحص الدوري يعمل';
        else if (_hostedEs){
          const stt = _hostedEs.readyState;
          sseTxt = stt === 1 ? '<span class="badge green">مفتوحة — استقبال فوري</span>'
            : stt === 0 ? '<span class="badge gold">جارٍ الاتصال…</span>'
            : '<span class="badge red">مغلقة — يُعاد فتحها تلقائياً</span>';
        } else sseTxt = 'لم تُفتح بعد';
      }
      addRow('قناة البث المباشر (SSE)', sseTxt);
      addRow('الفحص الدوري الاحتياطي', hosted && _hostedPollT ? ((_hostedEs ? 'كل 10 ثوانٍ' : 'كل 6 ثوانٍ') + ' — يعمل') : '—');
      addRow('رقم الجهاز', `<span style="direction:ltr;display:inline-block">${esc(m.deviceId || '—')}</span>${m.deviceName ? ' — ' + esc(m.deviceName) : ''}`);
      addRow('Rev المحلي / آخر رفع / Rev السحابة المعروف', `<b>${fmt0(rev)}</b> / <b>${fmt0(synced)}</b> / <b>${fmt0(cloud)}</b>`);
      addRow('آخر عملية مزامنة', info
        ? `${esc(ACT_LBL[info.action] || info.action || '—')} — Rev ${fmt0(info.rev)}${info.took ? ' — استلم ' + fmt0(info.took) + ' تعديل' : ''}${info.sent ? ' — أرسل ' + fmt0(info.sent) + ' تعديل' : ''}${info.conflicts ? ' — حُسم ' + fmt0(info.conflicts) + ' تعارض' : ''} <span class="small">(${esc(arDate(info.at, true))})</span>`
        : '—');
      const modeTxt = Store.mode === 'indexeddb' ? 'IndexedDB (قاعدة بيانات المتصفح)'
        : Store.mode === 'localstorage' ? 'localStorage (تخزين المتصفح)' : 'ذاكرة مؤقتة — تحذير: بدون تخزين دائم!';
      let bakTxt = '— لا توجد نسخة احتياطية —';
      try{
        let raw = localStorage.getItem('hk_state_bak');
        if (!raw && Store.mode === 'localstorage') raw = localStorage.getItem('hk_state');
        if (raw){
          const bk = JSON.parse(raw);
          bakTxt = `موجودة — Rev ${fmt0((bk.meta && bk.meta.rev) || 0)} — ${fmt0(Math.round(raw.length / 1024))} ك.ب`;
        }
      }catch(e){ bakTxt = '— تعذر قراءة النسخة الاحتياطية —'; }
      addRow('التخزين المحلي', modeTxt);
      addRow('النسخة الاحتياطية المحلية (hk_state_bak)', bakTxt);
      let pendMsg = 0; try{ pendMsg = (state.messages || []).filter(x => x.status === 'pending' || x.status === 'sending').length; }catch(e){}
      addRow('رسائل بانتظار الإرسال', pendMsg ? (fmt0(pendMsg) + ' رسالة') : 'لا يوجد');
      const rowsEl = $('scRows'); if (rowsEl) rowsEl.innerHTML = rows.join('');

      /* زر المحاكاة */
      const simBtn = $('scSim');
      if (simBtn){
        simBtn.className = 'gbtn ' + (sim ? 'green' : 'gold');
        simBtn.innerHTML = sim ? `${IC.refresh} إلغاء المحاكاة — عودة الاتصال` : `${IC.wifi} محاكاة انقطاع الإنترنت`;
      }
      const note = $('scSimNote');
      if (note){
        note.innerHTML = sim
          ? `<b style="color:#b3261e">● الوضع التجريبي مفعّل الآن:</b> البرنامج يعامل الجهاز كأنه بدون إنترنت — الشارة حمراء، العمليات تُحفظ محلياً، والمزامنة متوقفة. اضغط «إلغاء المحاكاة — عودة الاتصال» ليرفع كل شيء فوراً.`
          : `<b>الوضع التجريبي متوقف:</b> الحالة المعروضة حقيقية 100% — اتصال الإنترنت الفعلي: ${navigator.onLine === false ? '<b>مقطوع</b>' : '<b>موجود</b>'}.`;
      }

      /* آخر عمليات المزامنة من سجل العمليات */
      try{
        const log = (state.audit || []).filter(a => a && (a.entity === 'المزامنة' || a.action === 'دمج')).slice(-6).reverse();
        const logEl = $('scLog');
        if (logEl) logEl.innerHTML = log.length
          ? log.map(a => `<div>• <b>${esc(arDate(a.ts, true))}</b> — ${esc(a.text || '')}</div>`).join('')
          : 'لا توجد عمليات مزامنة مسجلة بعد — ستظهر هنا أول عملية دمج مع أجهزة أخرى.';
      }catch(e){}
    }catch(e){}
  }

  async function syncNow(){
    try{
      const cfg = S().sync || {};
      if (typeof isOnline === 'function' && !isOnline()){
        toast('لا يوجد اتصال بالإنترنت — التعديلات محفوظة على الجهاز وستُرسل فور عودة الاتصال', 'warn', 4000);
        paint(); return;
      }
      if (cfg.provider === 'hosted' || cfg.provider === 'supabase'){
        if (typeof hkSupabaseSync === 'function') await hkSupabaseSync({ manual: true });
      } else if (cfg.provider === 'custom'){
        if (typeof cloudSync === 'function') await cloudSync();
        toast('تم إرسال النسخة إلى رابط المزامنة المحدد', 'ok');
      } else toast('اختر مزود مزامنة أولاً من: الضبط ← المزامنة', 'warn');
      paint();
    }catch(e){ try{ toast('فشل فحص المزامنة: ' + (e && e.message ? e.message : e), 'err'); }catch(e2){} }
  }
  const b1 = $('scSyncNow'); if (b1) b1.onclick = syncNow;
  const b2 = $('scSyncNow2'); if (b2) b2.onclick = syncNow;
  const simBtn0 = $('scSim');
  if (simBtn0) simBtn0.onclick = () => {
    try{
      const cur = (typeof hkSimOfflineActive === 'function') && hkSimOfflineActive();
      if (typeof hkSimOffline === 'function') hkSimOffline(!cur);
      if (!cur) toast('تمت محاكاة انقطاع الإنترنت — اعمل أي عملية ثم اضغط «إلغاء المحاكاة — عودة الاتصال»', 'warn', 4500);
      paint();
    }catch(e){}
  };

  paint();
  /* تحديث مباشر كل 0.8 ثانية — يتوقف تلقائياً عند مغادرة الشاشة */
  const t = setInterval(() => {
    try{
      if (ui.section !== 'synccheck' || !root.querySelector('#scRows')){ clearInterval(t); return; }
      paint();
    }catch(e){}
  }, 800);
};
