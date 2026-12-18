/* ================= المزامنة السحابية الحقيقية — Supabase (PostgreSQL) =================
   نسخة كاملة (Snapshot) مع Rev + حماية تعارض + RLS عبر مفتاح سر المحل (x-shop-key).
   الواجهة: REST الخاصة بـ Supabase (PostgREST) — لا تحتاج سيرفراً خاصاً. */
const SUPABASE_SQL = `-- ====== سنترال الحكيم — إعداد جدول المزامنة على Supabase ======
-- نفّذ هذا السكربت كاملاً من: Supabase Dashboard → SQL Editor → New query → Run

-- 1) جدول المزامنة (نسخة JSONB كاملة لكل محل)
create table if not exists public.hk_sync (
  shop_id text primary key,
  rev bigint not null default 0,
  device text,
  shop_key text,
  state jsonb not null,
  updated_at timestamptz not null default now()
);

-- 2) تفعيل حماية الصفوف RLS
alter table public.hk_sync enable row level security;

-- 3) السياسات — الوصول مسموح فقط لمن يرسل مفتاح سر المحل في الترويسة x-shop-key
drop policy if exists hk_read on public.hk_sync;
create policy hk_read on public.hk_sync for select to anon
  using ( shop_key = coalesce(current_setting('request.headers', true)::json ->> 'x-shop-key', '') );

drop policy if exists hk_insert on public.hk_sync;
create policy hk_insert on public.hk_sync for insert to anon
  with check ( shop_key = coalesce(current_setting('request.headers', true)::json ->> 'x-shop-key', '') );

drop policy if exists hk_update on public.hk_sync;
create policy hk_update on public.hk_sync for update to anon
  using ( shop_key = coalesce(current_setting('request.headers', true)::json ->> 'x-shop-key', '') )
  with check ( shop_key = coalesce(current_setting('request.headers', true)::json ->> 'x-shop-key', '') );

grant select, insert, update on public.hk_sync to anon;`;

function hkSqlText(){ return SUPABASE_SQL; }

/* ---------- أدوات الاتصال ---------- */
function hkSupaBase(){ const c = S().sync || {}; return String(c.url || '').trim().replace(/\/+$/, ''); }
function hkSupaHeaders(extra){
  const c = S().sync || {};
  const h = { 'apikey': String(c.key || '').trim(), 'Authorization': 'Bearer ' + String(c.key || '').trim(), 'Content-Type': 'application/json', 'Accept': 'application/json' };
  if (c.shopKey) h['x-shop-key'] = String(c.shopKey).trim();
  return Object.assign(h, extra || {});
}
function hkShopId(){ return String((S().sync || {}).shopId || 'hakim-main').trim() || 'hakim-main'; }
function hkSupaErr(res, data){
  const m = (data && (data.message || data.details || data.hint || data.error_description || data.error)) || '';
  if (res.status === 401 || res.status === 403) return 'المفتاح غير صحيح أو الصلاحيات ترفض العملية' + (m ? ' — ' + m : '');
  if ((data && data.code === '42P01') || /could not find the table|does not exist|relation .*dk_sync/i.test(m)) return 'الجدول hk_sync غير موجود في قاعدة البيانات — نفّذ سكربت SQL أولاً';
  if ((data && data.code === '42501') || /row-level security/i.test(m)) return 'سياسة RLS رفضت العملية — تأكد أن «مفتاح سر المحل» مطابق للمخزَّن في الجدول ونفّذ سياسات SQL';
  return 'HTTP ' + res.status + (m ? ' — ' + m : '');
}
async function hkSupaGet(shopId){
  if (typeof hkIsHosted === 'function' && hkIsHosted()) return hkHostedGet(shopId);   /* وضع سيرفر الاستضافة */
  const u = hkSupaBase() + '/rest/v1/hk_sync?shop_id=eq.' + encodeURIComponent(shopId) + '&select=shop_id,rev,device,updated_at,state&limit=1';
  const res = await fetch(u, { method: 'GET', headers: hkSupaHeaders() });
  let data = null; try{ data = await res.json(); }catch(e){}
  if (!res.ok){ if (res.status === 404) throw new Error('العنوان (URL) غير صحيح — تأكد من رابط مشروع Supabase'); throw new Error(hkSupaErr(res, data)); }
  return (Array.isArray(data) && data[0]) ? data[0] : null;
}
async function hkSupaInsert(shopId, rev, st){
  if (typeof hkIsHosted === 'function' && hkIsHosted()) return hkHostedInsert(shopId, rev, st);
  const body = { shop_id: shopId, rev, device: st.meta.deviceId, shop_key: String((S().sync || {}).shopKey || ''), state: st, updated_at: new Date().toISOString() };
  const res = await fetch(hkSupaBase() + '/rest/v1/hk_sync', { method: 'POST', headers: hkSupaHeaders({ 'Prefer': 'return=representation' }), body: JSON.stringify(body) });
  let data = null; try{ data = await res.json(); }catch(e){}
  if (res.status === 409) return { ok: false, conflict: true };
  if (!res.ok) throw new Error(hkSupaErr(res, data));
  return { ok: true, data };
}
async function hkSupaPatch(shopId, expectedRev, st){
  if (typeof hkIsHosted === 'function' && hkIsHosted()) return hkHostedPatch(shopId, expectedRev, st);
  const rev = expectedRev + 1;
  const body = { rev, device: st.meta.deviceId, shop_key: String((S().sync || {}).shopKey || ''), state: st, updated_at: new Date().toISOString() };
  const u = hkSupaBase() + '/rest/v1/hk_sync?shop_id=eq.' + encodeURIComponent(shopId) + '&rev=eq.' + expectedRev;
  const res = await fetch(u, { method: 'PATCH', headers: hkSupaHeaders({ 'Prefer': 'return=representation' }), body: JSON.stringify(body) });
  let data = null; try{ data = await res.json(); }catch(e){}
  if (!res.ok) throw new Error(hkSupaErr(res, data));
  if (!Array.isArray(data) || !data.length) return { ok: false, conflict: true };
  return { ok: true, rev, data };
}

/* ---------- حالة المزامنة والشارات ---------- */
let _cloudBusy = false, _cloudTimer = null, _cloudStarted = false;
function hkCloudState(){
  const c = S().sync || {};
  return {
    configured: c.provider === 'hosted' || (c.provider === 'supabase' && !!String(c.url || '').trim() && !!String(c.key || '').trim()),
    known: num(state.meta.cloudRev), dirty: !!state.meta.dirty, conflict: state.meta.syncConflict || null,
    last: state.meta.lastSync || '', lastDevice: state.meta.lastCloudDevice || '', busy: _cloudBusy,
    info: state.meta.lastSyncInfo || null
  };
}
function updateCloudBadge(){
  try{
    const el = document.getElementById('remoteBadge'); if (!el) return;
    const c = S().sync || {};
    if (c.provider !== 'supabase' && c.provider !== 'hosted') return;
    if (c.provider === 'supabase' && !String(c.url || '').trim()) return;
    const cf = state.meta.syncConflict;
    if (cf){
      el.classList.remove('hidden');
      el.dataset.hk = '1';
      el.innerHTML = `${IC.wifi || ''}<span>${cf.count ? ('تعارضات مزامنة حُسمت تلقائياً (' + fmt0(cf.count) + ') — Rev ' + esc(cf.rev)) : ('نسخة أحدث على السحابة (Rev ' + esc(cf.rev) + ')')} — اضغط للمراجعة</span>`;
      el.style.cursor = 'pointer';
      el.onclick = () => { ui.filters.settings = Object.assign({}, ui.filters.settings || {}, { tab: 'sync' }); go('settings'); };
    } else if (el.dataset.hk === '1'){
      el.dataset.hk = ''; el.style.cursor = ''; el.onclick = null; el.classList.add('hidden');
    }
  }catch(e){}
}
function updateSyncBadge(){ updateCloudBadge(); }
function hkMarkDirty(){ state.meta.dirty = true; }
/* وسم أن الحالة المحفوظة الآن مطابقة تماماً لآخر نسخة متزامنة (للمسار السريع) */
function hkMarkSynced(){
  try{ state.meta.syncedRevAt = num(state.meta.rev) + 1; persist(true); }catch(e){}
}

/* ================= محرك الدمج الثنائي — سجل بسجل (Two-way / Multi-writer) =================
   كل مجموعة (عملاء/أصناف/فواتير/خزنة/…) تُدمج سجلاً بسجل بمقارنة ثلاثية:
     الأساس (طبعات آخر نسخة متزامنة محفوظة على هذا الجهاز) ↔ المحلي ↔ السحابة.
   • سجل أُضيف على جهاز آخر → يُضاف هنا تلقائياً.
   • سجل عدّلناه نحن فقط → يُرفع.
   • سجل عدّلناه وعدّله جهاز آخر → يُحسم حسب السياسة (الافتراضي: الأحدث تعديلاً عبر الطابع _m).
   • الحذف يُنقل عبر شواهد meta.tombs، والتعديل الأحدث يتغلب على حذف أقدم.
   كل جهاز يكتب بحرية ولا يستبدل جهازٌ بياناتِ جهازٍ آخر. */
const HK_COLLS = ['users','customers','suppliers','items','invoices','returns','expenses','treasury','maintenance','messages','audit','attendance','payments','payrolls','stocktakes','closes'];
const HK_COLL_LABEL = { users:'موظف', customers:'عميل', suppliers:'مورد', items:'صنف', invoices:'فاتورة', returns:'مرتجع', expenses:'مصروف', treasury:'حركة خزنة', maintenance:'صيانة', messages:'رسالة', audit:'عملية', attendance:'حضور', payments:'دفعة', payrolls:'مرتب', stocktakes:'جرد', closes:'إقفال' };
const HK_SETTINGS_LOCAL = { sync: 1, barcode: 1 };
const HK_TOMB_MS = 90 * 86400000;
const HK_DEV_MS = 60 * 86400000;   /* تبقى الأجهزة في السجل 60 يوماً من آخر رفع */

function hkNowMs(){ return Date.now(); }
function hkStable(v, skipM){
  if (v === null || typeof v !== 'object') return JSON.stringify(v === undefined ? null : v);
  if (Array.isArray(v)){
    let s = '[';
    for (let i = 0; i < v.length; i++){ if (i) s += ','; s += hkStable(v[i], false); }
    return s + ']';
  }
  const ks = Object.keys(v).filter(k => !(skipM && k === '_m') && v[k] !== undefined).sort();
  let s = '{';
  for (let i = 0; i < ks.length; i++){ if (i) s += ','; s += JSON.stringify(ks[i]) + ':' + hkStable(v[ks[i]], false); }
  return s + '}';
}
function hkFnv(str){
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++){ h ^= str.charCodeAt(i); h = (h + ((h << 1) + (h << 4) + (h << 7) + (h << 8) + (h << 24))) >>> 0; }
  return ('0000000' + h.toString(16)).slice(-8);
}
function hkRecHash(rec){ try{ return hkFnv(hkStable(rec, true)); }catch(e){ return 'x'; } }
function hkValEq(a, b){
  if (a === b) return true;
  if (a === undefined || b === undefined) return false;
  try{ return hkStable(a, false) === hkStable(b, false); }catch(e){ return false; }
}
function hkSettingsClean(st){
  const o = {};
  Object.keys(st || {}).forEach(k => { if (!HK_SETTINGS_LOCAL[k] && k !== '_m') o[k] = st[k]; });
  return o;
}
function hkSettingsHash(st){ return hkFnv(hkStable(hkSettingsClean(st), false)); }
function hkIndex(arr){
  const m = {};
  (arr || []).forEach(r => { if (r && r.id !== undefined && r.id !== null) m[String(r.id)] = r; });
  return m;
}
let _hkDefSet = null;
function hkDefaultSettings(){
  if (!_hkDefSet){ try{ _hkDefSet = defaultState().settings; }catch(e){ _hkDefSet = {}; } }
  return _hkDefSet;
}
function hkStateHashes(st){
  const c = {};
  HK_COLLS.forEach(k => {
    const m = {};
    (st[k] || []).forEach(r => { if (r && r.id !== undefined && r.id !== null) m[String(r.id)] = hkRecHash(r); });
    c[k] = m;
  });
  return { shopId: hkShopId(), at: nowTs(), c, s: hkSettingsClean(st.settings || {}) };
}
function hkSaveBase(st){
  try{ Store.set('syncbase', hkStateHashes(st)); }catch(e){}
}
function hkRecLabel(coll, rec){
  try{
    if (!rec) return '';
    if (coll === 'invoices') return (rec.type === 'sale' ? 'فاتورة بيع ' : 'فاتورة شراء ') + (rec.no != null ? rec.no : '') + (rec.partyName ? ' — ' + rec.partyName : '');
    if (coll === 'returns') return 'مرتجع ' + (rec.no != null ? rec.no : '') + (rec.partyName ? ' — ' + rec.partyName : '');
    if (coll === 'customers' || coll === 'suppliers' || coll === 'items' || coll === 'users') return (rec.name || rec.code || ('#' + rec.id));
    if (coll === 'expenses') return (rec.notes || rec.type || 'مصروف') + (rec.amount != null ? ' — ' + fmt(rec.amount) : '');
    if (coll === 'maintenance') return 'صيانة ' + (rec.no != null ? rec.no : '') + (rec.name ? ' — ' + rec.name : '');
    if (coll === 'treasury') return (rec.desc || 'حركة خزنة') + (rec.amount != null ? ' — ' + fmt(rec.amount) : '');
    if (coll === 'payments') return 'دفعة ' + (rec.name || '') + (rec.amount != null ? ' — ' + fmt(rec.amount) : '');
    if (coll === 'messages') return String(rec.text || rec.tpl || 'رسالة').slice(0, 60);
    if (coll === 'audit') return String(rec.text || rec.action || 'عملية').slice(0, 60);
    return (HK_COLL_LABEL[coll] || coll) + ' #' + rec.id;
  }catch(e){ return ''; }
}
/* حسم تعارض سجل واحد عدّله جهازان: 'merge'|'ask' = الأحدث تعديلاً، 'local'، 'remote'
   لاحظ: التعديل المحلي الذي لم يُرفع بعد يُعتبر «الآن» (لحظة المزامنة) — فمن يزامن لاحقاً تعديله يفوز. */
function hkPickConflict(l, r, lh, rh, policy, localChanged, T){
  if (policy === 'local') return 'l';
  if (policy === 'remote') return 'r';
  const ml = localChanged ? Math.max(num(l._m || 0), T) : num(l._m || 0);
  const mr = num(r._m || 0);
  if (ml > mr) return 'l';
  if (mr > ml) return 'r';
  return (String(lh) >= String(rh)) ? 'l' : 'r';   /* حسم حتمي متطابق على كل الأجهزة */
}
/* دمج الإعدادات ورقة بورقة (تُستثنى إعدادات هذا الجهاز: sync / barcode) */
function hkMergeSettings(localSet, remoteSet, baseSet, policy){
  const def = hkDefaultSettings();
  const l0 = localSet || {}, r0 = remoteSet || {};
  const rec = (lv, rv, bv, hasB, dv) => {
    if (hkValEq(lv, rv)) return lv;
    if (lv === undefined) return rv;
    if (rv === undefined) return lv;
    const lObj = lv && typeof lv === 'object' && !Array.isArray(lv);
    const rObj = rv && typeof rv === 'object' && !Array.isArray(rv);
    if (lObj && rObj){
      const out = {};
      const keys = {};
      Object.keys(lv).forEach(k => { keys[k] = 1; });
      Object.keys(rv).forEach(k => { keys[k] = 1; });
      if (hasB && bv && typeof bv === 'object' && !Array.isArray(bv)) Object.keys(bv).forEach(k => { keys[k] = 1; });
      Object.keys(keys).forEach(k => {
        const hb = !!(hasB && bv && typeof bv === 'object' && Object.prototype.hasOwnProperty.call(bv, k));
        const v = rec(lv[k], rv[k], hb ? bv[k] : undefined, hb, dv && typeof dv === 'object' && !Array.isArray(dv) ? dv[k] : undefined);
        if (v !== undefined) out[k] = v;
      });
      return out;
    }
    /* قيمة نهائية */
    const lChanged = hasB ? !hkValEq(lv, bv) : !hkValEq(lv, dv);
    if (!lChanged) return rv;                       /* لم نغيّرها محلياً → الجديد من السحابة */
    if (policy === 'remote'){
      const rChanged = hasB ? !hkValEq(rv, bv) : true;
      return rChanged ? rv : lv;
    }
    return lv;                                      /* غيّرناها محلياً → تغييرنا يفوز */
  };
  let out = null;
  try{ out = rec(l0, r0, baseSet || undefined, !!baseSet, def); }catch(e){ out = Object.assign({}, l0); }
  if (!out || typeof out !== 'object') out = Object.assign({}, l0);
  out.sync = l0.sync;          /* إعدادات السحابة خاصة بهذا الجهاز */
  out.barcode = l0.barcode;    /* كاميرا الماسح خاصة بهذا الجهاز */
  return out;
}
/* إصلاح أرقام الفواتير/المرتجعات المكررة الناتجة عن الكتابة المتزامنة من جهازين */
function hkFixNumbers(st, stats){
  let changed = false;
  const invSet = st.settings && st.settings.invoice;
  if (!invSet) return false;
  const fix = (list, prefix, nextKey) => {
    const seen = {};
    let maxN = 0;
    list.forEach(r => { if (r && r.noNum != null && num(r.noNum) > maxN) maxN = num(r.noNum); });
    const sorted = list.slice().sort((a, b) => String(a.createdAt || a.ts || '').localeCompare(String(b.createdAt || b.ts || '')) || (num(a.id) - num(b.id)));
    sorted.forEach(r => {
      if (!r || r.noNum == null) return;
      const n = num(r.noNum);
      if (seen[n]){
        maxN += 1;
        r.noNum = maxN;
        r.no = String(prefix || '') + String(maxN);
        seen[maxN] = 1;
        stats.renumbered = (stats.renumbered || 0) + 1;
        changed = true;
      } else seen[n] = 1;
    });
    if (maxN + 1 > num(invSet[nextKey] || 0)){ invSet[nextKey] = maxN + 1; }
  };
  fix((st.invoices || []).filter(v => v.type === 'sale'), invSet.salePrefix || '', 'saleNext');
  fix((st.invoices || []).filter(v => v.type === 'purchase'), invSet.purchasePrefix || '', 'purchaseNext');
  fix(st.returns || [], invSet.returnPrefix || '', 'returnNext');
  return changed;
}
function hkMergeDict(localD, remoteD){
  const out = {};
  const l = localD || {}, r = remoteD || {};
  Object.keys(l).forEach(k => { out[k] = l[k]; });
  Object.keys(r).forEach(k => {
    if (!(k in out)){ out[k] = r[k]; return; }
    const a = out[k], b = r[k];
    if (hkValEq(a, b)) return;
    if (Array.isArray(a) && Array.isArray(b)){
      const u = a.slice();
      b.forEach(x => { if (!u.some(y => hkValEq(x, y))) u.push(x); });
      out[k] = u; return;
    }
    if (a && typeof a === 'object' && b && typeof b === 'object') out[k] = hkMergeDict(a, b);
  });
  return out;
}
/* الدمج الثلاثي الكامل: يعيد { state, stats, needPush } */
function hkMergeStates(local, remote, base, policy){
  const T = hkNowMs();
  const out = Object.assign({}, local);
  const baseC = (base && base.c) ? base.c : {};
  const baseS = (base && base.s) ? base.s : null;
  const tL = (local.meta && local.meta.tombs) || {};
  const tR = (remote.meta && remote.meta.tombs) || {};
  const tombs = {};
  const addT = (coll, id, ts) => {
    const c = tombs[coll] || (tombs[coll] = {});
    const k = String(id), v = num(ts || 0), cur = num(c[k] || 0);
    if (v >= cur) c[k] = v;
  };
  Object.keys(tL).forEach(c => Object.keys(tL[c] || {}).forEach(id => addT(c, id, tL[c][id])));
  Object.keys(tR).forEach(c => Object.keys(tR[c] || {}).forEach(id => addT(c, id, tR[c][id])));
  const clrT = (coll, id) => { const c = tombs[coll]; if (c) delete c[String(id)]; };

  const stats = { tookRemote: 0, keptLocal: 0, conflicts: 0, deleted: 0, renumbered: 0, settings: false, conflictList: [] };
  let needPush = false;

  HK_COLLS.forEach(coll => {
    const L = hkIndex(local[coll]), R = hkIndex(remote[coll]);
    const B = baseC[coll] || {};
    const order = [], seen = {};
    (local[coll] || []).forEach(r => { if (r && r.id !== undefined && r.id !== null){ const k = String(r.id); if (!seen[k]){ seen[k] = 1; order.push(k); } } });
    (remote[coll] || []).forEach(r => { if (r && r.id !== undefined && r.id !== null){ const k = String(r.id); if (!seen[k]){ seen[k] = 1; order.push(k); } } });
    const arr = [];
    order.forEach(k => {
      const l = L[k], r = R[k], bh = B[k];
      const lh = l ? hkRecHash(l) : '', rh = r ? hkRecHash(r) : '';
      let rec = null, del = false, conflict = false;

      if (l && r){
        if (lh === rh) rec = l;
        else if (bh && lh === bh) rec = r;                  /* لم نغيّره محلياً → أحدث السحابة */
        else if (bh && rh === bh) rec = l;                  /* السحابة لم تتغيّر → تعديلنا */
        else {
          conflict = true;                                   /* عدّله الجهازان */
          let w;
          if (!bh){
            /* لا أساس معروف (أول مزامنة بعد الترقية أو جهاز جديد): قارن الطوابع الزمنية إن وُجدت */
            const ml0 = num(l._m || 0), mr0 = num(r._m || 0);
            w = (ml0 > mr0) ? 'l' : (mr0 > ml0) ? 'r' : ((String(lh) >= String(rh)) ? 'l' : 'r');
            if (policy === 'local') w = 'l'; else if (policy === 'remote') w = 'r';
          } else {
            w = hkPickConflict(l, r, lh, rh, policy, (lh !== bh), T);
          }
          rec = (w === 'l') ? l : r;
        }
      } else if (l && !r){
        if (bh && lh === bh) del = true;                     /* حُذف من جهاز آخر ولم نعدّله → نحذفه */
        else if (!bh) rec = l;                               /* سجل جديد محلي فقط */
        else {
          conflict = true;                                   /* عدّلناه وحُذف هناك */
          const tomb = num((tR[coll] || {})[k] || 0);
          const leff = Math.max(num(l._m || 0), T);
          if (policy === 'remote') del = true;
          else if (tomb && tomb > leff) del = true;
          else rec = l;                                      /* تعديلنا الأحدث يفوز على الحذف */
        }
      } else if (!l && r){
        if (bh && rh === bh) del = true;                     /* حذفناه محلياً والسحابة لم تتغيّر → ننشر الحذف */
        else if (!bh) rec = r;                               /* سجل جديد من السحابة */
        else {
          conflict = true;                                   /* حذفناه محلياً وعدّله جهاز آخر */
          const tomb = num((tL[coll] || {})[k] || 0);
          if (policy === 'local') del = true;
          else if (tomb && tomb >= num(r._m || 0)) del = true;
          else rec = r;                                      /* تعديل أحدث → استرجاع السجل */
        }
      }

      if (del){
        if (l || r) stats.deleted++;
        if (l) addT(coll, k, T);
        else addT(coll, k, num(((tL[coll] || {})[k] || 0)) || T);
        if (r) needPush = true;                              /* ما زال على السحابة → يجب رفع الحذف */
        return;
      }
      if (!rec) return;
      clrT(coll, k);
      const fromLocal = (rec === l);
      const ch = fromLocal ? lh : rh;
      if (!r || ch !== rh){
        needPush = true;
        if (fromLocal){ stats.keptLocal++; rec._m = T; }     /* طابع زمني جديد لهذه النسخة */
      }
      if (!l || ch !== lh) stats.tookRemote++;
      if (conflict){
        stats.conflicts++;
        if (stats.conflictList.length < 40) stats.conflictList.push({ coll, id: rec.id, label: hkRecLabel(coll, rec) });
      }
      if (rec) arr.push(rec);
    });
    out[coll] = arr;
  });

  /* الإعدادات */
  const setMerged = hkMergeSettings(local.settings, remote.settings, baseS, policy);
  const shM = hkSettingsHash(setMerged), shR = hkSettingsHash(remote.settings), shL = hkSettingsHash(local.settings);
  if (shM !== shR){ needPush = true; setMerged._m = T; }
  if (shM !== shL) stats.settings = true;
  out.settings = setMerged;

  /* القواميس المقترحة */
  out.models = hkMergeDict(local.models, remote.models);
  out.suggestions = hkMergeDict(local.suggestions, remote.suggestions);

  /* أرقام الفواتير المكررة */
  if (hkFixNumbers(out, stats)) needPush = true;

  /* سجل العمليات: ملاحظات الدمج (تعارضات / إعادة ترقيم) حتى يعرف المستخدم ما جرى */
  const notes = [];
  if (stats.renumbered) notes.push('إعادة ترقيم ' + fmt0(stats.renumbered) + ' فاتورة/مرتجع (تكرار أرقام بين جهازين)');
  if (stats.conflicts) notes.push('حُسم ' + fmt0(stats.conflicts) + ' تعارض تعديل على نفس السجل: ' + stats.conflictList.slice(0, 4).map(c => (HK_COLL_LABEL[c.coll] || c.coll) + ' ' + (c.label || '')).join(' — '));
  if (notes.length){
    out.audit = (out.audit || []).concat([{ id: -(T * 1000 + Math.floor(Math.random() * 1000)), ts: nowTs(), date: today(), userId: 0, userName: 'المزامنة', action: 'دمج', entity: 'المزامنة', text: 'دمج ثنائي الاتجاه من ' + (remote.meta && remote.meta.deviceId ? 'جهاز ' + remote.meta.deviceId : 'السحابة') + ': ' + notes.join(' | '), oldV: '', newV: '' }]);
    needPush = true;
  }

  /* سجل الأجهزة المرتبطة: دمج السجلين + هذا الجهاز يعرّف نفسه (اسمه/وجوده) */
  const devL = (local.meta && local.meta.devices) || {};
  const devR = (remote.meta && remote.meta.devices) || {};
  const devs = {};
  Object.keys(devL).forEach(k => { devs[k] = Object.assign({}, devL[k]); });
  Object.keys(devR).forEach(k => {
    const r = devR[k] || {}, l = devs[k];
    if (!l || String(r.at || '') > String(l.at || '')) devs[k] = Object.assign({}, r);
  });
  const myDev = String((local.meta && local.meta.deviceId) || '');
  const myDevName = String((local.meta && local.meta.deviceName) || '');
  if (myDev && (!devR[myDev] || String((devR[myDev] || {}).n || '') !== myDevName)) needPush = true;   /* جهاز جديد أو تغيّر اسمه → يُعرّف بنفسه */
  if (needPush && myDev) devs[myDev] = { at: nowTs(), n: myDevName };
  const devsClean = {};
  Object.keys(devs).forEach(k => {
    const d = devs[k] || {};
    const dt = Date.parse(d.at || '');
    if (!dt || (T - dt) <= HK_DEV_MS) devsClean[k] = { at: d.at || '', n: String(d.n || '') };
  });

  /* meta: نحتفظ بميتا هذا الجهاز ونحدّث العدادات + شواهد الحذف + الأجهزة */
  const counters = Object.assign({}, (local.meta && local.meta.counters) || {});
  Object.keys((remote.meta && remote.meta.counters) || {}).forEach(k => { if (num(remote.meta.counters[k]) > num(counters[k] || 0)) counters[k] = num(remote.meta.counters[k]); });
  const cleanTombs = {};
  Object.keys(tombs).forEach(c => {
    const src = tombs[c], dst = {};
    Object.keys(src).forEach(id => { const t = num(src[id]); if (t && (T - t) <= HK_TOMB_MS) dst[id] = t; });
    if (Object.keys(dst).length) cleanTombs[c] = dst;
  });
  out.meta = Object.assign({}, local.meta || {}, { counters, tombs: cleanTombs, devices: devsClean });

  return { state: out, stats, needPush };
}

/* ---------- تطبيق نتيجة الدمج على هذا الجهاز ---------- */
function hkApplyState(ms){
  let me = null;
  try{ me = curUser(); }catch(e){}
  ms.meta = ms.meta || {};
  ms.meta.session = session.userId || ms.meta.session || null;
  if (session.userId && !(ms.users || []).some(u => u.id === session.userId) && me){
    ms.users = (ms.users || []).concat([me]);    /* لا نُقفل الجهاز أبداً بسبب دمج */
  }
  state = ms;
  try{ persist(true); }catch(e){}
  try{ applyTheme(); }catch(e){}
  try{ injectLogos(); }catch(e){}
  try{ refreshNavLocks(); }catch(e){}
  try{ updateBell(); }catch(e){}
  updateCloudBadge();
  try{ if (typeof refreshCurrent === 'function') refreshCurrent(); }catch(e){}
}
function hkCompleteMerge(ms, stats, rev, device, action){
  ms.meta = ms.meta || {};
  ms.meta.cloudRev = rev;
  ms.meta.dirty = false;
  ms.meta.lastSync = nowTs();
  ms.meta.lastCloudDevice = device || '';
  ms.meta.syncConflict = null;
  ms.meta.lastSyncInfo = { at: nowTs(), rev: rev, action: action || 'merged', took: stats.tookRemote || 0, sent: stats.keptLocal || 0, conflicts: stats.conflicts || 0, deleted: stats.deleted || 0, renumbered: stats.renumbered || 0, settings: !!stats.settings };
  hkSaveBase(ms);
  hkApplyState(ms);
  hkMarkSynced();
}

/* ---------- تنزيل قسري: استبدال هذا الجهاز بنسخة السحابة كما هي ---------- */
function hkAdoptRemote(remote){
  const cfg = S().sync || {};
  try{
    const prev = JSON.stringify({ at: nowTs(), state });
    if (prev.length < 3500000) localStorage.setItem('hk_last_local_backup', prev);
  }catch(e){}
  const meNow = curUser();
  const myUsername = meNow ? meNow.username : null;
  const myDevice = state.meta.deviceId;
  const ns = normalizeLoaded(remote.state || {});
  ns.meta.deviceId = myDevice;
  ns.meta.deviceName = (state.meta && state.meta.deviceName) || '';   /* اسم الجهاز محلي — لا يُستنسخ من جهاز آخر */
  ns.meta.cloudRev = num(remote.rev);
  ns.meta.dirty = false;
  ns.meta.syncConflict = null;
  ns.meta.lastSync = nowTs();
  ns.meta.lastCloudDevice = remote.device || '';
  ns.meta.lastCloudAt = remote.updated_at || '';
  ns.meta.lastSyncInfo = { at: nowTs(), rev: num(remote.rev), action: 'forcedpull', took: 0, sent: 0, conflicts: 0, deleted: 0, renumbered: 0 };
  ns.meta.tombs = ns.meta.tombs || {};
  ns.settings.sync = Object.assign({}, ns.settings.sync || {}, {
    provider: cfg.provider === 'hosted' ? 'hosted' : 'supabase', url: cfg.url, key: cfg.key, shopId: cfg.shopId, shopKey: cfg.shopKey, conflict: cfg.conflict || 'merge', auto: cfg.auto !== false
  });
  let me = myUsername ? ns.users.find(u => u.username === myUsername) : null;
  if (myUsername && !me && meNow){ me = Object.assign({}, meNow); ns.users.push(me); }
  state = ns;
  if (me){ session.userId = me.id; state.meta.session = me.id; }
  persist(true);
  hkSaveBase(state);
  hkMarkSynced();
  try{ applyTheme(); }catch(e){}
  try{ injectLogos(); }catch(e){}
  try{ refreshNavLocks(); }catch(e){}
  try{ updateBell(); }catch(e){}
  updateCloudBadge();
  try{ if (typeof refreshCurrent === 'function') refreshCurrent(); }catch(e){}
  toast('تم تنزيل أحدث نسخة من السحابة واستبدال بيانات البرنامج بها', 'ok');
}

/* ---------- نافذة تعارض السجلات (سياسة «اسألني» — مزامنة يدوية فقط) ---------- */
function hkConflictDialog(list, count, remote){
  return new Promise(res => {
    let done = false; const fin = v => { if (!done){ done = true; res(v); } };
    const rows = (list || []).slice(0, 14).map(c => `<li><b>${esc(HK_COLL_LABEL[c.coll] || c.coll)}:</b> ${esc(c.label || ('#' + c.id))}</li>`).join('');
    const more = count > 14 ? `<div class="rep-note">… و${fmt0(count - 14)} سجل آخر</div>` : '';
    const m = openModal({
      title: 'تعارض تعديلات على نفس السجلات', icon: 'wifi', size: 'lg', esc: false,
      body: `<div class="cd-box">
          <b style="color:#b3261e">يوجد ${fmt0(count)} سجل عُدّل على هذا الجهاز وعلى جهاز آخر منذ آخر مزامنة:</b>
          <ul style="margin:8px 0 8px 18px;line-height:1.9">${rows}</ul>${more}
          <b>كيف نحسمها؟</b><br>
          • <b>«الأحدث تعديلاً يفوز»</b> (موصى به): يأخذ لكل سجل النسخة التي عُدّلت متأخراً — بقية السجلات تُدمج عادياً في كل الأحوال.<br>
          • <b>«نسخة جهازي»</b>: نسخة هذا الجهاز من هذه السجلات تفوز كلها.<br>
          • <b>«نسخة السحابة»</b>: نسخة الجهاز الآخر من هذه السجلات تفوز كلها.
        </div>
        <div class="rep-note">بقية التعديلات من الجهازين (السجلات المختلفة) تُدمج تلقائياً ولا تتأثر بهذا الاختيار.</div>`,
      footer: `<button class="gbtn ghost sm" type="button" data-cf="cancel">إلغاء المزامنة</button>
        <button class="gbtn ghost sm" type="button" data-cf="remote">${IC.download} نسخة السحابة</button>
        <button class="gbtn ghost sm" type="button" data-cf="local">${IC.upload} نسخة جهازي</button>
        <button class="gbtn green sm" type="button" data-cf="newest">${IC.check} الأحدث تعديلاً يفوز</button>`,
      onClose: () => fin('cancel')
    });
    m.foot.querySelector('[data-cf="cancel"]').onclick = () => { fin('cancel'); m.close(); };
    m.foot.querySelector('[data-cf="remote"]').onclick = () => { fin('remote'); m.close(); };
    m.foot.querySelector('[data-cf="local"]').onclick = () => { fin('local'); m.close(); };
    m.foot.querySelector('[data-cf="newest"]').onclick = () => { fin('newest'); m.close(); };
  });
}

/* ---------- وضع طابع زمني للنسخة الأولى المرفوعة ---------- */
function hkStampAll(st){
  const T = hkNowMs();
  HK_COLLS.forEach(k => (st[k] || []).forEach(r => { if (r && r._m == null) r._m = T; }));
  if (st.settings && st.settings._m == null) st.settings._m = T;
  /* تسجيل هذا الجهاز في سجل الأجهزة المرتبطة */
  try {
    const id = String((st.meta && st.meta.deviceId) || '');
    if (id){ st.meta.devices = st.meta.devices || {}; st.meta.devices[id] = { at: nowTs(), n: String(st.meta.deviceName || '') }; }
  } catch (e) {}
  return st;
}

/* ---------- محرك المزامنة الثنائية ---------- */
async function hkSupabaseSync(opts){
  opts = opts || {};
  const cfg = S().sync || {};
  const hosted = cfg.provider === 'hosted';
  if (cfg.provider !== 'supabase' && !hosted) return { ok: false, reason: 'provider' };
  if (!hosted && (!String(cfg.url || '').trim() || !String(cfg.key || '').trim())){
    if (opts.manual) toast('أدخل رابط مشروع Supabase والمفتاح (anon key) أولاً', 'err');
    return { ok: false, reason: 'config' };
  }
  if (!isOnline()){ if (opts.manual) toast('لا يوجد اتصال بالإنترنت — ستتم المزامنة تلقائياً عند عودة الاتصال', 'err'); return { ok: false, reason: 'offline' }; }
  if (_cloudBusy) return { ok: false, reason: 'busy' };
  _cloudBusy = true; updateCloudBadge();
  try{
    const shopId = hkShopId();
    let remote = await hkSupaGet(shopId);
    if (!remote){
      const r = await hkSupaInsert(shopId, 1, hkStampAll(state));
      if (r.ok){
        state.meta.cloudRev = 1; state.meta.dirty = false; state.meta.lastSync = nowTs(); state.meta.syncConflict = null;
        state.meta.lastSyncInfo = { at: nowTs(), rev: 1, action: 'created', took: 0, sent: 0, conflicts: 0, deleted: 0, renumbered: 0 };
        persist(true); hkSaveBase(state); hkMarkSynced(); updateCloudBadge();
        if (opts.manual) toast('تم إنشاء النسخة السحابية ورفع بيانات البرنامج (Rev 1)', 'ok');
        return { ok: true, action: 'created', rev: 1 };
      }
      remote = await hkSupaGet(shopId);
      if (!remote) throw new Error('تعذر إنشاء النسخة السحابية — تحقق من سياسات RLS والجدول');
    }
    return await hkReconcile(remote, opts);
  }catch(e){
    const msg = (e && e.message) ? e.message : String(e);
    if (opts.manual) toast('فشلت المزامنة: ' + msg, 'err', 6000);
    return { ok: false, error: msg };
  }finally{
    _cloudBusy = false;
    updateCloudBadge();
    try{ if (opts.manual && ui.section === 'settings' && ui.filters.settings && ui.filters.settings.tab === 'sync') refreshCurrent(); }catch(e){}
  }
}
async function hkReconcile(remote, opts){
  opts = opts || {};
  const shopId = hkShopId();
  const rawPolicy = String((S().sync || {}).conflict || 'merge');
  const policy = (rawPolicy === 'ask' && !opts.manual) ? 'merge' : rawPolicy;   /* التلقائية: الأحدث يفوز دائماً */
  let base = null;
  try{ base = await Store.get('syncbase'); }catch(e){ base = null; }
  if (!base || base.shopId !== shopId || !base.c) base = null;

  for (let attempt = 0; attempt < 8; attempt++){
    const rrev = num(remote.rev), localKnown = num(state.meta.cloudRev);
    const dirty = !!state.meta.dirty;

    /* مسار سريع: نفس نسخة السحابة ولم تتغير الحالة محلياً منذ آخر مزامنة ولا أساس مفقود */
    if (base && rrev === localKnown && !dirty && num(state.meta.rev) === num(state.meta.syncedRevAt)){
      state.meta.lastSync = nowTs();
      state.meta.lastCloudDevice = remote.device || state.meta.lastCloudDevice || '';
      hkMarkSynced(); updateCloudBadge();
      if (opts.manual) toast('المزامنة محدّثة — لا يوجد جديد (Rev ' + fmt0(rrev) + ')', 'info');
      return { ok: true, action: 'uptodate', rev: rrev };
    }

    let baseUse = base;
    if (!baseUse && rrev === localKnown && !dirty) baseUse = hkStateHashes(state);   /* أول مرة بعد الترقية: نسختنا = السحابة */

    let res = hkMergeStates(state, remote.state || {}, baseUse, policy);

    if (policy === 'ask' && res.stats.conflicts > 0 && !opts._decided){
      const ch = await hkConflictDialog(res.stats.conflictList, res.stats.conflicts, remote);
      if (ch === 'cancel'){ if (opts.manual) toast('تم إلغاء المزامنة — لم يتغير شيء', 'info'); return { ok: false, action: 'cancel' }; }
      if (ch !== 'newest') res = hkMergeStates(state, remote.state || {}, baseUse, ch);
    }
    const ms = res.state, stats = res.stats;

    if (!res.needPush){
      /* لا يوجد ما نرفعه — نطبّق ما استلمناه من أجهزة أخرى فقط */
      const changedLocal = stats.tookRemote > 0 || !!stats.settings;
      hkCompleteMerge(ms, stats, rrev, remote.device || '', changedLocal ? 'pulled' : 'uptodate');
      if (opts.manual) toast(changedLocal ? ('تمت المزامنة — استلمت ' + fmt0(stats.tookRemote) + ' تعديلاً من أجهزة أخرى' + (stats.deleted ? ' — وحُذف ' + fmt0(stats.deleted) + ' سجل' : '')) : ('المزامنة محدّثة (Rev ' + fmt0(rrev) + ')'), changedLocal ? 'ok' : 'info');
      return { ok: true, action: changedLocal ? 'pulled' : 'uptodate', rev: rrev, stats };
    }

    const pushed = await hkSupaPatch(shopId, rrev, ms);
    if (pushed.ok){
      hkCompleteMerge(ms, stats, pushed.rev, ms.meta.deviceId, 'merged');
      const bits = [];
      if (stats.tookRemote) bits.push('استلمت ' + fmt0(stats.tookRemote) + ' تعديلاً');
      if (stats.keptLocal) bits.push('أرسلت ' + fmt0(stats.keptLocal) + ' تعديلاً');
      if (stats.deleted) bits.push('حُذف ' + fmt0(stats.deleted) + ' سجل');
      if (stats.renumbered) bits.push('إعادة ترقيم ' + fmt0(stats.renumbered));
      if (stats.conflicts) bits.push('حُسم ' + fmt0(stats.conflicts) + ' تعارض');
      if (opts.manual || stats.conflicts) toast('مزامنة ثنائية (Rev ' + fmt0(pushed.rev) + ')' + (bits.length ? ' — ' + bits.join(' — ') : ''), stats.conflicts && !opts.manual ? 'warn' : 'ok', 5200);
      return { ok: true, action: 'merged', rev: pushed.rev, stats };
    }
    /* تغيّرت السحابة أثناء الرفع (جهاز آخر رفع في نفس اللحظة) → نعيد القراءة والدمج من نفس الأساس */
    if (opts.manual && attempt === 0) toast('تغيّرت السحابة أثناء الرفع — إعادة الدمج تلقائياً', 'info');
    await new Promise(res => setTimeout(res, 120 + Math.floor(Math.random() * 420)));
    remote = await hkSupaGet(shopId);
    if (!remote) throw new Error('تعذر قراءة النسخة السحابية');
  }
  throw new Error('تعذرت المزامنة — السحابة تتغير باستمرار، أعد المحاولة');
}

/* تنزيل قسري من السحابة (استبدال كامل بعد تأكيد المستخدم) */
async function hkSupabasePullForce(){
  const cfg = S().sync || {};
  if (cfg.provider !== 'hosted' && (!String(cfg.url || '').trim() || !String(cfg.key || '').trim())) return toast('أدخل رابط المشروع والمفتاح أولاً', 'err');
  if (!isOnline()) return toast('لا يوجد اتصال بالإنترنت', 'err');
  if (_cloudBusy) return;
  _cloudBusy = true;
  try{
    const remote = await hkSupaGet(hkShopId());
    if (!remote){ toast('لا توجد نسخة سحابية بعد — اضغط «مزامنة الآن» لرفع أول نسخة', 'warn'); return; }
    hkAdoptRemote(remote);
  }catch(e){ toast('فشل التنزيل: ' + (e.message || e), 'err', 6000); }
  finally{ _cloudBusy = false; try{ if (ui.section === 'settings' && ui.filters.settings && ui.filters.settings.tab === 'sync') refreshCurrent(); }catch(e){} }
}

/* اختبار الاتصال (بدون تعديل) */
async function hkSupabaseTest(){
  const cfg = S().sync || {};
  if (cfg.provider !== 'hosted' && (!String(cfg.url || '').trim() || !String(cfg.key || '').trim())) return { ok: false, error: 'أدخل رابط المشروع والمفتاح أولاً' };
  if (!isOnline()) return { ok: false, error: 'لا يوجد اتصال بالإنترنت' };
  try{
    const remote = await hkSupaGet(hkShopId());
    if (!remote) return { ok: true, empty: true, message: 'الاتصال ناجح — لا توجد نسخة سحابية بعد (سيتم إنشاؤها عند أول مزامنة)' };
    return { ok: true, empty: false, rev: num(remote.rev), device: remote.device || '', updated_at: remote.updated_at || '', message: 'الاتصال ناجح — توجد نسخة سحابية Rev ' + fmt0(remote.rev) + (remote.device ? ' من الجهاز ' + remote.device : '') + (remote.updated_at ? ' بتاريخ ' + arDate(remote.updated_at, true) : '') };
  }catch(e){ return { ok: false, error: (e && e.message) ? e.message : String(e) }; }
}

/* رفع قسري: استبدال السحابة ببيانات هذا الجهاز كما هي (بعد تأكيد المستخدم) */
async function hkSupabasePushForce(){
  const cfg = S().sync || {};
  if (cfg.provider !== 'hosted' && (!String(cfg.url || '').trim() || !String(cfg.key || '').trim())) return toast('أدخل رابط المشروع والمفتاح أولاً', 'err');
  if (!isOnline()) return toast('لا يوجد اتصال بالإنترنت', 'err');
  if (_cloudBusy) return;
  _cloudBusy = true;
  try{
    const shopId = hkShopId();
    hkStampAll(state);
    let remote = await hkSupaGet(shopId);
    let r;
    if (!remote){
      r = await hkSupaInsert(shopId, 1, state);
      if (!r.ok){ remote = await hkSupaGet(shopId); if (!remote) throw new Error('تعذر إنشاء النسخة السحابية'); }
    }
    if (!r || !r.ok){
      r = await hkSupaPatch(shopId, num(remote.rev), state);
      if (!r.ok){ const r2 = await hkSupaGet(shopId); if (r2) r = await hkSupaPatch(shopId, num(r2.rev), state); }
    }
    if (r && r.ok){
      const rv = r.rev || 1;
      state.meta.cloudRev = rv; state.meta.dirty = false; state.meta.lastSync = nowTs(); state.meta.syncConflict = null;
      state.meta.lastSyncInfo = { at: nowTs(), rev: rv, action: 'forcedpush', took: 0, sent: 0, conflicts: 0, deleted: 0, renumbered: 0 };
      persist(true); hkSaveBase(state); hkMarkSynced(); updateCloudBadge();
      toast('تم رفع نسخة هذا الجهاز إلى السحابة كما هي (Rev ' + rv + ')', 'ok');
    } else toast('تعارض أثناء الرفع — أعد المحاولة', 'err');
  }catch(e){ toast('فشل الرفع: ' + (e.message || e), 'err', 6000); }
  finally{ _cloudBusy = false; try{ if (ui.section === 'settings' && ui.filters.settings && ui.filters.settings.tab === 'sync') refreshCurrent(); }catch(e){} }
}

/* مؤقّت المزامنة الدوري + إعادة المحاولة عند عودة الاتصال */
function hkStartSyncTimer(){
  if (_cloudStarted) return; _cloudStarted = true;
  _cloudTimer = setInterval(async () => {
    try{
      const c = S().sync || {};
      if (c.provider === 'supabase' && c.url && c.key && c.auto && isOnline() && !_cloudBusy && session.userId){
        await hkSupabaseSync({ auto: true });
      } else if (c.provider === 'hosted' && c.auto !== false && isOnline() && !_cloudBusy && typeof hkHostedCheck === 'function'){
        hkHostedCheck();
      }
    }catch(e){}
  }, 45000);
  try{
    window.addEventListener('online', () => { try{ const c = S().sync || {}; if (c.provider === 'supabase' && c.url && c.key && c.auto) hkSupabaseSync({ auto: true }); else if (c.provider === 'hosted' && c.auto !== false && typeof hkHostedCheck === 'function') hkHostedCheck(); }catch(e){} });
  }catch(e){}
}
