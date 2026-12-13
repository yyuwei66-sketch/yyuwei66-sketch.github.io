import {tr,onLanguage} from './language.js';
import * as T from 'three';
import {batch, box, drum, group, put, randomStream, v} from './joinery.js';
import {bay} from './parlorArchitecture.js';
import {artwork,bookMaker} from './roomDetails.js';
import {roomProps} from './parlorDecor.js';

export const models=['desk','chair','desk_lamp_brass','floor_lamp','pink_rose',
  'open_notebook','monitor_agentic','pencil_holder','spiral_staircase','wall_lamp'];

const program='print("Hello, World!")';
const symbols={'(':'9',')':'0','!':'1','"':"'",' ':''};

function display(monitor){
  const map=artwork(1200,640,()=>{});
  const c=map.image.getContext('2d');
  function paint(count,ran){
    c.fillStyle='#212931';c.fillRect(0,0,1200,640);
    c.fillStyle='#32404a';c.fillRect(0,0,1200,76);
    for(const [i,color] of ['#ec9386','#e5c280','#80b69d'].entries()){
      c.fillStyle=color;c.beginPath();c.arc(38+i*35,38,10,0,Math.PI*2);c.fill();
    }
    c.font='36px Consolas, monospace';c.fillStyle='#efeadb';c.fillText('hello.py',180,50);
    c.fillStyle='#93b6a5';c.fillText(tr('# My first program','# 我的第一行 Python'),85,174);
    c.font='bold 72px Consolas, monospace';
    let x=85;
    for(const [i,ch] of [...program].entries()){
      c.fillStyle=i>=count?'#66757c':i<5?'#efb789':i===5||i===program.length-1?'#d3dedb':'#f6df96';
      c.fillText(ch,x,302);
      if(i===count){c.fillStyle='#ffd4bd';c.fillRect(x,316,c.measureText(ch).width,6);}
      x+=c.measureText(ch).width;
    }
    c.fillStyle='#3c454f';c.fillRect(0,402,1200,4);
    c.font='32px Consolas, monospace';c.fillStyle='#9eadb7';c.fillText(tr('TERMINAL','终端'),85,474);
    c.font='bold 64px Consolas, monospace';c.fillStyle='#a9edc9';
    c.fillText(ran?'Hello, World!':'> _',85,574);
    map.needsUpdate=true;
  }
  monitor.traverse(o=>{
    if(!o.isMesh)return;
    if(o.material.name==='Satin aluminium'){
      o.material.metalness=.44;o.material.roughness=.45;
    }
    if(o.material.name!=='Display area')return;
    const geo=o.geometry.clone(),a=geo.attributes.position;
    const uv=new Float32Array(2*a.count);
    for(let i=0;i<a.count;i++){
      uv[2*i]=a.getX(i)/.5244+.5;
      uv[2*i+1]=(a.getY(i)-.1469)/.2792;
    }
    geo.setAttribute('uv',new T.BufferAttribute(uv,2));
    o.geometry=geo;o.material=new T.MeshBasicMaterial({map,side:T.DoubleSide});
  });
  return paint;
}

function keyboard(parent,wood){
  const g=group(parent);
  g.position.set(-.12,.011,.118);
  const ivory=new T.MeshStandardMaterial({color:0xf5e6c9,roughness:.58});
  const base=new T.MeshStandardMaterial({color:0x433c36,roughness:.5});
  box(g,base,1.03,.037,.344,0,.019,0,.012);
  box(g,wood.brass,1.01,.012,.328,0,.036,0,.006);
  const rows=[
    [1,1,1,1,1,1,1,1,1,1,1,1,1,2],
    [1.5,1,1,1,1,1,1,1,1,1,1,1,1,1.5],
    [1.75,1,1,1,1,1,1,1,1,1,1,1,2.25],
    [2.25,1,1,1,1,1,1,1,1,1,1,2.75],
    [1.3,1.3,1.4,5.6,1.4,1,1,1,1]
  ];
  const legends=[
    ['Esc',...'1234567890-=','←'],
    ['Tab',...'QWERTYUIOP[]','\\'],
    ['Caps',..."ASDFGHJKL;'",'Enter'],
    ['Shift',...'ZXCVBNM,./','Shift'],
    ['Ctrl','Alt','Cmd','','Cmd','←','↑','↓','→']
  ];
  const keys=[];
  rows.forEach((row,j)=>{
    let x=-.483;
    for(const [i,units] of row.entries()){
      const w=units*.0644;
      const z=.123*(j/2-1);
      keys.push([legends[j][i],x+w/2,z,w]);
      box(g,ivory,w-.007,.025,.054,x+w/2,.055,z,.005);
      x+=w;
    }
  });
  const map=artwork(1600,512,c=>{
    c.fillStyle='#473629';c.textAlign='center';c.textBaseline='middle';
    for(const [label,x,z] of keys){
      c.font=label.length>1?'bold 24px Arial':'bold 37px Arial';
      c.fillText(label,800+1600*x,256+1600*z);
    }
  });
  const marks=put(g,new T.PlaneGeometry(1,.32),new T.MeshBasicMaterial({map,transparent:true,depthWrite:false}),0,.068,0);
  marks.rotation.x=-Math.PI/2;
  batch(g);
  g.traverse(o=>{if(o.isMesh)o.castShadow=o.receiveShadow=!o.material.transparent;});
  return {g,keys};
}

function lesson(paint,{g,keys}){
  const cue=document.createElement('button');
  cue.id='study-key';cue.hidden=true;
  document.body.append(cue);
  const cap=put(g,new T.PlaneGeometry(1,.055),new T.MeshBasicMaterial({
    color:0xff906c,transparent:true,opacity:.55,depthWrite:false
  }),0,.069,0);
  cap.rotation.x=-Math.PI/2;
  let count=0,ran=false,label;
  function refresh(){
    paint(count,ran);
    const ch=program[count];
    label=ch?(symbols[ch]??ch.toUpperCase()):'Enter';
    const [,x,z,w]=keys.find(k=>k[0]===label);
    cap.position.set(x,.069,z);cap.scale.x=w-.006;
    cue.textContent=ran?'↻':ch===' '?'␣':ch??'↵';
    cue.setAttribute('aria-label',ran?tr('Try again','再试一次'):!ch?tr('Run code','运行代码'):ch===' '?tr('Press Space','按空格键'):tr('Type ','输入 ')+ch);
  }
  function advance(){
    if(cue.hidden)return;
    if(ran){count=0;ran=false;}
    else if(count===program.length)ran=true;
    else count++;
    refresh();
  }
  cue.addEventListener('click',advance);
  window.addEventListener('keydown',e=>{
    if(cue.hidden||e.ctrlKey||e.metaKey||e.altKey||e.isComposing||document.querySelector('dialog[open]'))return;
    const key=e.key===' '?'':e.key.length===1?e.key.toUpperCase():e.key;
    if(key===label||e.key===program[count]){
      e.preventDefault();if(!e.repeat)advance();
    }else if(e.key==='Backspace'&&count){
      e.preventDefault();ran=false;count--;refresh();
    }else if(e.target===cue&&['Enter',' '].includes(e.key))e.preventDefault();
  });
  onLanguage(refresh);
  const point=v(0,0,0);
  function update(time,elapsed,camera,seated=false){
    cap.visible=seated;
    cue.hidden=true;
    if(!seated)return;
    cap.getWorldPosition(point).project(camera);
    const x=(1+point.x)*innerWidth/2,y=(1-point.y)*innerHeight/2;
    if(Math.abs(point.z)>1||x<24||x>innerWidth-24||y<55||y>innerHeight-5)return;
    cue.style.left=x+'px';cue.style.top=y+'px';cue.hidden=false;
  }
  update.hide=()=>{cue.hidden=true;cap.visible=false;};
  return update;
}

function paper(parent,x,y,z,w,h,botanical=false,framed=false,angle=0){
  const g=group(parent);g.position.set(x,y,z);g.rotation.z=angle;
  const map=artwork(384,512,c=>{
    c.fillStyle='#f8e7c6';c.fillRect(0,0,384,512);
    if(botanical==='sketch'){
      c.lineWidth=2.5;c.strokeStyle='#9e7555';
      for(const [x,y,r] of [[95,277,57],[218,145,85],[280,318,49]]){
        c.beginPath();c.moveTo(182,445);c.quadraticCurveTo(x,y+104,x,y);c.stroke();
        for(let i=0;i<39;i++){
          const a=i*2.4,t=r*Math.sqrt((i+1)/40);
          c.beginPath();c.ellipse(x+t*.65*Math.cos(a),y+t*.73*Math.sin(a),t*.49,t*.28,a+1.29,0,Math.PI*2);c.stroke();
        }
      }
    }else if(botanical){
      c.strokeStyle='#716646';c.lineWidth=4;c.beginPath();c.moveTo(177,450);
      c.bezierCurveTo(216,314,141,218,237,65);c.stroke();
      for(let i=0;i<9;i++){
        const s=i%2?1:-1, t=i/9;
        c.save();c.translate(186+30*t*t,390-318*t);c.scale(s*(1-.38*t),1-.38*t);
        c.rotate(-.55);c.fillStyle=i%3?'#718151':'#859559';
        c.beginPath();c.moveTo(0,0);c.bezierCurveTo(53,-55,88,-36,147,-28);
        c.bezierCurveTo(113,19,55,36,0,0);c.fill();
        c.strokeStyle='#cbc496';c.lineWidth=2;c.beginPath();c.moveTo(0,0);c.lineTo(132,-23);c.stroke();c.restore();
      }
    }else{
      const rand=randomStream(39);
      c.fillStyle='#715238';
      c.font='italic 35px Georgia';c.fillText('Notes',38,70);
      c.strokeStyle='#866648';c.lineWidth=3;
      for(let j=0;j<10;j++){
        const y=118+j*35;c.beginPath();c.moveTo(39,y);
        for(let i=0;i<(j%4===3?19:33);i++)c.lineTo(39+i*9,y-rand()*14);
        c.stroke();
      }
    }
  });
  if(framed){
    box(g,new T.MeshStandardMaterial({color:0x5b351e}),w+.072,h+.072,.046,0,0,-.026,.009);
    box(g,new T.MeshStandardMaterial({color:0xd6aa68}),w+.024,h+.024,.014,0,0,-.006);
  }
  const page=put(g,new T.PlaneGeometry(w,h),new T.MeshStandardMaterial({map,side:T.DoubleSide}),0,0,.003);
  page.receiveShadow=true;return g;
}

// Books stand on the curved shelf or lie in small horizontal stacks.
function library(scene,wood,sill){
  const {rand,book,stack}=bookMaker(wood);
  const shelves=group(scene);
  for(let i=0;i<3;i++){
    const b=bay(shelves,47+i*16.5,3.95);
    box(b,wood.shadow,1.18,1.56,.068,0,.79,-.244);
    for(const y of [.115,.58,1.034,1.49]){
      box(b,wood.rail,1.16,.068,.54,0,y,0);
      box(b,wood.raised,1.1,.024,.045,0,y,.278);
    }
    box(b,wood.rail,1.19,.082,.633,0,1.565,0,.012);
    for(const s of [-1,1]){
      box(b,wood.oak,.062,1.54,.54,s*.526,.77,0);
      box(b,wood.raised,.063,1.44,.055,s*.53,.779,.267);
      for(const y of [.12,1.454])box(b,wood.rail,.089,.077,.09,s*.53,y,.276);
    }
    for(let j=0;j<3;j++){
      const y=.151+.458*j, split=(i+j)%3===1;
      let x=-.472;
      if(split){stack(b,-.21,y,.032,3);x=.086;}
      while(x<.36){
        const w=.066+rand()*.055,h=.258+rand()*.119;
        book(b,x+w/2,y+h/2,rand()*.035,w,h,.276+rand()*.093);
        x+=w+.014;
      }
    }
    if(i===0)for(let j=0;j<5;j++){
      const h=.4+rand()*.19;book(b,-.36+.118*j,1.606+h/2,.025,.098,h,.279);
    }
    if(i===1){
      const frame=paper(b,-.1,1.96,-.057,.475,.625,true,true);
      frame.rotation.x=-.16;
    }
    if(i===2)stack(b,.12,1.61,.03,3);
  }
  const stool=bay(shelves,69,3.06);
  for(let i=0;i<2;i++){
    const z=.16-i*.289,h=.215+i*.228;
    box(stool,wood.rail,.68,.058,.305,0,h,z,.012);
    for(const s of [-1,1])box(stool,wood.oak,.057,h,.241,s*.274,h/2,z);
  }
  const ledge=group(sill);
  stack(ledge,-.53,.965,.204,2);
  for(let j=0;j<3;j++)book(ledge,.63+.11*j,1.195,.188,.086,.46,.26);
  for(const g of [shelves,ledge]){
    batch(g);
    g.traverse(o=>{if(o.isMesh)o.castShadow=o.receiveShadow=true;});
  }
}

export function furnish(scene,models,sill,wood){
  const {light,glow,shade,place}=roomProps(models);
  place(scene,'spiral_staircase',.86,0,-2.82,4.68,4.04,4.68,-.41);
  shade(scene,.92,-2.77,3.24,3.04,.013);
  library(scene,wood,sill);
  for(const angle of [47,63,80])shade(bay(scene,angle,3.95),0,.23,1.99,1.31,.014);
  const wall=bay(scene,-27);
  paper(wall,-.195,2.53,.187,.42,.534,'sketch',true,.021);
  for(const [x,y,z,a] of [[.205,2.09,.16,-.055],[-.208,1.8,.17,.093],[.17,1.64,.179,.015]]){
    paper(wall,x,y,z,.332,.465,false,false,a);
    put(wall,new T.SphereGeometry(.024,12,8),wood.brass,x,y+.21,z+.019);
  }
  const sconce=bay(scene,45);
  place(sconce,'wall_lamp',0,2.51,.24,.51,.81,.54);
  light(sconce,v(0,2.9,.6),.89,1.9);
  glow(sconce,v(0,2.855,.53),1.12,.27);
  const standing=bay(scene,37,3.34);
  const lamp=place(standing,'floor_lamp',.13,0,0,2.53);
  lamp.traverse(o=>{
    if(!o.isMesh)return;
    o.material.emissiveMap=o.material.map;o.material.emissive.set(0xffbb63);
    o.material.emissiveIntensity=.34;o.material.roughness=.51;
  });
  shade(standing,.13,0,1.06,.93,.018);
  light(standing,v(.13,2.205,.12),.73,2.32);
  glow(standing,v(.13,2.22,.359),.85,.26);

  const desk=group(scene,.86);
  desk.position.set(-1.21,.021,.55);
  place(desk,'desk',0,0,0,3.28,2.39,3.04);
  shade(desk,0,0,4.43,2.27,.004);
  place(desk,'chair',.055,.003,1.39,1.64,1.59,1.59,Math.PI-.14);
  shade(desk,.055,1.39,1.52,1.36,.005,.84);

  const top=group(desk);top.position.y=1.15;
  const monitor=place(top,'monitor_agentic',-.17,0,-.36,2.22);
  monitor.rotation.y=-.09;
  const paint=display(monitor);
  shade(top,-.17,-.36,.82,.54,.012);
  const board=keyboard(top,wood);
  place(top,'pink_rose',-1.216,0,-.373,.732);
  shade(top,-1.216,-.373,.41,.352,.011);
  place(top,'open_notebook',.126,0,.509,.594,.42,.554,-.095);
  place(top,'pencil_holder',-1.13,0,.32,.394,.46,.38,.18);
  const memo=paper(top,1,.012,.285,.418,.534,false,false,-.16);
  memo.rotation.x=-Math.PI/2;
  const pen=group(top,-.38);
  pen.position.set(1.18,.032,.233);
  const ink=new T.MeshStandardMaterial({color:0x38322b});
  drum(pen,ink,.016,-.14,.14,.016,0,Math.PI*2,false,16).rotation.x=Math.PI/2;
  put(pen,new T.ConeGeometry(.016,.058,12),wood.brass,0,0,.169).rotation.x=Math.PI/2;
  const task=place(top,'desk_lamp_brass',1.082,0,-.338,1.088,1.07,1.08,.44);
  task.traverse(o=>{if(o.isMesh){o.material.metalness=.41;o.material.roughness=.37;}});
  shade(top,1.14,-.365,.606,.473,.008);
  glow(top,v(.836,.69,-.204),.421,.52);
  light(top,v(.827,.546,-.183),.57,1.47,0xffcd87);
  return lesson(paint,board);
}
