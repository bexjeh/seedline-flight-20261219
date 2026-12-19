"use strict";
/* Kestrel Valley: heightfield terrain, lake, river, runway, trees, tower, hangars, target ring. */
const WORLD=920, LAKE={x:205,z:185,r:95}, RWY={x:-215,z:0,len:300,w:22};
function terrainH(x,z){
 const d=Math.hypot(x,z);
 let h=0;
 h+=Math.pow(Math.max(0,(Math.abs(x)-190))/260,2)*150;          /* valley walls east/west */
 h+=Math.pow(Math.max(0,(Math.abs(z)-300))/220,2)*95;           /* headwalls north/south */
 h+=22*Math.sin(x*.011+1.7)*Math.cos(z*.009-.6);
 h+=13*Math.sin(x*.027+z*.019)+8*Math.sin(z*.041-x*.013);
 h+=5*Math.sin(x*.09)*Math.sin(z*.077);
 const dl=Math.hypot(x-LAKE.x,z-LAKE.z);
 if(dl<LAKE.r+55)h=lerp(-7,h,clamp((dl-LAKE.r+18)/55,0,1));     /* lake basin */
 const dr=Math.abs(x-RWY.x),dz=Math.abs(z-RWY.z);
 if(dr<85&&dz<210){const t=clamp(Math.max((dr-34)/51,(dz-165)/45),0,1);h=lerp(2,h,t*t);} /* airfield flat */
 if(d>430)h+=(d-430)*.35;
 return h;
}
function plotAt(x,z){for(const p of PLOTS){const d=Math.hypot(x-p.x,z-p.z);if(d<p.r)return{p,t:1-d/p.r};}return null;}
function buildTerrain(gl,greenBoost){
 const N=110,g=new Geo(),rng=mulberry(777);
 const grass=hex(0x3e7a32),grass2=hex(0x5c9c42),dry=hex(0x9a9455),rock=hex(0x6e6f6a),
  snow=hex(0xf2f6fa),burn=hex(0x4a3220),burn2=hex(0x6b4a2a),seed=hex(0x57c93e),sand=hex(0xcbb27a),
  fieldA=hex(0x679e46),fieldB=hex(0xb3a35c);
 const P=[],C=[];
 for(let j=0;j<=N;j++){P.push([]);C.push([]);
  for(let i=0;i<=N;i++){const x=-WORLD/2+i/N*WORLD,z=-WORLD/2+j/N*WORLD,h=terrainH(x,z);
   P[j].push([x,h,z]);
   let c=mixc(grass,grass2,.5+.5*Math.sin(x*.05+z*.03));
   const checker=((Math.floor((x+460)/64)+Math.floor((z+460)/64))%2===0);
   if(Math.abs(x)<270&&Math.abs(z)<300&&h<26)c=mixc(c,checker?fieldA:fieldB,.30);
   if(h>58)c=mixc(c,dry,clamp((h-58)/46,0,1));
   if(h>104)c=mixc(c,rock,clamp((h-104)/48,0,1));
   if(h>168)c=mixc(c,snow,clamp((h-168)/42,0,1));
   const dl=Math.hypot(x-LAKE.x,z-LAKE.z);
   if(dl<LAKE.r+16&&h<3)c=mixc(c,sand,.75);
   /* river ribbon winding south from lake */
   const riverX=LAKE.x-40+55*Math.sin(z*.012);
   if(z>LAKE.z-10&&Math.abs(x-riverX)<7&&h<20)c=hex(0x3d7ea6);
   const pl=plotAt(x,z);
   if(pl){const cov=clamp((pl.p.cover+greenBoost)/100,0,1);
    const bc=mixc(burn,burn2,.5+.5*Math.sin(x*.6)*Math.sin(z*.55));
    const gc=mixc(seed,grass2,.4);
    c=mixc(c,mixc(bc,gc,cov),clamp(pl.t*1.6,0,1)*.92);}
   const jitter=.94+rng()*.12;
   C[j].push([c[0]*jitter,c[1]*jitter,c[2]*jitter]);}}
 for(let j=0;j<N;j++)for(let i=0;i<N;i++){
  const a=P[j][i],b=P[j][i+1],c=P[j+1][i+1],d=P[j+1][i];
  /* two tris with per-vertex-ish colour via flat tri colour average */
  const ca=C[j][i],cb=C[j][i+1],cc=C[j+1][i+1],cd=C[j+1][i];
  g.tri(a,d,b,mixc(mixc(ca,cd,.5),cb,.33));
  g.tri(b,d,c,mixc(mixc(cb,cd,.5),cc,.33));}
 return g.build(gl);
}
function buildWater(gl){
 const g=new Geo(),seg=40,cx=LAKE.x,cz=LAKE.z,y=0.4;
 const deep=hex(0x1d5f8a),lite=hex(0x4fb3d9);
 for(let i=0;i<seg;i++){const a0=i/seg*Math.PI*2,a1=(i+1)/seg*Math.PI*2;
  g.tri([cx,y,cz],[cx+Math.cos(a0)*LAKE.r,y,cz+Math.sin(a0)*LAKE.r],
        [cx+Math.cos(a1)*LAKE.r,y,cz+Math.sin(a1)*LAKE.r],mixc(deep,lite,.5+.5*Math.sin(a0*3)));}
 /* sun glint streak */
 for(let i=0;i<9;i++)g.boxAt(cx-30+i*7,y+.15,cz-18+i*3,16,.12,2.2,hex(0xbfeaff),.5);
 return g.build(gl);
}
function buildAirfield(gl){
 const g=new Geo(),x=RWY.x,y=2.6;
 g.boxAt(x,y-.4,0,RWY.w+16,1,RWY.len+44,hex(0x8a8f7a));                    /* apron gravel */
 g.boxAt(x,y,0,RWY.w,.5,RWY.len,hex(0x33383e));                            /* asphalt */
 for(let z=-RWY.len/2+14;z<RWY.len/2-8;z+=24)g.boxAt(x,y+.32,z,1.1,.14,11,hex(0xf4f7fa)); /* centreline */
 for(const e of[-1,1])for(let i=-3;i<=3;i++)g.boxAt(x+i*2.7,y+.32,e*(RWY.len/2-9),1.5,.14,13,hex(0xf4f7fa)); /* threshold */
 for(let z=-RWY.len/2;z<=RWY.len/2;z+=30)for(const s of[-1,1])
  g.sphereAt(x+s*(RWY.w/2+2.2),y+1,z,0.55,0.55,0.55,hex(0xffd98a));       /* edge lights */
 for(let i=0;i<4;i++)g.boxAt(x-RWY.w/2-6,y+1.1,-RWY.len/2+52+i*5,1.6,1.4,1.6,i<2?hex(0xff4444):hex(0xffffff)); /* PAPI */
 /* hangars */
 for(const[hx,hz,ry]of[[-268,-70,.2],[-272,28,-.1],[-262,105,.35]]){
  const hy=terrainH(hx,hz);
  g.boxAt(hx,hy+6,hz,26,12,20,hex(0xb8c4cc),ry);
  g.boxAt(hx,hy+13.4,hz,28,2.2,22,hex(0x8a3b2e),ry);
  g.boxAt(hx+10,hy+5,hz,7,10,16,hex(0x44525e),ry);}
 /* lookout tower */
 const tx=-252,tz=-128,ty=terrainH(tx,tz);
 g.cylAt(tx,ty+17,tz,1.6,2.6,34,8,hex(0x9a7b55));
 g.boxAt(tx,ty+37,tz,11,6,11,hex(0x2e4a5e));
 g.boxAt(tx,ty+40.6,tz,12.5,1.4,12.5,hex(0xd8e8f2));
 g.coneAt(tx,ty+45,tz,9,7,4,hex(0x8a3b2e));
 g.sphereAt(tx,ty+49.4,tz,.7,.7,.7,hex(0xff5544));
 /* fuel drums + windsock */
 for(let i=0;i<6;i++)g.cylAt(-240+(i%3)*3,4.4,58+Math.floor(i/3)*3,1.1,1.1,2.6,8,i%2?hex(0xd8542e):hex(0x2e6fd8));
 g.cylAt(-196,10,-96,.22,.22,15,6,hex(0xdddddd));
 g.coneAt(-192.5,16.6,-96,1.5,8,8,hex(0xff7a2e));
 /* parked spare aircraft silhouettes */
 for(const[px,pz]of[[-248,-38],[-246,78]]){const py=terrainH(px,pz)+2.4;
  g.cylAt(px,py,pz,.8,1.1,11,8,hex(0xe8e2d2),Math.PI/2);
  g.boxAt(px,py+1,pz,15,.35,2.4,hex(0xd8542e));}
 return g.build(gl);
}
function buildForest(gl){
 const g=new Geo(),rng=mulberry(4242);
 const trunk=hex(0x5d4126),pineA=hex(0x1f5c33),pineB=hex(0x2e7d46),pineC=hex(0x3f9e57),aut=hex(0xc47a2e);
 let placed=0,tries=0;
 while(placed<620&&tries<6000){tries++;
  const x=(rng()-.5)*860,z=(rng()-.5)*860,h=terrainH(x,z);
  if(h>120||h<1)continue;
  if(Math.abs(x-RWY.x)<78&&Math.abs(z)<295)continue;
  if(Math.hypot(x-LAKE.x,z-LAKE.z)<LAKE.r+14)continue;
  const pl=plotAt(x,z);if(pl&&pl.p.cover<60)continue;      /* burnt plots stay bare */
  const s=.8+rng()*1.15,col=rng()<.08?aut:(rng()<.5?pineA:(rng()<.6?pineB:pineC));
  g.cylAt(x,h+1.6*s,z,.32*s,.45*s,3.2*s,5,trunk);
  g.coneAt(x,h+6.2*s,z,2.5*s,8.5*s,7,col);
  g.coneAt(x,h+9.6*s,z,1.7*s,6*s,7,mixc(col,[1,1,1],.12));
  placed++;}
 /* distant snow peaks ring */
 for(let i=0;i<14;i++){const a=i/14*Math.PI*2+.2,x=Math.cos(a)*690,z=Math.sin(a)*690,h=165+((i*53)%70);
  g.coneAt(x,h/2-10,z,235,h,7,hex(0x4c6076));
  g.coneAt(x,h-30,z,58,60,7,hex(0xe8f0f6));}
 return g.build(gl);
}
function buildRing(gl){
 const g=new Geo(),seg=28,R=9.5;
 for(let i=0;i<seg;i++){const a0=i/seg*Math.PI*2,a1=(i+1)/seg*Math.PI*2;
  const p0=[Math.cos(a0)*R,Math.sin(a0)*R,0],p1=[Math.cos(a1)*R,Math.sin(a1)*R,0];
  const q0=[Math.cos(a0)*(R-1.5),Math.sin(a0)*(R-1.5),0],q1=[Math.cos(a1)*(R-1.5),Math.sin(a1)*(R-1.5),0];
  g.quad(p0,p1,q1,q0,i%2?hex(0xffd166):hex(0xff7a2e));}
 return g.build(gl);
}
