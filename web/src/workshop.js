import * as T from 'three';
import {batch, box, drum, group, put, randomStream, tau, v} from './joinery.js';
import {bay} from './parlorArchitecture.js';
import {roomProps, singleSconce} from './parlorDecor.js';
import {artwork, bookMaker} from './roomDetails.js';
import {assembly} from './assembly.js';

export const workshopAssets=['robot_head','floor_cushion_blue','robot_base_agentic',
  'robot_arms_agentic','pendant_lantern','screwdriver_parts'];
export const models=[...workshopAssets,'spiral_staircase','wall_lamp',
  'pink_rose','desk_lamp_brass','open_notebook'];

function solid(color,roughness=.43,metalness=.04){
  return new T.MeshStandardMaterial({color,roughness,metalness});
}

// The Tripo meshes are sculpted as a single untextured shell. Paint in local
// coordinates so the material boundaries follow the part at any camera angle.
function enamel(obj,key,paint){
  obj.traverse(o=>{
    if(!o.isMesh)return;
    const m=o.material=solid(0xfff2d9,.34);
    m.customProgramCacheKey=()=>key;
    m.onBeforeCompile=shader=>{
      const varying='varying vec3 localPoint;\n';
      shader.vertexShader=varying+shader.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\nlocalPoint=position;');
      shader.fragmentShader=varying+shader.fragmentShader.replace('#include <map_fragment>',
        '#include <map_fragment>\nvec3 q=localPoint;\n'+paint);
    };
  });
}

function robot(scene,props){
  const {place,shade}=props;
  const pad=group(scene,.26);
  pad.position.set(-1.3,.036,.55);
  const pillow=place(pad,'floor_cushion_blue',0,0,0,2.97,2.09,2.97);
  pillow.traverse(o=>{if(o.isMesh)o.material=solid(0x8b9bac,.98,0);});
  shade(pad,0,0,4.12,4.05,.007,.96);
  const head=place(pad,'robot_head',-.565,.414,-.244,.708,.708,.708,.12);
  enamel(head,'ceramic-head',`
    float a=abs(q.x);
    vec3 mint=vec3(.315,.679,.58);
    float panel=max(a-.27-.52*(q.y-1.04),1.044+1.07*pow(max(0.,a-.19),2.)-q.y);
    if(q.z<0.)panel=max(panel,1.19-q.y);
    float side=max(.822-a,length((q.yz-vec2(.612,.004))*vec2(1.,.93))-.318);
    float accent=min(panel,side);
    diffuseColor.rgb=mix(mint,diffuseColor.rgb,smoothstep(-.008,.009,accent));
    if(a>.921)diffuseColor.rgb*=.67;
    if(q.z>.56){
      vec2 eye=vec2(a-.36,q.y-.65);
      float iris=length(eye/vec2(.123,.147));
      float smile=length(vec2(max(0.,a-.094),q.y-.414-3.9*min(.009,a*a)))-.018;
      float ink=min((iris-1.)*.12,smile);
      diffuseColor.rgb=mix(vec3(.024,.016,.014),diffuseColor.rgb,smoothstep(-.007,.007,ink));
      float dotLight=length(vec2(eye.x+sign(q.x)*.035,eye.y-.056));
      totalEmissiveRadiance+=vec3(1.15)*(1.-smoothstep(.019,.029,dotLight));
    }
  `);
  const shadows=group(pad);
  shade(shadows,-.56,-.19,1.87,1.6,.462,.91);
  const arms=place(pad,'robot_arms_agentic',.083,.427,.783,5.24,5.24,5.24,-.37);
  for(const x of [-.24,.4])shade(shadows,x,.74,.65,.99,.455,.68);

  // The wheel base has a coupling pin and a round seat in its original GLB units.
  const baseScale=4.65, pinRadius=.0198*baseScale, pinHeight=(.1626-.1309)*baseScale;
  const seatRadius=.0473*baseScale;
  const torso=group(pad,-.52);
  torso.position.set(.656,.423,-.253);
  shade(shadows,.656,-.253,1.44,1.41,.462,.87);
  const shell=group(torso);
  const cream=solid(0xffefd1),trim=solid(0x80979c),slate=solid(0x4a5359),
    mint=solid(0x9dd2bd),steel=solid(0x9b9890,.31,.52);
  function oval(mat,x,y,z,w,h,d){
    const part=put(shell,new T.SphereGeometry(1,48,32),mat,x,y,z);
    part.scale.set(w,h,d);
    return part;
  }
  // Revolve the recessed socket and the lower lip separately from the oval shell.
  function turn(material,profile){
    const points=profile.map(([r,y])=>new T.Vector2(r,y));
    const surface=new T.LatheGeometry(points,80);
    const pos=surface.attributes.position;
    // Keep the seat circular, easing into the shallower chest above it.
    for(let i=0;i<pos.count;i++){
      const depth=1-.116*T.MathUtils.smoothstep(pos.getY(i),.047,.13);
      pos.setZ(i,pos.getZ(i)*depth);
    }
    surface.computeVertexNormals();
    put(shell,surface,material).rotation.y=Math.PI;
  }
  const bore=pinRadius+.005, recess=pinHeight+.01;
  turn(slate,[[0,recess],[bore,recess],[bore,.009],[bore+.009,0],
    [seatRadius-.012,0],[seatRadius,.01],[seatRadius,.047]]);
  turn(trim,[[seatRadius,.047],[.242,.05],[.27,.063],[.296,.084],
    [.308,.099],[.312,.112],[.312,.123],[.305,.13]]);
  const profile=[[.305,.13],[.325,.132],[.337,.138],[.349,.15],[.365,.176],
    [.384,.224],[.403,.277],[.416,.331]];
  for(let i=0;i<=32;i++){
    const a=-.12+1.22*i/32;
    profile.push([.425*Math.cos(a),.41+.44*Math.sin(a)]);
  }
  turn(cream,profile);
  for(const [r,y,h,m] of [[.211,.773,.076,cream],[.145,.839,.016,slate],[.103,.85,.121,steel]]){
    drum(shell,m,r,y,y+h);
  }
  oval(trim,0,.418,.293,.237,.16,.099);
  for(const s of [-1,1]){
    oval(steel,s*.405,.467,0,.037,.141,.141);
    oval(slate,s*.433,.467,0,.016,.088,.088);
    oval(steel,s*.106,.433,.38,.033,.033,.018);
    oval(mint,s*.139,.626,.291,.041,.041,.022);
  }
  batch(shell);
  shell.traverse(o=>{if(o.isMesh)o.castShadow=o.receiveShadow=true;});
  const base=place(scene,'robot_base_agentic',.745,.036,.94,baseScale,baseScale,baseScale,-.44);
  shade(scene,.745,.94,1.64,1.36,.043,.89);
  const tool=place(scene,'screwdriver_parts',1.237,.033,2.17,.86,.86,.86,-.52);
  enamel(tool,'driver',`
    if(q.x<-.041 || q.z>.086)diffuseColor.rgb=vec3(.35,.334,.29);
    else diffuseColor.rgb=vec3(.94,.475,.038);
  `);
  shade(scene,1.237,2.17,1.17,.53,.038,.62);
  return assembly(scene,{head,torso,arms,base,shadows});
}

function blackboard(scene,wood){
  const board=bay(scene,-43,4.06);
  board.position.y=2.165;
  const slate=artwork(1080,686,c=>{
    const rand=randomStream(42);
    c.fillStyle='#354241';c.fillRect(0,0,1080,686);
    c.lineCap=c.lineJoin='round';
    for(let i=0;i<460;i++){
      c.strokeStyle='rgba(224,220,191,.013)';
      c.lineWidth=2+rand()*22;
      const x=rand()*1170-200,y=rand()*700;
      c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+118,y-47,x+275,y-24);c.stroke();
    }
    function line(points,color='#fff7e5',width=5){
      c.strokeStyle=color;c.lineWidth=width;
      for(let i=0;i<3;i++){
        c.globalAlpha=i===0 ? .73:.25;
        c.beginPath();
        for(const [x,y] of points)c.lineTo(x+rand()*5,y+rand()*5);
        c.stroke();
      }
      c.globalAlpha=1;
    }
    c.font='94px "Segoe Print", "Comic Sans MS", cursive';
    c.fillStyle='#fff6df';c.textAlign='center';
    c.fillText('World Model',540,141,861);
    line([[166,182],[439,174],[767,177],[890,180]]);
    for(const [x,y,w,h] of [[126,393,121,76],[361,295,150,79],[359,493,148,78],[648,395,158,79],[891,295,109,73],[891,492,109,73]]){
      line([[x-w/2,y-h/2],[x+w/2,y-h/2-5],[x+w/2+1,y+h/2],[x-w/2,y+h/2+4],[x-w/2,y-h/2]]);
      for(let i=0;i<3;i++)line([[x-w*.29,y-15+i*14],[x+w*(.15+rand()*.15),y-17+i*14]],'#d4d7c7',3);
    }
    for(const [x,y,u,t] of [[197,385,265,302],[201,412,267,486],[452,294,578,337],
      [453,493,581,449],[739,374,813,298],[742,416,814,489],[359,349,360,436]]){
      const a=Math.atan2(t-y,u-x);
      line([[x,y],[u,t],[u-25*Math.cos(a-.57),t-25*Math.sin(a-.57)],[u,t],[u-25*Math.cos(a+.57),t-25*Math.sin(a+.57)]],'#eedbb6');
    }
    line([[892,545],[890,607],[651,604],[647,460],[632,480],[647,460],[665,481]],'#b6d4c4',4);
    c.fillStyle='#383e39';
    for(let i=0;i<38000;i++)c.fillRect(rand()*1080,rand()*686,rand()*2,rand()*2);
  });
  box(board,wood.shadow,2.66,1.765,.1,0,0,-.034,.015);
  put(board,new T.PlaneGeometry(2.51,1.595),new T.MeshStandardMaterial({map:slate,roughness:1}),0,0,.019);
  for(const s of [-1,1]){
    box(board,wood.rail,.089,1.704,.114,1.29*s,0,.037,.01);
    box(board,wood.rail,2.69,.097,.127,0,.84*s,.036,.01);
    box(board,wood.raised,2.55,.018,.021,0,.795*s,.074);
  }
  box(board,wood.rail,2.785,.064,.225,0,-.856,.128,.01);
  box(board,wood.shadow,.307,.059,.132,.854,-.792,.149,.008);
  box(board,wood.raised,.32,.043,.134,.854,-.741,.149,.008);
  for(const x of [-.956,-.522]){
    put(board,new T.CylinderGeometry(.018,.018,.19,12),solid(x<-.8?0xfff8e9:0xe8ba81),x,-.803,.15).rotation.z=Math.PI/2;
  }
  batch(board);
  board.traverse(o=>{if(o.isMesh)o.castShadow=o.receiveShadow=true;});
}

function workMat(scene){
  const weave=artwork(1200,900,c=>{
    c.fillStyle='#b18c61';c.fillRect(0,0,1200,900);
    const rand=randomStream(9);
    for(let y=0;y<900;y+=5)for(let x=0;x<1200;x+=5){
      const a=rand()*.28;
      c.fillStyle='rgba(255,234,183,'+(.32+a)+')';
      if((x+y)%2)c.fillRect(x,y,4,5);
      else c.fillRect(x,y,5,3);
    }
    for(const n of [6,13,23,30,34]){
      c.strokeStyle=n===13?'#946844':'#ad8258';c.lineWidth=n===13?8:3;
      c.strokeRect(n,n,1200-2*n,900-2*n);
    }
  });
  const mat=group(scene,-.27);
  mat.position.set(-.465,.018,.693);
  const cloth=new T.MeshStandardMaterial({map:weave,bumpMap:weave,bumpScale:.003,roughness:1});
  box(mat,solid(0x9b795a),5.21,.03,3.91,0,0,0,.014).receiveShadow=true;
  const top=put(mat,new T.PlaneGeometry(5.2,3.9),cloth,0,.016,0);
  top.rotation.x=-Math.PI/2;top.receiveShadow=true;
}

function drawings(scene,shade){
  const sheets=group(scene);
  for(const [i,[x,z,angle]] of [[-.748,2.131,.13],[.115,2.22,-.079],[.167,2.187,-.35],[1.42,1.394,.16],[1.513,1.358,.45]].entries()){
    const map=artwork(420,550,c=>{
      c.fillStyle='#fff3d7';c.fillRect(0,0,420,550);
      c.strokeStyle='#705f53';c.lineWidth=3;
      function oval(x,y,w,h){c.beginPath();c.ellipse(x,y,w,h,0,0,tau);c.stroke();}
      function line(x,y,u,t){c.beginPath();c.moveTo(x,y);c.lineTo(u,t);c.stroke();}
      c.lineWidth=1.6;c.strokeRect(18,18,384,514);
      for(let x=60;x<=360;x+=60)line(x,51,x+29,51);
      c.lineWidth=3;
      c.setLineDash([11,8]);line(210,66,210,463);line(43,260,377,260);c.setLineDash([]);
      c.lineWidth=4;
      if(i===4){
        for(const y of [155,360]){
          oval(210,y,95,80);oval(210,y,74,63);oval(210,y,27,22);
          for(let j=0;j<8;j++)oval(210+Math.sin(j*tau/8)*51,y+Math.cos(j*tau/8)*43,7,6);
        }
      }else if(i===0){
        for(const y of [151,358]){
          c.beginPath();c.roundRect(75,y-81,270,156,62);c.stroke();
          for(const side of [-1,1])oval(210+side*123,y,25,51);
        }
        oval(157,155,14,18);oval(263,155,14,18);
        c.beginPath();c.arc(210,166,21,.45,Math.PI-.45);c.stroke();
        c.strokeRect(152,285,116,59);
      }else{
        oval(210,174,104,86);oval(175,185,11,14);oval(245,185,11,14);
        oval(210,319,70,60);
        c.beginPath();c.roundRect(140,389,140,47,19);c.stroke();
        c.strokeRect(197,379,26,10);
        for(const s of [-1,1]){
          oval(210+s*90,330,19,35);c.beginPath();c.roundRect(198+s*69,399,24,48,10);c.stroke();
          line(210+s*88,200,210+s*145,120);line(210+s*45,325,210+s*150,384);
        }
      }
      c.lineWidth=2;line(44,489,255,489);line(44,501,210,501);c.strokeRect(310,470,62,33);
      for(let j=0;j<6;j++)line(33,67+j*9,64+(j%3)*13,67+j*9);
      c.fillStyle='#705f53';c.font='18px serif';c.fillText('0'+(i+1),331,494);
    });
    const page=put(sheets,new T.PlaneGeometry(.62,.812),new T.MeshStandardMaterial({map,roughness:1}),x,.044+i*.003,z);
    page.rotation.set(-Math.PI/2,0,angle);
    shade(scene,x,z,.91,1.09,.04,.5);
  }
  sheets.traverse(o=>{if(o.isMesh)o.receiveShadow=true;});
}

function workbench(scene,wood,{place,shade,light,glow}){
  const bench=bay(scene,65,3.739);
  const cabinet=group(bench);
  const {book,stack,rand}=bookMaker(wood);
  box(cabinet,wood.shadow,2.08,1.19,.05,0,.695,-.33);
  for(const y of [.17,.7,1.23]){
    box(cabinet,wood.rail,2.15,.078,.72,0,y,0,.01);
    box(cabinet,wood.raised,2.15,.025,.046,0,y,.354);
  }
  for(const s of [-1,1]){
    box(cabinet,wood.oak,.09,1.26,.713,s*1.016,.63,0,.008);
    box(cabinet,wood.raised,.097,1.175,.045,s*1.014,.663,.357,.006);
    box(cabinet,wood.rail,.119,.105,.73,s*1.015,.069,0,.009);
  }
  box(cabinet,wood.oak,.056,1.08,.69,-.019,.695,0);
  box(cabinet,wood.rail,2.27,.065,.851,0,1.298,0,.012);
  for(const [x,y,n] of [[-.911,.215,5],[.076,.743,6],[-.922,.743,2]]){
    for(let j=0;j<n;j++){
      const h=.332+rand()*.114;
      book(cabinet,x+j*.125,y+h/2,.072+rand()*.027,.106,h,.36);
    }
  }
  stack(cabinet,-.36,.742,.11,3);
  stack(cabinet,.437,.211,.097,4);
  batch(cabinet);
  cabinet.traverse(o=>{if(o.isMesh)o.castShadow=o.receiveShadow=true;});
  shade(bench,0,.073,3.47,1.65,.014);
  const top=group(bench);top.position.y=1.333;
  place(top,'pink_rose',-.728,0,-.064,.825);
  place(top,'open_notebook',-.083,0,.101,.543,.44,.54,.14);
  const deskLamp=place(top,'desk_lamp_brass',.618,0,-.061,1.16,1.16,1.16,.29);
  deskLamp.traverse(o=>{if(o.isMesh){o.material.metalness=.38;o.material.roughness=.38;}});
  shade(top,-.72,-.06,.46,.4,.007);
  shade(top,.675,-.09,.65,.52,.008);
  glow(top,v(.34,.745,.013),.5,.53);
  return light(top,v(.335,.553,.075),.85,1.58,0xffcd87);
}

export function furnish(scene,models,sill,wood){
  const props=roomProps(models);
  const {place,glow,light,shade}=props;
  place(scene,'spiral_staircase',.97,0,-2.794,4.64,4.04,4.64,-.41);
  shade(scene,.975,-2.77,3.24,3.04,.013);
  blackboard(scene,wood);
  workMat(scene);
  drawings(scene,shade);
  const build=robot(scene,props);
  const lamps=[];
  const wall=singleSconce(models);
  for(const angle of [-81,-12,45,81]){
    const b=bay(scene,angle);
    wall.place(b,'wall_lamp',0,2.06,.295,.599,.824,.557);
    glow(b,v(0,2.413,.567),1.35,.305);
    lamps.push(light(b,v(0,2.477,.679),1.15,2.485,0xffba6c));
  }
  const lamp=place(scene,'pendant_lantern',0,2.467,-1.452,1.361);
  enamel(lamp,'lantern',`
    diffuseColor.rgb=vec3(.236,.104,.033);
    float side=atan(q.z,q.x);
    if(q.y>.089 && q.y<.353 && abs(sin(4.*side))>.106){
      float bulb=1.-smoothstep(.017,.132,length(vec2(q.x*1.8,q.y-.227)));
      diffuseColor.rgb=vec3(.115,.074,.03);
      totalEmissiveRadiance=mix(vec3(.53,.298,.086),vec3(2.1,1.35,.62),bulb);
    }
  `);
  glow(scene,v(0,2.786,-1.154),1.29,.265);
  lamps.push(light(scene,v(0,2.213,-1.34),3.73,5.89,0xffcf8d));
  lamps.push(workbench(scene,wood,props));
  const power=lamps.map(l=>l.intensity);
  const update=(time,elapsed,camera,interactive)=>{
    lamps.forEach((l,i)=>{
      l.intensity=power[i]*(time===0?1:.16+.84*T.MathUtils.smoothstep(elapsed-i*.147,0,.84));
    });
    return build.frame(camera,interactive);
  };
  update.hide=build.hide;
  return update;
}
