"use strict";
/* SEEDLINE campaign data: 12 sorties, 24 burn plots, 4 airframes, 18 refits, 24 feats, 3 airfields. */
const AIRFIELDS=[
 {name:"Kestrel Strip",elev:1240,rwy:"09/27",len:840},
 {name:"Marrow Field",elev:1515,rwy:"14/32",len:720},
 {name:"Lakeview Dock",elev:1188,rwy:"03/21",len:610}];
const AIRFRAMES=[
 {name:"AT-402 Seedhawk",hp:680,tank:1500,stall:52,vne:168},
 {name:"Dromader M-18",hp:940,tank:2200,stall:58,vne:158},
 {name:"Air Tractor 802",hp:1295,tank:3100,stall:61,vne:190},
 {name:"Cessna 188 AgWagon",hp:300,tank:1050,stall:47,vne:142}];
const REFITS=["Wide spray boom 24 m","GPS swath bar","Scoop kit 420 L/min","Feather prop","Vortex generators","Smoke filter","Night light bar","Reinforced gear","Long-range tank +180 L","Auto feather","Rain shields","Cargo pod","Heated pitot","STOL flap kit","Ballistic chute","Fire gel tank","Thermal camera","Carbon spinner"];
const FEATS=["First Seeds","Plot 1 Green","Lake Scoop","Night Landing","Storm Runner","12 Sorties","24 Plots","No Damage","Centerline Ace","Feather Save","Smoke Diver","Golden Hour","Full Tank","Deadstick","Crosswind 18 kt","Valley Tour","Ring Master","Low Pass 30 ft","Coverage 90%","Fuel Miser","Three Airfields","Dawn Patrol","Refit x6","Valley Restored"];
const SORTIES=[
 {n:1,name:"First Ash",plot:"B-01",ha:42,wind:6,par:92},{n:2,name:"Ridge Line",plot:"B-03",ha:55,wind:8,par:90},
 {n:3,name:"Lake Scoop",plot:"B-05",ha:48,wind:5,par:94},{n:4,name:"Smoke Front",plot:"B-07",ha:63,wind:12,par:88},
 {n:5,name:"Golden Hour",plot:"B-09",ha:51,wind:7,par:93},{n:6,name:"Crosswind",plot:"B-11",ha:58,wind:16,par:86},
 {n:7,name:"Night Lights",plot:"B-13",ha:44,wind:9,par:91},{n:8,name:"High Ridge",plot:"B-15",ha:70,wind:11,par:85},
 {n:9,name:"Storm Edge",plot:"B-17",ha:66,wind:19,par:83},{n:10,name:"Two Valleys",plot:"B-19",ha:74,wind:10,par:89},
 {n:11,name:"Last Ash",plot:"B-21",ha:81,wind:13,par:87},{n:12,name:"Valley Restored",plot:"B-24",ha:96,wind:8,par:95}];
/* 24 burn plots scattered on valley floor / slopes (world units, terrain 900x900) */
const PLOTS=[];(function(){const r=mulberry(20261219);
 for(let i=0;i<24;i++){const a=i/24*Math.PI*2+r()*.5,rad=90+r()*230;
  PLOTS.push({id:"B-"+String(i+1).padStart(2,"0"),x:Math.cos(a)*rad*.95+30,z:Math.sin(a)*rad,
   r:34+r()*30,ha:38+Math.floor(r()*58),cover:i<4?88+i*3:(i<8?42+i*4:0)});}})();
PLOTS[0].x=70;PLOTS[0].z=-40;PLOTS[0].r=58;PLOTS[0].cover=64;
PLOTS[1].x=150;PLOTS[1].z=60;PLOTS[1].r=46;PLOTS[1].cover=100;
