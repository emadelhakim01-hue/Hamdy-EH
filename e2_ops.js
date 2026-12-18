/* ================= الموظفون والصلاحيات + الرسايل ================= */

/* ---------- نافذة الموظف ---------- */
function openEmployeeModal(existing, onDone){
  const e = existing || {};
  const isNew = !existing;
  const lockedAdmin = existing && existing.id === 1;
  const perms = existing && existing.perms ? existing.perms : null;
  openModal({
    title: isNew ? 'إضافة موظف جديد' : 'تعديل بيانات الموظف — ' + existing.name, icon: 'idcard', size: 'xl', esc: false,
    body: `<div class="fgrid">
      <div class="fld c4"><label>الاسم بالكامل <span class="req">*</span></label><input id="emName" value="${esc(e.name || '')}" placeholder="الاسم الثلاثي"></div>
      <div class="fld c4"><label>رقم الهاتف <span class="req">*</span></label><input id="emPhone" value="${esc(e.phone || '')}" inputmode="tel" placeholder="01xxxxxxxxx"></div>
      <div class="fld c4"><label>الوظيفة</label><input id="emJob" value="${esc(e.job || '')}" list="dl_job"><datalist id="dl_job"><option value="مسؤول مبيعات"></option><option value="محاسب"></option><option value="فني صيانة"></option><option value="مسؤول مخزن"></option><option value="كاشير"></option></datalist></div>
      <div class="fld c6"><label>العنوان</label><input id="emAddr" value="${esc(e.address || '')}"></div>
      <div class="fld c3"><label>الرقم القومي</label><input id="emNid" value="${esc(e.nationalId || '')}" inputmode="numeric" maxlength="14"></div>
      <div class="fld c3"><label>تاريخ التعيين</label><input id="emHire" type="date" value="${esc(e.hireDate || today())}"></div>
      <div class="fld c3"><label>الراتب الأساسي</label><input id="emSalary" type="number" step="0.01" min="0" value="${esc(e.salary || 0)}"></div>
      <div class="fld c3"><label>اسم المستخدم <span class="req">*</span></label><input id="emUser" value="${esc(e.username || '')}" autocomplete="off" style="direction:ltr;text-align:left" placeholder="username"></div>
      <div class="fld c3"><label>كلمة المرور ${isNew ? '<span class="req">*</span>' : ''}</label><input id="emPw" type="password" placeholder="${isNew ? '4 أحرف/أرقام على الأقل' : 'اتركها فارغة لعدم التغيير'}" autocomplete="new-password"></div>
      <div class="fld c3"><label>تأكيد كلمة المرور ${isNew ? '<span class="req">*</span>' : ''}</label><input id="emPw2" type="password" placeholder="تأكيد كلمة المرور" autocomplete="new-password"></div>
      <div class="fld c3"><label>الصلاحية / المستوى</label><select id="emLevel" ${lockedAdmin ? 'disabled' : ''}>${LEVELS.map(l => `<option ${(e.level || 'موظف عادي') === l ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
      <div class="fld c3"><label>حالة الموظف</label><select id="emActive"><option value="1" ${e.active !== false ? 'selected' : ''}>نشط</option><option value="0" ${e.active === false ? 'selected' : ''}>موقوف</option></select></div>
      <div class="fld c3"><label>ساعة فتح الجهاز (بداية الدوام)</label><input id="emShiftS" type="time" value="${esc(e.shiftStart || '10:00')}"></div>
      <div class="fld c3"><label>ساعة غلق الجهاز (نهاية الدوام)</label><input id="emShiftE" type="time" value="${esc(e.shiftEnd || '23:59')}"></div>
      <div class="fld c12"><span class="hint">الصلاحيات التفصيلية (عرض/إضافة/تعديل/حذف/طباعة + القيود المالية) تُضبط من تبويب «الصلاحيات» بعد الحفظ — المستوى يحدد الصلاحيات الافتراضية. ${!isNew ? 'الحالة الحالية: ' + (e.isAdmin ? 'مدير كامل' : 'موظف بصلاحيات ' + (e.level || '—')) : ''}</span></div>
    </div>`,
    footer: `<button class="gbtn ghost sm" data-cancel type="button">إلغاء</button><button class="gbtn green sm" data-save type="button">${IC.save} حفظ الموظف</button>`,
    onMount(ref){
      const q = s => ref.modal.querySelector(s);
      ref.foot.querySelector('[data-cancel]').onclick = () => ref.close();
      ref.foot.querySelector('[data-save]').onclick = () => {
        if (!requirePerm('employees', isNew ? 'add' : 'edit', isNew ? 'الإضافة' : 'التعديل')) return;
        const name = q('#emName').value.trim(), phone = q('#emPhone').value.trim(), username = q('#emUser').value.trim().toLowerCase();
        const pw = q('#emPw').value, pw2 = q('#emPw2').value;
        if (!name) return toast('الاسم بالكامل مطلوب', 'err');
        if (!phone) return toast('رقم الهاتف مطلوب', 'err');
        if (!username) return toast('اسم المستخدم مطلوب', 'err');
        if (!/^[a-z0-9_.]+$/.test(username)) return toast('اسم المستخدم: حروف إنجليزية وأرقام فقط', 'err');
        const dup = state.users.find(u => u.username === username && (!existing || u.id !== existing.id));
        if (dup) return toast('اسم المستخدم مستخدم بالفعل', 'err');
        if (isNew || pw || pw2){
          if (pw.length < 4) return toast('كلمة المرور لا تقل عن 4 أحرف/أرقام', 'err');
          if (pw !== pw2) return toast('كلمتا المرور غير متطابقتين', 'err');
        }
        const level = lockedAdmin ? 'مدير النظام' : q('#emLevel').value;
        const active = q('#emActive').value === '1';
        const base = {
          name, phone, job: q('#emJob').value.trim(), address: q('#emAddr').value.trim(), nationalId: q('#emNid').value.trim(),
          hireDate: q('#emHire').value || today(), salary: num(q('#emSalary').value), username,
          level, active, isAdmin: level === 'مدير النظام', shiftStart: q('#emShiftS').value || '10:00', shiftEnd: q('#emShiftE').value || '23:59'
        };
        let saved;
        if (isNew){
          const id = nid('user'); const salt = randSalt();
          saved = Object.assign({ id, empNo: String(id), salt, hash: hashPw(pw, salt), perms: level === 'مدير النظام' ? allPerms() : levelPerms(level), createdAt: nowTs() }, base);
          state.users.push(saved);
          addSug('employeeName', name);
          logOp('إضافة', 'الموظفون والصلاحيات', `إضافة موظف: ${name} — ${phone} — المستوى: ${level} — اسم المستخدم: ${username}`, '', { name, phone, username, level, salary: base.salary, active });
        } else {
          saved = state.users.find(u => u.id === existing.id); if (!saved) return;
          const old = { name: saved.name, phone: saved.phone, job: saved.job, salary: saved.salary, username: saved.username, level: saved.level, active: saved.active, shiftStart: saved.shiftStart, shiftEnd: saved.shiftEnd, isAdmin: saved.isAdmin };
          const levelChanged = saved.level !== level;
          Object.assign(saved, base);
          if (pw){ saved.salt = randSalt(); saved.hash = hashPw(pw, saved.salt); }
          if (levelChanged) saved.perms = level === 'مدير النظام' ? allPerms() : levelPerms(level);
          if (level === 'مدير النظام') saved.perms = allPerms();
          logOp('تعديل', 'الموظفون والصلاحيات', `تعديل موظف: ${name} — المستوى: ${level} — الحالة: ${active ? 'نشط' : 'موقوف'}${pw ? ' — تم تغيير كلمة المرور' : ''}`, old, { name, phone, job: saved.job, salary: saved.salary, username, level, active, isAdmin: saved.isAdmin });
          addSug('employeeName', name);
        }
        playSound('save'); toast(isNew ? 'تمت إضافة الموظف — يمكنك ضبط صلاحياته التفصيلية' : 'تم حفظ بيانات الموظف', 'ok');
        ref.close();
        if (onDone) onDone(saved);
        if (isNew) centerDialog({ icon:'check', title:'تمت إضافة الموظف', html:`<div class="cd-box"><b>${esc(saved.name)}</b><br>رقم الموظف: <b>${esc(saved.empNo)}</b> — اسم المستخدم: <b style="direction:ltr;display:inline-block">${esc(saved.username)}</b><br>المستوى: <b>${esc(saved.level)}</b> — الصلاحيات التفصيلية من تبويب «الصلاحيات»</div>`, buttons:[{label:'ضبط الصلاحيات', cls:'gold', icon:'lock', onClick:()=>{ ui.filters.emp = ui.filters.emp || {}; ui.filters.emp.tab = 'permissions'; ui.filters.emp.selEmp = saved.id; if (ui.section === 'employees') go('employees'); }}] });
      };
    }
  });
}

/* ---------- بصمة الموظف (لوحة رسم / توقيع رقمي داخل البرنامج) ---------- */
function fpVectorFromCanvas(cv){
  try{
    const tmp = document.createElement('canvas'); tmp.width = 8; tmp.height = 8;
    const ctx = tmp.getContext('2d'); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, 8, 8);
    ctx.drawImage(cv, 0, 0, 8, 8);
    const d = ctx.getImageData(0, 0, 8, 8).data; const vec = [];
    for (let i = 0; i < d.length; i += 4){ vec.push(255 - Math.round((d[i] + d[i+1] + d[i+2]) / 3)); }
    return vec;
  }catch(e){ return null; }
}
function fpSim(a, b){
  if (!a || !b || a.length !== b.length) return 0;
  const ma = a.reduce((s, x) => s + x, 0) / a.length, mb = b.reduce((s, x) => s + x, 0) / b.length;
  let numr = 0, da = 0, db = 0;
  for (let i = 0; i < a.length; i++){ const x = a[i] - ma, y = b[i] - mb; numr += x * y; da += x * x; db += y * y; }
  if (da === 0 || db === 0) return 0;
  return numr / Math.sqrt(da * db);
}
function openFingerprintModal(empId, onDone){
  const users = state.users.filter(u => u.active !== false);
  if (!users.length) return toast('لا يوجد موظفون', 'warn');
  const m = openModal({
    title: 'الحضور والانصراف بالبصمة', icon: 'fingerprint', size: 'lg',
    body: `<div class="fgrid mb8">
        <div class="fld c6"><label>الموظف</label><select id="fpEmp">${users.map(u => `<option value="${u.id}" ${empId === u.id ? 'selected' : ''}>${esc(u.name)} — ${esc(u.level || '')}</option>`).join('')}</select></div>
        <div class="fld c6"><label>حالة البصمة</label><input id="fpState" readonly></div>
      </div>
      <div style="text-align:center">
        <div style="font-weight:800;font-size:13px;margin-bottom:6px;color:#3a4350">ارسم البصمة / التوقيع داخل المربع (بالماوس أو الإصبع)</div>
        <canvas id="fpCanvas" width="520" height="220" style="width:100%;max-width:520px;height:220px;border:2px dashed #c9a227;border-radius:16px;background:#fffdf5;box-shadow:inset 0 2px 8px rgba(124,93,13,.12);cursor:crosshair;touch-action:none"></canvas>
        <div class="cd-acts" style="margin-top:12px">
          <button class="gbtn ghost sm" id="fpClear" type="button">${IC.refresh} مسح الرسمة</button>
          <button class="gbtn gold sm" id="fpEnroll" type="button">${IC.fingerprint} حفظ / تغيير البصمة</button>
          <button class="gbtn green sm" id="fpVerify" type="button">${IC.check} تحقق وتسجيل حضور / انصراف</button>
        </div>
      </div>
      <div class="rep-note">البصمة تُحفظ داخل البرنامج لكل موظف على حدة (توقيع رقمي) — تسجيل الدخول والخروج من البرنامج يسجل الحضور تلقائياً، وهذه الشاشة للتسجيل بالبصمة أو تعديل البصمة.</div>`,
    footer: `<button class="gbtn ghost sm" data-close type="button">إغلاق</button>`,
    onMount(ref){
      const cv = ref.modal.querySelector('#fpCanvas'), ctx = cv.getContext('2d');
      const empSel = ref.modal.querySelector('#fpEmp'), stateI = ref.modal.querySelector('#fpState');
      let drawing = false, dirty = false;
      function resetPad(){ ctx.fillStyle = '#fffdf5'; ctx.fillRect(0, 0, cv.width, cv.height); dirty = false; }
      resetPad();
      function pos(ev){ const r = cv.getBoundingClientRect(); return { x: (ev.clientX - r.left) * cv.width / r.width, y: (ev.clientY - r.top) * cv.height / r.height }; }
      cv.addEventListener('pointerdown', ev => { drawing = true; dirty = true; const p = pos(ev); ctx.beginPath(); ctx.moveTo(p.x, p.y); cv.setPointerCapture(ev.pointerId); });
      cv.addEventListener('pointermove', ev => { if (!drawing) return; const p = pos(ev); ctx.lineWidth = 4; ctx.lineCap = 'round'; ctx.strokeStyle = '#101828'; ctx.lineTo(p.x, p.y); ctx.stroke(); });
      cv.addEventListener('pointerup', () => drawing = false);
      cv.addEventListener('pointerleave', () => drawing = false);
      const upd = () => { const u = state.users.find(x => x.id === +empSel.value); stateI.value = u && u.fp ? 'مسجلة — ' + arDate(u.fpAt || nowTs(), true) : 'غير مسجلة'; };
      empSel.onchange = () => { upd(); resetPad(); }; upd();
      ref.modal.querySelector('#fpClear').onclick = () => resetPad();
      ref.modal.querySelector('#fpEnroll').onclick = () => {
        const u = state.users.find(x => x.id === +empSel.value); if (!u) return;
        if (!dirty){ toast('ارسم البصمة أولاً', 'err'); return; }
        const vec = fpVectorFromCanvas(cv); if (!vec || vec.reduce((s, x) => s + x, 0) < 200){ toast('الرسمة فارغة جداً — أعد رسم البصمة', 'err'); return; }
        const isChange = !!u.fp;
        u.fp = vec; u.fpAt = nowTs(); u.fpBy = curUser() ? curUser().name : '';
        logOp('تعديل', 'الموظفون والصلاحيات', `${isChange ? 'تغيير' : 'تسجيل'} بصمة الموظف: ${u.name}`, '', { employee: u.name, action: isChange ? 'تغيير البصمة' : 'تسجيل بصمة' });
        playSound('save'); toast((isChange ? 'تم تغيير' : 'تم حفظ') + ' بصمة ' + u.name, 'ok'); dirty = false; resetPad(); upd();
      };
      ref.modal.querySelector('#fpVerify').onclick = () => {
        const u = state.users.find(x => x.id === +empSel.value); if (!u) return;
        if (!u.fp){ toast('لا توجد بصمة مسجلة لهذا الموظف — استخدم «حفظ / تغيير البصمة» أولاً', 'warn'); return; }
        if (!dirty){ toast('ارسم البصمة للتحقق', 'err'); return; }
        const vec = fpVectorFromCanvas(cv); const sim = fpSim(vec, u.fp);
        if (sim < 0.55){ playSound('error'); toast('البصمة غير مطابقة — حاول مرة أخرى (نسبة التطابق ' + Math.round(Math.max(0, sim) * 100) + '%)', 'err', 4000); return; }
        const d = today(); let att = state.attendance.find(a => a.userId === u.id && a.date === d && !a.outTs);
        const now = nowTs();
        if (att){ att.outTs = now; att.overtimeMin = calcOvertime(u); logOp('بصمة', 'الحضور', `تسجيل انصراف بالبصمة: ${u.name}`, '', { employee: u.name, out: now }); toast('تم تسجيل الانصراف بالبصمة: ' + u.name, 'ok'); }
        else { att = { id: nid('attendance'), userId: u.id, name: u.name, date: d, inTs: now, outTs: null, lateMin: calcLate(u), overtimeMin: 0, via: 'بصمة' }; state.attendance.push(att); logOp('بصمة', 'الحضور', `تسجيل حضور بالبصمة: ${u.name}${att.lateMin ? ' — تأخير ' + att.lateMin + ' دقيقة' : ''}`, '', { employee: u.name, in: now, lateMin: att.lateMin }); toast('تم تسجيل الحضور بالبصمة: ' + u.name, 'ok'); }
        playSound('save'); dirty = false; resetPad();
        ref.close(); if (onDone) onDone();
      };
      ref.foot.querySelector('[data-close]').onclick = () => ref.close();
    }
  });
  return m;
}

/* ---------- شاشة الموظفين والصلاحيات ---------- */
VIEWS.employees = function(root){
  const F = ui.filters.emp = Object.assign({ tab:'employees', q:'', selEmp: null, attMonth: today().slice(0, 7), attEmp: 'all', salMonth: today().slice(0, 7), audQ:'', audAction:'all', audUser:'all', audFrom:'', audTo:'' }, ui.filters.emp || {});
  root.innerHTML = pageHead('employees', `<button class="gbtn green sm" id="empAdd" type="button">${IC.plus} إضافة موظف</button><button class="gbtn blue sm" id="empFp" type="button">${IC.fingerprint} الحضور بالبصمة</button>`) +
    `<div class="tabs" id="empTabs">
      <button class="tab" data-t="employees" type="button">${IC.idcard} الموظفون</button>
      <button class="tab" data-t="permissions" type="button">${IC.lock} الصلاحيات</button>
      <button class="tab" data-t="attendance" type="button">${IC.clock} الحضور والانصراف</button>
      <button class="tab" data-t="payroll" type="button">${IC.cash} المرتبات والسلف والخصومات</button>
      <button class="tab" data-t="audit" type="button">${IC.list} سجل الدخول والعمليات</button>
    </div>
    <div id="empBody"></div>`;
  const $r = root, body = $r.querySelector('#empBody');
  function syncTabs(){ $r.querySelectorAll('#empTabs .tab').forEach(t => t.classList.toggle('active', t.dataset.t === F.tab)); }
  $r.querySelectorAll('#empTabs .tab').forEach(t => t.addEventListener('click', () => { F.tab = t.dataset.t; syncTabs(); render(); }));
  $r.querySelector('#empAdd').addEventListener('click', () => openEmployeeModal(null, () => { render(); }));
  $r.querySelector('#empFp').addEventListener('click', () => openFingerprintModal(F.selEmp && +F.selEmp, () => { if (F.tab === 'attendance') renderAttendance(); }));
  setFab(null);
  function render(){ syncTabs(); if (F.tab === 'employees') renderEmployees(); else if (F.tab === 'permissions') renderPermissions(); else if (F.tab === 'attendance') renderAttendance(); else if (F.tab === 'payroll') renderPayroll(); else renderAudit(); }

  /* ----- الموظفون ----- */
  function renderEmployees(){
    let arr = state.users.slice();
    const q = (F.q || '').trim().toLowerCase();
    if (q) arr = arr.filter(u => [u.name, u.phone, u.username, u.job, u.level, u.empNo].some(v => String(v || '').toLowerCase().includes(q)));
    body.innerHTML = `<div class="panel tight">
      <div class="toolbar" style="margin-bottom:10px">
        <div class="search">${IC.search}<input id="empQ" placeholder="بحث بالاسم أو الهاتف أو اسم المستخدم أو الوظيفة" value="${esc(F.q || '')}"></div>
        <span class="spacer"></span><span class="cnt">${fmt0(arr.length)} موظف</span>
      </div>
      <div class="tblwrap"><table class="dtbl"><thead><tr>
          ${thSort('empNo', 'رقم الموظف')}${thSort('name', 'الاسم بالكامل')}${thSort('phone', 'الهاتف')}${thSort('job', 'الوظيفة')}${thSort('hireDate', 'تاريخ التعيين')}${thSort('salary', 'الراتب الأساسي', 'num')}${thSort('username', 'اسم المستخدم')}${thSort('level', 'الصلاحية / المستوى')}<th>الحالة</th><th>ساعات الدوام</th><th>البصمة</th><th>لوحة التحكم</th>
        </tr></thead><tbody>
        ${arr.map(u => `<tr>
          <td class="num">${esc(u.empNo || u.id)}</td><td><b>${esc(u.name)}</b></td>
          <td style="direction:ltr;text-align:right">${esc(u.phone || '—')}</td><td>${esc(u.job || '—')}</td><td>${esc(u.hireDate ? arDate(u.hireDate) : '—')}</td>
          <td class="num">${fmt(u.salary || 0)}</td><td style="direction:ltr;text-align:right">${esc(u.username || '—')}</td>
          <td><span class="badge ${u.isAdmin ? 'gold' : u.level === 'مدير المحل' ? 'blue' : 'gray'}">${esc(u.level || (u.isAdmin ? 'مدير النظام' : '—'))}</span></td>
          <td><span class="badge ${u.active !== false ? 'green' : 'red'}">${u.active !== false ? 'نشط' : 'موقوف'}</span></td>
          <td style="direction:ltr" class="small">${esc(u.shiftStart || '—')} ← ${esc(u.shiftEnd || '—')}</td>
          <td>${u.fp ? '<span class="badge green">مسجلة</span>' : '<span class="badge gray">غير مسجلة</span>'}</td>
          <td class="acts"><div class="act-row">
            <button class="gbtn green iconbtn" data-eact="edit" data-id="${u.id}" title="تعديل" type="button">${IC.edit}</button>
            <button class="gbtn gold iconbtn" data-eact="perms" data-id="${u.id}" title="الصلاحيات" type="button">${IC.lock}</button>
            <button class="gbtn dark iconbtn" data-eact="fp" data-id="${u.id}" title="البصمة" type="button">${IC.fingerprint}</button>
            ${u.id !== 1 && u.id !== session.userId ? `<button class="gbtn red iconbtn" data-eact="del" data-id="${u.id}" title="حذف" type="button">${IC.trash}</button>` : ''}
          </div></td></tr>`).join('') || `<tr><td colspan="12" class="empty">لا يوجد موظفون مسجلون</td></tr>`}
      </tbody></table></div></div>`;
    const qI = body.querySelector('#empQ'); if (qI) qI.addEventListener('input', e => { F.q = e.target.value; renderEmployees(); const el = body.querySelector('#empQ'); if (el){ el.focus(); el.setSelectionRange(el.value.length, el.value.length); } });
    body.querySelectorAll('[data-eact]').forEach(b => b.addEventListener('click', () => {
      const u = state.users.find(x => x.id === +b.dataset.id); if (!u) return;
      if (b.dataset.eact === 'edit') openEmployeeModal(u, () => render());
      else if (b.dataset.eact === 'perms'){ F.tab = 'permissions'; F.selEmp = u.id; render(); }
      else if (b.dataset.eact === 'fp') openFingerprintModal(u.id, () => render());
      else if (b.dataset.eact === 'del'){
        if (u.isAdmin && u.id === 1) return toast('لا يمكن حذف حساب المدير الرئيسي', 'err');
        if (!requirePerm('employees', 'delete', 'الحذف')) return;
        const refs = state.attendance.some(a => a.userId === u.id) || state.payrolls.some(p => p.userId === u.id) || state.invoices.some(v => v.employeeId === u.id);
        confirmDialog({ title:'حذف موظف', headline:'حذف الموظف «' + u.name + '»', danger:true, icon:'trash', okText:'حذف', text: refs ? 'الموظف لديه سجلات (حضور/فواتير/مرتبات) — يُفضل إيقافه بدلاً من حذفه. هل تريد الحذف نهائياً؟' : 'سيتم حذف بيانات الموظف نهائياً.' }).then(ok => {
          if (!ok) return;
          const i = state.users.findIndex(x => x.id === u.id); const old = { name: u.name, username: u.username, phone: u.phone, level: u.level }; state.users.splice(i, 1);
          logOp('حذف', 'الموظفون والصلاحيات', `حذف موظف: ${u.name} — ${u.username}`, old, '');
          playSound('delete'); toast('تم حذف الموظف', 'ok'); renderEmployees(); refreshNavLocks();
        });
      }
    }));
  }

  /* ----- الصلاحيات ----- */
  function renderPermissions(){
    if (!state.users.length){ body.innerHTML = `<div class="panel"><div class="empty-state">لا يوجد موظفون</div></div>`; return; }
    if (!F.selEmp || !state.users.some(u => u.id === +F.selEmp)) F.selEmp = (state.users.find(u => !u.isAdmin) || state.users[0]).id;
    const sel = state.users.find(u => u.id === +F.selEmp);
    body.innerHTML = `<div class="emp-layout">
      <div class="emp-side">
        <div style="font-weight:900;font-size:13px;padding:6px 8px;color:#7c5d0d">${IC.users} قائمة الموظفين</div>
        ${state.users.map(u => `<button class="emp-item ${u.id === sel.id ? 'active' : ''}" data-sel="${u.id}" type="button"><span class="ei-av">${esc((u.name || '؟').trim().charAt(0))}</span><span><b>${esc(u.name)}</b><br><small class="muted">${esc(u.level || '')}</small></span></button>`).join('')}
      </div>
      <div>
        <div class="emp-info-bar">
          <div class="eib"><small>الموظف</small><span>${esc(sel.name)}</span></div>
          <div class="eib"><small>رقم الموظف</small><span>${esc(sel.empNo || sel.id)}</span></div>
          <div class="eib"><small>الوظيفة</small><span>${esc(sel.job || '—')}</span></div>
          <div class="eib"><small>المستوى</small><span>${esc(sel.level || '—')}</span></div>
          <div class="eib"><small>اسم المستخدم</small><span style="direction:ltr;display:inline-block">${esc(sel.username)}</span></div>
          <div class="eib"><small>الحالة</small><span>${sel.active !== false ? 'نشط' : 'موقوف'}</span></div>
        </div>
        <div id="permArea"></div>
      </div>
    </div>`;
    body.querySelectorAll('[data-sel]').forEach(b => b.addEventListener('click', () => { F.selEmp = +b.dataset.sel; renderPermissions(); }));
    const area = body.querySelector('#permArea');
    if (sel.isAdmin || sel.level === 'مدير النظام'){
      area.innerHTML = `<div class="panel"><div class="empty-state"><div class="es-ic">${IC.lock}</div><b>مدير النظام — جميع الصلاحيات مفعّلة بالكامل</b><div class="mt8">هذا الحساب يملك كل صلاحيات الأقسام والقيود المالية ولا يمكن تقييده.</div></div></div>`;
      return;
    }
    const p = sel.perms || levelPerms(sel.level || 'موظف عادي');
    const sec = p.sections || {}; const fl = p.flags || {};
    area.innerHTML = `<div class="panel gold-line">
      <h3 class="sec">${IC.lock} جدول الصلاحيات — ${esc(sel.name)} <span class="sub">مربعات اختيار لكل قسم: عرض / إضافة / تعديل / حذف / طباعة</span></h3>
      <div class="toolbar">
        <button class="gbtn green sm" id="pmAll" type="button">${IC.check} تحديد الكل</button>
        <button class="gbtn ghost sm" id="pmNone" type="button">${IC.x} إلغاء الكل</button>
        <button class="gbtn gold sm" id="pmCopy" type="button">${IC.copy} نسخ صلاحيات موظف آخر</button>
        <button class="gbtn blue sm" id="pmLevel" type="button">${IC.refresh} إعادة تعيين حسب المستوى (${esc(sel.level || '')})</button>
        <span class="spacer"></span>
        <button class="gbtn green sm" id="pmSave" type="button">${IC.save} حفظ الصلاحيات</button>
      </div>
      <div class="tblwrap mb14"><table class="perm-table" id="permTbl">
        <thead><tr><th>القسم / الصلاحية</th>${ACTS.map(([k, l]) => `<th>${l}</th>`).join('')}<th>تحديد الصف</th></tr></thead>
        <tbody>
          ${SECS.map(([k, l]) => `<tr>
            <td><b>${l}</b></td>
            ${ACTS.map(([a]) => `<td><input type="checkbox" data-sec="${k}" data-act="${a}" ${sec[k] && sec[k][a] ? 'checked' : ''}></td>`).join('')}
            <td><input type="checkbox" data-rowall="${k}" title="تحديد كل صلاحيات هذا القسم"></td>
          </tr>`).join('')}
        </tbody></table></div>
      <h3 class="sec">${IC.alert} القيود المالية والحماية <span class="sub">تُطبق فعلياً على كل الشاشات والعمليات</span></h3>
      <div class="chk-grid mb14">
        ${FLAGS.map(([k, l]) => `<label class="chk ${fl[k] ? 'on' : ''}"><input type="checkbox" data-flag="${k}" ${fl[k] ? 'checked' : ''}>${l}</label>`).join('')}
        <label class="chk ${(+fl.maxDiscount >= 0) ? 'on' : ''}" style="cursor:default"><span style="white-space:nowrap">حد الخصم المسموح %</span><input type="number" id="pmMaxDisc" min="-1" max="100" value="${fl.maxDiscount === undefined ? -1 : fl.maxDiscount}" style="width:70px;height:30px;border:1px solid #c9cfd7;border-radius:8px;padding:0 6px;font-weight:800"><span class="small muted">(-1 = بدون حد)</span></label>
      </div>
      <div class="rep-note">ملاحظات: «إخفاء سعر الشراء/هامش الربح» يمنع الموظف من رؤية التكلفة والأرباح في المخزون والفواتير والتقارير — «منع البيع بأقل من التكلفة» و«حد الخصم» يتم التحقق منهما عند حفظ فاتورة البيع — «منع حذف الفواتير بعد اعتمادها» يلغي زر الحذف — «منع اعتماد المرتجعات دون موافقة المدير» يمنع تنفيذ المرتجع للموظف.</div>
    </div>`;
    area.querySelectorAll('[data-flag], .chk input').forEach(c => c.addEventListener('change', () => { const lab = c.closest('label.chk'); if (lab) lab.classList.toggle('on', !!c.checked); }));
    area.querySelectorAll('[data-rowall]').forEach(c => c.addEventListener('change', () => { area.querySelectorAll(`[data-sec="${c.dataset.rowall}"]`).forEach(x => x.checked = c.checked); }));
    area.querySelector('#pmAll').onclick = () => { area.querySelectorAll('#permTbl input[type=checkbox]').forEach(x => x.checked = true); };
    area.querySelector('#pmNone').onclick = () => { area.querySelectorAll('#permTbl input[type=checkbox]').forEach(x => x.checked = false); };
    area.querySelector('#pmLevel').onclick = () => {
      const lp = levelPerms(sel.level || 'موظف عادي');
      area.querySelectorAll('[data-sec][data-act]').forEach(c => c.checked = !!(lp.sections[c.dataset.sec] && lp.sections[c.dataset.sec][c.dataset.act]));
      area.querySelectorAll('[data-flag]').forEach(c => { c.checked = !!lp.flags[c.dataset.flag]; const lab = c.closest('label.chk'); if (lab) lab.classList.toggle('on', c.checked); });
      area.querySelector('#pmMaxDisc').value = lp.flags.maxDiscount === undefined ? -1 : lp.flags.maxDiscount;
      toast('تمت إعادة التعيين حسب المستوى — اضغط حفظ الصلاحيات', 'info');
    };
    area.querySelector('#pmCopy').onclick = () => {
      const others = state.users.filter(u => u.id !== sel.id && !u.isAdmin);
      if (!others.length) return toast('لا يوجد موظفون آخرون لنسخ الصلاحيات منهم', 'warn');
      openModal({
        title: 'نسخ صلاحيات موظف إلى: ' + sel.name, icon: 'copy', size: 'sm',
        body: `<div class="fld"><label>انسخ الصلاحيات من الموظف</label><select id="cpSrc">${others.map(u => `<option value="${u.id}">${esc(u.name)} — ${esc(u.level || '')}</option>`).join('')}</select></div><div class="rep-note">سيتم نسخ الصلاحيات التفصيلية والقيود المالية من الموظف المحدد إلى «${esc(sel.name)}» بعد الحفظ.</div>`,
        footer: `<button class="gbtn ghost sm" data-cancel type="button">إلغاء</button><button class="gbtn green sm" data-copy type="button">${IC.copy} نسخ الصلاحيات</button>`,
        onMount(ref){
          ref.foot.querySelector('[data-cancel]').onclick = () => ref.close();
          ref.foot.querySelector('[data-copy]').onclick = () => {
            const src = state.users.find(u => u.id === +ref.modal.querySelector('#cpSrc').value); if (!src) return;
            sel.perms = JSON.parse(JSON.stringify(src.perms || levelPerms(src.level || 'موظف عادي')));
            logOp('تعديل', 'الصلاحيات', `نسخ صلاحيات ${src.name} إلى ${sel.name}`, '', { from: src.name, to: sel.name });
            playSound('save'); toast('تم نسخ الصلاحيات — راجعها ثم اضغط حفظ الصلاحيات', 'ok'); ref.close(); renderPermissions();
          };
        }
      });
    };
    area.querySelector('#pmSave').onclick = () => {
      if (!requirePerm('employees', 'edit', 'التعديل')) return;
      const old = JSON.parse(JSON.stringify(sel.perms || {}));
      const sections = {};
      SECS.forEach(([k]) => { sections[k] = {}; ACTS.forEach(([a]) => { sections[k][a] = !!area.querySelector(`[data-sec="${k}"][data-act="${a}"]`).checked; }); });
      const flags = {};
      area.querySelectorAll('[data-flag]').forEach(c => flags[c.dataset.flag] = !!c.checked);
      flags.maxDiscount = num(area.querySelector('#pmMaxDisc').value); if (flags.maxDiscount < 0) flags.maxDiscount = -1;
      sel.perms = { sections, flags };
      logOp('تعديل', 'الصلاحيات', `تعديل صلاحيات الموظف: ${sel.name}`, old, sel.perms);
      playSound('save'); toast('تم حفظ صلاحيات ' + sel.name + ' — تُطبق فوراً', 'ok');
    };
  }

  /* ----- الحضور والانصراف ----- */
  function renderAttendance(){
    const m = F.attMonth || today().slice(0, 7);
    const empF = F.attEmp || 'all';
    let arr = state.attendance.slice();
    if (m) arr = arr.filter(a => String(a.date).slice(0, 7) === m);
    if (empF !== 'all') arr = arr.filter(a => a.userId === +empF);
    arr.sort((a, b) => (b.date || '').localeCompare(a.date || '') || b.id - a.id);
    const todayAtt = state.attendance.filter(a => a.date === today());
    const lateToday = todayAtt.filter(a => num(a.lateMin) > 0).length;
    const openNow = state.attendance.filter(a => !a.outTs).length;
    const monthHours = state.attendance.filter(a => String(a.date).slice(0, 7) === m && a.outTs).reduce((s, a) => s + (new Date(a.outTs) - new Date(a.inTs)) / 3600000, 0);
    const hhmm = ts => ts ? arTime(ts) : '—';
    const hrs = a => a.outTs ? ((new Date(a.outTs) - new Date(a.inTs)) / 3600000).toFixed(2) : '—';
    body.innerHTML = `<div class="cards">
        <div class="stat g"><div class="s-ic">${IC.clock}</div><div><div class="s-val">${fmt0(todayAtt.length)}</div><div class="s-lbl">حضور اليوم (تلقائي بتسجيل الدخول)</div></div></div>
        <div class="stat r"><div class="s-ic">${IC.alert}</div><div><div class="s-val">${fmt0(lateToday)}</div><div class="s-lbl">متأخرون اليوم</div></div></div>
        <div class="stat gold"><div class="s-ic">${IC.power}</div><div><div class="s-val">${fmt0(openNow)}</div><div class="s-lbl">دوام مفتوح (بدون انصراف)</div></div></div>
        <div class="stat k"><div class="s-ic">${IC.calendar}</div><div><div class="s-val">${monthHours.toFixed(1)}</div><div class="s-lbl">ساعات العمل هذا الشهر</div></div></div>
      </div>
      <div class="panel tight">
        <div class="toolbar" style="margin-bottom:10px">
          <select id="attEmpF"><option value="all">كل الموظفين</option>${state.users.map(u => `<option value="${u.id}" ${+empF === u.id ? 'selected' : ''}>${esc(u.name)}</option>`).join('')}</select>
          <input type="month" id="attMonth" class="mini-input" value="${esc(m)}">
          <span class="spacer"></span>
          <button class="gbtn green sm" id="attFpBtn" type="button">${IC.fingerprint} تسجيل حضور / انصراف بالبصمة</button>
          <button class="gbtn red sm" id="attDelSel" type="button">${IC.trash} حذف المحدد</button>
          <button class="gbtn blue sm" id="attCsv" type="button">${IC.download} Excel</button>
        </div>
        <div class="tblwrap"><table class="dtbl"><thead><tr>
          <th style="width:36px"><input type="checkbox" id="attAll" title="تحديد الكل"></th>
          ${thSort('name', 'الموظف')}${thSort('date', 'التاريخ')}<th>وقت الحضور</th><th>وقت الانصراف</th>${thSort('lateMin', 'التأخير (دقيقة)', 'num')}<th class="num">الإضافي (دقيقة)</th><th class="num">عدد الساعات</th><th>الحالة</th><th>الطريقة</th>
        </tr></thead><tbody>
        ${arr.map(a => `<tr>
          <td><input type="checkbox" class="att-chk" data-id="${a.id}"></td>
          <td><b>${esc(a.name)}</b></td><td>${esc(arDate(a.date))} <span class="small muted">${esc(weekdayAr(a.date))}</span></td>
          <td>${hhmm(a.inTs)}</td><td>${a.outTs ? hhmm(a.outTs) : '<span class="badge gold">لم يسجل خروج</span>'}</td>
          <td class="num">${num(a.lateMin) ? `<span class="badge red">${fmt0(a.lateMin)}</span>` : '<span class="badge green">0</span>'}</td>
          <td class="num">${num(a.overtimeMin) ? fmt0(a.overtimeMin) : '—'}</td>
          <td class="num">${hrs(a)}</td>
          <td><span class="badge ${a.outTs ? 'green' : 'gold'}">${a.outTs ? 'مكتمل' : 'مفتوح'}</span></td>
          <td>${esc(a.via || 'تسجيل دخول تلقائي')}</td></tr>`).join('') || `<tr><td colspan="10" class="empty">لا توجد سجلات حضور لهذا الشهر</td></tr>`}
        </tbody></table></div>
        <div class="rep-note">الحضور والانصراف يُسجَّل تلقائياً عند تسجيل الدخول والخروج من البرنامج، ويُحسب التأخير مقارنة بساعة فتح الجهاز المحددة لكل موظف (الموظفون ← تعديل ← ساعة فتح/غلق الجهاز).</div>
      </div>`;
    const q = body.querySelector('#attMonth'); if (q) q.addEventListener('change', e => { F.attMonth = e.target.value; renderAttendance(); });
    const ef = body.querySelector('#attEmpF'); if (ef) ef.addEventListener('change', e => { F.attEmp = e.target.value; renderAttendance(); });
    body.querySelector('#attFpBtn').onclick = () => openFingerprintModal(+empF !== +empF ? null : (empF !== 'all' ? +empF : null), () => renderAttendance());
    body.querySelector('#attAll').onchange = e => body.querySelectorAll('.att-chk').forEach(c => c.checked = e.target.checked);
    body.querySelector('#attDelSel').onclick = () => {
      if (!isAdmin()) return toast('حذف سجلات الحضور للمدير فقط', 'err');
      const ids = Array.from(body.querySelectorAll('.att-chk:checked')).map(c => +c.dataset.id);
      if (!ids.length) return toast('حدد سجلاً واحداً أو استخدم «تحديد الكل»', 'warn');
      confirmDialog({ title:'حذف سجلات حضور', headline:'حذف ' + ids.length + ' سجل', danger:true, icon:'trash', okText:'حذف', text:'سيتم حذف السجلات المحددة نهائياً.' }).then(ok => {
        if (!ok) return;
        state.attendance = state.attendance.filter(a => !ids.includes(a.id));
        logOp('حذف', 'الحضور', `حذف ${ids.length} سجل حضور`, '', ids);
        playSound('delete'); toast('تم حذف السجلات المحددة', 'ok'); renderAttendance();
      });
    };
    body.querySelector('#attCsv').onclick = () => exportCSV('الحضور_والانصراف.csv', ['الموظف', 'التاريخ', 'الحضور', 'الانصراف', 'التأخير (دقيقة)', 'الإضافي', 'الساعات', 'الحالة'],
      arr.map(a => [a.name, a.date, hhmm(a.inTs), a.outTs ? hhmm(a.outTs) : '', a.lateMin || 0, a.overtimeMin || 0, hrs(a), a.outTs ? 'مكتمل' : 'مفتوح']));
  }

  /* ----- المرتبات والسلف والخصومات ----- */
  function renderPayroll(){
    const m = F.salMonth || today().slice(0, 7);
    const arr = state.payrolls.filter(p => (p.month || '') === m).slice().sort((a, b) => b.id - a.id);
    const sum = t => arr.filter(p => p.type === t).reduce((s, p) => s + num(p.amount), 0);
    const users = state.users;
    body.innerHTML = `<div class="cards">
        <div class="stat g"><div class="s-ic">${IC.cash}</div><div><div class="s-val">${fmt(sum('راتب'))}</div><div class="s-lbl">المرتبات المصروفة (${esc(m)})</div></div></div>
        <div class="stat"><div class="s-ic">${IC.wallet}</div><div><div class="s-val">${fmt(sum('سلفة'))}</div><div class="s-lbl">السلف</div></div></div>
        <div class="stat r"><div class="s-ic">${IC.percent}</div><div><div class="s-val">${fmt(sum('خصم'))}</div><div class="s-lbl">الخصومات</div></div></div>
        <div class="stat k"><div class="s-ic">${IC.users}</div><div><div class="s-val">${fmt(users.reduce((s, u) => s + num(u.salary || 0), 0))}</div><div class="s-lbl">إجمالي الرواتب الأساسية</div></div></div>
      </div>
      <div class="panel tight">
        <div class="toolbar" style="margin-bottom:10px">
          <input type="month" id="salMonth" class="mini-input" value="${esc(m)}">
          <span class="spacer"></span>
          <button class="gbtn green sm" id="paySalary" type="button">${IC.plus} صرف راتب</button>
          <button class="gbtn gold sm" id="payAdv" type="button">${IC.plus} سلفة</button>
          <button class="gbtn red sm" id="payDed" type="button">${IC.plus} خصم</button>
        </div>
        <div class="tblwrap mb14"><table class="dtbl"><thead><tr><th>#</th><th>الموظف</th><th>النوع</th><th>الشهر</th><th class="num">المبلغ</th><th>التاريخ</th><th>ملاحظات</th><th>بواسطة</th><th></th></tr></thead><tbody>
          ${arr.map(p => `<tr><td class="num">${p.id}</td><td><b>${esc(p.name)}</b></td><td><span class="badge ${p.type === 'راتب' ? 'green' : p.type === 'سلفة' ? 'gold' : 'red'}">${esc(p.type)}</span></td><td>${esc(p.month || '—')}</td><td class="num" style="font-weight:900">${fmt(p.amount)}</td><td>${esc(arDate(p.date))}</td><td>${esc(p.notes || '—')}</td><td>${esc(p.by || '—')}</td>
            <td>${isAdmin() ? `<button class="gbtn red iconbtn" data-pdel="${p.id}" title="حذف" type="button">${IC.trash}</button>` : ''}</td></tr>`).join('') || `<tr><td colspan="9" class="empty">لا توجد حركات مرتبات لهذا الشهر</td></tr>`}
        </tbody></table></div>
        <div class="panel tight"><h3 class="sec">${IC.users} صافي مستحق الموظفين — ${esc(m)}</h3>
          <div class="tblwrap"><table class="dtbl"><thead><tr><th>الموظف</th><th class="num">الراتب الأساسي</th><th class="num">السلف</th><th class="num">الخصومات</th><th class="num">المرتبات المصروفة</th><th class="num">الصافي المستحق</th></tr></thead><tbody>
            ${users.map(u => { const p = arr.filter(x => x.userId === u.id); const adv = p.filter(x => x.type === 'سلفة').reduce((s, x) => s + num(x.amount), 0); const ded = p.filter(x => x.type === 'خصم').reduce((s, x) => s + num(x.amount), 0); const sal = p.filter(x => x.type === 'راتب').reduce((s, x) => s + num(x.amount), 0); return `<tr><td><b>${esc(u.name)}</b></td><td class="num">${fmt(u.salary || 0)}</td><td class="num">${fmt(adv)}</td><td class="num">${fmt(ded)}</td><td class="num">${fmt(sal)}</td><td class="num" style="font-weight:900;color:#07542f">${fmt(Math.max(0, num(u.salary || 0) - adv - ded))}</td></tr>`; }).join('')}
          </tbody></table></div>
        </div>
      </div>`;
    body.querySelector('#salMonth').addEventListener('change', e => { F.salMonth = e.target.value; renderPayroll(); });
    const openPay = type => {
      const users2 = state.users.filter(u => u.active !== false);
      if (!users2.length) return toast('لا يوجد موظفون', 'warn');
      openModal({
        title: type === 'راتب' ? 'صرف راتب' : type === 'سلفة' ? 'صرف سلفة لموظف' : 'تسجيل خصم على موظف', icon: 'cash', size: 'sm', esc: false,
        body: `<div class="fgrid">
          <div class="fld c12"><label>الموظف <span class="req">*</span></label><select id="pyEmp">${users2.map(u => `<option value="${u.id}">${esc(u.name)} — ${esc(u.job || '')}</option>`).join('')}</select></div>
          <div class="fld c6"><label>المبلغ <span class="req">*</span></label><input id="pyAmount" type="number" step="0.01" min="0" class="big"></div>
          <div class="fld c6"><label>الشهر</label><input id="pyMonth" type="month" value="${esc(today().slice(0, 7))}"></div>
          <div class="fld c6"><label>التاريخ</label><input id="pyDate" type="date" value="${today()}"></div>
          <div class="fld c12"><label>ملاحظات</label><input id="pyNotes" placeholder="اختياري"></div>
        </div>${type !== 'خصم' ? '<div class="rep-note">سيتم خصم المبلغ من الخزنة تلقائياً (نقدي) وتسجيله في التقارير.</div>' : '<div class="rep-note">الخصم يُسجل على الموظف ويُخصم من صافي المستحق دون تأثير مباشر على الخزنة.</div>'}`,
        footer: `<button class="gbtn ghost sm" data-cancel type="button">إلغاء</button><button class="gbtn green sm" data-save type="button">${IC.save} حفظ</button>`,
        onMount(ref){
          ref.foot.querySelector('[data-cancel]').onclick = () => ref.close();
          ref.foot.querySelector('[data-save]').onclick = () => {
            const u = state.users.find(x => x.id === +ref.modal.querySelector('#pyEmp').value);
            const amount = num(ref.modal.querySelector('#pyAmount').value);
            if (!u) return toast('اختر الموظف', 'err');
            if (amount <= 0) return toast('أدخل مبلغاً صحيحاً', 'err');
            const rec = { id: nid('payroll'), userId: u.id, name: u.name, type, amount: round2(amount), month: ref.modal.querySelector('#pyMonth').value || today().slice(0, 7), date: ref.modal.querySelector('#pyDate').value || today(), notes: ref.modal.querySelector('#pyNotes').value.trim(), by: curUser() ? curUser().name : '', ts: nowTs() };
            state.payrolls.push(rec);
            if (type !== 'خصم') treasuryAdd({ dir:'out', amount, method:'cash', source: type === 'راتب' ? 'رواتب' : 'سلف موظفين', refId: rec.id, refNo: 'PAY-' + rec.id, desc: `${type}: ${u.name} — ${rec.month}`, date: rec.date });
            logOp('إضافة', 'الموظفون والصلاحيات', `${type === 'راتب' ? 'صرف راتب' : type === 'سلفة' ? 'صرف سلفة' : 'خصم'} — ${u.name} — ${fmt(amount)} ج.م — ${rec.month}`, '', rec);
            playSound('save'); toast('تم تسجيل ' + type + ' للموظف ' + u.name, 'ok'); ref.close(); renderPayroll();
          };
        }
      });
    };
    body.querySelector('#paySalary').onclick = () => openPay('راتب');
    body.querySelector('#payAdv').onclick = () => openPay('سلفة');
    body.querySelector('#payDed').onclick = () => openPay('خصم');
    body.querySelectorAll('[data-pdel]').forEach(b => b.addEventListener('click', () => {
      const p = state.payrolls.find(x => x.id === +b.dataset.pdel); if (!p) return;
      confirmDialog({ title:'حذف حركة مرتب', headline:`حذف ${p.type} — ${p.name} — ${fmt(p.amount)}`, danger:true, icon:'trash', okText:'حذف', text:'سيتم عكس أثرها على الخزنة إن كانت مصروفة.' }).then(ok => {
        if (!ok) return;
        if (p.type !== 'خصم') removeTreasuryByRef(p.id, p.type === 'راتب' ? 'رواتب' : 'سلف موظفين');
        const i = state.payrolls.findIndex(x => x.id === p.id); state.payrolls.splice(i, 1);
        logOp('حذف', 'الموظفون والصلاحيات', `حذف ${p.type} — ${p.name} — ${fmt(p.amount)}`, p, '');
        playSound('delete'); toast('تم حذف الحركة', 'ok'); renderPayroll();
      });
    }));
  }

  /* ----- سجل الدخول والعمليات ----- */
  function renderAudit(){
    let arr = state.audit.slice().reverse();
    if (F.audAction !== 'all') arr = arr.filter(a => a.action === F.audAction);
    if (F.audUser !== 'all') arr = arr.filter(a => +a.userId === +F.audUser);
    if (F.audFrom) arr = arr.filter(a => (a.date || a.ts.slice(0, 10)) >= F.audFrom);
    if (F.audTo) arr = arr.filter(a => (a.date || a.ts.slice(0, 10)) <= F.audTo);
    const q = (F.audQ || '').trim().toLowerCase();
    if (q) arr = arr.filter(a => [a.text, a.userName, a.action, a.entity, a.newV, a.oldV].some(v => String(v || '').toLowerCase().includes(q)));
    const actions = Array.from(new Set(state.audit.map(a => a.action)));
    const cut = s => { s = String(s || ''); return s.length > 70 ? s.slice(0, 70) + '…' : s; };
    body.innerHTML = `<div class="panel tight">
      <div class="toolbar" style="margin-bottom:10px">
        <div class="search">${IC.search}<input id="audQ" placeholder="بحث في التفاصيل أو الموظف أو العملية" value="${esc(F.audQ || '')}"></div>
        <select id="audAction"><option value="all">كل العمليات</option>${actions.map(a => `<option ${F.audAction === a ? 'selected' : ''}>${esc(a)}</option>`).join('')}</select>
        <select id="audUser"><option value="all">كل المستخدمين</option>${state.users.map(u => `<option value="${u.id}" ${+F.audUser === u.id ? 'selected' : ''}>${esc(u.name)}</option>`).join('')}</select>
        <input type="date" id="audFrom" class="mini-input" value="${esc(F.audFrom || '')}" title="من">
        <input type="date" id="audTo" class="mini-input" value="${esc(F.audTo || '')}" title="إلى">
        <span class="spacer"></span>
        <button class="gbtn red sm" id="audDel" type="button">${IC.trash} حذف المحدد</button>
        <button class="gbtn blue sm" id="audCsv" type="button">${IC.download} Excel</button>
      </div>
      <div class="tblwrap" style="max-height:62vh;overflow:auto"><table class="dtbl"><thead><tr>
        <th style="width:36px"><input type="checkbox" id="audAll" title="تحديد الكل"></th><th>التاريخ والوقت</th><th>الموظف</th><th>العملية</th><th>القسم</th><th>التفاصيل</th><th>القيمة القديمة</th><th>القيمة الجديدة</th><th>المزامنة</th><th>المشاهدة</th>
      </tr></thead><tbody>
      ${arr.slice(0, 400).map(a => {
        const readers = Object.keys(a.readBy || {}).map(k => { const u = state.users.find(x => x.id === +k); return u ? u.name : '#' + k; });
        return `<tr>
          <td><input type="checkbox" class="aud-chk" data-id="${a.id}"></td>
          <td class="small">${esc(arDate(a.ts, true))}</td><td><b>${esc(a.userName || '—')}</b></td>
          <td><span class="badge ${a.action === 'حذف' ? 'red' : a.action === 'إضافة' ? 'green' : a.action === 'تعديل' ? 'gold' : 'dark'}">${esc(a.action || '—')}</span></td>
          <td>${esc(a.entity || '—')}</td>
          <td style="white-space:normal;min-width:220px" title="${esc(a.text)}">${esc(cut(a.text))}</td>
          <td class="small muted" title="${esc(a.oldV)}">${esc(cut(a.oldV) || '—')}</td>
          <td class="small muted" title="${esc(a.newV)}">${esc(cut(a.newV) || '—')}</td>
          <td><span class="badge ${a.synced ? 'blue' : 'gray'}">${a.synced ? 'تمت المزامنة' : 'لم تتم'}</span></td>
          <td class="small">${readers.length ? esc(readers.slice(0, 2).join('، ')) + (readers.length > 2 ? ' +' + (readers.length - 2) : '') : 'لم تتم المشاهدة'}</td>
        </tr>`;
      }).join('') || `<tr><td colspan="10" class="empty">لا توجد عمليات مسجلة مطابقة</td></tr>`}
      </tbody></table></div>
      <div class="rep-note">سجل الرقابة: يسجل تلقائياً من أضاف/عدل/حذف، من غيّر الأسعار، من قبض أو صرف، تاريخ ووقت كل حركة، القيمة القديمة والجديدة، تسجيل الدخول والخروج، محاولات الدخول غير المصرح بها.</div>
    </div>`;
    const bind = (sel, ev, fn) => { const el = body.querySelector(sel); if (el) el.addEventListener(ev, fn); };
    bind('#audQ', 'input', e => { F.audQ = e.target.value; renderAudit(); const el = body.querySelector('#audQ'); if (el){ el.focus(); el.setSelectionRange(el.value.length, el.value.length); } });
    bind('#audAction', 'change', e => { F.audAction = e.target.value; renderAudit(); });
    bind('#audUser', 'change', e => { F.audUser = e.target.value; renderAudit(); });
    bind('#audFrom', 'change', e => { F.audFrom = e.target.value; renderAudit(); });
    bind('#audTo', 'change', e => { F.audTo = e.target.value; renderAudit(); });
    bind('#audAll', 'change', e => body.querySelectorAll('.aud-chk').forEach(c => c.checked = e.target.checked));
    bind('#audDel', 'click', () => {
      if (!isAdmin()) return toast('حذف سجل العمليات للمدير فقط', 'err');
      const ids = Array.from(body.querySelectorAll('.aud-chk:checked')).map(c => +c.dataset.id);
      if (!ids.length) return toast('حدد عملية واحدة أو استخدم «تحديد الكل»', 'warn');
      confirmDialog({ title:'حذف سجلات', headline:'حذف ' + ids.length + ' سجل عملية', danger:true, icon:'trash', okText:'حذف', text:'سيتم حذف السجلات المحددة من سجل الرقابة نهائياً.' }).then(ok => {
        if (!ok) return;
        state.audit = state.audit.filter(a => !ids.includes(a.id));
        persist(); updateBell(); toast('تم حذف السجلات المحددة', 'ok'); renderAudit();
      });
    });
    bind('#audCsv', 'click', () => exportCSV('سجل_العمليات.csv', ['التاريخ', 'الموظف', 'العملية', 'القسم', 'التفاصيل', 'القديم', 'الجديد', 'المزامنة'], arr.map(a => [a.ts, a.userName, a.action, a.entity, a.text, a.oldV, a.newV, a.synced ? 'تمت' : 'لم تتم'])));
  }
  render();
};

/* ================= الرسايل ================= */
let _msgRefresh = null;
function refreshMessagesIfOpen(){ try{ if (_msgRefresh && ui.section === 'messages') _msgRefresh(); }catch(e){} }
VIEWS.messages = function(root){
  const F = ui.filters.messages = Object.assign({ tab:'compose', q:'', status:'all', channel:'all', tType:'customer', tGroup:'all', tSearch:'' }, ui.filters.messages || {});
  root.innerHTML = pageHead('messages') + `<div id="msgCards"></div>
    <div class="tabs" id="msgTabs">
      <button class="tab" data-t="compose" type="button">${IC.send} إرسال رسالة</button>
      <button class="tab" data-t="log" type="button">${IC.list} سجل الرسائل</button>
      <button class="tab" data-t="templates" type="button">${IC.edit} القوالب</button>
      <button class="tab" data-t="settings" type="button">${IC.gear} إعدادات المزود</button>
    </div>
    <div id="msgBody"></div>`;
  const $r = root, body = $r.querySelector('#msgBody');
  function syncTabs(){ $r.querySelectorAll('#msgTabs .tab').forEach(t => t.classList.toggle('active', t.dataset.t === F.tab)); }
  $r.querySelectorAll('#msgTabs .tab').forEach(t => t.addEventListener('click', () => { F.tab = t.dataset.t; syncTabs(); render(); }));
  setFab(null);
  function renderCards(){
    const all = state.messages;
    const sent = all.filter(m => m.status === 'sent').length, failed = all.filter(m => m.status === 'failed').length, pend = all.filter(m => m.status === 'pending').length;
    const todayM = all.filter(m => m.date === today()).length;
    const waOk = !!(S().msg.wa && S().msg.wa.endpoint), smsOk = !!(S().msg.sms && S().msg.sms.endpoint);
    $r.querySelector('#msgCards').innerHTML = `<div class="cards">
      <div class="stat g"><div class="s-ic">${IC.check}</div><div><div class="s-val">${fmt0(sent)}</div><div class="s-lbl">رسائل تم إرسالها فعلياً</div></div></div>
      <div class="stat r"><div class="s-ic">${IC.alert}</div><div><div class="s-val">${fmt0(failed)}</div><div class="s-lbl">رسائل فاشلة</div></div></div>
      <div class="stat gold"><div class="s-ic">${IC.clock}</div><div><div class="s-val">${fmt0(pend)}</div><div class="s-lbl">قيد الانتظار (تحتاج اتصال/مزود)</div></div></div>
      <div class="stat k"><div class="s-ic">${IC.calendar}</div><div><div class="s-val">${fmt0(todayM)}</div><div class="s-lbl">رسائل اليوم</div></div></div>
      <div class="stat ${waOk ? 'g' : 'k'}"><div class="s-ic">${IC.whatsapp}</div><div><div class="s-val" style="font-size:14px">${waOk ? 'WhatsApp API مفعّل' : 'WhatsApp API غير مضبوط'}</div><div class="s-lbl">مزود واتساب</div></div></div>
      <div class="stat ${smsOk ? 'g' : 'k'}"><div class="s-ic">${IC.sms}</div><div><div class="s-val" style="font-size:14px">${smsOk ? 'SMS مفعّل' : 'SMS غير مضبوط'}</div><div class="s-lbl">مزود الرسائل النصية</div></div></div>
    </div>`;
  }
  function render(){ syncTabs(); renderCards(); _msgRefresh = null; if (F.tab === 'compose') renderCompose(); else if (F.tab === 'log') { renderLog(); _msgRefresh = renderLog; } else if (F.tab === 'templates') renderTemplates(); else renderSettings(); }
  /* ----- إنشاء رسالة ----- */
  function renderCompose(){
    const checked = ui._msgChecked = ui._msgChecked || {};
    const arr = F.tType === 'customer' ? state.customers : state.suppliers;
    body.innerHTML = `<div class="split-2">
      <div class="panel gold-line">
        <h3 class="sec">${IC.users} المستلمون <span class="sub">تحديد عميل واحد — مورد واحد — مجموعة — الكل</span></h3>
        <div class="tabs" style="margin-bottom:8px" id="msgTTabs">
          <button class="tab ${F.tType === 'customer' ? 'active' : ''}" data-tt="customer" type="button">${IC.users} عملاء</button>
          <button class="tab ${F.tType === 'supplier' ? 'active' : ''}" data-tt="supplier" type="button">${IC.truck} موردون</button>
        </div>
        <div class="toolbar" style="margin-bottom:8px">
          <div class="search">${IC.search}<input id="msgTQ" placeholder="بحث بالاسم أو الهاتف" value="${esc(F.tSearch || '')}"></div>
        </div>
        <div class="chk-grid mb8" id="msgGroups">
          <button class="gbtn ghost sm" data-grp="all" type="button">تحديد الكل</button>
          <button class="gbtn ghost sm" data-grp="debtors" type="button">${F.tType === 'customer' ? 'العملاء المدينون (عليه)' : 'الموردون المستحق لهم (ليه)'}</button>
          <button class="gbtn ghost sm" data-grp="creditors" type="button">${F.tType === 'customer' ? 'العملاء أصحاب الأرصدة (ليه)' : 'الموردون المدينون لنا (عليه)'}</button>
          <button class="gbtn ghost sm" data-grp="none" type="button">إلغاء التحديد</button>
        </div>
        <div class="picker-list" id="msgContacts" style="max-height:300px"></div>
        <div class="rep-note" id="msgSelInfo">لم يتم تحديد مستلمين</div>
      </div>
      <div class="panel gold-line">
        <h3 class="sec">${IC.chat} نص الرسالة <span class="sub">الإرسال الفعلي عبر مزود معتمد (WhatsApp Business API / SMS)</span></h3>
        <div class="fld mb14"><label>نص الرسالة <span class="req">*</span></label><textarea id="msgText" style="min-height:120px" placeholder="اكتب نص الرسالة…">${esc((S().msg.templates && S().msg.templates.custom) || 'عزيزي العميل، ') }</textarea><span class="hint" id="msgCount"></span></div>
        <div class="fld mb14"><label>قناة الإرسال</label>
          <div class="radio-row">
            <label class="radio-pill"><input type="radio" name="msgCh" value="wa" checked> واتساب WhatsApp API</label>
            <label class="radio-pill"><input type="radio" name="msgCh" value="sms"> SMS</label>
            <label class="radio-pill"><input type="radio" name="msgCh" value="both"> القناتان معاً</label>
          </div>
        </div>
        <div class="form-actions" style="justify-content:flex-start">
          <button class="gbtn green lg" id="msgSend" type="button">${IC.send} إرسال الآن</button>
        </div>
        <div class="rep-note">يتم تحويل الأرقام المصرية تلقائياً إلى صيغة دولية (+20) — لا يتم الإرسال عبر فتح واتساب يدوياً بل عبر API المزود المضبوط في «إعدادات المزود» — عند عدم توفر الاتصال تبقى الرسائل «قيد الانتظار» وتُرسل تلقائياً عند عودة الاتصال.</div>
      </div>
    </div>`;
    const listEl = body.querySelector('#msgContacts'), infoEl = body.querySelector('#msgSelInfo');
    function visible(){
      let a = arr.slice();
      const q = (F.tSearch || '').trim().toLowerCase();
      if (q) a = a.filter(p => [p.name, p.phone].some(v => String(v || '').toLowerCase().includes(q)));
      return a;
    }
    function renderList(){
      const a = visible();
      listEl.innerHTML = a.map(p => {
        const bal = F.tType === 'customer' ? customerBalance(p.id) : supplierBalance(p.id);
        return `<label class="pick-row ${checked[p.id] ? 'sel' : ''}"><input type="checkbox" data-mchk="${p.id}" ${checked[p.id] ? 'checked' : ''}><span class="p-main"><b>${esc(p.name)}</b><small style="direction:ltr;display:inline-block">${esc(p.phone || 'بدون هاتف')}</small></span><span class="p-side">${Math.abs(bal) < 0.005 ? 'مسدد' : (bal > 0 ? 'عليه ' : 'ليه ') + fmt(Math.abs(bal))}</span></label>`;
      }).join('') || `<div class="empty-state" style="padding:22px 10px">لا يوجد ${F.tType === 'customer' ? 'عملاء' : 'موردون'} مسجلون</div>`;
      listEl.querySelectorAll('[data-mchk]').forEach(c => c.addEventListener('change', () => { const id = +c.dataset.mchk; if (c.checked){ checked[id] = F.tType; } else delete checked[id]; renderList(); updInfo(); }));
      updInfo();
    }
    function targets(){ return Object.keys(checked).filter(id => checked[id] === F.tType && (F.tType === 'customer' ? custById(id) : supById(id))).map(id => ({ id: +id, p: F.tType === 'customer' ? custById(id) : supById(id) })); }
    function updInfo(){ const t = targets(); infoEl.innerHTML = t.length ? `تم تحديد <b>${t.length}</b> مستلم — سيتم إرسال الرسالة إليهم عبر القناة المختارة` : 'لم يتم تحديد مستلمين'; }
    renderList();
    body.querySelectorAll('#msgTTabs .tab').forEach(t => t.addEventListener('click', () => { F.tType = t.dataset.tt; renderCompose(); }));
    body.querySelector('#msgTQ').addEventListener('input', e => { F.tSearch = e.target.value; renderList(); });
    body.querySelectorAll('#msgGroups [data-grp]').forEach(b => b.addEventListener('click', () => {
      const g = b.dataset.grp;
      if (g === 'none'){ Object.keys(checked).forEach(k => { if (checked[k] === F.tType) delete checked[k]; }); }
      else if (g === 'all'){ arr.forEach(p => checked[p.id] = F.tType); }
      else arr.forEach(p => {
        const bal = F.tType === 'customer' ? customerBalance(p.id) : supplierBalance(p.id);
        if (g === 'debtors' && bal > 0.005) checked[p.id] = F.tType;
        if (g === 'creditors' && bal < -0.005) checked[p.id] = F.tType;
      });
      renderList();
    }));
    const txt = body.querySelector('#msgText'), cnt = body.querySelector('#msgCount');
    const updCnt = () => cnt.textContent = 'عدد الأحرف: ' + txt.value.length + ' — متغيرات القوالب: {الاسم} {المبلغ} {رقم}';
    txt.addEventListener('input', updCnt); updCnt();
    body.querySelector('#msgSend').onclick = async () => {
      const list = targets().filter(t => t.p && t.p.phone);
      const text = txt.value.trim();
      if (!list.length) return toast('حدد مستلماً واحداً على الأقل (له رقم هاتف)', 'err');
      if (!text) return toast('اكتب نص الرسالة', 'err');
      const chSel = (body.querySelector('input[name=msgCh]:checked') || {}).value || 'wa';
      const channels = chSel === 'both' ? ['wa', 'sms'] : [chSel];
      const created = [];
      list.forEach(t => channels.forEach(ch => {
        const m = queueMessage({ toName: t.p.name, phone: t.p.phone, channel: ch, op: 'notify', opLabel: 'رسالة يدوية', text: fillTemplate(text, { 'الاسم': t.p.name, 'المبلغ': '', 'رقم': '' }), auto: false, partyType: F.tType, partyId: t.p.id, defer: true });
        created.push(m);
      }));
      const sendBtn = body.querySelector('#msgSend'); sendBtn.disabled = true; sendBtn.innerHTML = 'جاري الإرسال…';
      const results = await Promise.all(created.map(m => dispatchMessage(m)));
      persist();
      const sentN = created.filter(m => m.status === 'sent').length, failN = created.filter(m => m.status === 'failed').length, pendN = created.filter(m => m.status === 'pending').length;
      logOp('رسائل', 'الرسايل', `إرسال رسائل يدوية: ${created.length} رسالة — تم ${sentN} / فشل ${failN} / انتظار ${pendN}`, '', { total: created.length, sent: sentN, failed: failN, pending: pendN }, { silent: true });
      sendBtn.disabled = false; sendBtn.innerHTML = `${IC.send} إرسال الآن`;
      renderCards();
      const firstErr = created.find(m => m.error) ? created.find(m => m.error).error : '';
      centerDialog({
        icon: sentN ? 'check' : 'alert', tone: sentN ? '' : (failN ? 'r' : 'gold'), title: 'نتيجة إرسال الرسائل', winTitle: 'الرسايل',
        html: `<div class="cd-box"><b>إجمالي الرسائل:</b> ${created.length}<br><b>تم الإرسال فعلياً:</b> ${sentN}<br><b>فشل الإرسال:</b> ${failN}${firstErr ? '<br><b>سبب الفشل:</b> ' + esc(firstErr) : ''}<br><b>قيد الانتظار:</b> ${pendN}${pendN ? '<br><span class="small muted">' + esc(created.find(m => m.status === 'pending') ? created.find(m => m.status === 'pending').error : '') + '</span>' : ''}</div>`,
        buttons: [{ label: 'عرض سجل الرسائل', cls: 'gold', icon: 'list', onClick: () => { F.tab = 'log'; render(); } }, { label: 'إغلاق', cls: 'ghost' }]
      });
    };
  }
  /* ----- سجل الرسائل ----- */
  function renderLog(){
    let arr = state.messages.slice().reverse();
    if (F.status !== 'all') arr = arr.filter(m => m.status === F.status);
    if (F.channel !== 'all') arr = arr.filter(m => m.channel === F.channel);
    const q = (F.q || '').trim().toLowerCase();
    if (q) arr = arr.filter(m => [m.toName, m.phone, m.text, m.opLabel, m.error].some(v => String(v || '').toLowerCase().includes(q)));
    body.innerHTML = `<div class="panel tight">
      <div class="toolbar" style="margin-bottom:10px">
        <div class="search">${IC.search}<input id="mlQ" placeholder="بحث بالاسم أو الهاتف أو النص أو نوع العملية" value="${esc(F.q || '')}"></div>
        <select id="mlStatus"><option value="all">كل الحالات</option><option value="sent">تم الإرسال</option><option value="failed">فشل</option><option value="pending">قيد الانتظار</option></select>
        <select id="mlChannel"><option value="all">كل القنوات</option><option value="wa">واتساب</option><option value="sms">SMS</option></select>
        <span class="spacer"></span>
        <button class="gbtn ${S().msg.auto ? 'green' : 'red'} sm" id="mlAuto" type="button">${S().msg.auto ? IC.check + ' الإرسال التلقائي: يعمل' : IC.x + ' الإرسال التلقائي: متوقف'}</button>
        <button class="gbtn gold sm" id="mlRetrySel" type="button">${IC.refresh} إعادة إرسال المحدد</button>
        <button class="gbtn ghost sm" id="mlFlush" type="button">${IC.refresh} تحديث الحالات</button>
        <button class="gbtn red sm" id="mlDelSel" type="button">${IC.trash} حذف المحدد</button>
      </div>
      <div class="tblwrap" style="max-height:60vh;overflow:auto"><table class="dtbl"><thead><tr>
        <th style="width:36px"><input type="checkbox" id="mlAll" title="تحديد الكل"></th>
        <th>اسم العميل / المورد</th><th>رقم الهاتف</th><th>نوع العملية</th><th>القناة</th><th>حالة الإرسال</th><th>تاريخ الإرسال</th><th>نص الرسالة</th><th>لوحة التحكم</th>
      </tr></thead><tbody>
      ${arr.slice(0, 400).map(m => `<tr>
        <td><input type="checkbox" class="ml-chk" data-id="${m.id}"></td>
        <td><b>${esc(m.toName || '—')}</b></td><td style="direction:ltr;text-align:right">${esc(m.phone || '—')}</td>
        <td><span class="badge ${m.auto ? 'gold' : 'blue'}">${esc(m.opLabel || OP_LABELS[m.op] || m.op || '—')}</span>${m.auto ? ' <span class="small muted">تلقائي</span>' : ''}</td>
        <td><span class="badge ${m.channel === 'sms' ? 'blue' : 'green'}">${m.channel === 'sms' ? 'SMS' : 'واتساب'}</span></td>
        <td><span class="badge ${m.status === 'sent' ? 'green' : m.status === 'failed' ? 'red' : 'gold'}" title="${esc(m.error || '')}">${esc(msgStatusLabel(m.status))}</span>${m.error ? `<br><span class="small" style="color:#b3261e;white-space:normal;display:block;max-width:170px">${esc(m.error)}</span>` : ''}</td>
        <td class="small">${m.sentAt ? esc(arDate(m.sentAt, true)) : '—'}</td>
        <td class="small" style="white-space:normal;min-width:220px;max-width:320px">${esc(m.text)}</td>
        <td class="acts"><div class="act-row">
          <button class="gbtn ${m.status === 'sent' ? 'ghost' : 'gold'} iconbtn" data-mact="retry" data-id="${m.id}" title="إعادة إرسال" type="button">${IC.refresh}</button>
          <button class="gbtn green iconbtn" data-mact="edit" data-id="${m.id}" title="تعديل نص الرسالة" type="button">${IC.edit}</button>
          <button class="gbtn red iconbtn" data-mact="del" data-id="${m.id}" title="حذف" type="button">${IC.trash}</button>
        </div></td></tr>`).join('') || `<tr><td colspan="9" class="empty">لا توجد رسائل مطابقة — الرسائل تُسجل تلقائياً مع كل عملية عند ضبط أرقام الإشعارات</td></tr>`}
      </tbody></table></div>
      <div class="rep-note">حالة الإرسال حقيقية: «تم الإرسال» تعني استجابة API ناجحة، «فشل» تعني رفض/عدم استجابة المزود، «قيد الانتظار» تعني عدم ضبط المزود أو انقطاع الإنترنت وستُرسل تلقائياً عند عودة الاتصال.</div>
    </div>`;
    const b = (s, ev, fn) => { const el = body.querySelector(s); if (el) el.addEventListener(ev, fn); };
    b('#mlQ', 'input', e => { F.q = e.target.value; renderLog(); const el = body.querySelector('#mlQ'); if (el){ el.focus(); el.setSelectionRange(el.value.length, el.value.length); } });
    b('#mlStatus', 'change', e => { F.status = e.target.value; renderLog(); });
    body.querySelector('#mlStatus').value = F.status;
    b('#mlChannel', 'change', e => { F.channel = e.target.value; renderLog(); });
    body.querySelector('#mlChannel').value = F.channel;
    b('#mlAll', 'change', e => body.querySelectorAll('.ml-chk').forEach(c => c.checked = e.target.checked));
    b('#mlAuto', 'click', () => { state.settings.msg.auto = !S().msg.auto; persist(); logOp('تعديل', 'الرسايل', 'الإرسال التلقائي للرسائل: ' + (S().msg.auto ? 'تشغيل' : 'إيقاف'), '', { auto: S().msg.auto }); toast('الإرسال التلقائي: ' + (S().msg.auto ? 'يعمل الآن' : 'متوقف'), 'info'); renderLog(); });
    const selIds = () => Array.from(body.querySelectorAll('.ml-chk:checked')).map(c => +c.dataset.id);
    b('#mlRetrySel', 'click', async () => {
      const ids = selIds(); if (!ids.length) return toast('حدد رسالة واحدة أو استخدم «تحديد الكل»', 'warn');
      const msgs = state.messages.filter(m => ids.includes(m.id));
      await Promise.all(msgs.map(m => dispatchMessage(m)));
      persist(); toast('تمت محاولة إعادة إرسال ' + msgs.length + ' رسالة', 'ok'); renderLog(); renderCards();
    });
    b('#mlFlush', 'click', async () => { await flushMessages(); toast('تم تحديث حالات الرسائل', 'info'); renderLog(); renderCards(); });
    b('#mlDelSel', 'click', () => {
      const ids = selIds(); if (!ids.length) return toast('حدد رسالة واحدة أو استخدم «تحديد الكل»', 'warn');
      confirmDialog({ title:'حذف رسائل', headline:'حذف ' + ids.length + ' رسالة من السجل', danger:true, icon:'trash', okText:'حذف', text:'سيتم حذف الرسائل المحددة من السجل.' }).then(ok => {
        if (!ok) return;
        state.messages = state.messages.filter(m => !ids.includes(m.id)); persist(); toast('تم الحذف', 'ok'); renderLog(); renderCards();
      });
    });
    body.querySelectorAll('[data-mact]').forEach(btn => btn.addEventListener('click', async () => {
      const m = state.messages.find(x => x.id === +btn.dataset.id); if (!m) return;
      if (btn.dataset.mact === 'retry'){ await dispatchMessage(m); persist(); toast('نتيجة الإرسال: ' + msgStatusLabel(m.status), m.status === 'sent' ? 'ok' : 'warn'); renderLog(); renderCards(); }
      else if (btn.dataset.mact === 'edit'){
        openModal({ title:'تعديل نص الرسالة', icon:'edit', size:'sm', body:`<div class="fld"><label>نص الرسالة</label><textarea id="meText" style="min-height:110px">${esc(m.text)}</textarea></div>`, footer:`<button class="gbtn ghost sm" data-c type="button">إلغاء</button><button class="gbtn green sm" data-s type="button">${IC.save} حفظ وإعادة الإرسال</button>`, onMount(ref){ ref.foot.querySelector('[data-c]').onclick = () => ref.close(); ref.foot.querySelector('[data-s]').onclick = async () => { const v = ref.modal.querySelector('#meText').value.trim(); if (!v) return toast('النص فارغ','err'); m.text = v; persist(); ref.close(); await dispatchMessage(m); persist(); toast('نتيجة الإرسال: ' + msgStatusLabel(m.status), m.status === 'sent' ? 'ok' : 'warn'); renderLog(); renderCards(); }; } });
      }
      else if (btn.dataset.mact === 'del'){
        state.messages = state.messages.filter(x => x.id !== m.id); persist(); toast('تم حذف الرسالة', 'ok'); renderLog(); renderCards();
      }
    }));
  }
  /* ----- القوالب ----- */
  function renderTemplates(){
    const tpl = S().msg.templates || {};
    const ops = Object.keys(OP_LABELS);
    body.innerHTML = `<div class="panel gold-line">
      <h3 class="sec">${IC.edit} قوالب الرسائل التلقائية <span class="sub">قالب مستقل لكل عملية — المتغيرات: {الاسم} {رقم} {المبلغ} {المتبقي} {الصنف} {العملية} {التفاصيل} {الجهاز} {العطل}</span></h3>
      <div class="fgrid">
        ${ops.map(op => `<div class="fld c6"><label>${esc(OP_LABELS[op])} <span class="badge gray" style="direction:ltr">${op}</span></label>
          <textarea data-tpl="${op}" style="min-height:76px">${esc(tpl[op] !== undefined ? tpl[op] : (DEF_TEMPLATES[op] || ''))}</textarea>
          <div class="row-flex"><button class="gbtn green sm" data-tsave="${op}" type="button">${IC.save} حفظ</button><button class="gbtn ghost sm" data-treset="${op}" type="button">استعادة الافتراضي</button></div>
        </div>`).join('')}
        <div class="fld c6"><label>رسالة افتراضية (رسالة حرة)</label><textarea data-tpl="custom" style="min-height:76px">${esc(tpl.custom || '')}</textarea><div class="row-flex"><button class="gbtn green sm" data-tsave="custom" type="button">${IC.save} حفظ</button></div></div>
      </div>
    </div>`;
    body.querySelectorAll('[data-tsave]').forEach(btn => btn.addEventListener('click', () => {
      const op = btn.dataset.tsave; const ta = body.querySelector(`[data-tpl="${op}"]`);
      if (!state.settings.msg.templates) state.settings.msg.templates = {};
      state.settings.msg.templates[op] = ta.value;
      persist(); logOp('تعديل', 'الرسايل', 'تعديل قالب رسالة: ' + (OP_LABELS[op] || op), '', { op }); toast('تم حفظ القالب', 'ok'); playSound('save');
    }));
    body.querySelectorAll('[data-treset]').forEach(btn => btn.addEventListener('click', () => {
      const op = btn.dataset.treset; const ta = body.querySelector(`[data-tpl="${op}"]`);
      ta.value = DEF_TEMPLATES[op] || '';
      if (state.settings.msg.templates) delete state.settings.msg.templates[op];
      persist(); toast('تمت استعادة القالب الافتراضي — اضغط حفظ للتثبيت', 'info');
    }));
  }
  /* ----- إعدادات المزود ----- */
  function renderSettings(){
    const m = S().msg;
    body.innerHTML = `<div class="split-2">
      <div class="panel gold-line">
        <h3 class="sec">${IC.whatsapp} WhatsApp Business API</h3>
        <div class="fgrid">
          <div class="fld c12"><label>رابط API (Endpoint) — مثال: https://graph.facebook.com/v19.0/{phone-id}/messages</label><input id="waEp" value="${esc(m.wa.endpoint || '')}" style="direction:ltr;text-align:left" placeholder="https://..."></div>
          <div class="fld c8"><label>Access Token</label><input id="waToken" value="${esc(m.wa.token || '')}" style="direction:ltr;text-align:left" placeholder="Token"></div>
          <div class="fld c4"><label>Phone Number ID</label><input id="waPhoneId" value="${esc(m.wa.phoneId || '')}" style="direction:ltr;text-align:left"></div>
        </div>
        <div class="rep-note">يُرسل البرنامج الطلب بصيغة WhatsApp Cloud API: { messaging_product:'whatsapp', to, type:'text', text:{body} } مع ترويسة Authorization: Bearer Token.</div>
      </div>
      <div class="panel gold-line">
        <h3 class="sec">${IC.sms} مزود الرسائل النصية SMS</h3>
        <div class="fgrid">
          <div class="fld c12"><label>رابط API (Endpoint)</label><input id="smsEp" value="${esc(m.sms.endpoint || '')}" style="direction:ltr;text-align:left" placeholder="https://..."></div>
          <div class="fld c6"><label>API Key / Token</label><input id="smsToken" value="${esc(m.sms.token || '')}" style="direction:ltr;text-align:left"></div>
          <div class="fld c6"><label>اسم المرسل (Sender)</label><input id="smsSender" value="${esc(m.sms.sender || '')}"></div>
        </div>
        <div class="rep-note">يُرسل الطلب بصيغة: { sender, to, message } مع Authorization: Bearer.</div>
      </div>
      <div class="panel gold-line">
        <h3 class="sec">${IC.send} الإرسال التلقائي وأرقام الإشعارات</h3>
        <div class="fgrid">
          <div class="fld c4"><label>مفتاح الدولة</label><input id="msgCountry" value="${esc(m.country || '20')}" style="direction:ltr;text-align:center"></div>
          <div class="fld c8"><label>حالة الإرسال التلقائي</label><select id="msgAuto"><option value="1" ${m.auto ? 'selected' : ''}>يعمل — إرسال إشعارات تلقائية عند كل عملية</option><option value="0" ${!m.auto ? 'selected' : ''}>متوقف</option></select></div>
          <div class="fld c12"><label>أرقام الإشعارات (تصلها تفاصيل كل عملية في البرنامج) — رقم في كل سطر أو مفصولة بفاصلة</label>
            <textarea id="msgNums" style="min-height:84px;direction:ltr;text-align:left" placeholder="010xxxxxxxx&#10;012xxxxxxxx">${esc(m.autoNumbers || '')}</textarea>
            <span class="hint">كل عملية داخل البرنامج (بيع/شراء/مرتجع/إضافة/تعديل/حذف/صيانة/مصروف/دفعة…) تُرسل إشعاراً بالتفاصيل إلى هذه الأرقام — كما تُرسل رسالة «تم بدأ العمل» عند فتح البرنامج و«تم إغلاق العمل» عند الخروج.</span>
          </div>
          <div class="fld c12"><label>تجربة إرسال سريعة</label><div class="inrow"><input id="msgTestPhone" placeholder="01xxxxxxxxx" style="direction:ltr;text-align:left"><button class="gbtn gold sm" id="msgTestBtn" type="button">${IC.send} إرسال تجريبي</button></div></div>
        </div>
        <div class="form-actions" style="justify-content:flex-start"><button class="gbtn green lg" id="msgSaveSet" type="button">${IC.save} حفظ إعدادات الرسائل</button></div>
      </div>
    </div>`;
    body.querySelector('#msgSaveSet').onclick = () => {
      const v = s => body.querySelector(s).value.trim();
      m.wa = { endpoint: v('#waEp'), token: v('#waToken'), phoneId: v('#waPhoneId') };
      m.sms = { endpoint: v('#smsEp'), token: v('#smsToken'), sender: v('#smsSender') };
      m.country = v('#msgCountry') || '20';
      m.auto = body.querySelector('#msgAuto').value === '1';
      m.autoNumbers = v('#msgNums');
      persist();
      logOp('تعديل', 'الرسايل', `حفظ إعدادات الرسائل — أرقام الإشعارات: ${m.autoNumbers ? m.autoNumbers.replace(/\n/g, '، ') : 'لا يوجد'} — الإرسال التلقائي: ${m.auto ? 'يعمل' : 'متوقف'}`, '', { auto: m.auto });
      playSound('save'); toast('تم حفظ إعدادات الرسائل والمزود', 'ok'); renderCards();
      if (m.auto && m.autoNumbers.trim()){ autoRecipients().forEach(r => queueMessage({ toName: 'إشعارات الإدارة', phone: r.phone, channel: 'wa', op: 'notify', opLabel: 'اختبار إعدادات', text: 'تم تفعيل إشعارات سنترال الحكيم بنجاح', auto: false })); }
    };
    body.querySelector('#msgTestBtn').onclick = async () => {
      const ph = body.querySelector('#msgTestPhone').value.trim();
      if (!ph) return toast('أدخل رقم الهاتف', 'err');
      const msg = queueMessage({ toName: 'اختبار', phone: ph, channel: 'wa', op: 'notify', opLabel: 'رسالة تجريبية', text: 'رسالة تجريبية من سنترال الحكيم — ' + arDate(nowTs(), true), auto: false, defer: true });
      await dispatchMessage(msg); persist();
      centerDialog({ icon: msg.status === 'sent' ? 'check' : 'alert', tone: msg.status === 'sent' ? '' : 'gold', title: 'نتيجة الإرسال التجريبي', html: `<div class="cd-box"><b>الحالة:</b> ${esc(msgStatusLabel(msg.status))}${msg.error ? '<br><b>التفاصيل:</b> ' + esc(msg.error) : ''}</div>`, buttons: [{ label:'إغلاق', cls:'ghost' }] });
      renderCards();
    };
  }
  render();
};
