"use strict";
/* DOM HUD: cinematic staging keeps the frame clean — staged shots show only a slim
   altitude / speed / heading cluster, the sortie board and logbook collapse into one
   scope strip on the spray and landing frames, and live play keeps the full panels. */
const $=id=>document.getElementById(id);
function inst(label,val,cls){return `<div class="inst ${cls||""}"><b>${val}</b><span>${label}</span></div>`;}
function renderHUD(f,shot){
 const hdg=String(Math.round(f.headingDeg())).padStart(3,"0");
 const staged=!!shot;
 $("title").style.display=shot==="cockpit"?"none":"block";
 $("bottom").style.display=staged?"none":"block";
 $("topbar").style.display=shot==="cockpit"?"none":"flex";
 $("topbar").innerHTML=staged?
  inst("ALT FT",f.altFt().toLocaleString())+
  inst("SPD KT",f.speedKt(),f.stall?"warn":"")+
  inst("HDG",hdg+"°")+
  (shot==="spray"?inst("COVER %",Math.round(f.cover),"good"):"")+
  (shot==="landing"?inst("WIND",f.windDir+"°/"+f.windKt):"")
 :
  inst("ALT FT",f.altFt().toLocaleString())+
  inst("SPD KT",f.speedKt(),f.stall?"warn":f.speedKt()>168?"warn":"")+
  inst("HDG",hdg+"°")+
  inst("AGL FT",f.aglFt())+
  inst("FUEL %",Math.round(f.fuel),f.fuel<22?"warn":"")+
  inst("TANK %",Math.round(f.tank),f.tank<15?"warn":"good")+
  inst("WIND",f.windDir+"°/"+f.windKt)+
  inst("COVER %",Math.round(f.cover),"good")+
  inst("SORTIE",f.sortie+"/12")+
  inst("SCORE",f.score.toLocaleString());
 if(staged){
  const strip=(shot==="spray"||shot==="landing");
  $("board").style.display=strip?"block":"none";
  $("logbook").style.display="none";
  if(strip){
   $("board").className="panel strip";
   $("board").innerHTML=
    `<b>12 sorties · 24 burn plots · 4 airframes · 18 refits · 24 feats · 3 airfields</b>`+
    `<span>Sortie ${f.sortie}/12 · cover ${Math.round(f.cover)}% · tank ${Math.round(f.tank)}% · `+
    `fuel ${Math.round(f.fuel)}% · refits 6/18 · feats 9/24 · score ${f.score.toLocaleString()}</span>`;
  }
  const msg=$("msg");
  if(f.msg&&f.msgT>0){msg.style.display="block";msg.textContent=f.msg;}else msg.style.display="none";
  const cp=$("cockpit");
  if(shot==="cockpit"){
   cp.style.display="block";$("frame").style.display="block";
   const g=(label,val,ang)=>`<div class="gauge"><div class="needle" style="transform:rotate(${ang}deg)"></div><b>${val}</b><span>${label}</span></div>`;
   $("gauges").innerHTML=
    g("AIRSPEED KT",f.speedKt(),-120+f.speedKt()*1.35)+
    g("ALTITUDE FT",f.altFt().toLocaleString(),-120+(f.altFt()%1000)*.24)+
    g("HEADING",hdg+"°",f.headingDeg()-180)+
    g("VERT SPEED",Math.round(f.vs*54),clamp(f.vs*9,-120,120))+
    g("TANK %",Math.round(f.tank),-120+f.tank*2.4)+
    g("FUEL %",Math.round(f.fuel),-120+f.fuel*2.4);
  }else{cp.style.display="none";$("frame").style.display="none";}
  const gr=$("grade");
  if(f.grade&&shot==="landing"){
   gr.style.display="block";const d=f.grade;
   gr.innerHTML=`<h2>LANDING GRADE ${d.letter} · ${d.score}/100</h2>
    <div class="row"><span>Sink / centre / speed</span><span>${d.sink} fpm · ${d.centre} ft · ${d.speed} kt</span></div>
    <div class="row"><span>Bounces / rollout</span><span>${d.bounce} · ${d.rollout} ft</span></div>
    <div class="row"><span>Recorder · PAPI</span><span>REC 00:04:37 · 2 red 2 white</span></div>`;
  }else gr.style.display="none";
  return;
 }
 $("board").className="panel";$("board").style.display="block";
 $("logbook").style.display="block";
 const rows=SORTIES.map(s=>{
  const cls=s.n<f.sortie?"done":s.n===f.sortie?"now":"";
  const mark=s.n<f.sortie?"✓":s.n===f.sortie?"▶":"·";
  return `<div class="row ${cls}"><span>${mark} ${s.n}. ${s.name}</span><span>${s.plot} ${s.ha}ha ${s.par}%</span></div>`;}).join("");
 $("board").innerHTML=`<h2>SORTIE BOARD · 12</h2>${rows}
  <div class="row"><span>Burn plots</span><span>24 · ${PLOTS.filter(p=>p.cover>=95).length} green</span></div>
  <div class="row"><span>Airfields</span><span>3 · Kestrel 1240 ft</span></div>`;
 const dmg=f.damage;
 $("logbook").innerHTML=`<h2>LOGBOOK · ${AIRFRAMES[0].name}</h2>
  <div class="row"><span>Airframe</span><span>1/4 · ${AIRFRAMES[0].hp} hp</span></div>
  <div class="row"><span>Tank</span><span>${Math.round(f.tank*15)} / 1500 L</span></div>
  <div class="bar tank"><i style="width:${f.tank}%"></i></div>
  <div class="row"><span>Fuel</span><span>${Math.round(f.fuel*3.4)} / 340 L</span></div>
  <div class="bar fuel"><i style="width:${f.fuel}%"></i></div>
  <div class="row"><span>Coverage</span><span>${Math.round(f.cover)}% · par 93%</span></div>
  <div class="bar"><i style="width:${f.cover}%"></i></div>
  <div class="row"><span>Damage eng/flap/gear</span><span>${dmg.engine}%/${dmg.flap}%/${dmg.gear}%</span></div>
  <div class="row"><span>Damage tank/wing/radio</span><span>${dmg.tank}%/${dmg.wing}%/${dmg.radio}%</span></div>
  <div class="row"><span>Refits fitted</span><span>6 / 18</span></div>
  <div>${REFITS.slice(0,6).map(r=>`<span class="pill">${r}</span>`).join("")}</div>
  <div class="row"><span>Feats earned</span><span>9 / 24</span></div>
  <div>${FEATS.slice(0,5).map(r=>`<span class="pill">${r}</span>`).join("")}</div>`;
 const msg=$("msg");
 if(f.msg&&f.msgT>0){msg.style.display="block";msg.textContent=f.msg;}else msg.style.display="none";
 /* cockpit gauges */
 const cp=$("cockpit");
 if(shot==="cockpit"||f.camMode===1){
  cp.style.display="block";$("frame").style.display="block";
  const g=(label,val,ang)=>`<div class="gauge"><div class="needle" style="transform:rotate(${ang}deg)"></div><b>${val}</b><span>${label}</span></div>`;
  $("gauges").innerHTML=
   g("AIRSPEED KT",f.speedKt(),-120+f.speedKt()*1.35)+
   g("ALTITUDE FT",f.altFt().toLocaleString(),-120+(f.altFt()%1000)*.24)+
   g("HEADING",hdg+"°",f.headingDeg()-180)+
   g("VERT SPEED",Math.round(f.vs*54),clamp(f.vs*9,-120,120))+
   g("TANK %",Math.round(f.tank),-120+f.tank*2.4)+
   g("FUEL %",Math.round(f.fuel),-120+f.fuel*2.4);
 }else{cp.style.display="none";$("frame").style.display="none";}
 /* landing grade + flight recorder */
 const gr=$("grade");
 if(f.grade&&(shot==="landing"||f.landed||f.crashed)){
  gr.style.display="block";const d=f.grade;
  gr.innerHTML=`<h2>${f.crashed?"CRASH REPORT":"LANDING GRADE "+d.letter+" · "+d.score+"/100"}</h2>
   <div class="row"><span>Sink rate</span><span>${d.sink} ft/min</span></div>
   <div class="row"><span>Centreline</span><span>${d.centre} ft</span></div>
   <div class="row"><span>Touchdown speed</span><span>${d.speed} kt</span></div>
   <div class="row"><span>Bounces</span><span>${d.bounce}</span></div>
   <div class="row"><span>Rollout</span><span>${d.rollout} ft</span></div>
   ${d.part?`<div class="row"><span>Failed part</span><span>${d.part}</span></div>`:""}
   <div class="row"><span>Recorder</span><span>REC ● 00:04:37 · 128 Hz</span></div>
   <div class="row"><span>Wind / PAPI</span><span>${f.windDir}° ${f.windKt} kt · 2 red 2 white</span></div>`;
 }else gr.style.display="none";
}
