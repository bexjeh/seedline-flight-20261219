"use strict";
/* SEEDLINE raw WebGL engine: matrices, seeded RNG, geometry builder, lambert+fog shader. No libraries. */
function mulberry(seed){let a=seed>>>0;return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
const clamp=(v,a,b)=>v<a?a:v>b?b:v, lerp=(a,b,t)=>a+(b-a)*t;
function hex(c){return[((c>>16)&255)/255,((c>>8)&255)/255,(c&255)/255];}
function mixc(a,b,t){return[lerp(a[0],b[0],t),lerp(a[1],b[1],t),lerp(a[2],b[2],t)];}
/* column-major mat4 */
const M={
 id(){return[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1];},
 mul(a,b){const o=new Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++){let s=0;for(let k=0;k<4;k++)s+=a[k*4+r]*b[c*4+k];o[c*4+r]=s;}return o;},
 persp(fov,asp,n,f){const t=1/Math.tan(fov/2),o=new Array(16).fill(0);o[0]=t/asp;o[5]=t;o[10]=(f+n)/(n-f);o[11]=-1;o[14]=2*f*n/(n-f);return o;},
 trans(x,y,z){const o=M.id();o[12]=x;o[13]=y;o[14]=z;return o;},
 scale(x,y,z){const o=M.id();o[0]=x;o[5]=y;o[10]=z;return o;},
 rotX(a){const c=Math.cos(a),s=Math.sin(a),o=M.id();o[5]=c;o[6]=s;o[9]=-s;o[10]=c;return o;},
 rotY(a){const c=Math.cos(a),s=Math.sin(a),o=M.id();o[0]=c;o[2]=-s;o[8]=s;o[10]=c;return o;},
 rotZ(a){const c=Math.cos(a),s=Math.sin(a),o=M.id();o[0]=c;o[1]=s;o[4]=-s;o[5]=c;return o;},
 look(e,c,up){let z=[e[0]-c[0],e[1]-c[1],e[2]-c[2]];z=norm(z);let x=norm(cross(up,z));let y=cross(z,x);
  return[x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-dot(x,e),-dot(y,e),-dot(z,e),1];}
};
function cross(a,b){return[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];}
function dot(a,b){return a[0]*b[0]+a[1]*b[1]+a[2]*b[2];}
function norm(a){const l=Math.hypot(a[0],a[1],a[2])||1;return[a[0]/l,a[1]/l,a[2]/l];}
function xform(m,p){return[m[0]*p[0]+m[4]*p[1]+m[8]*p[2]+m[12],m[1]*p[0]+m[5]*p[1]+m[9]*p[2]+m[13],m[2]*p[0]+m[6]*p[1]+m[10]*p[2]+m[14]];}
function xnorm(m,n){return norm([m[0]*n[0]+m[4]*n[1]+m[8]*n[2],m[1]*n[0]+m[5]*n[1]+m[9]*n[2],m[2]*n[0]+m[6]*n[1]+m[10]*n[2]]);}

/* Geometry builder: interleaved pos(3) normal(3) color(3). Primitives placed by matrix. */
class Geo{
 constructor(){this.d=[];}
 tri(a,b,c,col){const n=norm(cross([b[0]-a[0],b[1]-a[1],b[2]-a[2]],[c[0]-a[0],c[1]-a[1],c[2]-a[2]]));
  for(const p of[a,b,c])this.d.push(p[0],p[1],p[2],n[0],n[1],n[2],col[0],col[1],col[2]);}
 quad(a,b,c,e,col){this.tri(a,b,c,col);this.tri(a,c,e,col);}
 /* unit box centred origin, transformed */
 box(m,col){const v=[[-.5,-.5,-.5],[.5,-.5,-.5],[.5,.5,-.5],[-.5,.5,-.5],[-.5,-.5,.5],[.5,-.5,.5],[.5,.5,.5],[-.5,.5,.5]].map(p=>xform(m,p));
  const f=[[0,1,2,3],[5,4,7,6],[4,0,3,7],[1,5,6,2],[3,2,6,7],[4,5,1,0]];
  const sh=[.72,.95,.82,.88,1,.55];
  f.forEach((q,i)=>this.quad(v[q[0]],v[q[1]],v[q[2]],v[q[3]],mixc(col,[0,0,0],1-sh[i])));}
 boxAt(x,y,z,sx,sy,sz,col,ry,rz,rx){let m=M.trans(x,y,z);if(ry)m=M.mul(m,M.rotY(ry));if(rz)m=M.mul(m,M.rotZ(rz));if(rx)m=M.mul(m,M.rotX(rx));this.box(M.mul(m,M.scale(sx,sy,sz)),col);}
 /* cylinder axis Y, rTop/rBot, height h, centred */
 cyl(m,rT,rB,h,seg,col,cap=true){const top=[],bot=[];
  for(let i=0;i<seg;i++){const a=i/seg*Math.PI*2,ca=Math.cos(a),sa=Math.sin(a);
   top.push(xform(m,[ca*rT,h/2,sa*rT]));bot.push(xform(m,[ca*rB,-h/2,sa*rB]));}
  for(let i=0;i<seg;i++){const j=(i+1)%seg,sh=.82+.18*Math.cos(i/seg*Math.PI*2);
   this.quad(bot[i],bot[j],top[j],top[i],mixc(col,[0,0,0],1-sh));}
  if(cap){const ct=xform(m,[0,h/2,0]),cb=xform(m,[0,-h/2,0]);
   for(let i=0;i<seg;i++){const j=(i+1)%seg;this.tri(ct,top[j],top[i],col);this.tri(cb,bot[i],bot[j],mixc(col,[0,0,0],.3));}}}
 cylAt(x,y,z,rT,rB,h,seg,col,rx,rz){let m=M.trans(x,y,z);if(rx)m=M.mul(m,M.rotX(rx));if(rz)m=M.mul(m,M.rotZ(rz));this.cyl(m,rT,rB,h,seg,col);}
 coneAt(x,y,z,r,h,seg,col){this.cylAt(x,y,z,0.001,r,h,seg,col);}
 sphere(m,col,seg=10,rings=7){const P=[];
  for(let r=0;r<=rings;r++){const ph=r/rings*Math.PI;P.push([]);
   for(let i=0;i<=seg;i++){const th=i/seg*Math.PI*2;
    P[r].push(xform(m,[Math.sin(ph)*Math.cos(th),Math.cos(ph),Math.sin(ph)*Math.sin(th)]));}}
  for(let r=0;r<rings;r++)for(let i=0;i<seg;i++){const sh=.8+.2*Math.cos(i/seg*Math.PI*2);
   this.quad(P[r][i],P[r][i+1],P[r+1][i+1],P[r+1][i],mixc(col,[1,1,1],(sh-.8)*.4));}}
 sphereAt(x,y,z,sx,sy,sz,col){this.sphere(M.mul(M.trans(x,y,z),M.scale(sx,sy,sz)),col);}
 /* tapered wing/prism: quad slab between two rectangles along X */
 slab(x0,x1,y,z0,z1,t,col){const a=[x0,y-t/2,z0],b=[x1,y-t/2,z0],c=[x1,y+t/2,z0],d=[x0,y+t/2,z0],
   e=[x0,y-t/2,z1],f=[x1,y-t/2,z1],g=[x1,y+t/2,z1],h=[x0,y+t/2,z1];
  this.quad(d,c,g,h,col);this.quad(a,e,f,b,mixc(col,[0,0,0],.35));
  this.quad(a,b,c,d,mixc(col,[0,0,0],.15));this.quad(f,e,h,g,mixc(col,[0,0,0],.15));
  this.quad(b,f,g,c,mixc(col,[0,0,0],.25));this.quad(e,a,d,h,mixc(col,[0,0,0],.25));}
 build(gl){const buf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buf);
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(this.d),gl.STATIC_DRAW);
  return{buf,count:this.d.length/9};}
}

const VS=`attribute vec3 p;attribute vec3 n;attribute vec3 c;
uniform mat4 mvp;uniform mat4 model;varying vec3 vc;varying vec3 vn;varying float vd;
void main(){vec4 wp=model*vec4(p,1.0);gl_Position=mvp*vec4(p,1.0);
vn=normalize(mat3(model[0].xyz,model[1].xyz,model[2].xyz)*n);vc=c;vd=- (mvp*vec4(p,1.0)).z;}`;
const FS=`precision mediump float;varying vec3 vc;varying vec3 vn;varying float vd;
uniform vec3 sunDir;uniform vec3 sunCol;uniform vec3 amb;uniform vec3 fogCol;uniform float fogDen;uniform float emit;
void main(){float dif=max(dot(normalize(vn),normalize(sunDir)),0.0);
vec3 col=vc*(amb+sunCol*dif)+vc*emit;
float f=1.0-exp(-fogDen*fogDen*vd*vd);col=mix(col,fogCol,clamp(f,0.0,1.0));
gl_FragColor=vec4(col,1.0);}`;
function shader(gl,type,src){const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);
 if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(s));return s;}
function program(gl,vs,fs){const pr=gl.createProgram();gl.attachShader(pr,shader(gl,gl.VERTEX_SHADER,vs));
 gl.attachShader(pr,shader(gl,gl.FRAGMENT_SHADER,fs));gl.linkProgram(pr);
 if(!gl.getProgramParameter(pr,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(pr));return pr;}

class Renderer{
 constructor(canvas){this.gl=canvas.getContext("webgl",{antialias:true,preserveDrawingBuffer:true});
  const gl=this.gl;this.prog=program(gl,VS,FS);
  this.loc={};for(const n of["mvp","model","sunDir","sunCol","amb","fogCol","fogDen","emit"])this.loc[n]=gl.getUniformLocation(this.prog,n);
  this.ap=gl.getAttribLocation(this.prog,"p");this.an=gl.getAttribLocation(this.prog,"n");this.ac=gl.getAttribLocation(this.prog,"c");
  this.sunDir=[-.5,.8,.35];this.sunCol=[.95,.88,.75];this.amb=[.38,.42,.5];this.fogCol=hex(0xbfd9e8);this.fogDen=.0016;
  gl.enable(gl.DEPTH_TEST);gl.enable(gl.CULL_FACE);gl.cullFace(gl.BACK);}
 resize(){const c=this.gl.canvas,d=Math.min(devicePixelRatio||1,1.5);
  c.width=innerWidth*d;c.height=innerHeight*d;this.gl.viewport(0,0,c.width,c.height);this.asp=c.width/c.height;}
 draw(mesh,model,viewProj,emit=0){const gl=this.gl;gl.useProgram(this.prog);
  gl.uniformMatrix4fv(this.loc.mvp,false,M.mul(viewProj,model));
  gl.uniformMatrix4fv(this.loc.model,false,model);
  gl.uniform3fv(this.loc.sunDir,this.sunDir);gl.uniform3fv(this.loc.sunCol,this.sunCol);
  gl.uniform3fv(this.loc.amb,this.amb);gl.uniform3fv(this.loc.fogCol,this.fogCol);
  gl.uniform1f(this.loc.fogDen,this.fogDen);gl.uniform1f(this.loc.emit,emit);
  gl.bindBuffer(gl.ARRAY_BUFFER,mesh.buf);
  gl.enableVertexAttribArray(this.ap);gl.enableVertexAttribArray(this.an);gl.enableVertexAttribArray(this.ac);
  gl.vertexAttribPointer(this.ap,3,gl.FLOAT,false,36,0);
  gl.vertexAttribPointer(this.an,3,gl.FLOAT,false,36,12);
  gl.vertexAttribPointer(this.ac,3,gl.FLOAT,false,36,24);
  gl.drawArrays(gl.TRIANGLES,0,mesh.count);}
}
