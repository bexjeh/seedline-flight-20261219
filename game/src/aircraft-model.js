"use strict";
/* Seedhawk crop-duster built from geometry. Local space: nose -Z, wings along X, up +Y. Span 9. */
function buildAircraft(gl){
 const g=new Geo();
 const cream=hex(0xf3ead2),red=hex(0xc93a26),orange=hex(0xe86a1e),dark=hex(0x2b3138),
  glass=hex(0x16384e),glassHi=hex(0x7fc4e8),yellow=hex(0xf2b71e),metal=hex(0x9aa6b0),tire=hex(0x1c1f22);
 /* fuselage: tapered cylinders nose->tail */
 g.cyl(M.mul(M.trans(0,0,-1.55),M.rotX(Math.PI/2)),.62,.78,2.5,12,cream);
 g.cyl(M.mul(M.trans(0,.06,.75),M.rotX(Math.PI/2)),.78,.42,2.3,12,cream);
 g.cyl(M.mul(M.trans(0,.18,2.55),M.rotX(Math.PI/2)),.42,.13,1.6,10,red);
 g.cyl(M.mul(M.trans(0,0,-2.95),M.rotX(Math.PI/2)),.66,.6,.5,12,red);       /* cowling */
 g.boxAt(0,-.52,-2.9,.7,.34,.7,dark);                                        /* intake */
 for(const s of[-1,1])g.cylAt(s*.62,-.34,-2.35,.11,.11,1.1,6,metal,Math.PI/2); /* exhausts */
 /* cheatline stripe along fuselage */
 for(const s of[-1,1])g.boxAt(s*.74,.02,-.2,.06,.3,3.6,orange);
 /* canopy: glass bubble + frame */
 g.sphereAt(0,.72,-.55,.56,.62,1.05,glass);
 g.sphereAt(-.18,1.02,-.95,.3,.28,.5,glassHi);
 g.boxAt(0,1.28,-.55,.1,.1,1.7,red);
 for(const s of[-1,1])g.boxAt(s*.52,.78,-.55,.08,.7,1.6,red,0,s*.22);
 /* main wing: two dihedral halves, tapered slabs + tips + aileron stripes */
 for(const s of[-1,1]){
  const wing=new Geo();
  wing.slab(0,s*4.5,0,-.78,.62,.17,cream);
  wing.slab(s*3.4,s*4.5,.02,-.7,.55,.19,red);
  wing.slab(0,s*4.5,-.02,.62,.86,.13,orange);
  const m=M.mul(M.trans(0,.52,-.35),M.rotZ(s*-.07));
  for(let i=0;i<wing.d.length;i+=9){
   const p=xform(m,[wing.d[i],wing.d[i+1],wing.d[i+2]]);
   const n=xnorm(m,[wing.d[i+3],wing.d[i+4],wing.d[i+5]]);
   g.d.push(p[0],p[1],p[2],n[0],n[1],n[2],wing.d[i+6],wing.d[i+7],wing.d[i+8]);}
  /* struts */
  g.cylAt(s*1.55,-.28,-.35,.06,.06,2.5,5,metal,0,s*1.12);
  g.cylAt(s*1.55,-.28,.25,.06,.06,2.5,5,metal,0,s*1.12);
  g.sphereAt(s*4.52,.72,-.1,.16,.16,.16,s<0?hex(0xff3333):hex(0x33ff66)); /* nav lights */
 }
 /* tail: fin, rudder, tailplane */
 g.slab(-1.75,1.75,.42,2.75,3.45,.13,cream);
 g.slab(-1.75,-1.15,.44,2.75,3.45,.15,red);g.slab(1.15,1.75,.44,2.75,3.45,.15,red);
 g.boxAt(0,1.05,3.05,.13,1.5,1.05,red,0,0,-.18);
 g.boxAt(0,1.62,3.28,.15,.55,.6,orange,0,0,-.18);
 g.sphereAt(0,.5,3.55,.13,.13,.13,hex(0xffffff));
 /* seed hopper tank under belly + spray boom + nozzles */
 g.cyl(M.mul(M.trans(0,-.82,.15),M.rotX(Math.PI/2)),.5,.42,2.2,10,yellow);
 g.boxAt(0,-.35,.15,.9,.5,1.4,yellow);
 g.cylAt(0,-.42,1.05,.07,.07,8.4,6,metal,0,Math.PI/2);
 for(let i=-7;i<=7;i++)g.coneAt(i*.55,-.62,1.05,.09,.34,5,dark);
 /* landing gear: legs, wheel pants, wheels */
 for(const s of[-1,1]){
  g.cylAt(s*.85,-1.05,-1.15,.09,.09,1.5,6,metal,0,s*.38);
  g.sphereAt(s*1.12,-1.78,-1.15,.34,.52,.95,red);
  g.cylAt(s*1.12,-1.92,-1.15,.42,.42,.3,12,tire,0,Math.PI/2);
  g.cylAt(s*1.12,-1.92,-1.15,.18,.18,.34,8,metal,0,Math.PI/2);}
 g.cylAt(0,-.35,3.15,.06,.06,.8,5,metal,.5);
 g.cylAt(0,-.72,3.35,.2,.2,.16,8,tire,0,Math.PI/2);
 /* antenna + beacon */
 g.cylAt(0,1.55,.9,.03,.03,.7,4,dark);
 g.sphereAt(0,1.42,-.1,.11,.11,.11,hex(0xff4444));
 return g.build(gl);
}
function buildProp(gl){
 const g=new Geo(),dark=hex(0x23272c),tip=hex(0xf2b71e),red=hex(0xc93a26);
 for(const s of[-1,1]){
  g.boxAt(0,s*.95,0,.24,1.75,.08,dark,0,s*.16);          /* blade */
  g.boxAt(0,s*1.68,0,.26,.3,.09,tip,0,s*.16);}         /* yellow tip */
 /* spinner cone pointing -Z (nose direction) */
 g.cyl(M.mul(M.trans(0,0,-.3),M.rotX(-Math.PI/2)),.02,.3,.72,10,red);
 g.cyl(M.mul(M.trans(0,0,.08),M.rotX(Math.PI/2)),.3,.3,.22,10,dark); /* hub */
 return g.build(gl);
}
