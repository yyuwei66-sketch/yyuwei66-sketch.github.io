import {tr,onLanguage} from './language.js';
import { windowOpen } from './floors.js';
import { upperEntry } from './floorEntry.js';
import { entrancePose } from './parlorVisit.js';
import { parlorOrbit } from './parlorOrbit.js';
import { parlorFinish } from './parlorFinish.js';
import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { woodwork } from './parlorMaterials.js';
import { buildRoom, encloseParlor, entryWalls } from './parlorArchitecture.js';
import { breeze, furnish, furnitureNames, singleSconce } from './parlorDecor.js';
import { group, v } from './joinery.js';

// One camera, orbit controller and render target for the cutaway interiors.
export async function createInteriors(renderer,environment,shrub) {
  const models={}, rooms=new Map();
  const view=await new T.TextureLoader().loadAsync('./woodland.webp');
  view.colorSpace=T.SRGBColorSpace;
  const scene=new T.Scene();
  const draw=parlorFinish(renderer);
  scene.environment=environment;scene.environmentIntensity=.31;
  const camera=new T.PerspectiveCamera(20,1,3,38);
  const wood=woodwork();
  const {cheeks,closedWall,windowBay,leaves,rug,carpet,rafters,sky,deckSurface}=buildRoom(scene,wood,view);
  const {wall,ceiling}=entryWalls(scene,wood);
  const garden=group(windowBay);
  if(shrub){
    for(const [x,y,size] of [[-.92,.74,.55],[-.47,.74,.52],[0,.74,.46],[.45,.74,.58],[.91,.74,.54]]){
      const roses=shrub.clone();
      roses.scale.setScalar(1);roses.rotation.y=0;
      const bounds=new T.Box3().setFromObject(roses);
      roses.scale.setScalar(size/bounds.getSize(v()).x);
      roses.rotation.y=x*3;roses.position.set(x,y,-.52);
      garden.add(roses);
    }
  }
  const petals=breeze(garden);
  let frontWall=null;
  let study=false, fixedWindow=false, animate, enteredAt;
  const hemi=new T.HemisphereLight(0xfff3e5,0xe6b9a1,.73);
  const sun=new T.DirectionalLight(0xffe4c4,1.46);
  sun.position.set(-6.2,6.7,1.5);
  sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);
  Object.assign(sun.shadow.camera,{left:-5.5,right:5.5,top:5,bottom:-5,near:.15,far:22});
  sun.shadow.normalBias=.009;sun.shadow.bias=-.00032;sun.shadow.radius=3;
  sun.shadow.autoUpdate=false;sun.shadow.needsUpdate=true;
  const morning=new T.PointLight(0xffebb9,4,5.8,1.6);
  morning.position.set(-3.05,2.45,-1.53);
  const rim=new T.DirectionalLight(0xffecd3,.88);
  rim.position.set(1.7,1,-5);
  scene.add(sun,hemi,morning,rim);
  const canvas=renderer.domElement;
  const win=document.querySelector('#casement');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const tip=document.querySelector('#room-hint');
  const cue=document.querySelector('#window-cue');
  const cueText=cue.querySelector('b');
  const direction=document.createElement('span');
  direction.className='window-direction';
  direction.hidden=true;
  win.after(direction);
  let prompted=false;
  let flowerOpen=false,open=0,goal=0,began=null,release=-20;
  const windowText=()=>goal?tr('Hold to close','长按关窗'):tr('Hold to open','长按开窗');
  onLanguage(()=>{
    tip.textContent=cueText.textContent=windowText();
    win.setAttribute('aria-label',windowText());
  });
  function cancel(){began=null;tip.style.removeProperty('--fill');win.style.setProperty('--progress','0turn');win.classList.remove('holding');}
  function toggle(){
    cancel();goal=1-goal;flowerOpen=!!goal;prompted=true;cue.hidden=true;
    win.setAttribute('aria-pressed',String(!!goal));
    const text=windowText();
    win.setAttribute('aria-label',text);tip.textContent=text;
    if(goal)release=performance.now()/1000;
  }
  function hold(){
    began=performance.now();win.classList.add('holding');
  }
  const orbit=parlorOrbit(camera,canvas,win,hold,cancel,windowBay);
  tip.addEventListener('pointerdown',e=>{
    if(e.button!==0||began!==null)return;
    orbit.stop();tip.setPointerCapture(e.pointerId);hold();
  });
  for(const name of ['pointerup','pointercancel','lostpointercapture'])tip.addEventListener(name,cancel);
  for(const el of [win,tip]){
    el.addEventListener('contextmenu',e=>e.preventDefault());
    el.addEventListener('click',e=>{if(e.detail===0){orbit.stop();toggle();}});
  }
  function updateWindow(dt,time){
    const w=canvas.clientWidth,h=canvas.clientHeight;
    const point=windowBay.localToWorld(v(0,1.74,.06)).applyMatrix4(camera.matrixWorldInverse);
    const left=point.x<0;
    point.applyMatrix4(camera.projectionMatrix);
    const cx=(1+point.x)*w/2,cy=(1-point.y)*h/2;
    const available=orbit.atWindow&&point.z>=-1&&point.z<=1&&cx>=43&&cx<=w-43&&cy>60&&cy<h-80;
    win.style.visibility=available?'visible':'hidden';
    if(!available&&began!==null)cancel();
    direction.hidden=!orbit.atWindow||available||prompted;
    if(!direction.hidden){
      direction.style.left=left?'12px':'auto';
      direction.style.right=left?'auto':'12px';
      const text=left?tr('‹ Window','‹ 花窗'):tr('Window ›','花窗 ›');
      if(direction.textContent!==text)direction.textContent=text;
    }
    if(available){
      Object.assign(win.style,{left:(cx-54)+'px',top:(cy-60)+'px',width:'108px',height:'140px'});
    }
    cue.hidden=!available||prompted||began!==null;
    if(!cue.hidden){
      cueText.textContent=windowText();
      cue.style.left='54px';cue.style.top='60px';
    }
    if(began!==null){
      const progress=Math.min(1,(performance.now()-began)/850);
      win.style.setProperty('--progress',progress+'turn');
      tip.style.setProperty('--fill',progress*100+'%');
      if(progress>=1)toggle();
    }
    open=T.MathUtils.damp(open,goal,reduced.matches?200:3.15,dt);
    const k=T.MathUtils.smoothstep(open,0,1);
    for(const {s,hinge} of leaves)hinge.rotation.y=-s*k*1.69;
    morning.intensity=(study ? 3.25:3.85)+4.1*k;
    if(Math.abs(goal-open)>.002)sun.shadow.needsUpdate=true;
    petals(reduced.matches||!goal?-1:time-release-.41);
    return k;
  }
  function frame(dt,time){
    if(!canvas.clientHeight||!canvas.clientWidth)return;
    orbit.update(dt,time);
    cheeks.visible=!frontWall?.visible;
    rim.intensity=.95*T.MathUtils.smoothstep(-camera.position.z,0,9);
    if(animate?.(reduced.matches?0:time,time-enteredAt,camera,orbit.interactive)===true)sun.shadow.needsUpdate=true;
    draw(scene,camera,study?1:fixedWindow?-1:updateWindow(dt,time),study);
  }
  async function prepare(id) {
    if(rooms.has(id))return rooms.get(id);
    const isStudy=id===2, isWorkshop=id===3, night=id===4;
    const roomModule=night?await import('./observatory.js'):
      isWorkshop?await import('./workshop.js'):isStudy?await import('./study.js'):null;
    const names=roomModule?.models??furnitureNames;
    const draco=new DRACOLoader().setDecoderPath('./draco/').setWorkerLimit(2);
    const loader=new GLTFLoader().setDRACOLoader(draco);
    try{
      await Promise.all(names.map(async name=>{
        if(models[name])return;
        const dir=furnitureNames.includes(name)?'parlor':
          roomModule?.observatoryAssets?.includes(name)?'observatory':
          roomModule?.workshopAssets?.includes(name)?'workshop':'study';
        models[name]=(await loader.loadAsync('./models/'+dir+'/'+name+'.glb')).scene;
      }));
    }finally{draco.dispose();}
    const root=new T.Group();
    const sill=group(root);
    sill.position.copy(windowBay.position);sill.quaternion.copy(windowBay.quaternion);
    const arrange=roomModule?.furnish??furnish;
    const update=arrange(root,models,sill,wood,deckSurface.material);
    const vault=root.getObjectByName('frontVault');
    const skylight=root.getObjectByName('skylight');
    const enclosure=id===1?encloseParlor(root,wood,view,garden,singleSconce(models)):{
      get visible(){return wall.visible;},
      set visible(on){
        wall.visible=on;
        ceiling.visible=on&&!night;
        if(vault)vault.visible=on;
      }
    };
    const room={
      arrange(){
        frontWall=enclosure;prompted=false;cue.hidden=direction.hidden=true;
        study=isStudy;fixedWindow=id!==1;animate=update;scene.add(root);
        enteredAt=performance.now()/1000;
        document.body.classList.toggle('fixed-window',fixedWindow);
        closedWall.visible=isWorkshop;
        windowBay.visible=!isWorkshop;
        rug.visible=morning.visible=id<=2;
        garden.visible=sky.visible=rafters.visible=deckSurface.visible=!night;
        open=goal=windowOpen(id,flowerOpen)?1:0;
        for(const {hinge,s} of leaves)hinge.rotation.y=-s*goal*1.69;
        morning.intensity=(study?3.25:3.85)+4.1*open;
        petals(-1);
        sun.intensity=night ? .8:isWorkshop ? .88:1.46;
        hemi.intensity=night ? .42:isWorkshop ? .57:.73;
        scene.environmentIntensity=night ? .22:.31;
        rug.position.set(study ? -.58:.13,.018,study ? .68:.64);
        rug.rotation.y=study ? .39:.17;
        rug.scale.set(study ? .92:1,1,study ? .91:1);
        carpet.material.color.set(study ? 0xf1d4d4:0xffffff);
        hemi.color.set(night ? 0xc1cefa:study ? 0xffead5:0xfff3e5);
        sun.color.set(night ? 0xbad4ff:study ? 0xffdaaa:0xffe4c4);
        if(night)sun.position.set(-4.55,6.4,-1.2);
        else if(isWorkshop)sun.position.set(-1.6,6,3.1);
        else sun.position.set(-6.2,study ? 4.65:6.7,study ? -.85:1.5);
        release=-20;sun.shadow.needsUpdate=true;
        tip.textContent=windowText();
        win.setAttribute('aria-label',tip.textContent);win.setAttribute('aria-pressed',String(!!goal));
      },
      get flowerOpen(){return flowerOpen;},
      renderEntry(outside,doorway,time,settle=0){
        if(id===1){
          entrancePose(camera,outside);
          enclosure.visible=true;
        }else{
          upperEntry(camera,id,outside,windowBay,settle);
          enclosure.visible=!isWorkshop||settle>.82;
          if(isWorkshop)ceiling.visible=true;
          if(study)windowBay.visible=settle>.3;
          if(night)skylight.visible=settle>.42;
        }
        cheeks.visible=false;
        rim.intensity=0;
        update?.(reduced.matches?0:time,time-enteredAt,camera);
        draw(scene,camera,id<=2?open:-1,study,doorway);
      },
      enter(){
        cheeks.visible=false;
        if(study)windowBay.visible=true;
        if(night)skylight.visible=true;
        orbit.enter(night ? .151:.244,night,enclosure,id);
      },
      leave(){update?.hide?.();document.body.classList.remove('fixed-window');orbit.leave();cancel();enclosure.visible=false;scene.remove(root);animate=null;},
      frame
    };
    rooms.set(id,room);
    return room;
  }
  return {prepare};
}
