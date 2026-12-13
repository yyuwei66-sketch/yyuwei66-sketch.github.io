import * as T from 'three';
import {eye,forward,horizon} from './parlorVisit.js';

// Shared aisle, sampled by distance so each visit can start mid-move.
const aisle=new T.CatmullRomCurve3([
  [eye.x,eye.z],[-.09,2.016],[-.52,1.54],[-.91,.96],[-1.14,.43],
  [-1.12,-.3],[-.91,-1.1],[-.925,-1.94],[-1.32,-1.84],[-1.87,-1.36]
].map(([x,z])=>new T.Vector3(x,eye.y,z)));
const length=aisle.getLength();
const distance=i=>aisle.getLengths(900)[i*100];
const table={at:distance(2),yaw:-.32,pitch:-.42};
const hearth={at:distance(7),yaw:.18,pitch:-.31};
const roses={at:length,yaw:.942,pitch:0};

// Oriented pick volumes include the tea service, mantel and window seat.
function target(place,x,y,z,yaw,w,h,d){
  const matrix=new T.Matrix4().makeRotationY(yaw).setPosition(x,y,z).invert();
  const half=new T.Vector3(w,h,d).multiplyScalar(.5);
  return {place,matrix,box:new T.Box3(half.clone().negate(),half)};
}
export function parlorWalk(camera,canvas,bay){
  const position=eye.clone(),caster=new T.Raycaster(),ray=new T.Ray(),hit=new T.Vector3();
  const windowCenter=bay.localToWorld(new T.Vector3(0,1.7,.48));
  const targets=[
    target(table,.30,.54,.70,-.66,1.74,1.08,1.04),
    target(table,1.40,.61,-.07,-.66,2.65,1.22,1.15),
    target(hearth,-1.26,1.17,-3.89,.314,2.4,2.34,.88),
    target(roses,windowCenter.x,windowCenter.y,windowCenter.z,bay.rotation.y,2.24,3.32,1.28)
  ];
  function pick(x,y){
    const r=canvas.getBoundingClientRect();
    caster.setFromCamera({x:2*(x-r.left)/r.width-1,y:1-2*(y-r.top)/r.height},camera);
    let nearest=Infinity,choice=null;
    for(const {place,matrix,box} of targets){
      ray.copy(caster.ray).applyMatrix4(matrix);
      if(!ray.intersectBox(box,hit))continue;
      const gap=ray.origin.distanceToSquared(hit);
      if(gap<nearest){nearest=gap;choice=place;}
    }
    return choice;
  }
  let current=0,motion=null;
  function move(at){
    current=at;
    aisle.getPointAt(at/length,position);
  }
  function visit(place,yaw,pitch){
    const delta=place.yaw-yaw;
    const turn=Math.atan2(Math.sin(delta),Math.cos(delta));
    const duration=Math.max(1.15,Math.abs(turn)*.86,Math.abs(place.at-current)*.82);
    motion={place,start:current,yaw,turn,pitch,duration,time:0,guide:true};
  }
  function step(dt,reduced){
    const m=motion;
    if(!m)return;
    m.time+=dt;
    const k=reduced?1:T.MathUtils.smoothstep(m.time,0,m.duration);
    move(T.MathUtils.lerp(m.start,m.place.at,k));
    if(k===1)motion=null;
    if(m.guide)return {yaw:m.yaw+m.turn*k,pitch:T.MathUtils.lerp(m.pitch,m.place.pitch,k)};
  }
  function returnHome(){
    const start=current;
    return {length:start,move(t){move(start*(1-t));}};
  }
  return {position,pick,visit,step,returnHome,
    reset(entering){motion=null;move(0);if(entering)visit(table,forward,horizon);},
    releaseLook(){if(motion)motion.guide=false;},
    get atWindow(){return !motion&&current>=length-.001;}
  };
}
