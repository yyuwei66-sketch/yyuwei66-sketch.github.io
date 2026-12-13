import * as T from 'three';
import {batch, box, drum, group, pipe, put, randomStream, ring, tau, v} from './joinery.js';
import {bay} from './parlorArchitecture.js';
import {roomProps, singleSconce} from './parlorDecor.js';
import {rugMap} from './parlorMaterials.js';
import {artwork} from './roomDetails.js';
import {stargaze} from './gemini.js';

export const observatoryAssets=['telescope_tube','tripod_surveyor_transit','focus_knob','platform','lantern_pair'];
export const models=[...observatoryAssets,'wall_lamp','pink_rose'];
const pi=Math.PI;
const solid=(color,metalness=0,roughness=.56)=>new T.MeshStandardMaterial({color,metalness,roughness});

function skyMap(horizon){
  return artwork(1024,1024,c=>{
    const rand=randomStream(horizon?113:421);
    const sky=c.createLinearGradient(0,0,0,1024);
    sky.addColorStop(0,'#172d51');sky.addColorStop(.64,'#425f92');
    sky.addColorStop(1,horizon?'#ad9cb0':'#162741');
    c.fillStyle=sky;c.fillRect(0,0,1024,1024);
    for(let i=0;i<450;i++){
      const x=rand()*1024,y=x*.63+140+(rand()-.5)*340;
      const mist=c.createRadialGradient(x,y,0,x,y,24+rand()*102);
      mist.addColorStop(0,'rgba(169,181,230,.029)');mist.addColorStop(1,'rgba(175,191,255,0)');
      c.fillStyle=mist;c.fillRect(x-128,y-128,256,256);
    }
    for(let i=0;i<(horizon?430:1500);i++){
      const x=rand()*1024,y=rand()*1024,r=.53+rand()**6*(horizon?3.7:3.24);
      c.fillStyle=rand()<.17?'#ffdea4':'#e8f6ff';
      c.globalAlpha=.45+rand()*.55;
      c.beginPath();c.arc(x,y,r,0,tau);c.fill();
      if(r>3.25){
        const shine=c.createRadialGradient(x,y,0,x,y,r*7);
        shine.addColorStop(0,'#ffffffee');shine.addColorStop(1,'#9ec6ff00');
        c.fillStyle=shine;c.fillRect(x-r*7,y-r*7,r*14,r*14);
        c.fillStyle='#e5f5ff';c.fillRect(x-1,y-r*3,2,r*6);c.fillRect(x-r*3,y-1,r*6,2);
      }
    }
    c.globalAlpha=1;
    if(!horizon)return;
    for(let i=0;i<3;i++){
      c.fillStyle=['#445679','#263b58','#16283f'][i];
      for(let x=0;x<1024;x+=2){
        const y=715+76*i+44*Math.sin(x*.009+i*2)+14*Math.sin(x*.024+.1*i)+12*rand();
        c.fillRect(x,y,3,1024-y);
        if(i===0||rand()>.18)continue;
        const h=(.5+rand())*i*64;
        c.fillRect(x,y-h,3,h+40);
        for(let k=2;k<=12;k++){
          const w=k*h*.014;
          c.beginPath();c.moveTo(x,y-h+k*h*.075);
          c.lineTo(x-w,y-h+k*h*.1+8);c.lineTo(x+w,y-h+k*h*.1+8);c.fill();
        }
      }
    }
  });
}

function nightWindow(sill,props){
  const opening=new T.Shape();
  opening.moveTo(-1.04,.93);opening.lineTo(-1.04,2.55);
  opening.absarc(0,2.55,1.04,pi,0,true);opening.lineTo(1.04,.93);opening.closePath();
  const panel=new T.ShapeGeometry(opening,48);
  const {uv,position}=panel.attributes;
  for(let i=0;i<uv.count;i++)uv.setXY(i,.5+position.getX(i)/2.08,(position.getY(i)-.93)/2.66);
  put(sill,panel,new T.MeshBasicMaterial({map:skyMap(true),side:T.DoubleSide}),0,0,-.18);
  props.place(sill,'pink_rose',.53,.967,.226,.793);
  props.shade(sill,.53,.226,.44,.33,.971);
  props.light(sill,v(.05,2.05,.58),1.55,3.88,0x99beff);
}

function dome(scene,wood){
  const vault=group(scene);
  const arc=(r,a,y)=>v(r*Math.sin(a),y,-r*Math.cos(a));
  const roof=(t,offset=0)=>new T.Vector2((4.52+offset)*Math.cos(t*1.151),
    3.9+(2.065+offset)*Math.sin(t*1.151));
  const radial=(a,t,d)=>{
    const p=roof(t,d);return arc(p.x,a,p.y);
  };
  const boards=wood.rail.clone();
  boards.side=T.DoubleSide;
  boards.map=wood.rail.map.clone();
  boards.map.wrapT=boards.map.wrapS=T.MirroredRepeatWrapping;
  for(let i=0;i<16;i++){
    const profile=Array.from({length:5},(_,j)=>roof((i+j/4)/16));
    const surface=new T.LatheGeometry(profile,128,pi/2,pi);
    const uv=surface.attributes.uv;
    for(let j=0;j<uv.count;j++)uv.setX(j,uv.getX(j)*7);
    put(vault,surface,boards);
    const p=roof(i/16,-.009);
    put(vault,new T.TorusGeometry(p.x,.013,6,128,pi),wood.shadow,0,p.y).rotation.x=-pi/2;
  }
  for(let i=-5;i<=5;i++){
    const a=i*pi/10;
    const path=(d,offset=0)=>Array.from({length:34},(_,j)=>radial(a+offset,j/33,d));
    pipe(vault,wood.shadow,path(-.035),.098,36);
    pipe(vault,wood.raised,path(-.071),.071,36);
    for(const sign of [-1,1])pipe(vault,wood.rail,path(-.093,.014*sign),.024,36);
  }
  const front=vault.clone();
  front.rotation.y=Math.PI;
  front.name='frontVault';
  front.visible=false;
  batch(front);
  scene.add(front);
  for(const [r,y,h,m] of [[1.966,5.666,.096,wood.rail],[1.922,5.758,.169,wood.raised],
    [1.965,5.917,.054,wood.rail]]){
    drum(vault,m,r,y,y+h,r,0,tau,true);
    drum(vault,m,1.719,y,y+h,1.719,0,tau,true);
    for(const level of [y,y+h])put(vault,new T.RingGeometry(1.719,r,100),m,0,level).rotation.x=-pi/2;
  }
  ring(vault,wood.shadow,1.743,5.679,.046);
  ring(vault,wood.brass,1.887,5.747,.012);
  const crown=group(scene);
  crown.name='skylight';
  crown.position.y=5.957;
  const glass=new T.MeshBasicMaterial({map:skyMap(false),side:T.DoubleSide});
  const cap=new T.SphereGeometry(1,112,28,0,tau,0,pi/2);
  glass.map.wrapS=T.RepeatWrapping;glass.map.repeat.set(5,.644);glass.map.offset.y=.1;
  put(crown,cap,glass).scale.set(1.83,.743,1.83);
  const rib=(a,t)=>arc(1.83*Math.cos(t),a,.743*Math.sin(t));
  for(let i=0;i<12;i++){
    pipe(crown,wood.rail,Array.from({length:26},(_,j)=>rib(i*tau/12,j*pi/50)),.039,26);
  }
  ring(crown,wood.raised,1.35,.5,.032);
  drum(crown,wood.brass,.132,.7,.786,.099);
  ring(crown,wood.rail,1.83,.015,.065);
  batch(vault);batch(crown);
}

function stairwell(scene,wood,floor){
  const x=1.12,z=-2.54,r=1.14;
  const surface=new T.Shape();
  for(let i=0;i<180;i++){
    const a=i*tau/180, y=4.6*Math.sin(a);
    surface[i?'lineTo':'moveTo'](4.6*Math.cos(a),y<0?y*.85:y);
  }
  surface.closePath();
  const hole=new T.Path();
  hole.absarc(x,-z,r,0,tau,true);
  surface.holes.push(hole);
  const cut=new T.ShapeGeometry(surface,72);
  const {position,uv}=cut.attributes;
  for(let i=0;i<uv.count;i++){
    const y=position.getY(i);
    uv.setXY(i,.5+position.getX(i)/9.2,.5+y/(y<0?7.82:9.2));
  }
  const deck=put(scene,cut,floor);
  deck.rotation.x=-pi/2;deck.receiveShadow=true;
  const stair=group(scene);
  stair.position.set(x,0,z);
  const at=(a,y=0,radius=r)=>v(radius*Math.sin(a),y,radius*Math.cos(a));
  const liner=wood.shadow.clone();liner.side=T.DoubleSide;
  drum(stair,liner,r,-1.85,0,r,0,tau,true);
  drum(stair,liner,r,-1.86,-1.84);
  ring(stair,wood.shadow,r,.006,.047);
  ring(stair,wood.raised,r+.057,.011,.022);
  const step=pi/7;
  for(let i=0;i<11;i++){
    const angle=-.51+i*step,level=-.032-i*.164;
    drum(stair,wood.oak,r-.01,level-.168,level,r-.01,angle,step,true,16);
    const tread=put(stair,new T.RingGeometry(.084,r,16,1,angle,step),wood.rail,0,level);
    tread.rotation.order='YXZ';tread.rotation.set(-pi/2,-pi/2,0);
    const rise=group(stair,angle);
    box(rise,wood.shadow,.034,.16,r-.086,0,level-.084,(r+.086)/2);
    box(rise,wood.raised,.06,.037,r-.086,0,level,(r+.086)/2,.009);
  }
  drum(stair,wood.oak,.095,-1.83,.92);
  const first=.595,last=tau-.53;
  const path=(y,rad)=>Array.from({length:95},(_,j)=>at(first+(last-first)*j/94,y,rad));
  pipe(stair,wood.rail,path(1.014,r),.069,96);
  pipe(stair,wood.raised,path(1.018,r-.061),.014,96);
  pipe(stair,wood.shadow,path(.944,r),.034,96);
  const spindle=[[.048,0],[.048,.105],[.033,.137],[.033,.197],[.051,.223],
    [.039,.25],[.026,.29],[.021,.64],[.04,.709],[.044,.78],[.03,.807],[.03,.839],
    [.044,.86],[.044,.973]].map(([radius,y])=>new T.Vector2(radius,y));
  const post=new T.LatheGeometry(spindle,16);
  for(let i=0;i<=23;i++){
    const a=first+(last-first)*i/23;
    const p=group(stair,a);p.position.copy(at(a));
    if(i>0&&i<23){put(p,post,wood.raised);continue;}
    box(p,wood.raised,.163,.285,.163,0,.142,0,.01);
    drum(p,wood.rail,.065,.26,.876);
    for(const y of [.282,.34,.8])ring(p,wood.shadow,.069,y,.015);
    box(p,wood.rail,.155,.224,.155,0,.948,0,.014);
    put(p,new T.SphereGeometry(.102,24,18),wood.raised,0,1.146);
  }
  pipe(stair,wood.rail,Array.from({length:42},(_,i)=>at(first+i*.056,.93-i*.021,r-.072)),.047,54);
  for(let i=0;i<5;i++){
    const y=-.18-i*.164;
    const p=group(stair);p.position.copy(at(first+i*step,y,r-.072));
    put(p,post,wood.rail).scale.y=1.14;
  }
  put(stair,new T.SphereGeometry(.109,24,18),wood.raised,0,.954);
  batch(stair);
  stair.traverse(o=>{if(o.isMesh)o.receiveShadow=o.castShadow=true;});
}

function platform(scene,wood,props,floor){
  const base=group(scene);
  base.position.set(-.37,0,.742);
  const slab=props.place(base,'platform',0,.005,0,4.24,4.03,4.24);
  slab.traverse(o=>{
    if(!o.isMesh)return;
    const g=o.geometry=o.geometry.clone(),p=g.attributes.position;
    const uv=[];
    for(let i=0;i<p.count;i++)uv.push(p.getX(i)+.5,p.getZ(i)+.5);
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    o.material=floor;
  });
  props.shade(base,0,0,6.28,6.28,.011,.98);
  drum(base,wood.rail,2.125,.042,.183,2.125,0,tau,true,160);
  ring(base,wood.shadow,2.088,.037,.038);
  ring(base,wood.raised,2.085,.191,.041);
  ring(base,wood.shadow,1.976,.233,.009);
  // A divided brass limb set into the walnut surround of the observing dais.
  const limb=group(base);
  ring(limb,wood.brass,1.853,.237,.007);
  ring(limb,wood.brass,1.947,.237,.005);
  for(let i=0;i<120;i++){
    const tick=group(limb,i*tau/120);
    const major=i%10===0,len=major?.077:i%5===0?.052:.028;
    box(tick,wood.brass,major?.014:.006,.006,len,0,.237,1.94-len/2);
    if(major)box(tick,wood.brass,.026,.006,.026,0,.237,1.899).rotation.y=pi/4;
  }
  batch(limb);
  const rug=new T.MeshStandardMaterial({map:rugMap(true),roughness:1});
  drum(base,solid(0x965940),1.824,.233,.254);
  const face=put(base,new T.CircleGeometry(1.824,160),rug,0,.257);
  face.rotation.x=-pi/2;face.receiveShadow=true;
  return base;
}

// Shade raw, untextured Tripo parts in their local coordinates.
function finish(part,key,metal,rough,code){
  part.traverse(o=>{
    if(!o.isMesh)return;
    const m=o.material=solid(0xffffff,metal,rough);
    m.customProgramCacheKey=()=>key;
    m.onBeforeCompile=shader=>{
      const varying='varying vec3 localP;\n';
      shader.vertexShader=varying+shader.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\nlocalP=position;');
      shader.fragmentShader=varying+shader.fragmentShader.replace('#include <map_fragment>',
        '#include <map_fragment>\nvec3 q=localP;\n'+code);
    };
  });
}

function telescope(base,{place,shade},sill){
  const mount=group(base,.359);
  mount.position.set(-.06,.258,0);
  const legs=place(mount,'tripod_surveyor_transit',0,0,0,3.18,2.21,3.18,-.535);
  finish(legs,'surveyor',.32,.37,`
    float y=q.y;
    bool band=y<.048 || abs(y-.355)<.024 || abs(y-.787)<.042 || y>.82;
    diffuseColor.rgb=band ? vec3(.68,.348,.093) : vec3(.263,.08,.031);
    if(y>.56 && y<.594)diffuseColor.rgb=vec3(.45,.23,.07);
  `);
  shade(mount,0,0,2.47,2.36,.002,.36);
  for(const [x,z] of [[-.262,.236],[.276,.222],[-.041,-.231]]){
    const p=v(x,0,z).multiplyScalar(3.18).applyAxisAngle(v(0,1,0),-.535);
    shade(mount,p.x,p.z,.53,.48,.005,.78);
  }
  const gilded=solid(0xe7ac54,.59,.245),bronze=solid(0x60371f,.52,.32);
  const bearing=group(mount);
  bearing.position.set(.033,2.02,.16);
  drum(bearing,bronze,.082,-.072,.085);
  ring(bearing,gilded,.079,.009,.014);
  for(const side of [-1,1]){
    const z=.184*side;
    pipe(bearing,gilded,[v(0,0,0),v(0,.014,z*.72),v(0,.077,z),v(0,.118,z)],.026,16);
  }
  const pivot=group(mount);
  pivot.position.set(.033,2.186,.16);
  // Aim through an open pane, clear of the central mullion and transom.
  const aim=mount.worldToLocal(sill.localToWorld(v(-.38,2.32,0))).sub(pivot.position);
  bearing.rotation.y=pivot.rotation.y=Math.atan2(aim.z,-aim.x);
  pivot.rotation.z=.101-Math.atan2(aim.y,Math.hypot(aim.x,aim.z));
  const tube=place(pivot,'telescope_tube',0,-.312,0,2.96);
  finish(tube,'refractor',.54,.285,`
    float s=q.x;
    vec3 alloy=vec3(.875,.498,.153);
    float axis=q.y-.105+.101*s;
    if(s>.355)alloy*=.69;
    if(s>.449 && s<.484)alloy=vec3(.095,.054,.031);
    float band=min(abs(s+.407),min(abs(s+.148),min(abs(s-.029),abs(s-.273))));
    if(band<.009 && axis<.071)alloy*=.52;
    if(s<-.486 && length(vec2(axis,q.z))<.051)alloy=vec3(.012,.035,.056);
    diffuseColor.rgb=alloy;
  `);
  const knob=place(pivot,'focus_knob',0,-.154,.22,.253);
  finish(knob,'focus-dial',.52,.264,`
    diffuseColor.rgb=length(vec2(q.x,q.y-.398))>.305 ? vec3(.76,.409,.09) : vec3(.283,.119,.042);
  `);
  put(pivot,new T.CylinderGeometry(.084,.084,.49,48),bronze,0,-.053,0).rotation.x=pi/2;
  const lens=group(pivot);
  lens.position.set(-1.455,.144,0);
  lens.rotation.z=pi/2-.101;
  const blue=solid(0x1d384c,.44,.109);
  drum(lens,blue,.151,0,.041);
  ring(lens,gilded,.17,.023,.022);
  ring(lens,bronze,.148,.041,.009);
  const reflection=put(lens,new T.SphereGeometry(.127,40,24),blue,0,.042);
  reflection.scale.y=.132;
  const glint=new T.MeshBasicMaterial({color:0x97c3df});
  put(lens,new T.TorusGeometry(.111,.004,6,32,1.36),glint,0,.055).rotation.x=pi/2;
  return stargaze(pivot,tube);
}

function lighting(scene,props,models){
  const {place,glow,light,shade}=props;
  light(scene,v(1.74,.736,-1.627),.71,2.75,0xffc479);
  const wall=singleSconce(models);
  for(const a of [-81,-27,9,45,81]){
    const b=bay(scene,a);
    const h=(a===-81||a===81)?2.36:2.818;
    wall.place(b,'wall_lamp',0,h-.392,.304,.64,.862,.56);
    glow(b,v(0,h,.58),1.41,.296,0xffb964);
    light(b,v(0,h+.023,.748),1.685,2.93,0xffc381);
  }
  const candles=group(scene,.53);
  candles.position.set(-2.304,.008,-1.902);
  const pair=place(candles,'lantern_pair',0,0,0,.866);
  finish(pair,'star-lanterns',.45,.354,`
    bool big=q.x<0.;
    float x=q.x-(big?-.247:.272);
    float y=q.y/(big?1.:.84);
    diffuseColor.rgb=vec3(.42,.217,.063);
    if(y>.087 && y<.585 && abs(x)<(big ? .183:.157) && abs(q.z)<.23){
      float flame=length(vec2(x*1.85,y-.319));
      totalEmissiveRadiance=vec3(1.39,.685,.189)*(1.-smoothstep(.027,.25,flame));
      diffuseColor.rgb=vec3(.82,.536,.215);
    }
  `);
  shade(candles,0,0,1.62,.889,.007,.76);
  const lights=[-.211,.233].map((x,i)=>{
    const y=i ? .24:.293;
    glow(candles,v(x,y,.215),.58,.443);
    return light(candles,v(x,y,.239),.346,1.92,0xffae4e);
  });
  light(scene,v(-1.92,3.82,2.54),5.16,7.85,0xffdbad);
  light(scene,v(1.4,4.2,-.15),3.8,6.41,0xffc588);
  return time=>lights.forEach((l,i)=>{
    l.intensity=.327+.016*Math.sin(4.12*time+i)+.011*Math.sin(7*time);
  });
}

export function furnish(scene,models,sill,wood,floor){
  const props=roomProps(models);
  dome(scene,wood);
  nightWindow(sill,props);
  stairwell(scene,wood,floor);
  const base=platform(scene,wood,props,floor);
  const stars=telescope(base,props,sill),lights=lighting(scene,props,models);
  const update=(time,elapsed,camera,interactive)=>{
    lights(time);
    stars.frame(camera,interactive);
  };
  update.hide=stars.hide;
  return update;
}
