import * as T from 'three';
import {lens} from './parlorVisit.js';

const {lerp,radToDeg,smoothstep}=T.MathUtils;
const curve=points=>new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)));

// Eye positions shared by the last frame of the entrance, free look and
// the first frame of the return to the cutaway.
export const landings={
  2:{eye:new T.Vector3(-.38,1.94,1.42),yaw:.89,pitch:-.268},
  3:{eye:new T.Vector3(-.51,1.48,3.05),yaw:.237,pitch:-.185},
  4:{eye:new T.Vector3(.42,1.88,3.15),yaw:.48,pitch:-.105}
};
const descent=curve([[0,5.92,0],[.05,4.92,.46],[.21,3.85,1.57],[.36,2.73,2.68],landings[4].eye.toArray()]);

const up=new T.Vector3(0,1,0);
const bayCentre=new T.Vector3(0,.838,.394);
const windowStop={eye:new T.Vector3(-2.68,1.92,-1.56),yaw:-1.91,pitch:-.15};
const seat=landings[2];
// Keep clear of the left desk corner, then lean forward over the chair.
const toDesk=curve([windowStop.eye.toArray(),[-3.16,2.08,-.48],[-3.17,2.13,.66],
  [-2.72,2.13,1.84],[-1.83,2.14,2.43],[-.98,2.14,2.38],[-.44,2.12,1.98],seat.eye.toArray()]);
const studyAisle=curve([seat.eye.toArray(),[-.23,2.12,1.95],[0,2.06,2.6],[0,1.8,3.02]]);
const deskLens=aspect=>Math.max(.995,2*Math.atan(.469/aspect));
const roomLens=(landing,aspect)=>landing===seat?deskLens(aspect):lens(aspect);

function approachDesk(camera,t){
  toDesk.getPointAt(t,camera.position);
  const sit=smoothstep(t,.71,1);
  const yaw=lerp(windowStop.yaw,seat.yaw,smoothstep(t,0,.98));
  camera.rotation.set(lerp(windowStop.pitch,seat.pitch,t)-.12*Math.sin(Math.PI*t),yaw,0,'YXZ');
  camera.fov=radToDeg(lerp(lens(camera.aspect),deskLens(camera.aspect),sit));
  finish(camera);
}

function finish(camera){
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
}

export function freeLook(camera,landing,yaw,pitch,zoom){
  camera.position.copy(landing.eye);
  camera.rotation.set(pitch,yaw,0,'YXZ');
  camera.near=.042;
  camera.fov=radToDeg(roomLens(landing,camera.aspect));
  camera.zoom=zoom;
  finish(camera);
}

// Map a tower-space eye to the actual room. The projected window and
// the full-screen room use identical rays as the frame leaves the screen.
export function upperEntry(camera,id,outside,windowBay,settle){
  if(id===2&&settle>1)return approachDesk(camera,settle-1);
  const landing=id===2?windowStop:landings[id];
  camera.aspect=outside.aspect;camera.fov=outside.fov;camera.zoom=1;
  camera.near=.042;
  camera.rotation.set(0,0,0,'YXZ');
  if(id===4){
    descent.getPointAt(settle,camera.position);
    camera.position.addScaledVector(outside.position,10);
    camera.position.y-=18.56;
    camera.quaternion.copy(outside.quaternion);
    camera.rotation.set(lerp(camera.rotation.x,landing.pitch,settle),
      lerp(camera.rotation.y,landing.yaw,settle),0,'YXZ');
    camera.fov=lerp(outside.fov,radToDeg(lens(camera.aspect)),settle);
    return finish(camera);
  }
  if(id===2){
    const yaw=windowBay.rotation.y-Math.PI;
    camera.position.copy(outside.position)
      .sub(bayCentre).multiplyScalar(10.7);
    const depth=camera.position.z;
    camera.position.applyAxisAngle(up,yaw).add(windowBay.position);
    camera.position.y+=2.13;
    camera.rotation.set(0,yaw,0,'YXZ');
    camera.quaternion.multiply(outside.quaternion);
    // Clip the duplicate interior casing only when looking straight through.
    if(depth>0)camera.near=Math.max(.042,depth*.8);
    camera.far=Math.max(38,depth+16);
  }else if(id===3){
    const z=3.86+(outside.position.z-.4)*11;
    const offset=1.45-1.21*smoothstep(camera.aspect,.5,1.5);
    camera.position.set(0,1.56,z);
    camera.rotation.set(-.1*smoothstep(.62-outside.position.z,0,.2),Math.atan2(offset,z-.3),0,'YXZ');
  }
  if(settle>0){
    camera.near=.042;
    camera.position.lerp(landing.eye,settle);
    camera.rotation.set(lerp(camera.rotation.x,landing.pitch,settle),
      lerp(camera.rotation.y,landing.yaw,settle),0,'YXZ');
    camera.fov=lerp(camera.fov,radToDeg(lens(camera.aspect)),settle);
  }
  finish(camera);
}

// Back out through the open side of the cutaway. Rotate past the desk
// before uncovering the front edge, keeping the wall behind the eye.
export function upperOverview(camera,id,t,level,front){
  const landing=landings[id],dome=id===4;
  const arc=id===2 ? .56 : .23;
  const turn=smoothstep(t,0,arc);
  const pull=smoothstep(t,arc,1);
  const endY=dome?2.48:1.36;
  const y=lerp(landing.eye.y,1.8,turn);
  if(id===2)studyAisle.getPoint(turn,camera.position);
  else camera.position.set(landing.eye.x*(1-turn),y,lerp(landing.eye.z,3.02,turn));
  camera.position.z=lerp(camera.position.z,14.6*Math.cos(level),pull);
  camera.position.y=lerp(camera.position.y,endY+14.6*Math.sin(level),pull);
  const pitch=lerp(landing.pitch,-.146,turn);
  camera.rotation.set(lerp(pitch,-level,pull),landing.yaw*(1-turn),0,'YXZ');
  camera.near=.042;camera.zoom=1;
  const full=2*Math.atan(Math.max(dome?9.84:7.4,11.05/camera.aspect)/29.2);
  const narrow=Math.min(.77,2*Math.atan(.87/camera.aspect));
  const fov=lerp(roomLens(landing,camera.aspect),narrow,smoothstep(t,arc*.75,arc));
  camera.fov=radToDeg(lerp(fov,full,pull));
  front.visible=t<arc;
  finish(camera);
}
