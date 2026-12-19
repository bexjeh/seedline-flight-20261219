"use strict";
/* Flight state + arcade-realistic model: throttle lag, stall, overspeed shake, fuel/tank weight,
   wind drift, lake scoop, per-part damage, graded landing, crash report. */
class Flight{
 constructor(){this.reset();}
 reset(){
  this.x=RWY.x;this.y=terrainH(RWY.x,-118)+2.35;this.z=-118;
  this.yaw=Math.PI;            /* nose -Z rotated PI => heading north (-Z world? see fwd) */
  this.pitch=0;this.roll=0;this.speed=0;this.throttle=0;this.vs=0;
  this.fuel=86;this.tank=72;this.cover=64;this.score=18450;this.sortie=5;
  this.windKt=11;this.windDir=240;this.spraying=false;this.scooping=false;
  this.damage={engine:4,flap:0,gear:2,tank:0,wing:6,radio:0};
  this.airborne=false;this.crashed=false;this.landed=false;this.grade=null;
  this.camMode=0;this.paused=false;this.muted=false;this.time=0;this.propAngle=0;
  this.msg="";this.msgT=0;this.shake=0;this.stall=false;
  this.keys={};this.smoothPitch=0;this.smoothRoll=0;
 }
 fwd(){return[-Math.sin(this.yaw)*Math.cos(this.pitch),Math.sin(this.pitch),-Math.cos(this.yaw)*Math.cos(this.pitch)];}
 headingDeg(){return ((Math.atan2(-Math.sin(this.yaw),Math.cos(this.yaw))*180/Math.PI)+360)%360;}
 altFt(){return Math.round((this.y-terrainH(this.x,this.z))*9+1240);}
 aglFt(){return Math.max(0,Math.round((this.y-terrainH(this.x,this.z))*9));}
 speedKt(){return Math.round(this.speed*2.05);}
 update(dt){
  if(this.paused||this.crashed)return;
  this.time+=dt;const k=this.keys;
  /* throttle with lag */
  const tTarget=clamp(this.throttle+((k.KeyW?1:0)-(k.KeyS?1:0))*dt*.55,0,1);
  this.throttle+=(tTarget-this.throttle)*Math.min(1,dt*2.2);
  /* smoothed pitch/roll inputs (buffering) */
  const pIn=((k.ArrowUp?1:0)-(k.ArrowDown?1:0))+((k.MouseY||0));
  const rIn=((k.KeyD||k.ArrowRight)?1:0)-((k.KeyA||k.ArrowLeft)?1:0);
  this.smoothPitch+=(clamp(pIn,-1,1)-this.smoothPitch)*Math.min(1,dt*5);
  this.smoothRoll+=(clamp(rIn,-1,1)-this.smoothRoll)*Math.min(1,dt*4.2);
  const weight=1+this.tank/260+this.fuel/420;              /* heavy tank = sluggish */
  const authority=clamp(this.speed/38,0,1.15)/weight;
  this.roll=lerp(this.roll,this.smoothRoll*.92,Math.min(1,dt*3.4));
  this.pitch=clamp(this.pitch+this.smoothPitch*dt*.62*authority,-.62,.58);
  if(!k.ArrowUp&&!k.ArrowDown)this.pitch=lerp(this.pitch,0,Math.min(1,dt*.55));
  this.yaw-=Math.sin(this.roll)*dt*.72*authority;          /* banked turn */
  /* speed: thrust - drag - gravity component */
  const thrust=this.throttle*30*(1-this.damage.engine/220);
  const drag=this.speed*this.speed*.0038+this.spraying*1.1;
  this.speed=clamp(this.speed+(thrust-drag-Math.sin(this.pitch)*15)*dt,0,96);
  this.stall=this.airborne&&this.speed<27;
  if(this.stall){this.pitch=lerp(this.pitch,-.42,Math.min(1,dt*2.4));this.shake=Math.max(this.shake,.5);}
  this.shake=this.speed>82?.65:Math.max(0,this.shake-dt*1.6);   /* overspeed shake */
  const f=this.fwd();
  const sink=this.stall?9:(this.speed<34?(34-this.speed)*.22:0);
  this.vs=f[1]*this.speed-sink;
  const windX=Math.sin(this.windDir*Math.PI/180)*this.windKt*.14;
  const windZ=Math.cos(this.windDir*Math.PI/180)*this.windKt*.14;
  this.x+= (f[0]*this.speed+windX)*dt;
  this.z+= (f[2]*this.speed+windZ)*dt;
  this.y+= this.vs*dt;
  this.x=clamp(this.x,-430,430);this.z=clamp(this.z,-430,430);
  this.propAngle+=dt*(4+this.throttle*46);
  this.fuel=Math.max(0,this.fuel-dt*(.10+this.throttle*.30));
  if(this.fuel<=0)this.throttle=0;
  /* spraying over a burn plot raises coverage */
  this.spraying=!!k.Space&&this.tank>0&&this.airborne;
  if(this.spraying){this.tank=Math.max(0,this.tank-dt*4.6);
   const pl=plotAt(this.x,this.z);
   if(pl&&this.aglFt()<420){pl.p.cover=clamp(pl.p.cover+dt*3.4,0,100);
    this.cover=Math.round(PLOTS.reduce((s,p)=>s+p.cover,0)/PLOTS.length*2.2);
    this.score+=Math.round(dt*38);}}
  /* lake scoop refill */
  const overLake=Math.hypot(this.x-LAKE.x,this.z-LAKE.z)<LAKE.r-8;
  this.scooping=!!k.KeyL&&overLake&&this.aglFt()<130&&this.speed>30;
  if(this.scooping){this.tank=clamp(this.tank+dt*17,0,100);this.score+=Math.round(dt*12);}
  /* ground contact: takeoff, landing grade, or crash */
  const ground=terrainH(this.x,this.z)+2.35;
  if(this.y<=ground){
   const onRwy=Math.abs(this.x-RWY.x)<RWY.w/2+3&&Math.abs(this.z)<RWY.len/2;
   if(!this.airborne){this.y=ground;this.pitch=Math.max(this.pitch,0);
    if(this.speed>36&&this.pitch>.05){this.airborne=true;this.say("Airborne — climb to 500 ft, then spray plot B-01");}
    else if(this.speed>44){this.airborne=true;}}
   else if(onRwy&&this.speedKt()<132&&this.vs>-13){
    this.y=ground;this.airborne=false;this.landed=true;this.grade=this.gradeLanding();this.say("Touchdown — "+this.grade.letter+" grade");}
   else if(this.speedKt()<64&&this.vs>-9&&terrainH(this.x,this.z)<30){
    this.y=ground;this.airborne=false;this.landed=true;this.grade=this.gradeLanding();this.say("Rough-field landing — "+this.grade.letter);}
   else{this.crashed=true;this.grade=this.crashReport();this.say("CRASH — press R to restart");}
  } else if(this.y>ground+1.2)this.airborne=true;
  if(this.msgT>0)this.msgT-=dt;
 }
 gradeLanding(){
  const sink=Math.abs(Math.min(0,this.vs))*9*6;
  const centre=Math.abs(this.x-RWY.x)*3.3;
  const spd=this.speedKt();
  const score=clamp(Math.round(100-Math.max(0,sink-160)/14-centre*.55-Math.max(0,spd-86)*.8),4,100);
  return{letter:score>=90?"A":score>=78?"B":score>=62?"C":"D",score,
   sink:Math.round(sink),centre:Math.round(centre),speed:spd,
   bounce:sink>420?2:sink>280?1:0,rollout:Math.round(spd*7.4)};}
 crashReport(){
  const part=this.vs<-16?"gear + wing spar":this.speedKt()>140?"engine mount":"flap + tank";
  this.damage.wing=clamp(this.damage.wing+38,0,100);this.damage.gear=clamp(this.damage.gear+52,0,100);
  return{letter:"X",score:0,sink:Math.round(Math.abs(this.vs)*54),centre:Math.round(Math.abs(this.x-RWY.x)*3.3),
   speed:this.speedKt(),bounce:0,rollout:0,part};}
 say(m){this.msg=m;this.msgT=4.5;}
}
