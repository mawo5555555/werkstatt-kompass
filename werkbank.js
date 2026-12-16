/* Werkbank (Start) und Projekte, seit v0.7.0.
   Daten: wk_proj bleibt wie bisher {nm,t,b,k,s,st,c}. Neu und optional je Projekt:
   a=[{x,p,neu,c}] Buchungen, u=zuletzt bearbeitet, f=fertig am. k bleibt die Summe aller Ausgaben. */
const ruhig=()=>matchMedia('(prefers-reduced-motion:reduce)').matches;
const rund=v=>Math.round(v*100)/100;
const euro=v=>rund(v).toLocaleString('de-DE',{minimumFractionDigits:rund(v)%1?2:0,maximumFractionDigits:2})+' €';
/* "1.200,50" / "1200.5" / "12 €" -> Zahl, leer oder Unsinn -> null */
function geld(s){s=String(s??'').replace(/[€\s]/g,'');if(!s)return null;
 if(s.includes(','))s=s.replace(/\./g,'').replace(',','.');else if(/^\d{1,3}(\.\d{3})+$/.test(s))s=s.replace(/\./g,'');
 const v=Number(s);return Number.isFinite(v)&&v>=0?rund(v):null}
const pstat=o=>{const s=o.s||[],d=s.filter(x=>x.d).length;return{d,n:s.length,pc:s.length?Math.round(d/s.length*100):0,fertig:s.length>0&&d===s.length,next:s.findIndex(x=>!x.d)}};
const spar=o=>rund((o.a||[]).reduce((a,x)=>a+(x.neu>0?Math.max(0,x.neu-x.p):0),0));
const gespartGesamt=()=>rund((+S('gespart',0)||0)+S('proj').reduce((a,o)=>a+spar(o),0));
const pid=(o,i)=>o.c||('i'+i);

let offen=null,schritteAendern=false,frischAuf=false;
const pcAlt={};

function speichere(p,i){if(p[i])p[i].u=Date.now();W('proj',p)}
/* Fortschrittsbalken und -ringe gleiten vom alten zum neuen Stand */
function gleiten(wurzel){const els=wurzel.querySelectorAll('[data-pc]');if(!els.length)return;wurzel.offsetWidth;
 requestAnimationFrame(()=>els.forEach(e=>{if(e.tagName==='circle')e.style.strokeDashoffset=100-e.dataset.pc;else e.style.width=e.dataset.pc+'%'}))}
function balken(key,pc,cls){const alt=pcAlt[key]??0;pcAlt[key]=pc;return`<div class="saw ${cls||''}"><i style="width:${alt}%" data-pc="${pc}"></i></div>`}
function ring(key,pc){const alt=pcAlt[key]??0;pcAlt[key]=pc;return`<div class="ring"><svg viewBox="0 0 36 36"><circle cx="18" cy="18" r="15.9"/><circle class="v" cx="18" cy="18" r="15.9" style="stroke-dashoffset:${100-alt}" data-pc="${pc}"/></svg><b>${pc}<small>%</small></b></div>`}

/* ---------- Projekte ---------- */
function vorlR(){const s=VORL[$('pTyp').value]||[];$('vorl').innerHTML=`<div class="mut">Vorlage ${esc($('pTyp').value)} bringt ${s.length} Schritte mit:</div><ol>${s.map((x,i)=>`<li style="animation-delay:${i*45}ms">${esc(x)}</li>`).join('')}</ol>`}
function neuAuf(auf){const k=$('neuKarte');auf=auf??!k.classList.contains('auf');k.classList.toggle('auf',auf);$('neuKnopf').setAttribute('aria-expanded',auf);if(auf)vorlR()}
function projAdd(){const nm=$('pName').value.trim();if(!nm)return toast('Name fehlt');
 const roh=$('pBudget').value.trim(),b=geld(roh);if(roh&&b===null)return toast('Budget bitte als Zahl');
 const t=$('pTyp').value,p=S('proj'),c=Date.now();p.unshift({nm,t,b:b||0,k:0,a:[],s:VORL[t].map(x=>({x,d:0})),c,u:c});W('proj',p);log('Projekt: '+nm);
 $('pName').value='';$('pBudget').value='';offen=c;frischAuf=true;neuAuf(false);toast('Projekt angelegt');projR()}

function geldTeil(o,i){const aus=+o.k||0,b=+o.b||0,sp=spar(o),a=o.a||[],frueher=rund(aus-a.reduce((s,x)=>s+x.p,0));
 return`<div class="teil">💶 Budget &amp; Ausgaben</div>
 <div class="facts"><div><b>${b?euro(b):'–'}</b><span class="mut">Budget</span></div><div><b style="${b&&aus>b?'color:var(--bad)':''}">${euro(aus)}</b><span class="mut">ausgegeben</span></div><div><b style="color:var(--ok)">${euro(sp)}</b><span class="mut">gespart</span></div></div>
 ${b?balken('g'+pid(o,i),Math.min(100,Math.round(aus/b*100)),'geld'+(aus>b?' ueber':''))+`<div class="mut" style="margin:5px 0">${aus>b?`<b style="color:var(--bad)">${euro(aus-b)} über Budget</b>`:`noch ${euro(b-aus)} übrig`}</div>`:''}
 <input id="bx${i}" placeholder="Wofür? z. B. Bohlen gebraucht">
 <div class="row"><input id="ka${i}" inputmode="decimal" placeholder="bezahlt €" aria-label="bezahlt in Euro"><input id="kn${i}" inputmode="decimal" placeholder="Neupreis €" aria-label="Neupreis in Euro"></div>
 <button class="g breit" onclick="projK(${i})">Buchen</button>
 <div class="mut" style="margin-top:5px">Gebraucht oder geschenkt (bezahlt 0)? Neupreis dazu – die Differenz zählt als gespart.</div>
 ${a.map((x,j)=>`<div class="item"><span>${esc(x.x||'Ausgabe')}<br><span class="mut">${new Date(x.c).toLocaleDateString('de-DE')}${x.neu>x.p?` · neu ${euro(x.neu)} · <span style="color:var(--ok)">${euro(x.neu-x.p)} gespart</span>`:''}</span></span><span class="betrag"><b>${euro(x.p)}</b><button class="x" aria-label="Buchung entfernen" onclick="buchDel(${i},${j})">✕</button></span></div>`).join('')}
 ${frueher?`<div class="item"><span>Früher gebucht<br><span class="mut">ohne Einzelposten</span></span><span class="betrag"><b>${euro(frueher)}</b><button class="x" aria-label="Alten Betrag entfernen" onclick="buchDel(${i},-1)">✕</button></span></div>`:''}
 <details><summary class="mut">Budget ändern</summary><div class="row"><input id="bn${i}" inputmode="decimal" placeholder="neues Budget €"><button class="g" style="flex:0" onclick="budgetSet(${i})">Setzen</button></div></details>`}
function stueckR(o,i){const l=o.st||[];return`<div class="teil">🧾 Stückliste <span class="mut">· ☐ = noch besorgen</span></div>${l.map((m,j)=>{const f=typeof hits==='function',g=f?hits(m.x,'gratis').length:0,c=f?hits(m.x,'guenstig').length:0,plz=S('plz','');
 return`<div class="item"><label class="ck" style="flex:1;margin:0"><input type="checkbox" ${m.d?'checked':''} onchange="stS(${i},${j})"><span class="${m.d?'weg':''}">${esc(m.x)}</span></label>${m.d?'':`<span style="white-space:nowrap"><a href="${kaUrl({q:m.x,plz,km:plz?'50':'',max:'0'})}" target="_blank" rel="noopener" class="ka" aria-label="Zu verschenken suchen">🎁${g?' '+g:''}</a> <a href="${kaUrl({q:m.x,plz,km:plz?'50':'',max:S('maxpreis','')||''})}" target="_blank" rel="noopener" class="ka" aria-label="Günstig suchen">💶${c?' '+c:''}</a></span>`}<button class="x" style="flex:0;padding:6px" aria-label="Material entfernen" onclick="stDel(${i},${j})">✕</button></div>`}).join('')}
 <div class="row"><input id="st${i}" placeholder="+ Material, z. B. Lärchendielen"><button class="g" style="flex:0" onclick="stAdd(${i})" aria-label="Material hinzufügen">+</button></div>`}

function projCard(o,i){const s=pstat(o),id=pid(o,i),auf=offen===id,sp=spar(o);
 return`<div class="card proj${auf?' auf':''}${s.fertig?' fertig':''}" id="pk${i}">
 <button class="kopf" aria-expanded="${auf}" onclick="projAuf(${i})"><span class="name"><b>${esc(o.nm)}</b><span class="art">${esc(o.t)}</span></span><span class="pfeil">⌄</span></button>
 ${balken('p'+id,s.pc)}
 <div class="mut" style="margin-top:6px">${s.fertig?`✅ Fertig${o.f?' am '+new Date(o.f).toLocaleDateString('de-DE'):''}`:`${s.d}/${s.n} Schritte${s.next>=0?' · als Nächstes: '+esc(o.s[s.next].x):''}`}${o.k||o.b?` · ${euro(+o.k||0)}${o.b?' von '+euro(o.b):''}`:''}${sp?` · <span style="color:var(--ok)">${euro(sp)} gespart</span>`:''}</div>
 ${auf?`<div class="rumpf${frischAuf?' neu':''}"><div>
 <div class="teil">🔨 Schritte</div>
 ${o.s.map((x,j)=>`<div class="schritt"><label class="ck"><input type="checkbox" ${x.d?'checked':''} onchange="projS(${i},${j})"><span class="${x.d?'weg':''}">${esc(x.x)}</span></label>${schritteAendern?`<button class="x" aria-label="Schritt entfernen" onclick="schrittDel(${i},${j})">✕</button>`:''}</div>`).join('')}
 ${schritteAendern?`<div class="row"><input id="sn${i}" placeholder="+ eigener Schritt"><button class="g" style="flex:0" onclick="schrittAdd(${i})" aria-label="Schritt hinzufügen">+</button></div>`:''}
 <button class="x link" onclick="schritteAendern=!schritteAendern;projR()">${schritteAendern?'✓ Fertig mit Ändern':'✎ Schritte ändern'}</button>
 ${geldTeil(o,i)}
 ${stueckR(o,i)}
 <div class="row" style="margin-top:12px"><button class="g" onclick="go('plan')">Mengen berechnen</button><button class="x" style="flex:0 0 auto" onclick="projDel(${i})">Löschen</button></div>
 </div></div>`:''}</div>`}

function projR(anim){const box=$('projList'),p=S('proj'),werte={};
 box.querySelectorAll('input[id]:not([type=checkbox])').forEach(e=>{if(e.value)werte[e.id]=e.value});
 const alle=p.map((o,i)=>({o,i})),lauf=alle.filter(x=>!pstat(x.o).fertig),fertig=alle.filter(x=>pstat(x.o).fertig);
 box.classList.toggle('still',!anim);
 box.innerHTML=(p.length?'':'<div class="card mut">Noch kein Projekt. Leg oben eines an oder nimm eine Idee aus „Entdecken“ – Schritte und Stückliste kommen mit.</div>')
  +(lauf.length?`<h2>Läuft (${lauf.length})</h2>`+lauf.map(x=>projCard(x.o,x.i)).join(''):'')
  +(fertig.length?`<h2>Fertig (${fertig.length})</h2>`+fertig.map(x=>projCard(x.o,x.i)).join(''):'');
 for(const k in werte){const e=$(k);if(e)e.value=werte[k]}
 frischAuf=false;gleiten(box)}
const leeren=(...ids)=>ids.forEach(x=>{if($(x))$(x).value=''});
function projAuf(i){const o=S('proj')[i],id=pid(o,i);
 $('projList').querySelectorAll('input[id]:not([type=checkbox])').forEach(e=>e.value='');
 offen=offen===id?null:id;schritteAendern=false;frischAuf=!!offen;projR();
 if(offen)$('pk'+i).scrollIntoView({behavior:ruhig()?'auto':'smooth',block:'start'})}
function projOeffnen(i){offen=pid(S('proj')[i],i);schritteAendern=false;frischAuf=true;go('proj');setTimeout(()=>$('pk'+i)?.scrollIntoView({behavior:ruhig()?'auto':'smooth',block:'start'}),60)}

function projS(i,j){const p=S('proj'),o=p[i],war=pstat(o).fertig;o.s[j].d=o.s[j].d?0:1;nachSchritt(p,i,war);projR()}
function nachSchritt(p,i,war){const o=p[i],f=pstat(o).fertig;
 if(f&&!war){o.f=Date.now();log('Fertig: '+o.nm);toast('🎉 Projekt fertig – Foto machen!');spaene()}else if(!f)delete o.f;
 speichere(p,i)}
function schrittAdd(i){const v=$('sn'+i).value.trim();if(!v)return;const p=S('proj'),war=pstat(p[i]).fertig;p[i].s.push({x:v,d:0});nachSchritt(p,i,war);leeren('sn'+i);projR()}
function schrittDel(i,j){const p=S('proj'),war=pstat(p[i]).fertig;if(!confirm('Schritt „'+p[i].s[j].x+'“ entfernen?'))return;p[i].s.splice(j,1);nachSchritt(p,i,war);projR()}
function projK(i){const roh=$('ka'+i).value.trim(),rohN=$('kn'+i).value.trim(),bez=geld(roh),neu=geld(rohN),x=$('bx'+i).value.trim();
 if(bez===null)return toast(roh?'Betrag bitte als Zahl':'Bezahlt fehlt (geschenkt = 0)');
 if(rohN&&neu===null)return toast('Neupreis bitte als Zahl');
 if(!bez&&!neu)return toast('Bei 0 € bitte den Neupreis dazu');
 const p=S('proj'),o=p[i];(o.a=o.a||[]).push({x,p:bez,neu:neu||0,c:Date.now()});o.k=rund((+o.k||0)+bez);speichere(p,i);
 log('Ausgabe '+euro(bez)+(neu>bez?' (neu '+euro(neu)+')':'')+' – '+o.nm);leeren('bx'+i,'ka'+i,'kn'+i);toast(neu>bez?'+'+euro(neu-bez)+' gespart':'Gebucht');projR()}
function buchDel(i,j){const p=S('proj'),o=p[i],a=o.a||[],summe=a.reduce((s,x)=>s+x.p,0),weg=j<0?rund((+o.k||0)-summe):a[j].p;
 if(!confirm('Buchung über '+euro(weg)+' entfernen?'))return;
 if(j>=0)a.splice(j,1);o.k=rund((+o.k||0)-weg);speichere(p,i);log('Buchung entfernt '+euro(weg)+' – '+o.nm);projR()}
function budgetSet(i){const b=geld($('bn'+i).value);if(b===null)return toast('Budget bitte als Zahl');const p=S('proj');p[i].b=b;speichere(p,i);leeren('bn'+i);toast('Budget gesetzt');projR()}
function stAdd(i){const v=$('st'+i).value.trim();if(!v)return;const p=S('proj');(p[i].st=p[i].st||[]).push({x:v,d:0});speichere(p,i);leeren('st'+i);projR()}
function stS(i,j){const p=S('proj');p[i].st[j].d=p[i].st[j].d?0:1;speichere(p,i);projR()}
function stDel(i,j){const p=S('proj');p[i].st.splice(j,1);speichere(p,i);projR()}
function projDel(i){const p=S('proj'),sp=spar(p[i]);if(!confirm('„'+p[i].nm+'“ löschen?'+(sp?' Die '+euro(sp)+' Ersparnis fallen aus dem Zähler.':'')))return;log('Gelöscht: '+p[i].nm);p.splice(i,1);W('proj',p);offen=null;leeren('bx'+i,'ka'+i,'kn'+i,'st'+i,'sn'+i,'bn'+i);$('projList').innerHTML='';projR()}

/* Sägespäne zum Abschluss */
function spaene(){if(ruhig())return;const box=document.createElement('div');box.className='spaene';
 box.innerHTML=Array.from({length:44},()=>`<i style="left:${Math.random()*100}%;background:${['#f08a24','#d9a441','#b07a45','#7fbf5a'][Math.random()*4|0]};animation-delay:${Math.random()*.4}s;--x:${(Math.random()*2-1)*90}px;--r:${Math.random()*720-360}deg"></i>`).join('');
 document.body.append(box);setTimeout(()=>box.remove(),2300)}

/* ---------- Werkbank (Start) ---------- */
function count(el,to,fmt){const von=el._v||0,d=ruhig()?0:900,t0=performance.now();el._v=to;cancelAnimationFrame(el._r);
 if(!d||von===to){el.textContent=fmt(to);return}
 (function f(t){const k=Math.max(0,Math.min(1,(t-t0)/d));el.textContent=fmt(von+(to-von)*(1-Math.pow(1-k,3)));if(k<1)el._r=requestAnimationFrame(f)})(t0)}
function heroSchritt(i){const p=S('proj'),o=p[i],s=pstat(o);if(s.next<0)return;const war=s.fertig;o.s[s.next].d=1;log('Schritt erledigt: '+o.s[s.next].x+' – '+o.nm);nachSchritt(p,i,war);home(1)}
function home(still){const p=S('proj'),alle=p.map((o,i)=>({o,i})),akt=alle.filter(x=>!pstat(x.o).fertig).sort((a,b)=>(b.o.u||b.o.c||0)-(a.o.u||a.o.c||0));
 $('s-home').classList.toggle('still',!!still);
 const h=akt[0];
 if(h){const s=pstat(h.o);$('hero').innerHTML=`<div class="card held"><div class="heldkopf">${ring('h'+pid(h.o,h.i),s.pc)}<div><div class="lbl">Weiter geht's</div><b>${esc(h.o.nm)}</b><div class="mut">${s.d}/${s.n} Schritte</div></div></div>
  <div class="naechst"><span class="mut">Nächster Schritt</span><b>${s.next>=0?esc(h.o.s[s.next].x):'Schritte anlegen'}</b></div>
  <div class="row">${s.next>=0?`<button onclick="heroSchritt(${h.i})">✓ Erledigt</button>`:''}<button class="g" onclick="projOeffnen(${h.i})">Projekt öffnen</button></div></div>`}
 else $('hero').innerHTML=`<div class="card held"><div class="lbl">${p.length?'Alles fertig':'Noch nichts auf der Werkbank'}</div><b class="gross">${p.length?'Was baust du als Nächstes?':'Such dir dein erstes Projekt.'}</b><div class="row" style="margin-top:12px"><button onclick="go('ent')">Ideen ansehen</button><button class="g" onclick="go('proj');neuAuf(true)">Eigenes Projekt</button></div></div>`;
 count($('kAkt'),akt.length,v=>Math.round(v));
 count($('kGes'),gespartGesamt(),v=>Math.round(v).toLocaleString('de-DE')+' €');
 $('homeProj').innerHTML=akt.length>1?'<h2>Läuft auch noch</h2>'+akt.slice(1,4).map(({o,i})=>{const s=pstat(o);return`<div class="card klein" onclick="projOeffnen(${i})" role="button" tabindex="0"><div class="zeile"><b>${esc(o.nm)}</b><span class="mut">${s.d}/${s.n}</span></div>${balken('k'+pid(o,i),s.pc)}</div>`}).join(''):'';
 wartungR();gleiten($('s-home'))}
function wartungR(){const l=S('masch');if(!l.length){$('wartung').innerHTML='';return}
 const f=l.map((o,i)=>({o,i,r:rest(o)})).filter(x=>x.r<14).sort((a,b)=>a.r-b.r);
 $('wartung').innerHTML=`<h2>Wartung</h2><div class="card">${f.map(({o,i,r})=>{const c=r<0?'var(--bad)':'var(--honey)';return`<div class="item"><span><span class="amp" style="color:${c};background:${c}"></span>${esc(o.nm)}<br><span class="mut">${r<0?'überfällig seit '+(-r)+' Tagen':r===0?'heute fällig':'fällig in '+r+' Tagen'}</span></span><button class="g" onclick="maschDone(${i});home(1)">✓ Gewartet</button></div>`}).join('')||'<div class="mut"><span class="amp" style="color:var(--ok);background:var(--ok)"></span>Nichts fällig in den nächsten 14 Tagen.</div>'}</div>`}

/* Wetterfenster: trocken (<0,5 mm), 8–28 °C, Wind unter 30 km/h */
const gutesWetter=(T,R,Wd)=>R<0.5&&T>=8&&T<=28&&Wd<30;
function wetterZeigen(D,ort){const gut=D.time.map((t,i)=>gutesWetter(D.temperature_2m_max[i],D.precipitation_sum[i],D.wind_speed_10m_max[i])),erst=gut.indexOf(true),tag=(t,f)=>new Date(t+'T12:00').toLocaleDateString('de-DE',{weekday:f});
 $('wxTipp').innerHTML=erst<0?'🪚 Diese Woche kein Fenster – Zeit für drinnen.':`<span style="color:var(--ok)">☀️ ${erst===0?'Heute passt es':erst===1?'Morgen passt es':'Nächstes Fenster: '+tag(D.time[erst],'long')}</span>`;
 $('wx').innerHTML=D.time.map((t,i)=>`<div class="${gut[i]?'good':''}" style="animation-delay:${i*55}ms"><span class="mut">${i?tag(t,'short'):'Heute'}</span><b>${Math.round(D.temperature_2m_max[i])}°</b><span class="mut">${D.precipitation_sum[i].toFixed(0)} mm</span></div>`).join('');
 $('wxOrt').textContent=ort}
function wetter(){const show=(lat,lon,ort)=>fetch(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&daily=temperature_2m_max,precipitation_sum,wind_speed_10m_max&timezone=Europe%2FBerlin&forecast_days=7`).then(r=>r.json()).then(j=>wetterZeigen(j.daily,ort)).catch(()=>{$('wxTipp').textContent='';$('wx').innerHTML='<span class="mut">Wetter nicht erreichbar (offline?)</span>'});
 const def=()=>show(52.4,13.06,'Standort: Brandenburg, ungefähr.');if(navigator.geolocation)navigator.geolocation.getCurrentPosition(p=>show(p.coords.latitude.toFixed(2),p.coords.longitude.toFixed(2),'Dein Standort.'),def,{timeout:4000});else def()}

/* ---------- Start ---------- */
$('pTyp').onchange=vorlR;
if(!S('proj').length)neuAuf(true);
if(S('ver','')!==VER){log('Update auf v'+VER+': Start „Werkbank“, Projekte mit Budget, Buchungen und Gespart-Zähler');W('ver',VER)}
projR();ideenR();radarR();pruefR();lagerR();maschR();home();pille();wetter();log('Start v'+VER);
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js').catch(e=>log('SW: '+e));
