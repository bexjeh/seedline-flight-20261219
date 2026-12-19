"use strict";
/* Soft round point particles: green seed spray plume, grey smoke front, rain streaks. */
const PT_VS=`attribute vec3 p;attribute float sz;attribute vec4 col;
uniform mat4 mvp;varying vec4 vc;
void main(){vec4 mv=mvp*vec4(p,1.0);gl_Position=mv;
gl_PointSize=clamp(sz*118.0/max(1.0,-mv.z),1.0,30.0);vc=col;}`;
const PT_FS=`precision mediump float;varying vec4 vc;
void main(){vec2 d=gl_PointCoord-.5;float a=smoothstep(.5,.02,length(d))*vc.a*.82;
if(a<.01)discard;gl_FragColor=vec4(vc.rgb,a);}`;
class Particles{
 constructor(gl,max=6000){this.gl=gl;this.max=max;this.n=0;
  this.data=new Float32Array(max*8);this.vel=new Float32Array(max*3);this.life=new Float32Array(max);
  this.prog=program(gl,PT_VS,PT_FS);
  this.buf=gl.createBuffer();
  this.ap=gl.getAttribLocation(this.prog,"p");this.as=gl.getAttribLocation(this.prog,"sz");
  this.ac=gl.getAttribLocation(this.prog,"col");this.um=gl.getUniformLocation(this.prog,"mvp");}
 spawn(x,y,z,vx,vy,vz,size,col,alpha,life){
  if(this.n>=this.max)return;const i=this.n++,o=i*8;
  this.data[o]=x;this.data[o+1]=y;this.data[o+2]=z;this.data[o+3]=size;
  this.data[o+4]=col[0];this.data[o+5]=col[1];this.data[o+6]=col[2];this.data[o+7]=alpha;
  this.vel[i*3]=vx;this.vel[i*3+1]=vy;this.vel[i*3+2]=vz;this.life[i]=life;}
 update(dt,grav,windX,windZ,grow){
  for(let i=this.n-1;i>=0;i--){this.life[i]-=dt;const o=i*8;
   if(this.life[i]<=0){const l=--this.n;
    this.data.copyWithin(o,l*8,l*8+8);this.vel.copyWithin(i*3,l*3,l*3+3);this.life[i]=this.life[l];continue;}
   this.vel[i*3+1]-=grav*dt;this.vel[i*3]+=windX*dt;this.vel[i*3+2]+=windZ*dt;
   this.data[o]+=this.vel[i*3]*dt;this.data[o+1]+=this.vel[i*3+1]*dt;this.data[o+2]+=this.vel[i*3+2]*dt;
   this.data[o+3]+=grow*dt;
   const ground=terrainH(this.data[o],this.data[o+2])+0.6;
   if(this.data[o+1]<ground)this.data[o+1]=ground;}
 }
 draw(vp){if(!this.n)return;const gl=this.gl;
  gl.useProgram(this.prog);gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
  gl.depthMask(false);
  gl.bindBuffer(gl.ARRAY_BUFFER,this.buf);
  gl.bufferData(gl.ARRAY_BUFFER,this.data.subarray(0,this.n*8),gl.DYNAMIC_DRAW);
  gl.uniformMatrix4fv(this.um,false,vp);
  gl.enableVertexAttribArray(this.ap);gl.enableVertexAttribArray(this.as);gl.enableVertexAttribArray(this.ac);
  gl.vertexAttribPointer(this.ap,3,gl.FLOAT,false,32,0);
  gl.vertexAttribPointer(this.as,1,gl.FLOAT,false,32,12);
  gl.vertexAttribPointer(this.ac,4,gl.FLOAT,false,32,16);
  gl.drawArrays(gl.POINTS,0,this.n);
  gl.depthMask(true);gl.disable(gl.BLEND);}
}
/* Pre-fill a deterministic spray trail behind a plane pose (for staging + live start).
   r2 polish: the plume reads as a settling curtain, not a neon blob — small soft
   grains near the boom, muted moss tones, low alpha, and a wider, lower fan that
   drifts downwind and lands on the plot instead of hovering as one bright tube. */
function seedSprayTrail(ps,pose,count,wind){
 const rng=mulberry(5150),fwd=[-Math.sin(pose.yaw),0,-Math.cos(pose.yaw)];
 const right=[Math.cos(pose.yaw),0,-Math.sin(pose.yaw)];
 const moss=[hex(0x6fae4a),hex(0x9cc45e),hex(0x4f9440),hex(0xbcd67e),hex(0xe2e0ae)];
 for(let i=0;i<count;i++){const t=Math.pow(rng(),0.82),back=2.0+t*62;
  const fan=(rng()-.5)*(3.4+t*17),drift=t*t*7.5;
  const x=pose.x-fwd[0]*back+right[0]*fan+wind.x*drift*.22+(rng()-.5)*1.6;
  const z=pose.z-fwd[2]*back+right[2]*fan+wind.z*drift*.22+(rng()-.5)*1.6;
  let y=pose.y-1.1-Math.pow(t,1.35)*pose.drop+(rng()-.5)*(1.2+t*3.2);
  y=Math.max(y,terrainH(x,z)+0.8+rng()*2.0);
  const grain=0.55+t*1.3+rng()*0.4;
  const alpha=(0.44-0.22*t)*(0.6+0.4*rng());
  ps.spawn(x,y,z,wind.x*.35,-2.4-t*2.2,wind.z*.35,grain,moss[i%5],alpha,4+t*3);}}
function seedSmokeWall(ps,cx,cz,count,dark){
 const rng=mulberry(60606);
 for(let i=0;i<count;i++){const t=rng(),along=(t-.5)*300;
  const x=cx+along*.82+(rng()-.5)*26,z=cz+along*.57+(rng()-.5)*26;
  const y=terrainH(x,z)+4+rng()*rng()*78;
  const g=dark?.16+rng()*.2:.42+rng()*.3;
  ps.spawn(x,y,z,.8,1.1,.4,11+rng()*18,[g,g*.97,g*1.02],.26,9+rng()*6);}}
function seedRain(ps,cx,cy,cz,count){
 const rng=mulberry(70707);
 for(let i=0;i<count;i++)
  ps.spawn(cx+(rng()-.5)*190,cy+(rng()-.5)*80,cz+(rng()-.5)*190,-7,-34,3,.1,hex(0xbdd8ee),.3,2.2);}
