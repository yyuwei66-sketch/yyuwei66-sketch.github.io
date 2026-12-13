import * as T from 'three';

const {clamp,degToRad,radToDeg,lerp,smoothstep}=T.MathUtils;
export const eye=new T.Vector3(.32,1.674,2.45);
export const forward=.212, horizon=-.16;
export const limit=degToRad(65);
export const lens=aspect=>degToRad(clamp(86-aspect*4,74,85));


// Both cameras look straight down -Z while the jambs are visible. Match
// the two door widths and clip off the room's closed, room-facing door.
export function entrancePose(camera,outside){
  const scale=9.1;
  camera.aspect=outside.aspect;
  camera.position.copy(outside.position).sub(new T.Vector3(0,.119,.458)).multiplyScalar(scale);
  camera.position.z+=3.65;
  const settle=smoothstep(3.36-camera.position.z,0,3.36-eye.z);
  camera.position.z=Math.max(eye.z,camera.position.z);
  camera.position.x=lerp(camera.position.x,eye.x,settle);
  camera.position.y=lerp(camera.position.y,eye.y,settle);
  camera.near=Math.max(.042,camera.position.z-3.36);
  camera.zoom=1;
  camera.fov=lerp(outside.fov,radToDeg(lens(camera.aspect)),settle);
  camera.rotation.set(horizon*settle,forward*settle,0,'YXZ');
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
}

export function lookAround(camera,yaw,pitch,zoom,position){
  camera.position.copy(position);
  camera.near=.042;
  camera.fov=radToDeg(lens(camera.aspect));
  camera.zoom=zoom;
  camera.rotation.set(pitch,yaw,0,'YXZ');
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
}

// A reversible dolly move. While passing the cut edge, keep the view narrow
// and slightly lowered. At the switch the entire missing half is behind the
// camera or outside its side planes, including on ultra-wide displays.
export function passDoor(camera,t,room){
  const aspect=camera.aspect;
  const u=t+.6*t*t*(1-t);
  const k=u*u*u*(10+u*(-15+6*u));
  const settle=smoothstep(t,.71,1);
  const doorFov=Math.min(degToRad(48),2*Math.atan(.84/aspect));
  const startFov=2*Math.atan(Math.max(7.4,11.05/aspect)/29.2);
  const fov=lerp(lerp(startFov,doorFov,smoothstep(t,.08,.667)),lens(aspect),settle);
  const z=lerp(14.6*Math.cos(.244),eye.z,k);
  const y=eye.y+(1.36+14.6*Math.sin(.244)-eye.y)*(1-k)**1.65;
  camera.position.set(eye.x*k,y,z);
  camera.near=.042;
  camera.zoom=1;
  camera.fov=radToDeg(fov);
  camera.rotation.set(lerp(-.244,horizon,settle),forward*settle,0,'YXZ');
  room.visible=t>=.706;
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
}
