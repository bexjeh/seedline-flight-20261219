"use strict";
/* Sky gradient dome shader, sun disc, puffy cloud clusters, stars. */
const SKY_VS=`attribute vec2 p;varying vec2 v;void main(){v=p;gl_Position=vec4(p,0.999,1.0);}`;
const SKY_FS=`precision mediump float;varying vec2 v;
uniform vec3 top;uniform vec3 mid;uniform vec3 bot;uniform vec2 sunPos;uniform vec3 sunCol;uniform float sunAmt;
void main(){float h=clamp(v.y*.5+.5,0.0,1.0);
vec3 c=h<.52?mix(bot,mid,h/.52):mix(mid,top,(h-.52)/.48);
float d=distance(v,sunPos);
c+=sunCol*sunAmt*(pow(max(0.0,1.0-d),6.0)*.55+pow(max(0.0,1.0-d*3.2),3.0)*.9);
gl_FragColor=vec4(c,1.0);}`;
class Sky{
 constructor(gl){this.gl=gl;this.prog=program(gl,SKY_VS,SKY_FS);
  this.buf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,this.buf);
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);
  this.ap=gl.getAttribLocation(this.prog,"p");
  this.top=hex(0x2e6fc2);this.mid=hex(0x9fd0ee);this.bot=hex(0xe8f2e2);
  this.sunPos=[-.45,.55];this.sunCol=[1,.85,.55];this.sunAmt=1;}
 draw(){const gl=this.gl;gl.useProgram(this.prog);gl.disable(gl.DEPTH_TEST);gl.depthMask(false);
  gl.bindBuffer(gl.ARRAY_BUFFER,this.buf);gl.enableVertexAttribArray(this.ap);
  gl.vertexAttribPointer(this.ap,2,gl.FLOAT,false,0,0);
  const u=n=>gl.getUniformLocation(this.prog,n);
  gl.uniform3fv(u("top"),this.top);gl.uniform3fv(u("mid"),this.mid);gl.uniform3fv(u("bot"),this.bot);
  gl.uniform2fv(u("sunPos"),this.sunPos);gl.uniform3fv(u("sunCol"),this.sunCol);gl.uniform1f(u("sunAmt"),this.sunAmt);
  gl.drawArrays(gl.TRIANGLE_STRIP,0,4);gl.enable(gl.DEPTH_TEST);gl.depthMask(true);}
}
function buildClouds(gl,tint){
 const g=new Geo(),rng=mulberry(9911),base=tint||hex(0xffffff),shade=mixc(base,hex(0x8fa8c0),.45);
 for(let c=0;c<26;c++){
  const cx=(rng()-.5)*860,cz=(rng()-.5)*860,cy=175+rng()*90,s=11+rng()*18;
  const puffs=4+Math.floor(rng()*4);
  for(let i=0;i<puffs;i++){
   const px=cx+(rng()-.5)*s*2.1,pz=cz+(rng()-.5)*s*.9,py=cy+(rng()-.5)*s*.32,pr=s*(.42+rng()*.4);
   g.sphereAt(px,py,pz,pr,pr*.52,pr*.8,rng()<.4?shade:base);}}
 return g.build(gl);
}
function buildStars(gl){
 const rng=mulberry(31337),pts=[];
 for(let i=0;i<420;i++){const a=rng()*Math.PI*2,e=rng()*.95+.06,r=780;
  pts.push(Math.cos(a)*Math.cos(e)*r,Math.sin(e)*r,Math.sin(a)*Math.cos(e)*r);}
 const buf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buf);
 gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(pts),gl.STATIC_DRAW);
 return{buf,count:420};
}
