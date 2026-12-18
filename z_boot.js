/* ================= تشغيل البرنامج ================= */
(async function bootApp(){
  try{
    await Store.init();
    await loadState();
    if (typeof hkInstallSaveGuards === 'function'){ try{ hkInstallSaveGuards(); }catch(e){} }
    initBroadcast();
    initNet();
    initUIEvents();
    if (typeof applyTheme === 'function'){ try{ applyTheme(); }catch(e){} }
    if (typeof hkHostedBoot === 'function'){ try{ hkHostedBoot(); }catch(e){} }
    if (typeof hkRegisterSW === 'function'){ try{ hkRegisterSW(); }catch(e){} }
    bootSplash();
    if (typeof hkStartSyncTimer === 'function') hkStartSyncTimer();
    setTimeout(() => { try{ if (isOnline()) flushMessages(); }catch(e){} }, 4000);
  }catch(e){
    console.error('boot error', e);
    try{
      const d = document.createElement('div');
      d.style.cssText = 'position:fixed;inset:0;display:grid;place-items:center;background:#fff;z-index:99999;font-family:Tahoma,Arial;padding:20px;text-align:center;direction:rtl';
      d.innerHTML = '<div><h2 style="margin:0 0 8px">تعذر تشغيل البرنامج</h2><div style="color:#666;font-weight:700">' + (e && e.message ? String(e.message).replace(/</g, '&lt;') : String(e)) + '</div><div style="margin-top:10px;font-size:12px">أعد تحميل الصفحة — وإن استمرت المشكلة افتح نسخة جديدة من الملف</div></div>';
      document.body.appendChild(d);
    }catch(err){}
  }
})();
