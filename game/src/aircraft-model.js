"use strict";
/* Seedhawk crop-duster, built from geometry. Local space: nose -Z, wings along X, up +Y.
   Span 10.6, length 7.0. Fuselage segments taper nose->tail with NO end caps between
   segments (caps were the white "plate" disc seen from behind in earlier shots). */
function face(g,a,b,c,d,col,out){
 const n=cross([b[0]-a[0],b[1]-a[1],b[2]-a[2]],[c[0]-a[0],c[1]-a[1],c[2]-a[2]]);
 if(dot(n,out)<0)g.quad(a,d,c,b,col);else g.quad(a,b,c,d,col);
}
/* tapered wing half: chord, thickness and height all shrink root->tip */
function wingHalf(g,s,o){
 const at=u=>{const t=u/o.span;return{x:s*u,y:lerp(o.y0,o.y1,t),
  le:lerp(o.le0,o.le1,t),te:lerp(o.te0,o.te1,t),th:lerp(o.t0,o.t1,t)};};
 for(const[u0,u1,top,bot]of o.segs){
  const A=at(u0),B=at(u1);
  const c=(p,z,dy)=>[p.x,p.y+dy,z];
  face(g,c(A,A.le,A.th/2),c(B,B.le,B.th/2),c(B,B.te,B.th/2),c(A,A.te,A.th/2),top,[0,1,0]);
  face(g,c(A,A.le,-A.th/2),c(B,B.le,-B.th/2),c(B,B.te,-B.th/2),c(A,A.te,-A.th/2),bot,[0,-1,0]);
  face(g,c(A,A.le,A.th/2),c(B,B.le,B.th/2),c(B,B.le,-B.th/2),c(A,A.le,-A.th/2),top,[0,0,-1]);
  face(g,c(A,A.te,A.th/2),c(B,B.te,B.th/2),c(B,B.te,-B.th/2),c(A,A.te,-A.th/2),bot,[0,0,1]);
  if(u1>=o.span)face(g,c(B,B.le,B.th/2),c(B,B.te,B.th/2),c(B,B.te,-B.th/2),c(B,B.le,-B.th/2),top,[s,0,0]);
 }
}
/* vertical fin piece: flat prism from a 4-point (z,y) profile */
function finPiece(g,prof,half,col){
 const P=prof.map(p=>[half,p[1],p[0]]),Q=prof.map(p=>[-half,p[1],p[0]]);
 face(g,P[0],P[1],P[2],P[3],col,[1,0,0]);
 face(g,Q[0],Q[1],Q[2],Q[3],col,[-1,0,0]);
 const cz=prof.reduce((a,p)=>a+p[0],0)/4,cy=prof.reduce((a,p)=>a+p[1],0)/4;
 for(let i=0;i<4;i++){const j=(i+1)%4;
  const mz=(prof[i][0]+prof[j][0])/2-cz,my=(prof[i][1]+prof[j][1])/2-cy;
  face(g,P[i],P[j],Q[j],Q[i],col,[0,my,mz]);}
}
function buildAircraft(gl){
 const g=new Geo();
 const white=hex(0xf7f3e9),red=hex(0xc22e22),dark=hex(0x272c33),glass=hex(0x1b4258),
  glassHi=hex(0x9fd4ec),metal=hex(0x8d99a4),tire=hex(0x1a1d20),shade=hex(0xd9d2c2);
 /* fuselage: slim elliptical segments, continuous taper, centreline rises to the tail.
    NOTE Geo.cyl rTop faces +Z (tail) after rotX(PI/2), so rTop = rear radius. */
 const seg=(z0,z1,r0,r1,col,y0,y1,cap)=>{
  const tilt=Math.atan2(y1-y0,z1-z0);
  const m=M.mul(M.trans(0,(y0+y1)/2,(z0+z1)/2),
   M.mul(M.rotX(Math.PI/2-tilt),M.scale(.88,1,1.08)));
  g.cyl(m,r1,r0,z1-z0,14,col,!!cap);};
 seg(-3.25,-2.35,.36,.52,red,0,0,true);        /* engine cowling, capped face behind spinner */
 seg(-2.35,-0.70,.52,.56,white,0,0);
 seg(-0.70, 1.10,.56,.44,white,0,.05);
 seg( 1.10, 2.50,.44,.27,white,.05,.14);
 seg( 2.50, 3.15,.27,.17,white,.14,.19);
 seg( 3.15, 3.78,.17,.03,red,.19,.24);         /* tail cone tip */
 g.boxAt(0,-.36,-3.02,.52,.30,.55,dark);       /* chin intake */
 for(const s of[-1,1])g.cylAt(s*.47,-.36,-2.15,.07,.07,.85,6,dark,Math.PI/2); /* exhausts */
 /* red cheatline following the taper on both flanks */
 for(const s of[-1,1]){
  g.boxAt(s*.475,.04,-1.45,.045,.17,2.5,red);
  g.boxAt(s*.355,.10,1.35,.045,.14,2.6,red,-s*.07);}
 /* seed hopper fairing ahead of the cockpit, red lid */
 g.sphereAt(0,.40,-1.32,.46,.40,.85,white);
 g.sphereAt(0,.76,-1.32,.33,.12,.55,red);
 /* glass canopy bubble + pillars + spine + headrest fairing */
 g.sphereAt(0,.58,.55,.40,.50,.82,glass);
 g.sphereAt(-.16,.84,.02,.15,.22,.34,glassHi);
 for(const s of[-1,1]){
  g.boxAt(s*.335,.66,-.08,.06,.72,.10,red,0,-s*.20,0);       /* front pillar */
  g.boxAt(s*.335,.66,1.14,.06,.72,.10,red,0,-s*.20,0);       /* rear pillar */
  g.boxAt(s*.395,.28,.55,.05,.11,1.35,red);}                 /* canopy sill */
 g.boxAt(0,1.07,.55,.09,.08,1.25,red);
 g.sphereAt(0,.46,1.45,.27,.34,.80,white);
 /* main wing: long, thin, gentle dihedral, red tips, pale underside */
 for(const s of[-1,1]){
  wingHalf(g,s,{span:5.3,y0:-.22,y1:.14,le0:-1.02,le1:-.72,te0:.52,te1:.24,t0:.15,t1:.09,
   segs:[[0,3.9,white,shade],[3.9,5.3,red,red]]});
  g.cylAt(s*1.50,-.34,-.62,.04,.04,2.3,5,metal,0,-s*1.38);  /* lift struts */
  g.cylAt(s*1.50,-.34,.22,.04,.04,2.3,5,metal,0,-s*1.38);
  g.sphereAt(s*5.32,.15,-.24,.09,.09,.09,s<0?hex(0xff3838):hex(0x38e065)); /* nav lights */
 }
 g.sphereAt(0,-.22,-.25,.60,.28,1.02,white);   /* wing root fairing */
 g.cylAt(-3.4,-.30,-.88,.028,.028,.55,4,metal,Math.PI/2);   /* pitot */
 /* tailplane with red tips + fin with red rudder */
 for(const s of[-1,1])
  wingHalf(g,s,{span:1.95,y0:.34,y1:.40,le0:2.92,le1:3.14,te0:3.88,te1:3.82,t0:.10,t1:.07,
   segs:[[0,1.35,white,shade],[1.35,1.95,red,red]]});
 finPiece(g,[[2.25,.32],[2.95,1.50],[3.38,1.50],[3.38,.32]],.06,white);
 finPiece(g,[[3.38,1.50],[3.84,1.44],[3.94,.32],[3.38,.32]],.055,red);
 g.sphereAt(0,1.56,3.45,.07,.07,.07,hex(0xff4444));          /* beacon */
 g.cylAt(0,1.02,1.78,.024,.024,.6,4,dark);                   /* antenna mast */
 /* spray boom behind the trailing edge + nozzles + supports */
 g.cylAt(0,-.62,1.00,.04,.04,9.4,6,metal,0,Math.PI/2);
 for(let i=-7;i<=7;i++)g.coneAt(i*.62,-.79,1.00,.05,.20,5,dark);
 for(const s of[-1,1])g.cylAt(s*2.8,-.36,.68,.032,.032,.85,5,metal,-.88);
 g.boxAt(0,-.60,.55,.48,.30,.70,dark);                       /* spray pump */
 /* fixed tall gear: thin legs, small dark wheels, tiny top spat only (no wheel pants) */
 for(const s of[-1,1]){
  g.cylAt(s*.72,-1.18,-.95,.06,.06,1.70,6,metal,0,s*.41);
  g.cylAt(s*.70,-1.19,-.55,.045,.045,1.86,5,metal,.47,s*.39);
  g.sphereAt(s*1.05,-1.62,-.95,.15,.17,.44,white);
  g.cylAt(s*1.05,-1.95,-.95,.36,.36,.22,14,tire,0,Math.PI/2);
  g.cylAt(s*1.05,-1.95,-.95,.16,.16,.24,10,metal,0,Math.PI/2);
  g.cylAt(s*1.05,-1.95,-.95,.07,.07,.27,8,red,0,Math.PI/2);}
 g.cylAt(0,-.28,3.42,.04,.04,.85,5,metal,.55);               /* tailwheel strut */
 g.cylAt(0,-.62,3.62,.17,.17,.13,10,tire,0,Math.PI/2);
 return g.build(gl);
}
function buildProp(gl){
 const g=new Geo(),dark=hex(0x22262c),red=hex(0xc22e22);
 for(const s of[-1,1]){
  g.boxAt(0,s*1.02,0,.21,1.85,.07,dark,0,s*.18);            /* slim blade */
  g.boxAt(0,s*1.82,0,.22,.27,.075,red,0,s*.18);}            /* red tip */
 g.cyl(M.mul(M.trans(0,0,-.28),M.rotX(-Math.PI/2)),.02,.27,.68,12,red); /* spinner, point -Z */
 g.cyl(M.mul(M.trans(0,0,.07),M.rotX(Math.PI/2)),.27,.27,.20,12,dark);  /* hub */
 return g.build(gl);
}
