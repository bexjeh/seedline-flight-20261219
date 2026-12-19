"use strict";
/* SEEDLINE main: scene assembly, staging shots, input, cameras, procedural audio, render loop. */
const canvas=document.getElementById("gl");
const renderer=new Renderer(canvas), gl=renderer.gl;
const sky=new Sky(gl);
const params=new URLSearchParams(location.search);
const SHOT=params.get("shot")||"";
const flight=new Flight();
const spray=new Particles(gl,7000), smoke=new Particles(gl,3000), rain=new Particles(gl,2500);

const SHOTS={
 cover:{pos:[2,64,-72],yaw:-2.36,pitch:.03,roll:.34,speed:58,throttle:.82,cover:64,
  camBack:13.5,camSide:-7,camUp:2.6,lookAhead:11,lookDown:1.4,
  skyTop:0x2b4f8f,skyMid:0xf2a65e,skyBot:0xffe3ae,sunDir:[-.78,.34,.22],sunCol:[1.05,.72,.42],
  amb:[.32,.31,.38],fog:0xdcae8e,fogDen:.001,sunPos:[-.62,.18],cloud:0xffd9b0,sprayN:420,drop:34,msg:"Sortie 5 · Golden Hour — plot B-01 at 64%"},
 cockpit:{pos:[36,57,158],yaw:0.16,pitch:-.02,roll:-.10,speed:54,throttle:.74,cover:71,
  skyTop:0x1f66c4,skyMid:0x8fc9f2,skyBot:0xdff0e4,sunDir:[-.45,.85,.3],sunCol:[1,.96,.86],
  amb:[.42,.46,.52],fog:0xc4dcee,fogDen:.00115,sunPos:[-.5,.62],cloud:0xffffff,sprayN:0,drop:30,
  msg:"Ring ahead — line up the swath, SPACE to spray"},
 spray:{pos:[52,45,-64],yaw:-2.43,pitch:-.05,roll:.3,speed:49,throttle:.66,cover:78,
  camBack:2,camSide:-22,camUp:2.8,lookAhead:-4,lookDown:4.0,
  skyTop:0x3a3568,skyMid:0xc65e7a,skyBot:0xffb36b,sunDir:[-.82,.22,-.3],sunCol:[1.02,.58,.4],
  amb:[.32,.28,.38],fog:0xd99a86,fogDen:.0015,sunPos:[-.7,.05],cloud:0xe8b7c4,sprayN:950,drop:27,
  msg:"Spray run — B-01 turning green · wind drift 11 kt"},
 landing:{pos:[-211,25,-196],yaw:Math.PI,pitch:-.07,roll:.05,speed:42,throttle:.38,cover:86,
  camBack:18,camSide:-5.5,camUp:5.5,lookAhead:46,lookDown:8,
  skyTop:0x060d1e,skyMid:0x14263e,skyBot:0x2c3e50,sunDir:[.3,.7,-.4],sunCol:[.26,.34,.5],
  amb:[.13,.17,.26],fog:0x16222f,fogDen:.0024,sunPos:[.55,.6],cloud:0x39485c,sprayN:0,drop:20,
  msg:"Final approach — storm cell west · PAPI 2 red 2 white"}
};
const cfg=SHOTS[SHOT]||null;
let terrain,water,airfield,forest,ring,plane,prop,clouds,stars,sunBall;
function buildScene(){
 terrain=buildTerrain(gl,SHOT==="spray"?6:SHOT==="landing"?18:0);
 water=buildWater(gl);airfield=buildAirfield(gl);forest=buildForest(gl);
 ring=buildRing(gl);plane=buildAircraft(gl);prop=buildProp(gl);
 clouds=buildClouds(gl,cfg?hex(cfg.cloud):hex(0xffffff));
 stars=buildStars(gl);
 const sg=new Geo();sg.sphereAt(0,0,0,26,26,26,hex(0xffe9b0));sunBall=sg.build(gl);
}
function applyShot(){
 if(!cfg)return;
 flight.x=cfg.pos[0];flight.y=cfg.pos[1];flight.z=cfg.pos[2];
 flight.yaw=cfg.yaw;flight.pitch=cfg.pitch;flight.roll=cfg.roll;
 flight.speed=cfg.speed;flight.throttle=cfg.throttle;flight.cover=cfg.cover;
 flight.airborne=true;flight.propAngle=SHOT==="cockpit"?1.5:.7;flight.vs=SHOT==="landing"?-5.8:.35;
 flight.fuel=SHOT==="landing"?31:78;flight.tank=SHOT==="spray"?58:72;
 flight.windKt=SHOT==="landing"?19:11;flight.say(cfg.msg);flight.msgT=99;
 sky.top=hex(cfg.skyTop);sky.mid=hex(cfg.skyMid);sky.bot=hex(cfg.skyBot);
 sky.sunPos=cfg.sunPos;sky.sunAmt=SHOT==="landing"?.35:1;
 renderer.sunDir=cfg.sunDir;renderer.sunCol=cfg.sunCol;renderer.amb=cfg.amb;
 renderer.fogCol=hex(cfg.fog);renderer.fogDen=cfg.fogDen;
 if(cfg.sprayN)seedSprayTrail(spray,{x:flight.x,y:flight.y,z:flight.z,yaw:flight.yaw,drop:cfg.drop},
   cfg.sprayN,{x:2.2,z:1.4});
 seedSmokeWall(smoke,SHOT==="landing"?-395:330,SHOT==="landing"?-40:-200,SHOT==="spray"?170:280,SHOT==="landing");
 if(SHOT==="landing"){seedRain(rain,flight.x,flight.y+8,flight.z+40,900);
  flight.grade={letter:"B",score:84,sink:312,centre:18,speed:86,bounce:0,rollout:636};}
}
if(!cfg){ /* normal play: late afternoon */
 sky.top=hex(0x2b6fc4);sky.mid=hex(0x9fd0ee);sky.bot=hex(0xe6f0dc);sky.sunPos=[-.55,.5];
 renderer.sunDir=[-.55,.75,.3];renderer.sunCol=[1,.92,.78];renderer.amb=[.4,.44,.5];
 renderer.fogCol=hex(0xc8dde8);renderer.fogDen=.0013;
 seedSmokeWall(smoke,255,-150,280,false);
 flight.say("W/S throttle · take off, spray plot B-01 (green ring)");flight.msgT=9;
}
buildScene();applyShot();

/* ---- input ---- */
addEventListener("keydown",e=>{
 flight.keys[e.code]=true;startAudio();
 if(e.code==="Space")e.preventDefault();
 if(e.code==="KeyC"&&!cfg)flight.camMode=(flight.camMode+1)%3;
 if(e.code==="KeyP")flight.paused=!flight.paused;
 if(e.code==="KeyM")flight.muted=!flight.muted;
 if(e.code==="KeyR"&&!cfg){const keep=flight.score;flight.reset();flight.score=keep;
  PLOTS.forEach((p,i)=>p.cover=i<4?88+i*3:(i<8?42+i*4:0));PLOTS[0].cover=64;PLOTS[1].cover=100;
  terrain=buildTerrain(gl,0);flight.say("Restarted at Kestrel Strip");}
});
addEventListener("keyup",e=>flight.keys[e.code]=false);
addEventListener("mousemove",e=>{flight.keys.MouseY=clamp((innerHeight/2-e.clientY)/220,-1,1)*.7;});
addEventListener("resize",()=>renderer.resize());
renderer.resize();

/* ---- procedural engine audio ---- */
let audio=null,osc=null,gain=null;
function startAudio(){if(audio||cfg)return;
 try{audio=new (window.AudioContext||window.webkitAudioContext)();
  osc=audio.createOscillator();osc.type="sawtooth";
  const filt=audio.createBiquadFilter();filt.type="lowpass";filt.frequency.value=420;
  gain=audio.createGain();gain.gain.value=0;
  osc.connect(filt);filt.connect(gain);gain.connect(audio.destination);osc.start();}catch(err){audio=null;}}

/* ---- cameras ---- */
let camEye=null;
function camera(){
 const f=flight,fwd=f.fwd();
 const right=[Math.cos(f.yaw),0,-Math.sin(f.yaw)];
 const shake=cfg?0:f.shake*.22;
 const sx=Math.sin(f.time*47)*shake,sy=Math.cos(f.time*53)*shake;
 let eye,look;
 if(SHOT==="cockpit"||(!cfg&&f.camMode===1)){
  eye=[f.x+fwd[0]*1.25, f.y+1.58, f.z+fwd[2]*1.25];
  look=[f.x+fwd[0]*120, f.y+1.58+fwd[1]*120-7, f.z+fwd[2]*120];
 }else if(!cfg&&f.camMode===2){ /* low spray camera */
  eye=[f.x-fwd[0]*13+right[0]*6,Math.max(terrainH(f.x,f.z)+3,f.y-4),f.z-fwd[2]*13+right[2]*6];
  look=[f.x+fwd[0]*40,f.y-6,f.z+fwd[2]*40];
 }else{
  const back=cfg?cfg.camBack:17,side=cfg?cfg.camSide:0,up=cfg?cfg.camUp:4.8;
  const want=[f.x-fwd[0]*back+right[0]*side, f.y+up, f.z-fwd[2]*back+right[2]*side];
  if(cfg||!camEye)camEye=want;
  else for(let i=0;i<3;i++)camEye[i]+=(want[i]-camEye[i])*.09;   /* smooth follow */
  eye=[camEye[0]+sx,camEye[1]+sy,camEye[2]];
  const la=cfg?cfg.lookAhead:24,ld=cfg?cfg.lookDown:2;
  look=[f.x+fwd[0]*la,f.y+fwd[1]*la-ld,f.z+fwd[2]*la];
 }
 const view=M.look(eye,look,[0,1,0]);
 return M.mul(M.persp(1.02,renderer.asp,.1,2400),view);
}
function planeMatrix(){
 let m=M.trans(flight.x,flight.y,flight.z);
 m=M.mul(m,M.rotY(flight.yaw));m=M.mul(m,M.rotX(flight.pitch));m=M.mul(m,M.rotZ(-flight.roll));
 return m;
}
let last=performance.now(),hudTick=0;
function frame(now){
 requestAnimationFrame(frame);
 const dt=cfg?0:Math.min(.05,(now-last)/1000);last=now;
 if(!cfg){
  flight.update(dt);
  spray.update(dt,5.5,1.6,1.0,2.6);smoke.update(dt,-.4,.7,.3,1.1);
  if(flight.spraying){const f=flight,fwd=f.fwd(),right=[Math.cos(f.yaw),0,-Math.sin(f.yaw)];
   for(let i=0;i<26;i++){const s=(i/25-.5)*8.2;
    spray.spawn(f.x+right[0]*s-fwd[0]*1.1,f.y-.7,f.z+right[2]*s-fwd[2]*1.1,
     -fwd[0]*7+1.2,-3.2,-fwd[2]*7+.8,2.4,hex(0x63e044),.55,3.2);}}
  if(audio&&osc){osc.frequency.value=52+flight.throttle*88;
   gain.gain.value=flight.muted?0:.015+flight.throttle*.05;}
 }
 const vp=camera();
 gl.clearColor(renderer.fogCol[0],renderer.fogCol[1],renderer.fogCol[2],1);
 gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
 sky.draw();
 if(SHOT==="landing"){ /* stars */
  gl.useProgram(renderer.prog);gl.bindBuffer(gl.ARRAY_BUFFER,stars.buf);
  gl.enableVertexAttribArray(renderer.ap);gl.vertexAttribPointer(renderer.ap,3,gl.FLOAT,false,0,0);
  gl.disableVertexAttribArray(renderer.an);gl.disableVertexAttribArray(renderer.ac);
  gl.vertexAttrib3f(renderer.an,0,1,0);gl.vertexAttrib3f(renderer.ac,1,1,1);
  gl.uniformMatrix4fv(renderer.loc.mvp,false,vp);gl.uniformMatrix4fv(renderer.loc.model,false,M.id());
  gl.uniform3fv(renderer.loc.sunDir,[0,1,0]);gl.uniform3fv(renderer.loc.sunCol,[0,0,0]);
  gl.uniform3fv(renderer.loc.amb,[1,1,1]);gl.uniform3fv(renderer.loc.fogCol,[0,0,0]);
  gl.uniform1f(renderer.loc.fogDen,0);gl.uniform1f(renderer.loc.emit,0);
  gl.drawArrays(gl.POINTS,0,stars.count);}
 const sunDirN=norm(renderer.sunDir);
 if(SHOT!=="landing")renderer.draw(sunBall,
   M.trans(flight.x+sunDirN[0]*900,Math.max(60,flight.y+sunDirN[1]*900),flight.z+sunDirN[2]*900),vp,1.6);
 renderer.draw(terrain,M.id(),vp);
 renderer.draw(water,M.id(),vp,SHOT==="cover"?.22:.08);
 renderer.draw(airfield,M.id(),vp,SHOT==="landing"?.5:.04);
 renderer.draw(forest,M.id(),vp);
 renderer.draw(clouds,M.id(),vp,SHOT==="landing"?.02:.14);
 /* target ring over active plot (or ahead in cockpit) */
 const f=flight,fwd=f.fwd();
 const ringPos=(SHOT!=="landing")?[f.x+fwd[0]*118,f.y+2,f.z+fwd[2]*118]
   :[PLOTS[0].x,terrainH(PLOTS[0].x,PLOTS[0].z)+30,PLOTS[0].z];
 if(SHOT!=="landing")renderer.draw(ring,
   M.mul(M.trans(ringPos[0],ringPos[1],ringPos[2]),M.rotY(f.yaw)),vp,.55);
 const pm=planeMatrix();
 renderer.draw(plane,pm,vp,.03);
 const propM=M.mul(pm,M.mul(M.trans(0,0,-3.35),M.rotZ(flight.propAngle)));
 renderer.draw(prop,propM,vp,.03);
 smoke.draw(vp);spray.draw(vp);if(SHOT==="landing")rain.draw(vp);
 if(cfg||(hudTick++%6===0))renderHUD(flight,SHOT);
}
requestAnimationFrame(frame);
