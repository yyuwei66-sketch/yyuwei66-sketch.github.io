import {tr,onLanguage} from './language.js';
import * as T from 'three';
import {group,put,tau,v} from './joinery.js';
import './assembly.css';

// Both arms share one GLB. Rebase each at its shoulder ball before turning
// the original flat layout upright, so a wave pivots at the joint.
function splitArms(arms){
  return [-1,1].map(side=>{
    const pivot=new T.Group(),arm=group(pivot);
    const meshes=[];
    arms.traverse(o=>{if(o.isMesh&&o.name.startsWith(side>0?'Left':'Right'))meshes.push(o);});
    for(const mesh of meshes){
      const part=mesh.clone();
      arm.add(part);
      part.position.set(-side*.025,-.021,.046);
    }
    arm.scale.setScalar(5.24);arm.rotation.x=1.2;
    return pivot;
  });
}

export function assembly(scene,{head,torso,arms,base,shadows}){
  const launch=document.createElement('button'), panel=document.createElement('dialog');
  launch.id='robot-start';launch.hidden=true;launch.textContent='Build a robot';
  panel.id='robot-lab';panel.setAttribute('aria-label','Robot Workshop');
  panel.innerHTML=`<button class='exit' aria-label='Back to the workshop'>×</button>
    <output aria-live='polite'></output><button class='again' hidden>Build again</button>
    <span class='love' hidden>♥</span>`;
  document.body.append(launch,panel);
  const output=panel.querySelector('output'),again=panel.querySelector('.again'),love=panel.querySelector('.love');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const stage=group(scene),robot=group(stage);
  const scrim=put(stage,new T.PlaneGeometry(100,100),new T.MeshBasicMaterial({
    color:0x271723,transparent:true,opacity:.73,depthWrite:false
  }),0,0,-1.1);
  scrim.renderOrder=-10;
  stage.visible=false;
  const [right,left]=splitArms(arms);
  const tint=new T.MeshBasicMaterial({color:0xb2e8d3,transparent:true,opacity:.13,depthWrite:false});
  const pieces=[];
  function piece(name,obj,target,home,center,size){
    const holder=group(robot),ghost=group(robot),btn=document.createElement('button');
    const preview=obj.clone();preview.position.set(0,0,0);preview.rotation.set(0,0,0);
    preview.traverse(o=>{if(o.isMesh){o.material=tint;o.castShadow=false;}});
    ghost.add(preview);ghost.position.copy(target);
    btn.className='component';btn.setAttribute('aria-label',name);panel.append(btn);
    const item={name,obj,holder,ghost,btn,target,home:home.sub(center),center,size,
      parent:obj.parent,pos:obj.position.clone(),rot:obj.rotation.clone(),done:false};
    pieces.push(item);
    btn.addEventListener('pointerdown',e=>{
      if(drag||e.button!==0||item.done)return;
      btn.setPointerCapture(e.pointerId);
      drag={item,x:e.clientX,y:e.clientY,id:e.pointerId};
      ghost.traverse(o=>{if(o.isMesh)o.material=highlight;});
    });
    btn.addEventListener('pointermove',e=>{
      if(drag?.id!==e.pointerId||drag.item!==item)return;
      holder.position.copy(item.home).add(v((e.clientX-drag.x)/unit,(drag.y-e.clientY)/unit,.14));
    });
    function release(e){
      if(drag?.id!==e.pointerId||drag.item!==item)return;
      const tap=Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<9;
      const near=holder.position.distanceTo(target)<Math.max(.47,34/unit);
      cancelDrag();
      if(e.type==='pointerup'&&(tap||near))snap(item);
    }
    for(const type of ['pointerup','pointercancel','lostpointercapture'])btn.addEventListener(type,release);
    btn.onclick=e=>{if(e.detail===0)snap(item);};
  }
  const highlight=tint.clone();highlight.opacity=.48;
  piece('Head',head,v(0,1.51,0),v(-1.72,2.06,0),v(0,.47,0),1.25);
  piece('Torso',torso,v(0,.609,0),v(1.68,2.06,0),v(0,.43,0),.94);
  piece('Right arm',right,v(-.439,1.076,0),v(-1.72,.75,0),v(-.18,-.25,0),.72);
  piece('Left arm',left,v(.439,1.076,0),v(1.68,1.02,0),v(.18,-.25,0),.72);
  piece('Wheeled base',base,v(0,0,0),v(1.68,.09,0),v(0,.31,0),.94);

  let drag=null,unit=1,started=0,dirty=false;
  function cancelDrag(){
    if(!drag)return;
    const {holder,home,ghost}=drag.item;
    holder.position.copy(home);ghost.traverse(o=>{if(o.isMesh)o.material=tint;});drag=null;
  }
  function label(){
    const n=pieces.filter(p=>p.done).length;
    output.textContent=n===5?'':tr('Parts: ','零件 ')+n+' / 5';
    launch.textContent=n===5?tr('Spin again','再转一圈'):tr('Build a robot','组装机器人');
    panel.setAttribute('aria-label',tr('Robot Workshop','机器人工作室'));
    panel.querySelector('.exit').setAttribute('aria-label',tr('Back to the workshop','回到工作室'));
    again.textContent=tr('Build again','重新组装');
    pieces.forEach(({btn,name},i)=>btn.setAttribute('aria-label',tr(name,['头部','身体','右臂','左臂','轮座'][i])));
  }
  onLanguage(label);
  function progress(){
    const n=pieces.filter(p=>p.done).length;
    label();
    love.hidden=n!==5;
    if(n===5)started=performance.now();
  }
  function snap(p){
    if(p.done)return;
    p.done=true;p.btn.hidden=true;p.ghost.visible=false;
    p.holder.position.copy(p.target);progress();
  }
  function resetPose(){
    robot.rotation.y=left.rotation.z=right.rotation.z=head.rotation.z=0;
  }
  function begin(){
    started=0;resetPose();again.hidden=true;launch.hidden=true;
    stage.visible=scrim.visible=true;shadows.visible=arms.visible=false;
    for(const p of pieces){
      p.holder.add(p.obj);p.obj.position.set(0,0,0);p.obj.rotation.set(0,0,0);
      p.holder.position.copy(p.done?p.target:p.home);
      p.btn.hidden=p.done;p.ghost.visible=!p.done;
    }
    robot.position.y=-1.21;progress();dirty=true;
    if(!panel.open)panel.showModal();
  }
  function end(){
    cancelDrag();resetPose();dirty=true;scrim.visible=false;
    stage.visible=!!started;arms.visible=shadows.visible=!started;
    if(started){
      stage.position.copy(pieces[4].pos);stage.scale.setScalar(.88);
      robot.position.y=0;robot.rotation.y=-.5;
    }else{
      for(const p of pieces){
        p.obj.removeFromParent();p.parent?.add(p.obj);p.obj.position.copy(p.pos);p.obj.rotation.copy(p.rot);
      }
    }
  }
  launch.onclick=begin;
  again.onclick=()=>{pieces.forEach(p=>p.done=false);begin();};
  panel.querySelector('.exit').onclick=()=>panel.close();
  panel.onclose=end;
  function frame(camera,interactive){
    const changed=dirty;dirty=false;
    launch.hidden=!interactive||panel.open;
    if(!interactive){if(panel.open)panel.close();return changed;}
    if(!panel.open){
      const point=(started?v(.74,1.95,.94):v(-1.55,1.52,.55)).project(camera);
      launch.hidden=Math.abs(point.z)>1||Math.abs(point.x)*camera.aspect>1.45||Math.abs(point.y)>.9;
      launch.style.left=T.MathUtils.clamp((point.x+1)*innerWidth/2,80,innerWidth-80)+'px';
      launch.style.top=T.MathUtils.clamp((1-point.y)*innerHeight/2,90,innerHeight-100)+'px';
      return changed;
    }
    // The pieces and their touch targets share the same projection plane.
    unit=Math.min(innerWidth/5.35,(innerHeight-104)/3.45);
    stage.position.set(0,1.52,1.92);stage.scale.setScalar(.47);
    camera.position.set(0,1.52,3.76);camera.rotation.set(0,0,0);camera.zoom=1;
    camera.fov=T.MathUtils.radToDeg(2*Math.atan(innerHeight*.47/(2*1.84*unit)));
    camera.updateProjectionMatrix();camera.updateMatrixWorld();
    for(const {holder,btn,center,size,done} of pieces){
      if(done)continue;
      const pos=holder.position.clone().add(center);
      btn.style.left=innerWidth/2+pos.x*unit+'px';
      btn.style.top=innerHeight/2+(1.21-pos.y)*unit+'px';
      btn.style.width=btn.style.height=Math.max(44,unit*size)+'px';
    }
    if(started){
      const t=reduced.matches?1:Math.min(1,(performance.now()-started)/2450);
      const wave=Math.sin(Math.PI*T.MathUtils.smoothstep(t,.61,1));
      robot.rotation.y=tau*T.MathUtils.smoothstep(t,0,.65);
      left.rotation.z=wave*1.31;right.rotation.z=-wave*1.31;head.rotation.z=.17*wave;
      love.style.top=innerHeight/2-1.58*unit+'px';
      again.hidden=t<1;
    }
    return changed;
  }
  return {frame,hide(){launch.hidden=true;if(panel.open)panel.close();}};
}
