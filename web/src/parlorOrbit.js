import {tr,onLanguage} from './language.js';
import {freeLook,landings,upperOverview} from './floorEntry.js';
import * as T from 'three';
import {forward,horizon,lens,limit,lookAround,passDoor} from './parlorVisit.js';
import {parlorWalk} from './parlorWalk.js';

const {clamp,damp,degToRad,radToDeg,smoothstep}=T.MathUtils;
const highest=1.17;
const turn=Math.PI*2;
const principal=a=>Math.atan2(Math.sin(a),Math.cos(a));

// Orbit around the room itself. Panning changes the framing in camera space,
// so the rotation axis stays on the furniture even in a close-up.
export function parlorOrbit(camera,canvas,win,onHold,onRelease,windowBay){
  const walk=parlorWalk(camera,canvas,windowBay);
  const zoomButton=document.querySelector('#room-zoom');
  const spinButton=document.querySelector('#room-spin');
  const resetButton=document.querySelector('#room-reset');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let level=.244, dome=false;
  let active=false,spinning=false,velocity=0;
  let yaw=0,pitch=level,zoom=1,x=0,y=0;
  let heading=0,tilt=level,magnification=1,offsetX=0,offsetY=0;
  const pointers=new Map();

  const visit=document.querySelector('#room-visit');
  const controls=document.querySelectorAll('#parlor-tools button');
  function interrupt(){
    if(!active||trip)return;
    stop();onRelease();pointers.clear();
  }
  window.addEventListener('blur',interrupt);
  document.querySelector('#manual').addEventListener('beforetoggle',e=>{
    if(e.newState==='open')interrupt();
  });
  let floor=1,landing=null;
  const baseYaw=()=>landing?.yaw??forward;
  const basePitch=()=>landing?.pitch??horizon;
  let enclosure=null,inside=false,trip=null,sweep=1;
  const atWindow=()=>floor===1&&inside&&!trip&&walk.atWindow;

  function labelMode(){
    visit.hidden=!enclosure;
    spinButton.hidden=zoomButton.hidden=resetButton.hidden=inside;
    translateControls();
    spinButton.setAttribute('aria-pressed','false');
    walk.reset(inside&&!landing);
    canvas.style.removeProperty('cursor');
    document.body.classList.toggle('parlor-walk',inside&&!landing);
    document.body.classList.toggle('upper-inside',inside&&!!landing);
    document.body.classList.toggle('parlor-preview',!!enclosure);
  }
  function changeMode(){
    if(!active||!enclosure||trip)return;
    interrupt();
    const homeward=inside&&!landing?walk.returnHome():null;
    const home=inside?baseYaw():0;
    const swivel=principal(yaw-home);
    const align=Math.max((homeward?.length??0)/1.7,.38*Math.abs(swivel),Math.abs(pitch-(inside?basePitch():level)),(zoom-1)*.34);
    trip={start:performance.now()/1000,align:align<.01?0:clamp(align,.42,3.8),
      swivel,pitch,zoom,x,y,homeward};
    for(const el of controls)el.disabled=true;
  }
  visit.addEventListener('click',changeMode);
  function travel(time){
    const elapsed=time-trip.start;
    if(!reduced.matches&&elapsed<trip.align){
      const k=1-smoothstep(elapsed,0,trip.align);
      const home=inside?basePitch():level;
      yaw=(inside?baseYaw():0)+k*trip.swivel;
      pitch=home+(trip.pitch-home)*k;
      zoom=1+(trip.zoom-1)*k;
      x=trip.x*k;y=trip.y*k;
      trip.homeward?.move(1-k);
      return false;
    }
    const duration=floor===2?4.2:2.45;
    const progress=reduced.matches?1:clamp((elapsed-trip.align)/duration,0,1);
    if(landing)upperOverview(camera,floor,inside?progress:1-progress,level,enclosure);
    else passDoor(camera,inside?1-progress:progress,enclosure);
    if(progress>=1){
      inside=!inside;trip=null;
      yaw=heading=inside?baseYaw():0;
      pitch=tilt=inside?basePitch():level;
      x=y=offsetX=offsetY=0;zoom=1;reframe(1);
      for(const el of controls)el.disabled=false;
      labelMode();
    }
    return true;
  }
  function spin(on){
    spinning=on;
    spinButton.setAttribute('aria-pressed',String(on));
    translateControls();
  }
  function stop(){
    if(spinning)spin(false);
    if(Math.abs(heading-yaw)>.25||Math.abs(tilt-pitch)>.12){
      heading=yaw;tilt=pitch;
    }
    velocity=0;
  }
  function reframe(k){
    magnification=clamp(k,1,3);
    const span=1-1/magnification;
    offsetX=clamp(offsetX,-4.95*span,4.95*span);
    offsetY=clamp(offsetY,-2.6*span,2.6*span);
    translateControls();
  }
  function translateControls(){
    visit.textContent=inside?tr('Overview','全景'):tr('Enter','进入室内');
    spinButton.textContent=spinning?tr('Pause','暂停'):enclosure&&!landing?tr('Pan','巡览'):tr('Orbit','环绕');
    zoomButton.textContent=magnification>1.02?(inside?tr('Reset','还原'):tr('Zoom out','缩小')):tr('Zoom in','近看');
  }
  onLanguage(translateControls);
  function reset(){
    stop();
    yaw=principal(yaw);
    heading=inside?yaw+principal(baseYaw()-yaw):0;
    tilt=inside?basePitch():level;reframe(1);
  }
  resetButton.addEventListener('click',reset);
  spinButton.addEventListener('click',()=>{
    const run=!spinning;
    stop();
    if(run)reframe(1);
    spin(run);
  });
  zoomButton.addEventListener('click',()=>{
    stop();reframe(magnification>1.02?1:Math.min(2.5,canvas.clientHeight/canvas.clientWidth+1.06));
  });

  function pan(dx,dy){
    const unit=Math.max((dome ? 9.84:7.4)/canvas.clientHeight,10.8/canvas.clientWidth)/magnification;
    offsetX-=dx*unit;offsetY+=dy*unit;
    reframe(magnification);
  }
  function pinch(){
    const [a,b]=pointers.values();
    return Math.max(1,Math.hypot(b.x-a.x,b.y-a.y));
  }
  function down(e){
    if(!active||trip||e.button!==0||pointers.size>=2)return;
    stop();
    e.currentTarget.setPointerCapture(e.pointerId);
    const x=e.clientX,y=e.clientY;
    const hold=e.currentTarget===win&&!pointers.size;
    pointers.set(e.pointerId,{x,y,firstX:x,firstY:y,t:e.timeStamp,hold,tap:inside&&!landing&&!hold});
    if(hold)onHold();
    if(pointers.size===2){
      onRelease();
      for(const p of pointers.values())p.tap=p.hold=false;
    }
  }
  function move(e){
    const p=pointers.get(e.pointerId);
    if(!p&&active&&inside&&!landing&&!trip&&e.pointerType==='mouse'&&!pointers.size){
      canvas.style.cursor=walk.pick(e.clientX,e.clientY)?'pointer':'';
    }
    if(!p)return;
    if(p.tap){
      if(Math.hypot(e.clientX-p.firstX,e.clientY-p.firstY)<7)return;
      p.tap=false;
    }
    if(p.hold){
      if(Math.hypot(e.clientX-p.firstX,e.clientY-p.firstY)<7)return;
      p.hold=false;onRelease();
    }
    const dx=e.clientX-p.x,dy=e.clientY-p.y;
    const distance=pointers.size===2?pinch():0;
    p.x=e.clientX;p.y=e.clientY;
    if(distance){
      reframe(magnification*pinch()/distance);
      if(!inside)pan(dx/2,dy/2);
      velocity=0;
    }else if(!inside&&e.shiftKey&&magnification>1){
      pan(dx,dy);velocity=0;
    }else{
      walk.releaseLook();
      const speedY=inside?lens(camera.aspect)/canvas.clientHeight/zoom:1.45/canvas.clientHeight;
      const delta=inside?dx*speedY:-dx*turn/(Math.min(canvas.clientWidth,canvas.clientHeight*1.6)*1.55);
      heading+=delta;
      tilt=clamp(tilt+dy*speedY,inside?-1.42:.075,inside?1.42:highest);
      if(enclosure&&!landing&&!inside)heading=clamp(heading,-limit,limit);
      const speed=delta*1000/Math.max(10,e.timeStamp-p.t);
      velocity=inside||reduced.matches?0:clamp(.42*velocity+.58*speed,-1.8,1.8);
    }
    p.t=e.timeStamp;
  }
  function up(e){
    const p=pointers.get(e.pointerId);
    if(!p)return;
    if(p.hold)onRelease();
    if(p.tap&&e.type==='pointerup'&&Math.hypot(e.clientX-p.firstX,e.clientY-p.firstY)<7){
      const place=walk.pick(e.clientX,e.clientY);
      if(place){walk.visit(place,yaw,pitch);reframe(1);canvas.style.removeProperty('cursor');}
    }
    pointers.delete(e.pointerId);
    if(e.type!=='pointerup'||e.timeStamp-p.t>75||pointers.size)velocity=0;
  }
  for(const surface of [canvas,win]){
    surface.addEventListener('pointerdown',down);
    surface.addEventListener('pointermove',move);
    for(const event of ['pointercancel','pointerup','lostpointercapture'])surface.addEventListener(event,up);
    surface.addEventListener('wheel',e=>{
      if(!active||trip)return;
      e.preventDefault();stop();
      reframe(magnification*Math.exp(-clamp(e.deltaY,-150,150)*.0016));
    },{passive:false});
  }
  window.addEventListener('keydown',e=>{
    if(!active||trip||e.altKey||e.ctrlKey||e.metaKey||document.querySelector('dialog[open]'))return;
    if(inside&&e.key==='Escape'){e.preventDefault();changeMode();return;}
    if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home'].includes(e.key))return;
    walk.releaseLook();
    e.preventDefault();stop();
    if(e.key==='Home')reset();
    if(e.key==='ArrowLeft')heading-=degToRad(inside?-15:15);
    if(e.key==='ArrowRight')heading+=degToRad(inside?-15:15);
    if(e.key==='ArrowUp')tilt=Math.min(inside?1.42:highest,tilt+.085);
    if(e.key==='ArrowDown')tilt=Math.max(inside?-1.42:.075,tilt-.065);
  });

  const target=new T.Vector3();
  const offset=new T.Vector3();
  function update(dt,time){
    camera.aspect=canvas.clientWidth/canvas.clientHeight;
    if(trip){
      if(travel(time))return;
    }else{
      if(!pointers.size){
        if(spinning&&enclosure&&!landing){
          heading+=sweep*dt*.29*Math.sqrt(Math.max(.015,1-(heading/limit)**2));
          if(Math.abs(heading)>=limit)sweep=-Math.sign(heading);
        }else if(spinning){
          // Look over the curved wall as the camera reaches the back.
          const rear=smoothstep(-Math.cos(heading),-.49,.95);
          heading+=dt*(.29+.15*rear);
          tilt=level+.84*rear;
        }else{
          const decay=Math.exp(-7.5*dt);
          heading+=velocity*(1-decay)/7.5;velocity*=decay;
        }
      }
      if(enclosure&&!landing&&!inside)heading=clamp(heading,-limit,limit);
      const rate=reduced.matches?1000:pointers.size?35:10;
      yaw=damp(yaw,heading,rate,dt);pitch=damp(pitch,tilt,rate,dt);
      if(Math.abs(yaw)>turn){const shift=turn*Math.sign(yaw);yaw-=shift;heading-=shift;}
    }
    if(!trip){
      const rate=reduced.matches?1000:11;
      zoom=damp(zoom,magnification,rate,dt);
      x=damp(x,offsetX,rate,dt);y=damp(y,offsetY,rate,dt);
    }
    if(inside&&landing){
      freeLook(camera,landing,yaw,pitch,zoom);
      return;
    }
    if(inside){
      if(!trip&&!document.querySelector('dialog[open]')){
        const view=walk.step(dt,reduced.matches);
        if(view){yaw=heading=view.yaw;pitch=tilt=view.pitch;}
      }
      lookAround(camera,yaw,pitch,zoom,walk.position);
      return;
    }
    camera.near=3;
    const distance=14.6-2.4*(zoom-1);
    const lift=clamp((pitch-.244)/(highest-.244),0,1);
    const frameHeight=(dome ? 9.84:7.4)+4.3*Math.sin(lift*Math.PI*.5)+.7*smoothstep(-Math.cos(yaw),-.7,.5);
    const size=Math.max(frameHeight,11.05/camera.aspect);
    camera.fov=radToDeg(2*Math.atan(size/(2*distance)));camera.zoom=zoom;
    camera.updateProjectionMatrix();
    target.set(0,dome ? 2.48-.46*lift-.79*smoothstep(zoom,1,1.65):1.36+.36*lift,0);
    camera.position.setFromSphericalCoords(distance,Math.PI/2-pitch,yaw).add(target);
    camera.lookAt(target);
    offset.set(x,y,0).applyQuaternion(camera.quaternion);
    camera.position.add(offset);camera.updateMatrixWorld();
  }
  return {
    get moving(){return !!trip;},
    get interactive(){return inside&&!trip;},
    get atWindow(){return atWindow();},
    enter(elevation=.244,hasDome=false,front=null,id){
      floor=id;landing=landings[id];
      enclosure=front;inside=!!front;trip=null;sweep=1;
      if(front)front.visible=true;
      labelMode();
      dome=hasDome;
      level=elevation;
      active=true;reset();x=y=0;zoom=1;
      yaw=heading=inside?baseYaw():0;pitch=tilt=inside?basePitch():level;
    },
    leave(){
      active=false;stop();pointers.clear();trip=enclosure=null;inside=false;
      for(const el of controls)el.disabled=false;
      labelMode();
    },
    stop,update
  };
}
