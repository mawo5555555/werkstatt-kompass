/* Kabel- & Sicherungsrechner 12/24 V (v0.8.0). Richtwert – bei Brand-/Verletzungsrisiko prüfen.
   Formeln: ΔU = 2·L·I·ρ/A (Hin+Rück, rechnerlab.com / lightrechner.com); Kupfer ρ20 = 0,0178 Ω·mm²/m (rechnerlab, lightrechner),
   α = 0,00393 /K (tgb-automation) → bei 70 °C Leitertemperatur ρ70 = 0,0178·(1+0,00393·50) = 0,0213.
   Dauerstrom Kfz-Leitung bei +50 °C (Bosch, Technische Unterrichtung; kabel-schmidt.de und bosch24.de gleich), nur 1–35 mm² belegt. */
const KB_RHO=0.0178*(1+0.00393*50);
const KB_Q=[[1,13.5],[1.5,17],[2.5,22.5],[4,29.5],[6,38.3],[10,51.8],[16,69.6],[25,91.6],[35,112]];
const KB_SI=[1,2,3,5,7.5,10,15,20,25,30,40,50,60,80,100,125,150,200,250,300];
function kabelRechne(o){ // o: U (V), I (A), L (m einfach), dU (%), res (%), f (Verlegefaktor)
 const U=+o.U,I=+o.I,L=+o.L,dp=+o.dU,res=+o.res,f=+o.f;
 if(!(U>0&&I>0&&L>0&&dp>0&&res>=0&&f>0))return{fehler:'Bitte Strom und Länge eingeben.'};
 const Ib=I*(1+res/100),dUmax=U*dp/100,Amin=2*L*Ib*KB_RHO/dUmax;
 const si=KB_SI.find(x=>x>=Ib-1e-9);
 if(!si)return{fehler:'Über 300 A: kein Standardfall – Fachbetrieb/Hersteller fragen.',Ib,Amin};
 const dU=a=>2*L*Ib*KB_RHO/a;
 for(const [A,Iz] of KB_Q){const Izul=Iz*f;
  if(A>=Amin-1e-9&&Izul>=si-1e-9){const d=dU(A);return{ok:1,A,Ib,Amin,si,Izul,dUV:d,dUP:d/U*100,dUPI:2*L*I*KB_RHO/A/U*100,P:d*Ib,Iz}}}
 const g=KB_Q[KB_Q.length-1];
 if(Amin<=g[0])return{fehler:`Die nötige Sicherung (${si} A) ist größer als das, was ${g[0]} mm² bei deiner Verlegeart dauerhaft darf (${(g[1]*f).toFixed(0)} A). Reserve kleiner oder Verlegung freier wählen – oder Starkstrom: Herstellerdatenblatt/Fachbetrieb.`,Ib,Amin,si};
 return{fehler:`Über der belegten Tabelle (größter Wert 35 mm², bei dir ${(g[1]*f).toFixed(0)} A zulässig). Mindestens ${Amin.toFixed(1)} mm² nötig – Starkstrom: Herstellerdatenblatt oder Fachbetrieb.`,Ib,Amin,si}}
function kbNum(x,d=1){return (+x).toLocaleString('de-DE',{maximumFractionDigits:d,minimumFractionDigits:d})}
function kbUI(){const v=id=>$(id).value.replace(',','.');
 const U=+$('kbU').value,modus=$('kbM').value;let I=+v('kbI');if(modus==='W')I=+v('kbI')/(U*0.875);
 const r=kabelRechne({U,I,L:+v('kbL'),dU:+v('kbD'),res:+v('kbR'),f:+$('kbF').value});
 let h;
 if(r.fehler)h=`<div class="card" style="border-color:var(--bad)"><b style="color:var(--bad)">${r.fehler}</b></div>`;
 else h=`<div class="card"><div class="lbl">Empfehlung</div><div class="big">${kbNum(r.A,r.A%1?1:0)} mm² · Sicherung ${kbNum(r.si,r.si%1?1:0)} A</div>
  <div class="mut" style="margin-top:8px;line-height:1.6">Strom ${kbNum(I,1)} A + ${$('kbR').value} % Reserve = <b>${kbNum(r.Ib,1)} A</b> Auslegung<br>
  Mindestquerschnitt (Spannungsabfall): ${kbNum(r.Amin,2)} mm² → nächste Größe ${kbNum(r.A,r.A%1?1:0)} mm²<br>
  Spannungsabfall bei ${kbNum(r.Ib,1)} A: <b>${kbNum(r.dUV,2)} V = ${kbNum(r.dUP,1)} %</b> (Ziel ≤ ${$('kbD').value} %) · bei ${kbNum(I,1)} A: ${kbNum(r.dUPI,1)} %<br>
  Verlust im Kabel: ${kbNum(r.P,1)} W · Kabel darf ${kbNum(r.Izul,1)} A (≥ Sicherung ${kbNum(r.si,r.si%1?1:0)} A ✔)</div>
  <div class="mut" style="margin-top:8px">${$('kbM').value==='W'?'Watt → Strom mit leerer Batterie gerechnet (10,5 V bzw. 21 V); Wirkungsgrad/Anlaufstrom extra beachten. ':''}${+$('kbR').value<25?'⚠ Reserve unter 25 %: Sicherung läuft dauerhaft am Limit. ':''}Nur Kupferkabel (kein CCA), Umgebung bis 50 °C – bei Motorraum/Dach größer wählen.<br>Sicherung: ${r.si<=40?'Kfz-Flachsicherung (32 V, für 12/24 V ok)':'MIDI/ANL/Mega-Sicherung, mind. '+(U>12?58:32)+' V DC; bei Lithium-Batterie hohes Schaltvermögen (z. B. Class T)'}; möglichst nah an der Stromquelle (Batterie) setzen.</div></div>`;
 $('kbOut').innerHTML=h+`<div class="mut" style="margin:8px 4px">⚠ Richtwert, bei Brand-/Verletzungsrisiko prüfen (Fachbetrieb, Herstellerdatenblatt).</div>`;
 log(r.fehler?'Kabelrechner: Fehler':`Kabelrechner ${U} V ${kbNum(I,1)} A ${$('kbL').value} m → ${r.A} mm², ${r.si} A`)}
function kbPreset(u){$('kbU').value=u;document.querySelectorAll('#s-kabel .kbp').forEach(b=>b.classList.toggle('g',b.dataset.u!=u));$('kbHint').textContent=u==24?'Maggie: 24-V-Bordnetz (Lader bis ca. 29 V). Länge = einfache Strecke Quelle → Verbraucher.':'12-V-Netz (Haus/Auto). Länge = einfache Strecke Quelle → Verbraucher.'}
