/* Gasolina a medias: lógica de la calculadora, compartir, viajes guardados y anuncios. */
{
const CFG = window.GAM_CONFIG || {};
const Cap = window.Capacitor;
const IS_APP = !!(Cap && Cap.isNativePlatform && Cap.isNativePlatform());
const PLATFORM = IS_APP ? Cap.getPlatform() : 'web';
const P = {};
if (IS_APP && Cap.registerPlugin) ['AdMob','Share','Haptics'].forEach(n => { if (Cap.isPluginAvailable(n)) P[n] = Cap.registerPlugin(n); });
if (IS_APP) document.body.classList.add('app');

const $ = i => document.getElementById(i);
const KEY = 'gasolina-medias-v1', TRIPS = 'gasolina-medias-viajes';
const uid = () => Math.random().toString(36).slice(2, 9);
const mk = () => ({km:'240',cons:'6.5',price:'1.55',round:false,drvFree:false,
  people:[{id:uid(),n:'Conductor',k:''},{id:uid(),n:'Persona 2',k:''},{id:uid(),n:'Persona 3',k:''}],
  tolls:[]});
let s = mk();
const fields = ['km','cons','price'];
const eur = n => n.toLocaleString('es-ES',{minimumFractionDigits:2,maximumFractionDigits:2}) + ' €';
const kmf = n => n.toLocaleString('es-ES',{maximumFractionDigits:1});
const esc = t => String(t).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const num = v => { const n = parseFloat(String(v).replace(',', '.')); return isFinite(n) && n > 0 ? n : 0; };
const nm = (p, i) => p.n || 'Persona ' + (i + 1);
const tn = (t, j) => t.d || (s.tolls.length > 1 ? 'Peaje ' + (j + 1) : 'Peaje');
const store = {
  get(k){ try { return JSON.parse(localStorage.getItem(k)); } catch(e){ return null; } },
  set(k,v){ try { localStorage.setItem(k, JSON.stringify(v)); } catch(e){} }
};
const tap = () => { try { P.Haptics && P.Haptics.impact({style:'LIGHT'}); } catch(e){} };

function migrate(o){
  const r = {...mk(), ...o};
  r.people = (o.people||[]).map(p => typeof p === 'string' ? {id:uid(),n:p,k:''} : {id:p.id||uid(),n:p.n??'',k:p.k??''});
  if (!r.people.length) r.people = mk().people;
  r.tolls = Array.isArray(o.tolls) ? o.tolls.map(t => ({id:t.id||uid(),d:t.d??'',a:t.a??'',x:Array.isArray(t.x)?t.x:[]})) : [];
  if (!o.tolls && num(o.extra)) r.tolls.push({id:uid(),d:'Peajes y parking',a:String(o.extra),x:[]});
  delete r.extra;
  return r;
}

function calc(){
  const km = num(s.km) * (s.round ? 2 : 1);
  const L = km * num(s.cons) / 100;
  const fuel = L * num(s.price);
  const n = s.people.length;
  const free = i => s.drvFree && i === 0 && n > 1;
  const pk = s.people.map((p,i) => { if (free(i)) return 0; const k = String(p.k).trim()==='' ? km : num(p.k)*(s.round?2:1); return Math.min(k, km); });
  const sum = pk.reduce((a,b) => a+b, 0);
  const g = pk.map(k => sum ? fuel*k/sum : 0);
  const t = s.people.map(() => 0);
  const tl = s.tolls.map(x => {
    const a = num(x.a);
    const idx = s.people.map((p,i) => i).filter(i => !free(i) && !x.x.includes(s.people[i].id));
    if (a && idx.length) idx.forEach(i => t[i] += a/idx.length);
    return {a, idx, each: idx.length ? a/idx.length : 0};
  });
  const tollSum = tl.reduce((a,b) => a + (b.idx.length ? b.a : 0), 0);
  const tot = g.map((v,i) => v + t[i]);
  const total = fuel + tollSum;
  const pays = tot.map((v,i) => !free(i) && v > 0.004);
  const payers = pays.filter(Boolean).length;
  const equal = new Set(tot.filter((v,i) => pays[i]).map(v => v.toFixed(2))).size <= 1;
  return {km,L,fuel,pk,g,t,tl,tollSum,tot,total,payers,equal,free,each: payers ? total/payers : 0};
}

function summary(){
  const r = calc();
  const lines = ['⛽ Gasolina del viaje', `${kmf(r.km)} km · ${kmf(r.L)} L · ${num(s.price).toLocaleString('es-ES')} €/L = ${eur(r.fuel)}`];
  s.tolls.forEach((t,j) => { const x = r.tl[j]; if (!x.a || !x.idx.length) return; lines.push(`🛣️ ${tn(t,j)}: ${eur(x.a)} (${x.idx.map(i => nm(s.people[i],i)).join(', ')})`); });
  lines.push(`Total: ${eur(r.total)}`, '');
  s.people.forEach((p,i) => {
    if (r.free(i)) { lines.push(`${nm(p,i)}: no paga`); return; }
    const part = r.pk[i] && r.pk[i] < r.km ? ` (${kmf(r.pk[i])} km)` : '';
    const det = r.t[i] > 0.004 ? ` → gasolina ${eur(r.g[i])} + peaje ${eur(r.t[i])}` : '';
    lines.push(`${nm(p,i)}${part}: ${eur(r.tot[i])}${det}`);
  });
    lines.push('', 'Calculado gratis con Gasolina a medias 👉 https://micvgratis.github.io/calculadora-de-gasolina/');
  return lines.join('\n');
}

function draw(){
  const r = calc();
  $('lbl').textContent = r.equal ? 'Cada persona paga' : 'Media por persona';
  $('each').textContent = eur(r.each);
  $('total').textContent = eur(r.total);
  $('fuelLab').textContent = `Gasolina · ${kmf(r.L)} L`;
  $('fuel').textContent = eur(r.fuel);
  $('tollRow').hidden = !r.tollSum;
  $('tollSum').textContent = eur(r.tollSum);
  $('nPay').textContent = r.payers + (r.payers === 1 ? ' persona paga' : ' personas pagan') + (r.equal ? '' : ' · reparto distinto');
  $('who').innerHTML = s.people.map((p,i) => {
    if (r.free(i)) return `<div><span>${esc(nm(p,i))}</span><span class="z">no paga</span></div>`;
    const part = r.pk[i] && r.pk[i] < r.km ? ` <span class="z">(${kmf(r.pk[i])} km)</span>` : '';
    const det = r.t[i] > 0.004 ? `<small>gasolina ${eur(r.g[i])} + peaje ${eur(r.t[i])}</small>` : '';
    return `<div><span>${esc(nm(p,i))}${part}</span>${r.tot[i] > 0.004 ? `<b>${eur(r.tot[i])}</b>` : '<span class="z">0,00 €</span>'}${det}</div>`;
  }).join('');
  r.tl.forEach((x,j) => { const e = $('te'+j); if (!e) return;
    if (!x.a) { e.textContent = 'Sin importe: no se cuenta.'; e.className = 'each'; }
    else if (!x.idx.length) { e.textContent = 'Marca al menos a una persona que pague este peaje.'; e.className = 'each warn'; }
    else { e.textContent = `${eur(x.each)} por persona (${x.idx.length})`; e.className = 'each'; } });
  store.set(KEY, s);
}

function drawPeople(){
  $('people').innerHTML = s.people.map((p,i) => `<div class="p"><div class="in"><input id="pp${i}" data-i="${i}" data-f="n" value="${esc(p.n)}" aria-label="${i===0?'Nombre de quien conduce':'Nombre '+(i+1)}" placeholder="${i===0?'Quien conduce':'Persona '+(i+1)}"></div><div class="in k"><input id="pk${i}" data-i="${i}" data-f="k" type="number" inputmode="decimal" min="0" step="any" value="${esc(p.k)}" aria-label="Kilómetros de ${esc(nm(p,i))}" placeholder="Todo"><span>km</span></div><button type="button" data-del="${i}" aria-label="Quitar ${esc(nm(p,i))}" ${s.people.length<2?'disabled':''}>×</button></div>`).join('');
}

function drawTolls(){
  const n = s.people.length;
  $('tolls').innerHTML = s.tolls.map((t,j) => `<div class="t">
  <div class="p"><div class="in"><input id="td${j}" data-j="${j}" data-f="d" value="${esc(t.d)}" aria-label="Nombre del peaje ${j+1}" placeholder="${esc(tn({d:''},j))} (p. ej. AP-7)"></div><div class="in k"><input id="ta${j}" data-j="${j}" data-f="a" type="number" inputmode="decimal" min="0" step="any" value="${esc(t.a)}" aria-label="Importe del peaje ${j+1}" placeholder="0"><span>€</span></div><button type="button" data-tdel="${j}" aria-label="Quitar ${esc(tn(t,j))}">×</button></div>
  <div class="who-in">Iban en el coche:</div>
  <div class="pick">${s.people.map((p,i) => { const fr = s.drvFree && i===0 && n>1; const on = !fr && !t.x.includes(p.id); return `<button type="button" data-tj="${j}" data-pid="${esc(p.id)}" aria-pressed="${on}" ${fr?'disabled title="El conductor no paga"':''}>${esc(nm(p,i))}</button>`; }).join('')}</div>
  <div class="each" id="te${j}"></div></div>`).join('');
}

function fill(){
  fields.forEach(f => $(f).value = s[f]);
  $('round').checked = s.round; $('drvFree').checked = s.drvFree;
  drawPeople(); drawTolls(); draw();
}

/* ---------- Viajes guardados ---------- */
function trips(){ return store.get(TRIPS) || []; }
function drawTrips(){
  const list = trips();
  $('tripsBox').hidden = !list.length;
  $('trips').innerHTML = list.map((t,i) => `<div class="trip"><div><b>${esc(t.title)}</b><small>${esc(t.date)} · ${esc(t.total)}</small></div><button type="button" data-open="${i}">Abrir</button><button type="button" data-rm="${i}" aria-label="Borrar ${esc(t.title)}">Borrar</button></div>`).join('');
}

/* ---------- Eventos ---------- */
fields.forEach(f => $(f).addEventListener('input', e => { s[f] = e.target.value; draw(); }));
$('round').addEventListener('change', e => { s.round = e.target.checked; draw(); });
$('drvFree').addEventListener('change', e => { s.drvFree = e.target.checked; drawTolls(); draw(); });
document.querySelector('.chips').addEventListener('click', e => { const c = e.target.closest('[data-c]'); if (!c) return; tap(); s.cons = c.dataset.c; $('cons').value = s.cons; draw(); });

$('people').addEventListener('input', e => { const {i,f} = e.target.dataset; if (i == null) return; s.people[+i][f] = e.target.value; if (f === 'n') drawTolls(); draw(); });
$('people').addEventListener('click', e => { const b = e.target.closest('[data-del]'); if (!b || s.people.length < 2) return; tap(); const id = s.people[+b.dataset.del].id; s.people.splice(+b.dataset.del,1); s.tolls.forEach(t => t.x = t.x.filter(x => x !== id)); drawPeople(); drawTolls(); draw(); });
$('add').addEventListener('click', () => { tap(); s.people.push({id:uid(),n:'',k:''}); drawPeople(); drawTolls(); draw(); $('pp'+(s.people.length-1)).focus(); });

$('tolls').addEventListener('input', e => { const {j,f} = e.target.dataset; if (j == null) return; s.tolls[+j][f] = e.target.value; draw(); });
$('tolls').addEventListener('click', e => {
  const d = e.target.closest('[data-tdel]');
  if (d) { tap(); s.tolls.splice(+d.dataset.tdel,1); drawTolls(); draw(); return; }
  const b = e.target.closest('[data-tj]'); if (!b || b.disabled) return;
  tap();
  const t = s.tolls[+b.dataset.tj], id = b.dataset.pid;
  t.x = t.x.includes(id) ? t.x.filter(x => x !== id) : [...t.x, id];
  b.setAttribute('aria-pressed', String(!t.x.includes(id))); draw();
});
$('addT').addEventListener('click', () => { tap(); s.tolls.push({id:uid(),d:'',a:'',x:[]}); drawTolls(); draw(); $('ta'+(s.tolls.length-1)).focus(); });

$('reset').addEventListener('click', () => { tap(); s = mk(); fill(); $('msg').textContent = 'Valores restablecidos.'; });

$('share').addEventListener('click', async () => {
  tap();
  const text = summary();
  try {
    if (P.Share) { await P.Share.share({title:'Gasolina del viaje', text, dialogTitle:'Compartir reparto'}); return; }
    if (navigator.share) { await navigator.share({title:'Gasolina del viaje', text}); return; }
  } catch(e) { if (e && (e.name === 'AbortError' || /cancel/i.test(e.message||''))) return; }
  try { await navigator.clipboard.writeText(text); $('msg').textContent = 'Resumen copiado: pégalo en el grupo de WhatsApp.'; }
  catch(e) { $('msg').textContent = text; }
});

$('saveTrip').addEventListener('click', () => {
  tap();
  const r = calc();
  const names = s.people.map(nm).slice(0,3).join(', ') + (s.people.length > 3 ? '…' : '');
  const list = trips();
  list.unshift({title:`${kmf(r.km)} km · ${names}`, date:new Date().toLocaleDateString('es-ES',{day:'numeric',month:'short',year:'numeric'}), total:eur(r.total), data:JSON.parse(JSON.stringify(s))});
  store.set(TRIPS, list.slice(0,30));
  drawTrips();
  $('msg').textContent = 'Viaje guardado en este dispositivo.';
});
$('trips').addEventListener('click', e => {
  const o = e.target.closest('[data-open]'), d = e.target.closest('[data-rm]');
  const list = trips();
  if (o) { tap(); s = migrate(list[+o.dataset.open].data); fill(); window.scrollTo({top:0,behavior:'smooth'}); $('msg').textContent = 'Viaje cargado.'; }
  if (d) { tap(); list.splice(+d.dataset.rm,1); store.set(TRIPS, list); drawTrips(); }
});

$('y').textContent = new Date().getFullYear();

/* ---------- Inicio ---------- */
const saved = store.get(KEY);
if (saved && Array.isArray(saved.people)) s = migrate(saved);
fill(); drawTrips();
const q = new URLSearchParams(location.search);
if (q.get('km')) { s.km = q.get('km'); fill(); }
/* ---------- Anuncios ---------- */
function webAds(){
  const client = (CFG.adsenseClient || '').trim();
  if (!client) { document.querySelectorAll('.ad').forEach(a => a.hidden = true); return; }
  const sc = document.createElement('script');
  sc.async = true; sc.crossOrigin = 'anonymous';
  sc.src = 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=' + encodeURIComponent(client);
  document.head.appendChild(sc);
  const slots = CFG.adsenseSlots || {};
  document.querySelectorAll('.ad').forEach(box => {
    const slot = slots[box.id];
    if (!slot) { box.hidden = true; return; }   // sin bloque: se usan los anuncios automáticos
    const ins = document.createElement('ins');
    ins.className = 'adsbygoogle';
    ins.setAttribute('data-ad-client', client);
    ins.setAttribute('data-ad-slot', slot);
    ins.setAttribute('data-ad-format', 'auto');
    ins.setAttribute('data-full-width-responsive', 'true');
    box.appendChild(ins);
    (window.adsbygoogle = window.adsbygoogle || []).push({});
  });
  // Enlace para cambiar el consentimiento (mensaje de privacidad de Google configurado en AdSense)
  const link = $('consentLink');
  const tryLink = () => { if (window.googlefc && window.googlefc.showRevocationMessage) { link.hidden = false; } };
  link.addEventListener('click', e => { e.preventDefault(); window.googlefc && window.googlefc.showRevocationMessage(); });
  setTimeout(tryLink, 3000);
}

async function appAds(){
  const A = P.AdMob, c = CFG.admob || {};
  if (!A || !c.enabled) return;
  try {
    await A.initialize({});
    // Mensaje de consentimiento de Google (UMP) para la UE
    const info = await A.requestConsentInfo();
    if (info && info.isConsentFormAvailable && info.status === 'REQUIRED') await A.showConsentForm();
    if (info && info.privacyOptionsRequirementStatus === 'REQUIRED' && A.showPrivacyOptionsForm) {
      const link = $('consentLink'); link.hidden = false;
      link.addEventListener('click', e => { e.preventDefault(); A.showPrivacyOptionsForm(); });
    }
    if (PLATFORM === 'ios' && A.trackingAuthorizationStatus) {
      const st = await A.trackingAuthorizationStatus();
      if (st && st.status === 'notDetermined' && A.requestTrackingAuthorization) await A.requestTrackingAuthorization();
    }
    await A.showBanner({
      adId: PLATFORM === 'ios' ? c.bannerIOS : c.bannerAndroid,
      adSize: 'ADAPTIVE_BANNER', position: 'BOTTOM_CENTER', margin: 0, isTesting: !!c.testing
    });
    document.body.style.paddingBottom = '70px';
  } catch(e) { console.warn('AdMob', e); }
}

if (IS_APP) appAds();
else {
  webAds();
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
}
}
