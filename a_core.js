/* ================= سنترال الحكيم — النواة ================= */
'use strict';

/* ---------- Icons (stroke set) ---------- */
const _svg = p => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
const IC = {
  phone: _svg('<rect x="6.5" y="2.5" width="11" height="19" rx="2.5"/><path d="M10.5 18.3h3"/>'),
  box: _svg('<path d="M3.5 7.5 12 3l8.5 4.5v9L12 21l-8.5-4.5z"/><path d="M3.5 7.5 12 12l8.5-4.5"/><path d="M12 12v9"/>'),
  warehouse: _svg('<path d="M3 21V9l9-5 9 5v12"/><path d="M7 21v-7h10v7"/><path d="M7 17.5h10"/>'),
  users: _svg('<circle cx="9" cy="8" r="3.2"/><path d="M2.5 20c.6-3.2 3.4-5 6.5-5s5.9 1.8 6.5 5"/><circle cx="17.3" cy="9" r="2.6"/><path d="M16.5 14.6c2.6.3 4.6 1.9 5 4.6"/>'),
  truck: _svg('<path d="M2.5 6.5h12v9h-12z"/><path d="M14.5 9.5h3.8l3.2 3.2v2.8h-7z"/><circle cx="6.2" cy="17.6" r="1.9"/><circle cx="17.3" cy="17.6" r="1.9"/>'),
  wallet: _svg('<path d="M3 7.5A2.5 2.5 0 0 1 5.5 5h13A2.5 2.5 0 0 1 21 7.5v9A2.5 2.5 0 0 1 18.5 19h-13A2.5 2.5 0 0 1 3 16.5z"/><path d="M16 11h5v3h-5a1.5 1.5 0 0 1 0-3z"/>'),
  idcard: _svg('<rect x="2.5" y="4.5" width="19" height="15" rx="2.5"/><circle cx="8" cy="11" r="2"/><path d="M4.8 16.2c.6-1.6 5.8-1.6 6.4 0"/><path d="M14 9.5h5M14 13h5"/>'),
  receipt: _svg('<path d="M6 2.5h12v19l-2.4-1.6-2.4 1.6-2.4-1.6L8.4 21.5 6 19.9z"/><path d="M9 7h6M9 10.5h6M9 14h4"/>'),
  receiptIn: _svg('<path d="M6 2.5h12v19l-2.4-1.6-2.4 1.6-2.4-1.6L8.4 21.5 6 19.9z"/><path d="M12 7v7M9 11l3 3 3-3"/>'),
  archive: _svg('<rect x="2.5" y="4" width="19" height="4.5" rx="1.2"/><path d="M4.5 8.5h15v11h-15z"/><path d="M9.8 12.5h4.4"/>'),
  return: _svg('<path d="M9.5 14.5 5 10l4.5-4.5"/><path d="M5 10h9.5a5 5 0 0 1 0 10H11"/>'),
  wrench: _svg('<path d="M20.5 6.2 16.8 9.9l-2.7-2.7 3.7-3.7a5.6 5.6 0 0 0-7.3 7L3 18l3 3 7.5-7.5a5.6 5.6 0 0 0 7-7.3z"/>'),
  chart: _svg('<path d="M4 20V4"/><path d="M4 20h16"/><path d="M8 20v-7M12.7 20V8.5M17.3 20v-5"/>'),
  chat: _svg('<path d="M4 5.5h16a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H10l-5 4v-4H4a1 1 0 0 1-1-1v-9a1 1 0 0 1 1-1z"/><path d="M7.5 9.5h9M7.5 12.7h6"/>'),
  safe: _svg('<rect x="3" y="4" width="18" height="16" rx="2.2"/><circle cx="12" cy="12" r="3.6"/><path d="M12 8.4V6.6M15.6 12h1.9M12 15.6v1.8M8.4 12H6.5"/><circle cx="12" cy="12" r=".9"/>'),
  gear: _svg('<path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/><circle cx="12" cy="12" r="3"/>'),
  printer: _svg('<path d="M6.5 9V3.5h11V9"/><rect x="3" y="9" width="18" height="7.5" rx="1.6"/><rect x="6.5" y="13.5" width="11" height="7" rx="1"/><path d="M17.5 12h.01"/>'),
  bell: _svg('<path d="M18 8.5a6 6 0 0 0-12 0c0 6.5-2.7 8.3-2.7 8.3h17.4S18 15 18 8.5z"/><path d="M13.8 20.3a2.1 2.1 0 0 1-3.6 0"/>'),
  logout: _svg('<path d="M9.5 21H5.5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="M16 16.5 20.5 12 16 7.5"/><path d="M20.5 12H9.5"/>'),
  plus: _svg('<path d="M12 5v14M5 12h14"/>'),
  search: _svg('<circle cx="11" cy="11" r="7.2"/><path d="M21 21l-4.3-4.3"/>'),
  edit: _svg('<path d="M12 20.5h9"/><path d="M16.7 3.8a2.2 2.2 0 0 1 3.1 3.1L7.5 19.2l-4 1 1-4z"/>'),
  trash: _svg('<path d="M3.5 6.2h17"/><path d="M8.5 6.2V4h7v2.2"/><path d="M18.8 6.2 17.8 20h-11.6L5.2 6.2"/><path d="M10 10.5v6M14 10.5v6"/>'),
  eye: _svg('<path d="M1.8 12S5.5 5.2 12 5.2 22.2 12 22.2 12 18.5 18.8 12 18.8 1.8 12 1.8 12z"/><circle cx="12" cy="12" r="3"/>'),
  eyeOff: _svg('<path d="M1.8 12S5.5 5.2 12 5.2 22.2 12 22.2 12 18.5 18.8 12 18.8 1.8 12 1.8 12z"/><circle cx="12" cy="12" r="3"/><path d="M4 4l16 16"/>'),
  scan: _svg('<path d="M3 8V5.5A2.5 2.5 0 0 1 5.5 3H8M16 3h2.5A2.5 2.5 0 0 1 21 5.5V8M21 16v2.5a2.5 2.5 0 0 1-2.5 2.5H16M8 21H5.5A2.5 2.5 0 0 1 3 18.5V16"/><path d="M7 8v8M10.3 8v8M14 8v8M17 8v8"/>'),
  camera: _svg('<path d="M4 8.5h2.6L8 6h8l1.4 2.5H20a1.5 1.5 0 0 1 1.5 1.5v8A1.5 1.5 0 0 1 20 19.5H4A1.5 1.5 0 0 1 2.5 18v-8A1.5 1.5 0 0 1 4 8.5z"/><circle cx="12" cy="13.8" r="3.4"/>'),
  save: _svg('<path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><path d="M17 21v-7.5H7V21"/><path d="M7 3v4.5h7V3"/>'),
  check: _svg('<path d="M20 6.5 9 17.5l-5-5"/>'),
  x: _svg('<path d="M18 6 6 18M6 6l12 12"/>'),
  refresh: _svg('<path d="M20.5 4.5v5h-5"/><path d="M3.5 19.5v-5h5"/><path d="M4.9 9A8 8 0 0 1 19 7.2l1.5 2.3M19.1 15A8 8 0 0 1 5 16.8l-1.5-2.3"/>'),
  download: _svg('<path d="M21 15.5V19a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-3.5"/><path d="M7 10l5 5 5-5"/><path d="M12 15V3"/>'),
  upload: _svg('<path d="M21 15.5V19a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-3.5"/><path d="M7 8l5-5 5 5"/><path d="M12 3v12"/>'),
  cash: _svg('<rect x="2.5" y="6" width="19" height="12" rx="2.2"/><circle cx="12" cy="12" r="2.6"/><path d="M6 12h.01M18 12h.01"/>'),
  calendar: _svg('<rect x="3" y="4.5" width="18" height="16.5" rx="2.2"/><path d="M16 2.8v3.4M8 2.8v3.4M3 10h18"/>'),
  filter: _svg('<path d="M21.5 4h-19l7.5 8.8V19l4 2v-8.2z"/>'),
  lock: _svg('<rect x="3.5" y="10.5" width="17" height="10.5" rx="2.2"/><path d="M7.5 10.5V7.5a4.5 4.5 0 0 1 9 0v3"/>'),
  user: _svg('<circle cx="12" cy="8" r="3.8"/><path d="M4.5 20.5c.7-4 3.8-6 7.5-6s6.8 2 7.5 6"/>'),
  home: _svg('<path d="M3.5 11 12 3.5 20.5 11"/><path d="M5.5 9.5V20h13V9.5"/><path d="M10 20v-5.5h4V20"/>'),
  key: _svg('<circle cx="8" cy="15" r="4.5"/><path d="M11.2 11.8 20 3M16 7l3 3M13.2 9.8l2 2"/>'),
  send: _svg('<path d="M21.5 2.5 11 13"/><path d="M21.5 2.5 15 21l-4-8-8-4z"/>'),
  percent: _svg('<path d="M19 5 5 19"/><circle cx="7" cy="7" r="2.4"/><circle cx="17" cy="17" r="2.4"/>'),
  alert: _svg('<path d="M12 3 2.5 20h19z"/><path d="M12 9.5v4.5M12 17h.01"/>'),
  info: _svg('<circle cx="12" cy="12" r="9.2"/><path d="M12 11v5.5M12 7.6h.01"/>'),
  sound: _svg('<path d="M11 5 6.5 9H3v6h3.5L11 19z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18.2 6a8.5 8.5 0 0 1 0 12"/>'),
  db: _svg('<ellipse cx="12" cy="5.5" rx="7.5" ry="3"/><path d="M4.5 5.5v6c0 1.7 3.4 3 7.5 3s7.5-1.3 7.5-3v-6"/><path d="M4.5 11.5v6c0 1.7 3.4 3 7.5 3s7.5-1.3 7.5-3v-6"/>'),
  star: _svg('<path d="m12 3 2.7 5.6 6.2.9-4.5 4.3 1.1 6.1L12 17l-5.5 2.9 1.1-6.1L3.1 9.5l6.2-.9z"/>'),
  card: _svg('<rect x="2.5" y="5" width="19" height="14" rx="2.5"/><path d="M2.5 9.5h19"/><path d="M6 15h4"/>'),
  left: _svg('<path d="M14.5 6 8.5 12l6 6"/>'),
  print: _svg('<path d="M6.5 9V3.5h11V9"/><rect x="3" y="9" width="18" height="7.5" rx="1.6"/><rect x="6.5" y="13.5" width="11" height="7" rx="1"/><path d="M17.5 12h.01"/>'),
  fingerprint: _svg('<path d="M12 10a2 2 0 0 0-2 2c0 2.5-.5 5-1.5 7"/><path d="M14 12a2 2 0 0 0-4 0c0 3-.6 5.5-1.2 7"/><path d="M16 12a4 4 0 0 0-8 0c0 3.5-.7 6-1.3 7.5"/><path d="M18.3 11A6.4 6.4 0 0 0 6 12.5c0 2.4-.4 4.7-1 6.5"/><path d="M20.5 10A8.6 8.6 0 0 0 4.5 13c0 2-.3 4-.8 5.8"/>'),
  clock: _svg('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.2 2"/>'),
  copy: _svg('<rect x="8.5" y="8.5" width="12" height="12" rx="2"/><path d="M5.5 15.5h-1a2 2 0 0 1-2-2v-9a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>'),
  list: _svg('<path d="M8 6h13M8 12h13M8 18h13M3.5 6h.01M3.5 12h.01M3.5 18h.01"/>'),
  swap: _svg('<path d="M7 4 3.5 7.5 7 11M3.5 7.5H17"/><path d="M17 20l3.5-3.5L17 13M20.5 16.5H7"/>'),
  wifi: _svg('<path d="M2.5 8.5a15 15 0 0 1 19 0"/><path d="M5.5 12.3a10.5 10.5 0 0 1 13 0"/><path d="M8.5 15.8a6 6 0 0 1 7 0"/><path d="M12 19.2h.01"/>'),
  whatsapp: _svg('<path d="M20.5 11.6a8.4 8.4 0 0 1-12.3 7.4L3.5 20.5l1.6-4.6A8.4 8.4 0 1 1 20.5 11.6z"/><path d="M9 9.5c0 3 2.5 5.5 5.5 5.5l1-1.5-1.8-.9-.8.8c-.9-.5-1.8-1.4-2.3-2.3l.8-.8-.9-1.8z"/>'),
  sms: _svg('<path d="M4 5.5h16a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H10l-5 4v-4H4a1 1 0 0 1-1-1v-9a1 1 0 0 1 1-1z"/><path d="M8 9.5h.01M12 9.5h.01M16 9.5h.01M8 12.7h8"/>'),
  power: _svg('<path d="M12 3v8"/><path d="M6.3 6.5a8 8 0 1 0 11.4 0"/>')
};
const icon = (n, c='') => `<span class="ic ${c}">${IC[n]||''}</span>`;

/* ---------- Helpers ---------- */
const $ = (s, r=document) => r.querySelector(s);
const $$ = (s, r=document) => Array.from(r.querySelectorAll(s));
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const AR_D = '٠١٢٣٤٥٦٧٨٩';
const num = v => {
  let s = String(v ?? '').replace(/[٠-٩]/g, d => AR_D.indexOf(d)).replace(/,/g, '').replace(/[^\d.\-]/g, '');
  const n = parseFloat(s); return isFinite(n) ? n : 0;
};
const fmt = n => (Math.round((+n || 0) * 100) / 100).toLocaleString('en-US', {minimumFractionDigits:2, maximumFractionDigits:2});
const fmt0 = n => (Math.round(+n || 0)).toLocaleString('en-US');
const fmtQ = n => (Math.abs(n - Math.round(n)) < 0.005 ? fmt0(n) : fmt(n));
const pad = n => String(n).padStart(2, '0');
const ymd = d => { d = d ? new Date(d) : new Date(); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
const today = () => ymd();
const nowTs = () => new Date().toISOString();
const pd = s => /^\d{4}-\d{2}-\d{2}$/.test(String(s)) ? new Date(+s.slice(0,4), +s.slice(5,7)-1, +s.slice(8,10)) : new Date(s);
let _AR_DT = null, _AR_D = null;
function arDate(s, withTime=false){
  if (!s) return '—';
  try{
    const d = /^\d{4}-\d{2}-\d{2}$/.test(s) ? pd(s) : new Date(s);
    if (isNaN(d.getTime())) return esc(String(s));
    if (withTime) {
      return new Intl.DateTimeFormat('ar-EG', {year:'numeric', month:'long', day:'numeric', hour:'2-digit', minute:'2-digit'}).format(d);
    }
    return new Intl.DateTimeFormat('ar-EG', {year:'numeric', month:'long', day:'numeric'}).format(d);
  }catch(e){ return esc(String(s)); }
}
function arTime(s){ try{ return new Intl.DateTimeFormat('ar-EG', {hour:'2-digit', minute:'2-digit'}).format(new Date(s)); }catch(e){ return ''; } }
function daysBetween(a, b){ return Math.round((pd(b) - pd(a)) / 86400000); }
function dateAddDays(s, n){ const d = pd(s); d.setDate(d.getDate() + n); return ymd(d); }
function monthStart(s){ const d = pd(s || today()); return ymd(new Date(d.getFullYear(), d.getMonth(), 1)); }
function yearStart(s){ const d = pd(s || today()); return ymd(new Date(d.getFullYear(), 0, 1)); }
function qs(sel){ return document.querySelector(sel); }

/* ---------- SHA-256 (كلمات المرور تُخزن كبصمة hash مع salt وليست نصاً مكشوفاً) ---------- */
function sha256(ascii){
  function rr(v, a){ return (v >>> a) | (v << (32 - a)); }
  const mp = Math.pow, MW = mp(2, 32); let i, j, res = '';
  const words = []; const bitLen = ascii.length * 8;
  let hash = sha256.h = sha256.h || [], k = sha256.k = sha256.k || [];
  let pc = k.length; const comp = {};
  for (let c = 2; pc < 64; c++){
    if (!comp[c]){
      for (i = 0; i < 313; i += c) comp[i] = c;
      hash[pc] = (mp(c, .5) * MW) | 0; k[pc++] = (mp(c, 1/3) * MW) | 0;
    }
  }
  ascii += '\x80';
  while (ascii.length % 64 - 56) ascii += '\x00';
  for (i = 0; i < ascii.length; i++){ j = ascii.charCodeAt(i); if (j >> 8) return ''; words[i >> 2] |= j << ((3 - i) % 4) * 8; }
  words[words.length] = (bitLen / MW) | 0; words[words.length] = bitLen;
  for (j = 0; j < words.length;){
    let w = words.slice(j, j += 16); const old = hash; hash = hash.slice(0, 8);
    for (i = 0; i < 64; i++){
      const w15 = w[i-15], w2 = w[i-2], a = hash[0], e = hash[4];
      const t1 = hash[7] + (rr(e,6)^rr(e,11)^rr(e,25)) + ((e & hash[5]) ^ ((~e) & hash[6])) + k[i] +
        (w[i] = i < 16 ? w[i] : (w[i-16] + (rr(w15,7)^rr(w15,18)^(w15>>>3)) + w[i-7] + (rr(w2,17)^rr(w2,19)^(w2>>>10))) | 0);
      const t2 = (rr(a,2)^rr(a,13)^rr(a,22)) + ((a & hash[1]) ^ (a & hash[2]) ^ (hash[1] & hash[2]));
      hash = [(t1 + t2) | 0].concat(hash); hash[4] = (hash[4] + t1) | 0;
    }
    for (i = 0; i < 8; i++) hash[i] = (hash[i] + old[i]) | 0;
  }
  for (i = 0; i < 8; i++) for (j = 3; j + 1; j--){ const b = (hash[i] >> (j * 8)) & 255; res += (b < 16 ? 0 : '') + b.toString(16); }
  return res;
}
function utf8Bytes(str){ try{ return unescape(encodeURIComponent(str)); }catch(e){ return str; } }
function hashPw(pw, salt){ return sha256(utf8Bytes(salt + '::' + pw)); }
function randSalt(){ let s = ''; const a = 'abcdef0123456789'; for (let i = 0; i < 24; i++) s += a[Math.floor(Math.random() * 16)]; return s; }

/* ---------- تخزين محلي (IndexedDB ثم localStorage ثم الذاكرة) ---------- */
const Store = {
  mode: 'memory', db: null, mem: {},
  async init(){
    try{
      if (!window.indexedDB) throw new Error('no idb');
      await new Promise((res, rej) => {
        let req;
        try{ req = indexedDB.open('hakim_central_db', 1); }catch(e){ return rej(e); }
        req.onupgradeneeded = () => { try{ req.result.createObjectStore('kv'); }catch(e){} };
        req.onsuccess = () => { Store.db = req.result; res(); };
        req.onerror = () => rej(req.error || new Error('idb error'));
        req.onblocked = () => rej(new Error('idb blocked'));
        setTimeout(() => rej(new Error('idb timeout')), 2500);
      });
      Store.mode = 'indexeddb';
    }catch(e){ Store.db = null; Store.mode = 'memory'; }
    if (Store.mode === 'memory'){
      try{ localStorage.setItem('__hk_test', '1'); localStorage.removeItem('__hk_test'); Store.mode = 'localstorage'; }catch(e){ Store.mode = 'memory'; }
    }
  },
  async get(k){
    if (Store.db){
      try{
        return await new Promise(res => {
          try{ const rq = Store.db.transaction('kv', 'readonly').objectStore('kv').get(k); rq.onsuccess = () => res(rq.result ?? null); rq.onerror = () => res(null); }catch(e){ res(null); }
        });
      }catch(e){ return null; }
    }
    if (Store.mode === 'localstorage'){ try{ const v = localStorage.getItem('hk_' + k); return v ? JSON.parse(v) : null; }catch(e){ return null; } }
    return Store.mem[k] ?? null;
  },
  set(k, v){
    Store.mem[k] = v;
    if (Store.db){ try{ Store.db.transaction('kv', 'readwrite').objectStore('kv').put(v, k); }catch(e){} }
    else if (Store.mode === 'localstorage'){ try{ localStorage.setItem('hk_' + k, JSON.stringify(v)); }catch(e){} }
    /* نسخة احتياطية محلية دائمة: تُقرأ لو تعذّرت/تأخرت قاعدة البيانات — البيانات لا تضيع أبداً */
    if (k === 'state' && Store.mode !== 'localstorage'){ try{ localStorage.setItem('hk_state_bak', JSON.stringify(v)); }catch(e){} }
  }
};

/* ---------- الحالة الافتراضية ---------- */
const DEF_TEMPLATES = {
  sale: 'عزيزي {الاسم}، تم تسجيل فاتورة بيع رقم {رقم} بمبلغ {المبلغ} ج.م. شكراً لتعاملكم مع سنترال الحكيم.',
  purchase: 'عزيزي {الاسم}، تم تسجيل فاتورة شراء رقم {رقم} بمبلغ {المبلغ} ج.م. سنترال الحكيم.',
  return: 'عزيزي {الاسم}، تم تسجيل مرتجع للفاتورة رقم {رقم} بمبلغ {المبلغ} ج.م. سنترال الحكيم.',
  payment: 'عزيزي {الاسم}، تم تسجيل دفعة بمبلغ {المبلغ} ج.م. شكراً لك. سنترال الحكيم.',
  debt: 'عزيزي {الاسم}، تم تسجيل مديونية بمبلغ {المبلغ} ج.م. سنترال الحكيم.',
  payDebt: 'عزيزي {الاسم}، تم سداد مديونية بمبلغ {المبلغ} ج.م. شكراً لك. سنترال الحكيم.',
  maintAdd: 'عزيزي {الاسم}، تم استلام جهازك {الجهاز} للصيانة. العطل: {العطل}. سنترال الحكيم.',
  maintDone: 'عزيزي {الاسم}، جهازك {الجهاز} جاهز للاستلام بعد انتهاء الصيانة. سنترال الحكيم.',
  newItem: 'تم إضافة صنف جديد: {الصنف} لدى سنترال الحكيم.',
  custUpdate: 'عزيزي {الاسم}، تم تحديث بياناتكم لدى سنترال الحكيم.',
  supUpdate: 'عزيزي {الاسم}، تم تحديث بياناتكم لدى سنترال الحكيم.',
  open: 'السلام عليكم تم بدأ العمل بسنترال الحكيم',
  close: 'تم إغلاق العمل بسنترال الحكيم',
  notify: 'عملية جديدة: {العملية} — {التفاصيل}'
};
const OP_LABELS = { sale:'فاتورة بيع', purchase:'فاتورة شراء', return:'مرتجع', payment:'تسجيل دفعة', debt:'تسجيل مديونية', payDebt:'سداد مديونية', maintAdd:'إضافة عملية صيانة', maintDone:'انتهاء صيانة', newItem:'إضافة صنف جديد', custUpdate:'تحديث بيانات عميل', supUpdate:'تحديث بيانات مورد', open:'فتح البرنامج', close:'إغلاق البرنامج', notify:'إشعار عام' };

function defaultState(){
  return {
    settings: {
      shopName: 'سنترال الحكيم', shopSub: 'لتجارة الموبيلات الجديدة وكسر الزيرو', mgmt: 'إدارة الشيخ عمرو الحكيم',
      phone: '01044760908', address1: 'البحيرة - كفر الدوار - سيدي غازي', address2: 'شارع بنك التنمية والائتمان الزراعي',
      logo: '',
      ticker: 'سنترال الحكيم للموبيلات الجديدة وكسر الزيرو والمستعملة إدارة الشيخ عمرو الحكيم للتواصل / 01044760908 - كل ما هو جديد في عالم الموبايل ومتنساش تسأل على العروض.',
      receipt: {
        note: 'ملحوظة: المرتجع في المستعمل خلال 24 ساعة من وقت الشراء، ولا يوجد مرتجع للأجهزة الجديدة. في حالة حدوث ملاحظة برجاء التوجه للتوكيل الخاص به.',
        phone: '01044760908', showLogo: true, showNote: true, showAddr: true, extra: '',
        tShop: '', tSub: '', tMgmt: '', tNote: '', tPhone: ''
      },
      invoice: { saleStart: 101, saleNext: 101, salePrefix: '', purchaseStart: 101, purchaseNext: 101, purchasePrefix: '', returnStart: 1, returnNext: 1, returnPrefix: 'R-' },
      print: { width: 80, fontSize: 13 },
      tax: { enabled: false, rate: 0 },
      payments: { cash: true, credit: true, install: true, vodafone: true },
      treasury: { openCash: 0, openVodafone: 0 },
      stock: { lowLimit: 3, alert: true },
      sound: { on: true, vol: 0.6 },
      theme: 'gold',
      fiscal: { start: '', end: '' },
      sync: { provider: 'supabase', endpoint: '', token: '', auto: true, url: '', key: '', shopId: 'hakim-main', shopKey: '', conflict: 'merge' },
      msg: { wa: { endpoint: '', token: '', phoneId: '' }, sms: { endpoint: '', token: '', sender: '' }, country: '20', auto: true, autoNumbers: '', notifyAll: true },
      barcode: { camera: true },
      security: { minPw: 4, remember: false, backExit: 'double' }
    },
    meta: {
      setupDone: false, rev: 1, session: null, deviceId: 'DEV-' + Math.random().toString(36).slice(2, 8).toUpperCase(),
      cloudRev: 0, dirty: false, lastSync: '', lastCloudDevice: '', syncConflict: null,
      tombs: {}, lastSyncInfo: null, syncedRevAt: 0, devices: {}, deviceName: '',
      counters: { user:0, item:0, customer:0, supplier:0, expense:0, invoiceSale:0, invoicePurchase:0, ret:0, maint:0, message:0, audit:0, treasury:0, payment:0, payroll:0, attendance:0, stocktake:0 }
    },
    users: [], customers: [], suppliers: [], items: [], invoices: [], returns: [], expenses: [], treasury: [],
    maintenance: [], messages: [], audit: [], attendance: [], payments: [], payrolls: [], stocktakes: [], closes: [], outbox: [],
    models: {
      'أوبو': ['A15','A17','A38','A57','A58','A78','A79','Reno 8','Reno 10','Reno 11','Reno 12'],
      'ريلمي': ['C53','C55','C67','Note 50','Note 60','12 Pro','13 Pro','Narzo 60'],
      'سامسونج': ['A05','A15','A25','A35','A55','S23','S24','Z Flip 5','M14','M34'],
      'فيفو': ['Y17s','Y18','Y27','Y28','V29','V30','X100'],
      'بوكو': ['C55','C65','M6','X6','F6','Note 13'],
      'ريدمي': ['9A','10C','12C','13C','Note 12','Note 13','Note 14'],
      'ايفون': ['11','12','13','14','15','16','X','XR','XS','SE 2022']
    },
    suggestions: {}
  };
}
let state = defaultState();
let session = { userId: null };
let ui = { section: 'dashboard', sort: null, filters: {}, busy: false };

/* ---------- حفظ / تحميل ---------- */
let _saveT = null;
function persist(now=false){
  try{ state.meta.rev = (state.meta.rev || 0) + 1; }catch(e){}
  try{ if (typeof hkSyncKick === 'function') hkSyncKick(); }catch(e){}   /* وضع سيرفر الاستضافة: رفع فوري بعد أي حفظ */
  const doWrite = () => { try{ Store.set('state', state); }catch(e){} };
  if (now){ if (_saveT) clearTimeout(_saveT); _saveT = null; doWrite(); return; }
  if (_saveT) clearTimeout(_saveT);
  _saveT = setTimeout(() => { _saveT = null; doWrite(); }, 150);
}
/* كتابة فورية لأي حفظ معلّق (يُستدعى عند الخروج من التطبيق/إغلاق التبويب/تصغير المتصفح) */
let _saveHooked = false;
function hkFlushSave(){
  if (_saveT){ clearTimeout(_saveT); _saveT = null; }
  try{ Store.set('state', state); }catch(e){}
}
function hkInstallSaveGuards(){
  if (_saveHooked) return; _saveHooked = true;
  try{
    window.addEventListener('pagehide', hkFlushSave);
    window.addEventListener('beforeunload', hkFlushSave);
    document.addEventListener('visibilitychange', () => { try{ if (document.hidden) hkFlushSave(); }catch(e){} });
  }catch(e){}
}
async function loadState(){
  let st = null;
  try{ st = await Store.get('state'); }catch(e){ st = null; }
  /* لو تعذّرت/تأخرت قراءة قاعدة البيانات (أو كانت فارغة) نقرأ النسخة الاحتياطية المحلية — لا تُفقد البيانات أبداً.
     وإن وُجدت أكثر من نسخة نأخذ الأحدث (الأعلى مراجعة rev) ونحدّث بها التخزين. */
  try{
    const cand = [];
    if (st && typeof st === 'object' && st.settings) cand.push(st);
    try{ const raw = localStorage.getItem('hk_state_bak'); if (raw){ const b = JSON.parse(raw); if (b && b.settings) cand.push(b); } }catch(e){}
    try{
      if (Store.mode !== 'localstorage'){
        const raw2 = localStorage.getItem('hk_state'); if (raw2){ const b2 = JSON.parse(raw2); if (b2 && b2.settings) cand.push(b2); }
      }
    }catch(e){}
    if (cand.length){
      cand.sort((a, b) => ((b.meta && num(b.meta.rev)) || 0) - ((a.meta && num(a.meta.rev)) || 0));
      st = cand[0];
      try{ Store.set('state', st); }catch(e){}   /* نُحدّث التخزين الأساسي بأحدث نسخة */
    }
  }catch(e){}
  if (st && typeof st === 'object' && st.settings){
    const def = defaultState();
    const merged = Object.assign({}, def);
    merged.settings = deepMerge(def.settings, st.settings || {});
    merged.meta = Object.assign({}, def.meta, st.meta || {});
    merged.meta.counters = Object.assign({}, def.meta.counters, (st.meta && st.meta.counters) || {});
    merged.models = Object.assign({}, def.models, st.models || {});
    ['users','customers','suppliers','items','invoices','returns','expenses','treasury','maintenance','messages','audit','attendance','payments','payrolls','stocktakes','closes','outbox','suggestions'].forEach(k => {
      merged[k] = Array.isArray(st[k]) ? st[k] : (st[k] && typeof st[k] === 'object' ? st[k] : (Array.isArray(def[k]) ? [] : {}));
    });
    state = merged;
  } else {
    state = defaultState();
  }
}
function deepMerge(a, b){
  if (Array.isArray(a)) return Array.isArray(b) ? b : a;
  if (a && typeof a === 'object'){
    const out = Object.assign({}, a);
    if (b && typeof b === 'object') Object.keys(b).forEach(k => {
      if (a[k] && typeof a[k] === 'object' && !Array.isArray(a[k])) out[k] = deepMerge(a[k], b[k]);
      else if (b[k] !== undefined) out[k] = b[k];
    });
    return out;
  }
  return b !== undefined ? b : a;
}
/* معرّفات فريدة عبر الأجهزة (Multi-writer):
   كل جهاز له كتلة معرّفات خاصة به مشتقة من deviceId → block*1,000,000 + العداد المحلي.
   وبذلك لا يتصادم معرّف أنشأه جهاز مع معرّف أنشأه جهاز آخر أثناء العمل دون إنترنت. */
function hkIdBlockOf(devId){
  const m = /([0-9A-Za-z]{6})$/.exec(String(devId || ''));
  if (m){ const n = parseInt(m[1], 36); if (n >= 0 && n < 2176782336) return (n + 1) * 1000000; }
  return 1000000;
}
function hkIdBlock(){
  try{ return hkIdBlockOf(state.meta.deviceId); }catch(e){ return 1000000; }
}
function idShort(id){ const n = num(id); return n >= 1000000 ? (n % 1000000) : n; }
/* معرّف جديد: عدّاد تسلسلي موحّد لكل المجموعات على هذا الجهاز
   (كان لكل مجموعة عدّادها الخاص فأخذت فاتورة البيع وفاتورة الشراء نفس الرقم!) */
function nid(key){
  const c = state.meta.counters;
  const b = hkIdBlock();
  if (c.__seq == null){
    let mx = 0;
    Object.keys(c).forEach(k => { if (k !== '__seq' && num(c[k]) > mx) mx = num(c[k]); });
    try{
      ['users','customers','suppliers','items','invoices','returns','expenses','treasury','maintenance','messages','audit','attendance','payments','payrolls','stocktakes','closes','outbox'].forEach(k => (state[k] || []).forEach(r => { const sh = num(r && r.id) - b; if (sh > mx && sh < 1000000) mx = sh; }));
    }catch(e){}
    c.__seq = mx;
  }
  c.__seq = num(c.__seq) + 1;
  return b + c.__seq;
}
/* إصلاح البيانات القديمة: لو فاتورتان (بيع/شراء) لهما نفس المعرّف → نعطي الثانية معرّفاً جديداً ونعيد ربط مرتجعها وحركات خزنتها */
function hkFixDupInvoiceIds(st){
  try{
    const arr = (st && st.invoices) || [];
    const cnt = {}; let hasDup = false;
    arr.forEach(v => { cnt[v.id] = (cnt[v.id] || 0) + 1; if (cnt[v.id] > 1) hasDup = true; });
    if (!hasDup) return st;
    const b = hkIdBlockOf(st && st.meta && st.meta.deviceId);
    let mx = 0;
    arr.forEach(v => { const sh = num(v.id) - b; if (sh > mx && sh < 1000000) mx = sh; });
    const once = {};
    arr.forEach(inv => {
      if (!once[inv.id]){ once[inv.id] = true; return; }
      mx += 1;
      const oldId = inv.id; inv.id = b + mx;
      (st.returns || []).forEach(r => {
        if (r.invoiceId === oldId && r.kind === inv.type && (String(r.invoiceNo || '') === String(inv.no || '') || !r.invoiceNo)) r.invoiceId = inv.id;
      });
      (st.treasury || []).forEach(t => {
        if (t.refId === oldId && t.source === inv.type && (String(t.refNo || '') === String(inv.no || '') || !t.refNo)) t.refId = inv.id;
      });
    });
    if (st.meta && st.meta.counters && num(st.meta.counters.__seq) < mx) st.meta.counters.__seq = mx;
  }catch(e){}
  return st;
}
function curUser(){ return state.users.find(u => u.id === session.userId) || null; }
function isAdmin(){ const u = curUser(); return !!(u && u.isAdmin); }
const S = () => state.settings;

/* ---------- سجل العمليات + الإشعارات ---------- */
function logOp(action, entity, text, oldV, newV, opts){
  opts = opts || {};
  const u = curUser();
  const rec = {
    id: nid('audit'), ts: nowTs(), date: today(), userId: u ? u.id : 0, userName: u ? u.name : 'النظام',
    action: action, entity: entity || '', text: text || '',
    oldV: oldV !== undefined ? (typeof oldV === 'string' ? oldV : JSON.stringify(oldV)) : '',
    newV: newV !== undefined ? (typeof newV === 'string' ? newV : JSON.stringify(newV)) : '',
    readBy: {}, synced: false, urgent: !!opts.urgent
  };
  state.audit.push(rec);
  state.meta.dirty = true;
  if (state.audit.length > 1200) state.audit.splice(0, state.audit.length - 1200);
  state.outbox.push({ id: rec.id, ts: rec.ts, action: action, entity: entity || '', by: rec.userName, text: rec.text });
  if (state.outbox.length > 500) state.outbox.splice(0, state.outbox.length - 500);
  try{
    if (typeof updateBell === 'function') updateBell();
    if (typeof setLastOpChip === 'function' && !opts.silent) setLastOpChip(action, rec.text, rec.userName);
  }catch(e){}
  if (typeof bcPost === 'function' && !opts.localOnly) bcPost({ type: 'changed', action: action, by: rec.userName, text: rec.text, ts: rec.ts });
  if (!opts.localOnly && !opts.noAdminNotify && typeof notifyAdmin === 'function'){ try{ notifyAdmin(action, rec.text); }catch(e){} }
  persist();
  if (typeof scheduleCloudSync === 'function') scheduleCloudSync();
  return rec;
}
function unreadCount(){
  const uid = session.userId;
  return state.audit.filter(a => !(a.readBy && a.readBy[uid])).length;
}
function markAuditRead(){
  const uid = session.userId;
  let ch = false;
  state.audit.forEach(a => { if (!a.readBy) a.readBy = {}; if (!a.readBy[uid] && a.ts > (state.meta.bellSeen || '')) { /* تُعلَّم عند فتح اللوحة */ } });
  state.meta.bellSeen = nowTs();
  persist();
}

/* ---------- البث بين النوافذ (تحديث لحظي) ---------- */
let BC = null;
try{ if ('BroadcastChannel' in window) BC = new BroadcastChannel('hakim_central_sync'); }catch(e){ BC = null; }
function bcPost(msg){ try{ if (BC) BC.postMessage(msg); }catch(e){} }
function initBroadcast(){
  if (!BC) return;
  BC.onmessage = async ev => {
    const d = ev.data || {};
    if (d.type === 'changed'){
      if (typeof onRemoteChange === 'function') onRemoteChange(d);
    }
  };
  try{
    window.addEventListener('storage', async ev => {
      if (ev.key === 'hk_state') { if (typeof onRemoteChange === 'function') onRemoteChange({ type: 'changed', by: 'نافذة أخرى', action: 'تحديث', text: 'تم تحديث البيانات من نافذة أخرى' }); }
    });
  }catch(e){}
}

/* ---------- الصلاحيات ---------- */
const SECS = [
  ['mobiles','الموبيلات'], ['accessories','الإكسسوارات'], ['inventory','المخازن'], ['customers','العملاء'], ['suppliers','الموردين'],
  ['expenses','المصروفات'], ['employees','الموظفون والصلاحيات'], ['sale','فواتير البيع'], ['purchase','فواتير الشراء'], ['saved','الفواتير المحفوظة'],
  ['returns','المرتجعات'], ['maintenance','الصيانة'], ['reports','التقارير'], ['messages','الرسايل'], ['treasury','الخزنة'], ['settings','الضبط'], ['printing','الطباعه']
];
const ACTS = [['view','عرض'], ['add','إضافة'], ['edit','تعديل'], ['delete','حذف'], ['print','طباعة']];
const FLAGS = [
  ['hideCost','إخفاء سعر الشراء عن الموظف'], ['hideProfit','إخفاء هامش الربح'], ['noInvoiceProfit','منع مشاهدة أرباح الفواتير'],
  ['noEditSell','منع تعديل أسعار البيع'], ['noEditCost','منع تغيير سعر الشراء'], ['noBelowCost','منع البيع بأقل من التكلفة'],
  ['noCustBal','منع مشاهدة أرصدة العملاء'], ['noSupBal','منع مشاهدة أرصدة الموردين'], ['noTreasuryBal','منع مشاهدة رصيد الخزنة'],
  ['noDeleteApproved','منع حذف الفواتير بعد اعتمادها'], ['returnNeedsManager','منع اعتماد المرتجعات دون موافقة المدير'], ['salesNoProfit','السماح بمشاهدة تقارير المبيعات دون الأرباح']
];
const LEVELS = ['مدير النظام','مدير المحل','محاسب','مسؤول مبيعات','مسؤول مخزن','مسؤول مشتريات','موظف استقبال','موظف عادي'];

function allPerms(){
  const p = { sections: {}, flags: { maxDiscount: -1 } };
  SECS.forEach(([k]) => { p.sections[k] = { view:true, add:true, edit:true, delete:true, print:true }; });
  FLAGS.forEach(([k]) => p.flags[k] = false);
  return p;
}
function noPerms(){
  const p = { sections: {}, flags: {} };
  SECS.forEach(([k]) => { p.sections[k] = { view:false, add:false, edit:false, delete:false, print:false }; });
  FLAGS.forEach(([k]) => p.flags[k] = false);
  p.flags.maxDiscount = 0;
  return p;
}
function levelPerms(level){
  const p = noPerms();
  const allow = (secs, acts=ACTS.map(a=>a[0])) => secs.forEach(s => { if (p.sections[s]) acts.forEach(a => p.sections[s][a] = true); });
  if (level === 'مدير النظام'){ return allPerms(); }
  if (level === 'مدير المحل'){ const q = allPerms(); q.flags.maxDiscount = -1; return q; }
  if (level === 'محاسب'){
    allow(['inventory','customers','suppliers','expenses','saved','reports','treasury','printing','returns']);
    allow(['sale','purchase'], ['view','print']);
    p.sections.customers.add = true; p.sections.suppliers.add = true; p.sections.treasury.add = true; p.sections.treasury.edit = true;
    p.sections.returns.add = true; p.flags.maxDiscount = -1;
  } else if (level === 'مسؤول مبيعات'){
    allow(['mobiles','accessories','inventory','customers','sale','saved','returns','printing','reports','maintenance']);
    p.sections.sale.delete = false; p.sections.returns.edit = false;
    p.flags.hideCost = true; p.flags.noDeleteApproved = true; p.flags.maxDiscount = 5; p.flags.returnNeedsManager = true;
    p.flags.noCustBal = false;
  } else if (level === 'مسؤول مخزن'){
    allow(['mobiles','accessories','inventory','suppliers','purchase','saved','reports','printing']);
    p.flags.hideProfit = true; p.flags.noEditSell = true; p.flags.noTreasuryBal = true; p.flags.noInvoiceProfit = true;
  } else if (level === 'مسؤول مشتريات'){
    allow(['mobiles','accessories','inventory','suppliers','purchase','saved','returns','reports','printing']);
    p.flags.noTreasuryBal = true; p.flags.maxDiscount = 5;
  } else if (level === 'موظف استقبال'){
    allow(['customers','maintenance','messages']);
    p.sections.customers.edit = false; p.sections.customers.delete = false; p.sections.messages.add = true;
    p.flags.noCustBal = true; p.flags.noTreasuryBal = true; p.flags.hideCost = true; p.flags.noInvoiceProfit = true;
  } else { /* موظف عادي */
    allow(['customers','inventory'], ['view']);
    p.flags.noCustBal = true; p.flags.noTreasuryBal = true; p.flags.hideCost = true; p.flags.hideProfit = true; p.flags.noInvoiceProfit = true; p.flags.noSupBal = true;
  }
  return p;
}
function can(sec, act){
  const u = curUser();
  if (!u) return true;
  if (u.isAdmin) return true;
  const p = u.perms;
  if (!p || !p.sections || !p.sections[sec]) return false;
  return !!p.sections[sec][act];
}
function flag(name){
  const u = curUser();
  if (!u || u.isAdmin) return false;
  return !!(u.perms && u.perms.flags && u.perms.flags[name]);
}
function maxDisc(){
  const u = curUser();
  if (!u || u.isAdmin) return Infinity;
  const v = u.perms && u.perms.flags ? u.perms.flags.maxDiscount : 0;
  if (v === undefined || v === null || v === '' || +v < 0) return Infinity;
  return +v;
}
function requirePerm(sec, act, label){
  if (can(sec, act)) return true;
  if (typeof toast === 'function') toast('ليس لديك صلاحية ' + (label || act) + ' في هذا القسم', 'err');
  return false;
}

/* ---------- الاقتراحات الذكية ---------- */
function addSug(field, val){
  val = String(val || '').trim();
  if (!val) return;
  if (!state.suggestions) state.suggestions = {};
  if (!Array.isArray(state.suggestions[field])) state.suggestions[field] = [];
  const arr = state.suggestions[field];
  if (!arr.includes(val)){
    arr.push(val);
    if (arr.length > 400) arr.shift();
    persist();
  }
}
function sugList(field){ const a = state.suggestions && state.suggestions[field]; return Array.isArray(a) ? a : []; }
function dl(field, arr){
  const list = arr || sugList(field);
  return `<datalist id="dl_${field}">${list.map(v => `<option value="${esc(v)}"></option>`).join('')}</datalist>`;
}
function refreshDatalist(field, extra){
  let d = document.getElementById('dl_' + field);
  if (!d){ d = document.createElement('datalist'); d.id = 'dl_' + field; document.body.appendChild(d); }
  const list = Array.from(new Set([...(extra || []), ...sugList(field)]));
  d.innerHTML = list.map(v => `<option value="${esc(v)}"></option>`).join('');
}

/* ---------- الأصوات ---------- */
let _AC = null;
function ac(){
  if (!_AC){ try{ _AC = new (window.AudioContext || window.webkitAudioContext)(); }catch(e){ _AC = null; } }
  return _AC;
}
const SOUND_PATTERNS = {
  scan: [[1320,0,.07]], save: [[523,0,.08],[659,.08,.08],[784,.16,.16]], add: [[660,0,.08],[880,.08,.14]],
  delete: [[330,0,.11],[210,.11,.17]], invoice: [[523,0,.07],[659,.07,.07],[784,.14,.07],[1046,.21,.18]],
  sale: [[784,0,.07],[988,.07,.07],[1175,.14,.17]], purchase: [[392,0,.09],[523,.09,.09],[659,.18,.17]],
  'return': [[659,0,.09],[523,.09,.09],[392,.18,.17]], warn: [[440,0,.13],[440,.19,.13]],
  lowstock: [[880,0,.1],[660,.16,.1],[880,.32,.14]], error: [[220,0,.2],[170,.22,.24]], login: [[440,0,.08],[554,.08,.08],[659,.16,.15]], logout: [[659,0,.08],[554,.08,.08],[440,.16,.15]]
};
function playSound(name){
  try{
    if (!S().sound.on) return;
    const c = ac(); if (!c) return;
    if (c.state === 'suspended'){ c.resume().catch(() => {}); }
    const pat = SOUND_PATTERNS[name] || SOUND_PATTERNS.save;
    const vol = Math.max(0, Math.min(1, +S().sound.vol || 0.6));
    pat.forEach(([f, d, len]) => {
      const o = c.createOscillator(), g = c.createGain();
      o.type = 'sine'; o.frequency.value = f;
      const t0 = c.currentTime + d;
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(0.22 * vol, t0 + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + len);
      o.connect(g); g.connect(c.destination); o.start(t0); o.stop(t0 + len + 0.03);
    });
  }catch(e){}
}
const sound = playSound;

/* ---------- حالة الاتصال ---------- */
/* محاكاة انقطاع الإنترنت (تجريبي — من شاشة فحص المزامنة): عند تفعيلها يتصرف البرنامج تماماً كأن النت مقطوع */
let _simOffline = false;
function isOnline(){ if (_simOffline) return false; try{ return navigator.onLine !== false; }catch(e){ return true; } }
function hkSimOfflineActive(){ return !!_simOffline; }
function hkSimOffline(on){
  _simOffline = !!on;
  try{ window.dispatchEvent(new Event(_simOffline ? 'offline' : 'online')); }catch(e){}   /* نفس مسار الانقطاع/العودة الحقيقي */
  return _simOffline;
}
let _netWasOn = null;
function initNet(){
  const upd = () => {
    try{
      const on = isOnline();
      const b = document.getElementById('netBadge');
      if (b){
        b.className = 'badge-net' + (on ? '' : ' off');
        b.innerHTML = `<i class="dot"></i>${on ? 'متصل بالإنترنت' : 'غير متصل بالإنترنت'}`;
        if (!b._hkBound){   /* الضغط على شارة الاتصال يفتح شاشة فحص المزامنة */
          b._hkBound = true;
          b.style.cursor = 'pointer';
          b.title = 'اضغط لفتح شاشة فحص المزامنة';
          b.addEventListener('click', () => { try{ go('synccheck'); }catch(e){} });
        }
      }
      const prev = _netWasOn; _netWasOn = on;
      if (on){
        if (typeof flushMessages === 'function') flushMessages();
        if (typeof cloudSync === 'function') cloudSync();
        if (typeof hkHostedCheck === 'function') hkHostedCheck();     /* عودة الإنترنت = مزامنة فورية ثنائية الاتجاه */
        if (prev === false){ try{ toast('عاد الاتصال بالإنترنت — جارٍ تحديث البيانات فوراً…', 'ok'); }catch(e){} }
      } else if (prev === true){
        try{ toast('انقطع الاتصال بالإنترنت — التعديلات تُحفظ على جهازك وتُرسل تلقائياً فور عودة الاتصال', 'warn', 5000); }catch(e){}
      }
    }catch(e){}
  };
  window.addEventListener('online', upd);
  window.addEventListener('offline', upd);
  upd();
}

/* ---------- المزامنة السحابية (Outbox + نقطة نهاية قابلة للضبط) ---------- */
let _syncT = null, _syncing = false;
function scheduleCloudSync(){ if (_syncT) clearTimeout(_syncT); _syncT = setTimeout(() => { _syncT = null; cloudSync(); }, 2500); }
async function cloudSync(){
  const cfg = S().sync || {};
  if (cfg.provider === 'supabase'){
    if (cfg.url && cfg.key && isOnline() && !_syncing && typeof hkSupabaseSync === 'function'){
      _syncing = true;
      try{ await hkSupabaseSync({ auto: true }); }catch(e){}
      _syncing = false;
    }
    return;
  }
  if (!cfg.endpoint || !isOnline() || _syncing) return;
  _syncing = true;
  try{
    const body = JSON.stringify({ device: state.meta.deviceId, rev: state.meta.rev, state: state, outbox: state.outbox });
    const res = await fetch(cfg.endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json', ...(cfg.token ? { 'Authorization': 'Bearer ' + cfg.token } : {}) }, body });
    if (res.ok){
      state.outbox = [];
      state.audit.forEach(a => a.synced = true);
      persist();
      if (typeof updateSyncBadge === 'function') updateSyncBadge();
    }
  }catch(e){ /* يبقى الطابور محفوظاً للمحاولة لاحقاً */ }
  _syncing = false;
}

/* ---------- محرك الرسائل (WhatsApp Business API / SMS) ---------- */
function normalizePhone(p){
  let s = String(p || '').replace(/[^\d+]/g, '');
  if (s.startsWith('+')) s = s.slice(1);
  if (s.startsWith('00')) s = s.slice(2);
  if (s.startsWith('0')) s = (S().msg.country || '20') + s.slice(1);
  if (s.length === 10 && s.startsWith('1')) s = (S().msg.country || '20') + s;
  return s;
}
function fillTemplate(tpl, vars){
  let t = String(tpl || '');
  Object.keys(vars || {}).forEach(k => { t = t.split('{' + k + '}').join(vars[k] == null ? '' : vars[k]); });
  return t;
}
function msgStatusLabel(s){
  return s === 'sent' ? 'تم الإرسال' : s === 'failed' ? 'فشل الإرسال' : s === 'sending' ? 'جاري الإرسال' : 'قيد الانتظار';
}
async function dispatchMessage(msg){
  const channel = msg.channel === 'sms' ? 'sms' : 'wa';
  const cfg = channel === 'sms' ? S().msg.sms : S().msg.wa;
  if (!isOnline()) { msg.status = 'pending'; msg.error = 'لا يوجد اتصال بالإنترنت'; return false; }
  if (!cfg || !cfg.endpoint){ msg.status = 'pending'; msg.error = 'لم يتم ضبط مزود الخدمة (' + (channel === 'sms' ? 'SMS' : 'WhatsApp API') + ') في الرسايل ← الإعدادات'; return false; }
  msg.status = 'sending';
  try{
    let url = cfg.endpoint, opts;
    const headers = { 'Content-Type': 'application/json' };
    if (cfg.token) headers['Authorization'] = 'Bearer ' + cfg.token;
    if (channel === 'wa'){
      const payload = { messaging_product: 'whatsapp', to: normalizePhone(msg.phone), type: 'text', text: { body: msg.text } };
      if (cfg.phoneId) payload.phone_number_id = cfg.phoneId;
      opts = { method: 'POST', headers, body: JSON.stringify(payload) };
    } else {
      opts = { method: 'POST', headers, body: JSON.stringify({ sender: cfg.sender || '', to: normalizePhone(msg.phone), message: msg.text }) };
    }
    const res = await fetch(url, opts);
    let data = null; try{ data = await res.json(); }catch(e){}
    if (res.ok){ msg.status = 'sent'; msg.sentAt = nowTs(); msg.error = (data && (data.error || data.message)) ? '' : ''; msg.provider = cfg.endpoint; return true; }
    msg.status = 'failed'; msg.error = 'HTTP ' + res.status + (data && data.error ? ' — ' + (data.error.message || data.error) : '');
  }catch(e){ msg.status = 'failed'; msg.error = 'تعذر الاتصال بالمزود: ' + (e && e.message ? e.message : e); }
  return false;
}
function queueMessage(o){
  const m = {
    id: nid('message'), ts: nowTs(), date: today(), toName: o.toName || '', phone: o.phone || '', channel: o.channel || 'wa',
    op: o.op || 'notify', opLabel: OP_LABELS[o.op] || o.opLabel || 'إشعار', text: o.text || '', status: 'pending',
    error: '', sentAt: '', auto: !!o.auto, partyType: o.partyType || '', partyId: o.partyId || null, selected: true, ref: o.ref || ''
  };
  state.messages.push(m);
  if (state.messages.length > 2000) state.messages.shift();
  persist();
  if (o.defer){
    m.status = 'sending';
    return m;
  }
  dispatchMessage(m).then(() => { persist(); if (typeof refreshMessagesIfOpen === 'function') refreshMessagesIfOpen(); });
  return m;
}
async function flushMessages(){
  const pend = state.messages.filter(m => m.status === 'pending' || m.status === 'sending');
  for (const m of pend){ await dispatchMessage(m); }
  if (pend.length){ persist(); if (typeof refreshMessagesIfOpen === 'function') refreshMessagesIfOpen(); }
}
function autoRecipients(){
  const nums = String(S().msg.autoNumbers || '').split(/[,،\n;]+/).map(s => s.trim()).filter(Boolean);
  return nums.map(n => ({ name: 'إشعارات الإدارة', phone: n }));
}
function notifyEvent(op, vars, party, extra){
  extra = extra || {};
  if (!S().msg.auto) return;
  const tpl = (S().msg.templates && S().msg.templates[op]) || DEF_TEMPLATES[op] || DEF_TEMPLATES.notify;
  const text = fillTemplate(tpl, vars || {});
  const channel = extra.channel || 'wa';
  const targets = [];
  if (party && party.phone) targets.push({ name: party.name || '', phone: party.phone, partyType: party.type || '', partyId: party.id || null });
  if (extra.numbers) extra.numbers.forEach(n => targets.push({ name: 'مستلم محدد', phone: n }));
  targets.forEach(t => {
    if (!t.phone) return;
    queueMessage({ toName: t.name, phone: t.phone, channel: extra.channel || channel, op: op, text: fillTemplate(text, { 'الاسم': t.name || '', ...(vars || {}) }), auto: true, partyType: t.partyType, partyId: t.partyId, ref: extra.ref || '' });
  });
}
/* إشعار إدارة/أرقام محددة بكل عملية تتم داخل البرنامج (وفق إعدادات الرسائل) */
function notifyAdmin(action, details){
  try{
    if (!S().msg.auto) return;
    const nums = String(S().msg.autoNumbers || '').trim();
    if (!nums) return;
    const tpl = (S().msg.templates && S().msg.templates.notify) || DEF_TEMPLATES.notify;
    const u = curUser();
    const text = fillTemplate(tpl, { 'العملية': action || 'عملية', 'التفاصيل': (details || '') + (u ? ' — بواسطة: ' + u.name : '') });
    autoRecipients().forEach(r => queueMessage({ toName: r.name, phone: r.phone, channel: 'wa', op: 'notify', opLabel: action || 'إشعار', text, auto: true }));
  }catch(e){}
}

/* ---------- الأرقام إلى حروف عربية ---------- */
function tafqeet(n){
  n = Math.floor(Math.abs(+n || 0));
  if (n === 0) return 'صفر جنيه فقط لا غير';
  const ones = ['','واحد','اثنان','ثلاثة','أربعة','خمسة','ستة','سبعة','ثمانية','تسعة','عشرة','أحد عشر','اثنا عشر','ثلاثة عشر','أربعة عشر','خمسة عشر','ستة عشر','سبعة عشر','ثمانية عشر','تسعة عشر'];
  const tens = ['','','عشرون','ثلاثون','أربعون','خمسون','ستون','سبعون','ثمانون','تسعون'];
  const hundreds = ['','مائة','مائتان','ثلاثمائة','أربعمائة','خمسمائة','ستمائة','سبعمائة','ثمانمائة','تسعمائة'];
  const under100 = x => x < 20 ? ones[x] : (x % 10 ? ones[x % 10] + ' و' + tens[Math.floor(x / 10)] : tens[Math.floor(x / 10)]);
  const under1000 = x => { const h = Math.floor(x / 100), r = x % 100; return [hundreds[h], r ? under100(r) : ''].filter(Boolean).join(' و'); };
  const parts = [];
  const millions = Math.floor(n / 1000000); n %= 1000000;
  const thousands = Math.floor(n / 1000); n %= 1000;
  if (millions){
    if (millions === 1) parts.push('مليون');
    else if (millions === 2) parts.push('مليونان');
    else if (millions <= 10) parts.push(under1000(millions) + ' ملايين');
    else parts.push(under1000(millions) + ' مليون');
  }
  if (thousands){
    if (thousands === 1) parts.push('ألف');
    else if (thousands === 2) parts.push('ألفان');
    else if (thousands <= 10) parts.push(under1000(thousands) + ' آلاف');
    else parts.push(under1000(thousands) + ' ألف');
  }
  if (n) parts.push(under1000(n));
  const words = parts.join(' و');
  let unit;
  if (words === 'واحد') unit = 'جنيه واحد';
  else if (words === 'اثنان') unit = 'جنيهان';
  else {
    const last = words.split(' ').pop();
    const lastNum = words.trim().split(' و').pop();
    const tail = (words.match(/(^|\s)(واحد|اثنان|ثلاثة|أربعة|خمسة|ستة|سبعة|ثمانية|تسعة|عشرة)$/) || [])[2];
    if (tail) unit = words + ' جنيهات';
    else unit = words + ' جنيهاً';
  }
  return unit + ' فقط لا غير';
}

/* ---------- التواريخ العربية للحقول ---------- */
function arDateShort(s){ try{ const d = pd(s); return new Intl.DateTimeFormat('ar-EG', {day:'numeric', month:'short', year:'numeric'}).format(d); }catch(e){ return s || ''; } }
function weekdayAr(s){ try{ return new Intl.DateTimeFormat('ar-EG', {weekday:'long'}).format(pd(s)); }catch(e){ return ''; } }
