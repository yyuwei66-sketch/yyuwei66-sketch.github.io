import * as T from 'three';
import {parlorBays} from './floors.js';
import { arch, batch, box, drum, group, pipe, put, ring, tau, v } from './joinery.js';
import { floorMap, rugMap } from './parlorMaterials.js';

const R=4.6, H=3.86, step=Math.PI/10;
const sill=.94, spring=2.55, radius=1.02;
export function bay(parent,degrees,distance=R*Math.cos(step/2)){
  const g=group(parent,-degrees*Math.PI/180);
  g.translateZ(-distance);
  return g;
}

function panel(g,p,w,h,y,x=0,z=.09) {
  box(g,p.oak,w,h,.035,x,y,z);
  for(const [inset,t,depth,m] of [[0,.033,.018,p.line],[.027,.034,.03,p.raised],[.053,.016,.022,p.shadow]]){
    for(const s of [-1,1]){
      box(g,m,t,h-2*inset,t,x+s*(w/2-inset),y,z+depth);
      box(g,m===p.raised?p.rail:m,w-2*inset,t,t,x,y+s*(h/2-inset),z+depth);
    }
  }
}
function panelledBay(g,p,w){
  box(g,p.oak,w,H,.14,0,H/2,0);
  for(const [y,h,d,m] of [[.08,.16,.21,p.rail],[.175,.035,.24,p.raised],
    [.927,.07,.21,p.shadow],[.99,.062,.27,p.rail],[1.028,.018,.28,p.glint],
    [H-.26,.16,.21,p.rail],[H-.33,.024,.25,p.raised],[H-.155,.06,.27,p.shadow],[H-.08,.12,.34,p.rail]]){
    box(g,m,w+.044,h,d,0,y,.016);
  }
  panel(g,p,w-.18,.535,.54);
  panel(g,p,w-.19,H-1.67,H/2+.35);
}
function pilaster(g,p,x){
  box(g,p.raised,.158,H,.21,x,H/2,.1);
  for(const [y,h,w,d,m] of [[.14,.28,.23,.24,p.rail],[.32,.08,.21,.25,p.raised],
    [.39,.04,.2,.24,p.shadow],[3.35,.084,.19,.25,p.shadow],[3.49,.205,.207,.228,p.raised],
    [3.61,.05,.235,.27,p.shadow],[3.67,.068,.28,.31,p.rail],[3.783,.16,.315,.36,p.raised]]){
    box(g,m,w,h,d,x,y,.095,.008);
  }
  for(const i of [-1,0,1]){
    box(g,p.shadow,.013,2.75,.009,x+i*.036,1.89,.205);
    pipe(g,p.shadow,[v(x,3.394,.21),v(x+i*.026,3.47,.215),v(x+i*.076,3.55,.217)],.009,6);
  }
}

// Match the back of the cutaway to the interior joinery when viewed in the round.
function backPanel(g,p,w){
  const outer=group(g,Math.PI);
  panel(outer,p,w-.21,.55,.55);
  panel(outer,p,w-.21,2.27,2.265);
  for(const [height,thickness] of [[.13,.12],[.96,.08],[3.55,.08],[3.72,.16]]){
    box(outer,p.rail,w+.04,thickness,.087,0,height,.092);
    box(outer,p.raised,w+.042,.022,.104,0,height+thickness/2,.093);
  }
  box(outer,p.raised,.085,H,.092,w*.5,H/2,.094);
}

function windowFrame(g,p){
  const w=R*Math.sin(step), r=radius;
  const outside=group(g,Math.PI);
  outside.position.z=-.16;
  for(const [dr,t,z,m] of [[.024,.055,.03,p.rail],[.096,.023,.02,p.shadow],[.136,.03,.048,p.raised]]){
    arch(outside,m,r+dr,sill,spring,z,t);
  }
  for(const s of [-1,1]){
    box(outside,p.rail,.18,.08,.14,s*1.09,spring,.056,.01);
    box(outside,p.raised,.128,H,.16,s*(w-.04),H/2,.04);
    box(outside,p.shadow,.115,.45,.3,s*.79,.53,.17,.012);
    pipe(outside,p.rail,[v(s*.79,.27,.12),v(s*.79,.52,.24),v(s*.79,.66,.49)],.043);
  }
  box(outside,p.rail,2.62,.07,.31,0,.892,.13,.012);
  box(outside,p.oak,2.32,.27,.51,0,.663,.334,.012);
  for(const y of [.55,.786])box(outside,p.rail,2.38,.055,.54,0,y,.346,.01);
  const outline=new T.Shape();
  outline.moveTo(-w,0);outline.lineTo(w,0);outline.lineTo(w,H);outline.lineTo(-w,H);outline.closePath();
  const hole=new T.Path();
  hole.moveTo(-r,sill);hole.lineTo(-r,spring);hole.absarc(0,spring,r,Math.PI,0,true);
  hole.lineTo(r,sill);hole.closePath();outline.holes.push(hole);
  put(g,new T.ExtrudeGeometry(outline,{depth:.24,bevelEnabled:false,curveSegments:40}),p.oak,0,0,-.16);
  for(const [offset,t,z,m] of [[0,.053,.074,p.rail],[.061,.026,.093,p.line],[.097,.053,.108,p.raised],
    [.155,.024,.103,p.shadow],[.184,.019,.109,p.rail],[-.015,.026,-.14,p.raised]]){
    arch(g,m,r+offset,sill,spring,z,t);
  }
  for(const s of [-1,1]){
    box(g,p.rail,.26,.075,.15,s*(r+.08),spring,.11,.009);
    box(g,p.glint,.28,.025,.163,s*(r+.08),spring+.04,.11);
  }
  box(g,p.rail,.19,.19,.12,0,3.662,.137,.02);
  box(g,p.shadow,2.55,.11,.38,0,sill-.08,.105,.009);
  box(g,p.rail,2.67,.074,.57,0,sill-.013,.155,.014);
  box(g,p.raised,2*r,.087,.12,0,spring,-.05,.009);
  put(g,new T.TorusGeometry(.52,.026,8,48,Math.PI),p.rail,0,spring,-.036);
  for(const i of [-1,0,1]){
    const a=i*Math.PI/4;
    pipe(g,p.raised,[i?v(.52*Math.sin(a),spring+.52*Math.cos(a),-.045):v(0,spring,-.045),
      v(r*Math.sin(a),spring+r*Math.cos(a),-.045)],i?.025:.042,2);
  }
}

function casements(g,p,view) {
  const leaves=[];
  const glass=new T.MeshPhysicalMaterial({color:0xffefc9,transparent:true,opacity:.17,roughness:.18,side:T.DoubleSide,depthWrite:false});
  for(const s of [-1,1]){
    const hinge=group(g);
    hinge.position.set(s*radius,sill,-.102);
    const h=spring-sill;
    for(const i of [0,.5,1])box(hinge,p.raised,i===.5?.034:.065,h,.068,-s*radius*i,h/2,0,.006);
    for(const i of [0,1,2,3])box(hinge,p.rail,radius,(i%3)?.034:.067,.066,-s*radius*.5,i*h/3,0,.006);
    for(const y of [.19,1.38])drum(hinge,p.brass,.023,y,y+.12).position.z=.043;
    pipe(hinge,p.brass,[v(-s*.98,.67,.035),v(-s*.965,.703,.105),v(-s*.965,.84,.105),v(-s*.98,.87,.035)],.015);
    batch(hinge);
    hinge.traverse(o=>{if(o.isMesh)o.castShadow=o.receiveShadow=true;});
    put(hinge,new T.PlaneGeometry(radius,h),glass,-s*radius*.5,h/2);
    leaves.push({s,hinge});
  }
  // The distant canopy stays beyond the hinges, clipped to the masonry reveal.
  const outdoor=new T.MeshBasicMaterial({map:view,toneMapped:false});
  const sky=put(g,new T.PlaneGeometry(72,40.5),outdoor,2.9,2.71,-2.55);
  sky.geometry.attributes.uv.array.forEach((value,i,array)=>{array[i]=(value-.5)*5+.5;});
  view.wrapS=view.wrapT=T.MirroredRepeatWrapping;
  // Only the opening should show sky, even from the edges of the orbit.
  sky.material.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec3 skyPosition;\n'+shader.vertexShader.replace('#include <worldpos_vertex>',
      'skyPosition=(modelMatrix*vec4(position,1.)).xyz;');
    shader.fragmentShader='varying vec3 skyPosition;uniform mat4 localFrame;\n'+shader.fragmentShader
      .replace('#include <map_fragment>',`
      #include <map_fragment>
      vec3 a=(localFrame*vec4(cameraPosition,1.)).xyz, b=(localFrame*vec4(skyPosition,1.)).xyz;
      vec3 q=mix(a,b,a.z/(a.z-b.z));
      if(a.z<=0.||q.y<.88||length(vec2(q.x,max(0.,q.y-2.55)))>1.07)discard;
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.,.92,.65),.22);`);
    shader.uniforms.localFrame={value:g.matrixWorld.clone().invert()};
  };
  return {leaves,sky};
}

export function buildRoom(scene,p,view){
  const shell=group(scene);
  const width=2*R*Math.sin(step/2);
  for(let i=0;i<10;i++){
    if(i===1||i===2)continue;
    const b=bay(shell,-81+i*18);
    panelledBay(b,p,width);
    backPanel(b,p,width);
    if([3,4,5,6].includes(i))pilaster(b,p,-width/2);
  }
  const windowBay=bay(scene,-180-parlorBays.find(b=>b.working).angle,R*Math.cos(step));
  const frame=group(windowBay);
  windowFrame(frame,p);
  const closedWall=group(scene);
  for(const i of [1,2]){
    const b=bay(closedWall,-81+i*18);
    panelledBay(b,p,width);
    backPanel(b,p,width);
  }
  for(const section of [frame,closedWall]){
    batch(section);
    section.traverse(o=>{if(o.isMesh)o.receiveShadow=true;});
  }
  for(const s of [-1,1])pilaster(bay(shell,s*90,R),p,0);

  // The cutaway ceiling retains its rim, radial timbers and an open stair landing.
  const edge=group(shell);
  edge.rotation.y=Math.PI/2;
  for(const [y,h,t,m] of [[H-.13,.064,.19,p.shadow],[H,.185,.215,p.rail],[H+.1,.038,.235,p.raised]]){
    put(shell,new T.TorusGeometry(R-t/2,t/2,8,112,Math.PI),m,0,y).rotation.x=-Math.PI/2;
    drum(edge,m,R,y-h/2,y+h/2,R,0,Math.PI,true,120);
    drum(edge,m,R-t,y-h/2,y+h/2,R-t,0,Math.PI,true,120);
    const lip=put(shell,new T.RingGeometry(R-t,R,120,1,0,Math.PI),m,0,y+h/2);
    lip.rotation.x=-Math.PI/2;

    lip.material.side=T.DoubleSide;
  }
  const rafters=group(scene);
  for(let i=-5;i<=5;i++){
    const beam=group(rafters,i*step);
    const near=1.54,far=R-.09;
    if(i===-1||i===-2)continue;
    box(beam,p.rail,.15,.215,far-near,0,H-.014,-(near+far)/2,.009);
    box(beam,p.shadow,.134,.027,far-near,0,H-.122,-(near+far)/2);
  }
  const crown=group(rafters,Math.PI/2);
  drum(crown,p.rail,1.56,H-.12,H+.09,1.56,0,Math.PI,true);
  drum(crown,p.shadow,1.37,H-.12,H+.09,1.37,0,Math.PI,true);
  for(const y of [H+.09,H-.12]){
    put(rafters,new T.RingGeometry(1.37,1.56,90,1,0,Math.PI),p.raised,0,y).rotation.x=-Math.PI/2;
  }
  p.raised.side=p.shadow.side=p.rail.side=T.DoubleSide;
  for(const s of [-1,1]){
    box(rafters,p.raised,.19,.21,.046,s*1.465,H-.015,0);
    box(shell,p.raised,.25,.24,.11,s*(R-.11),H-.02,0);
  }
  const cheeks=group(scene);
  // Low, tapered cheeks on the exposed cut edges.
  for(const sign of [-1,1]){
    const at=(a,r,y)=>v(sign*r*Math.cos(a),y,.85*r*Math.sin(a));
    for(let i=0;i<38;i++){
      const a=(i+.5)*.735/38;
      const y=.135+.91*(1-a/.735)**2;
      const post=group(cheeks,-sign*Math.atan(Math.tan(a)/.85));
      post.position.copy(at(a,R-.105,0));
      box(post,p.oak,.182,y,.098,0,y/2,0);
    }
    const capping=Array.from({length:81},(_,i)=>at(i*.735/80,R-.105,.164+.91*(1-i/80)**2));
    const top=new T.BufferGeometry(),positions=[],uv=[],indices=[];
    capping.forEach((point,i)=>{
      for(const r of [R-.009,R-.201]){
        const q=at(i*.735/80,r,point.y);
        positions.push(q.x,q.y,q.z);uv.push(i/80,r>R-.1?1:0);
      }
      if(i){const j=2*i;indices.push(j-2,j-1,j,j,j-1,j+1);}
    });
    top.setIndex(indices);
    top.setAttribute('position',new T.Float32BufferAttribute(positions,3));
    top.setAttribute('uv',new T.Float32BufferAttribute(uv,2));top.computeVertexNormals();
    put(cheeks,top,p.rail);
    for(const r of [R-.006,R-.203]){
      const curve=Array.from({length:30},(_,i)=>at(i*.735/29,r,.169+.91*(1-i/29)**2));
      pipe(cheeks,p.rail,curve,.034,48);
    }
    const cap=group(cheeks,-sign*.79);
    cap.position.copy(at(.735,R-.105,.096));
    box(cap,p.rail,.224,.2,.055,0,0,0,.008);
  }
  batch(cheeks);
  cheeks.traverse(o=>{if(o.isMesh)o.receiveShadow=true;});
  batch(rafters);
  batch(shell);
  shell.traverse(o=>{if(o.isMesh)o.receiveShadow=true;});
  const {leaves,sky}=casements(windowBay,p,view);

  const deck=group(scene);
  deck.scale.z=.85;
  drum(deck,p.shadow,R,-.224,-.02,R,0,tau,true,160);
  ring(deck,p.rail,R,-.16,.045);ring(deck,p.raised,R,-.05,.053);
  const deckSurface=put(deck,new T.CircleGeometry(R,160),
    new T.MeshStandardMaterial({map:floorMap(),color:0xd8b18e,roughness:.69}));
  deckSurface.rotation.x=-Math.PI/2;deckSurface.receiveShadow=true;
  const lip=put(deck,new T.RingGeometry(R-.21,R+.01,160),p.rail,0,.012);
  lip.rotation.x=-Math.PI/2;lip.receiveShadow=true;
  ring(deck,p.shadow,R-.21,.01,.012);
  // Keep the semicircle under the back wall full-depth.
  for(const o of deck.children){
    const geo=o.geometry.clone();
    geo.applyMatrix4(new T.Matrix4().makeRotationFromEuler(o.rotation));
    const a=geo.attributes.position;
    for(let i=0;i<a.count;i++)if(a.getZ(i)<0)a.setZ(i,a.getZ(i)/deck.scale.z);
    o.geometry=geo;o.rotation.set(0,0,0);
  }
  const rug=group(scene,.17);rug.position.set(.13,.018,.64);
  const carpet=put(rug,new T.PlaneGeometry(5.1,3.92),new T.MeshStandardMaterial({map:rugMap(),roughness:1}));
  carpet.rotation.x=-Math.PI/2;carpet.receiveShadow=true;
  const fringe=group(rug);
  for(const s of [-1,1])for(let i=0;i<196;i++)
    box(fringe,p.glint,.085,.008,.012,s*2.575,-.005,-1.925+i*.0197);
  batch(fringe);
  return {cheeks,closedWall,windowBay,leaves,rug,carpet,rafters,sky,deckSurface};
}

// Fill the normally unseen side of a cutaway when looking in from the bay.
export function entryWalls(scene,p){
  const wall=group(scene);
  wall.scale.z=.85;
  for(let i=0;i<10;i++)panelledBay(bay(wall,99+i*18),p,2*R*Math.sin(step/2));
  const ceiling=group(scene);
  ceiling.scale.z=.85;
  const cap=put(ceiling,new T.CircleGeometry(4.67,96),p.rail,0,H+.012,0);
  cap.rotation.x=Math.PI/2;
  for(let i=-4;i<=4;i++){
    const beam=group(ceiling,i*step);
    box(beam,p.rail,.15,.19,3,0,H-.012,2.995,.009);
  }
  ring(ceiling,p.rail,1.46,H-.046,.085);
  batch(wall);batch(ceiling);
  wall.visible=ceiling.visible=false;
  return {wall,ceiling};
}

// Room-facing side of the entrance, built at the same axis as the tower door.
function entrance(g,p){
  const lintel=2.04, radius=.864;
  box(g,p.oak,2*R*Math.sin(step)+.035,H,.15,0,H/2,0);
  const leaf=new T.Shape();
  leaf.moveTo(-radius,0);leaf.lineTo(-radius,lintel);
  leaf.absarc(0,lintel,radius,Math.PI,0,true);
  leaf.lineTo(radius,0);leaf.closePath();
  put(g,new T.ExtrudeGeometry(leaf,{depth:.073,bevelEnabled:false,curveSegments:48}),p.shadow,0,.018,.081);
  for(let i=-4;i<=4;i++){
    const x=i*.188;
    const plank=new T.Shape();
    const profile=q=>lintel+Math.sqrt(radius**2-q*q);
    plank.moveTo(x-.092,0);plank.lineTo(x+.092,0);
    for(let i=0;i<=8;i++){
      const u=x+.092-.023*i;
      plank.lineTo(u,profile(u));
    }
    plank.closePath();
    const board=new T.ExtrudeGeometry(plank,{depth:.026,bevelEnabled:false});
    const {position,uv}=board.attributes;
    // ExtrudeGeometry defaults to world coordinates. Sample a different strip
    // of the veneer on each board, keeping the whole arch inside the texture.
    const strip=.5+.22*Math.sin(i*2.31);
    for(let j=0;j<uv.count;j++){
      uv.setXY(j,strip+(position.getX(j)-x)*2.7,position.getY(j)/(lintel+radius));
    }
    put(g,board,p.oak,0,.023,.151);
  }
  for(const [r,z,t,m] of [[1.036,.124,.071,p.shadow],[.988,.179,.059,p.raised],[.933,.214,.02,p.brass],
    [.889,.177,.046,p.line],[.808,.19,.037,p.rail],[.747,.189,.012,p.raised]]){
    arch(g,m,r,.023,lintel+.02,z,t);
  }
  for(const s of [-1,1]){
    box(g,p.rail,.23,.262,.246,s*.962,.145,.153,.01);
    box(g,p.raised,.235,.06,.255,s*.962,.29,.155,.009);
    box(g,p.rail,.23,.089,.231,s*.962,lintel+.02,.158,.012);
    pilaster(g,p,s*1.272);
  }
  for(const y of [.153,2.038])box(g,p.rail,1.6,.086,.064,0,y,.195,.009);
  box(g,p.raised,1.775,.052,.396,0,.027,.177,.012);
  for(const y of [.44,1.935]){
    box(g,p.line,.258,.057,.047,.736,y,.218,.01);
    drum(g,p.brass,.027,y-.079,y+.079).position.set(.852,y,.251);
    for(const x of [.638,.75])put(g,new T.SphereGeometry(.015,12,8),p.brass,x,y,.246);
  }
  const lock=group(g);
  lock.position.set(-.601,1.093,.204);
  box(lock,p.brass,.123,.338,.046,0,0,0,.018);
  put(lock,new T.TorusGeometry(.067,.014,8,40),p.brass,0,.061,.037);
  put(lock,new T.SphereGeometry(.067,24,16),p.brass,0,.061,.093);
  box(lock,p.brass,.247,.037,.054,.135,.059,.129,.014);
  put(lock,new T.SphereGeometry(.029,16,12),p.brass,.254,.059,.129);
  put(lock,new T.CircleGeometry(.019,24),p.line,0,-.065,.024);
  box(lock,p.line,.021,.052,.008,0,-.097,.023);
  // A leaded fanlight echoes the leaf veins above the exterior arch.
  const glass=new T.MeshStandardMaterial({color:0xb7d589,emissive:0x948344,roughness:.32});
  const fan=new T.Shape();
  const edge=1.013;
  fan.moveTo(-edge,2.695);
  fan.quadraticCurveTo(0,4.326,edge,2.695);
  fan.quadraticCurveTo(0,3.493,-edge,2.695);
  put(g,new T.ShapeGeometry(fan,48),glass,0,0,.119);
  const at=(x,span)=>v(edge*x,2.695+span*(1-x*x),.139);
  put(g,new T.TorusGeometry(.083,.011,8,48),p.brass,0,3.281,.165);
  put(g,new T.CircleGeometry(.075,48),new T.MeshStandardMaterial({color:0xf5c593,emissive:0xba6c30}),0,3.281,.157);
  for(const [h,r,m] of [[.843,.05,p.rail],[.813,.02,p.brass],[.358,.036,p.rail],[.399,.019,p.brass]]){
    pipe(g,m,Array.from({length:25},(_,i)=>at(i/12-1,h)),r,40);
  }
  for(const s of [-1,1])for(const x of [0,.365,.675]){
    const a=at(s*x,.399),b=at(s*(x+.172),.816);
    pipe(g,p.brass,[a,a.clone().lerp(b,.53).add(v(s*.047,0,0)),b],.014);
  }
  batch(g);
}

// Complete the cutaway only for the ground-floor walk-in. The deck's front
// half is an ellipse, so apply its depth to the walls and ceiling as a unit.
export function encloseParlor(root,p,view,garden,wall){
  const room=group(root);
  const front=group(room);front.scale.z=.85;
  const width=2*R*Math.sin(step/2);
  entrance(bay(front,180,R*Math.cos(step)),p);
  for(const s of [-1,1]){
    for(const a of [27,81]){
      const b=bay(front,180+s*a);
      panelledBay(b,p,width);
      batch(b);
      if(a===27){
        wall.place(b,'wall_lamp',0,2.142,.304,.63,.86,.56);
        wall.glow(b,v(0,2.57,.567),1.025,.317);
        const pos=b.localToWorld(v(0,2.556,.791));
        wall.light(root,root.worldToLocal(pos),1.3,2.64,0xffbc74);
      }
    }
  }
  for(const {angle,working} of parlorBays){
    if(working)continue;
    const frame=bay(front,180-angle,R*Math.cos(step));
    const casing=group(frame);
    windowFrame(casing,p);batch(casing);
    const {leaves}=casements(frame,p,view);
    for(const {hinge,s:side} of leaves)hinge.rotation.y=-side*1.72;
    // Reuse the potted roses, leaving the animated petals at the main window.
    for(const plant of garden.children){
      if(!plant.isInstancedMesh){
        const rose=plant.clone();rose.position.y+=.161;frame.add(rose);
      }
    }
  }
  const ceiling=group(room);
  const timber=p.rail.clone();timber.side=T.DoubleSide;
  const disk=new T.Shape();
  for(let i=0;i<160;i++){
    const a=tau*i/160,y=Math.sin(a)*4.64;
    disk[i?'lineTo':'moveTo'](4.64*Math.cos(a),y<0?y*.85:y);
  }
  disk.closePath();
  const hole=new T.Path();
  hole.absarc(.99,2.845,1.103,0,tau,true);
  disk.holes.push(hole);
  const boards=new T.ShapeGeometry(disk,64);
  const {position,uv}=boards.attributes;
  for(let i=0;i<uv.count;i++)uv.setXY(i,.5+position.getX(i)/9.28,.5+position.getY(i)/9.28);
  put(ceiling,boards,timber,0,H+.052,0).rotation.x=-Math.PI/2;
  const well=group(ceiling);
  well.position.set(.99,H,-2.845);
  ring(well,p.rail,1.105,-.084,.057);
  drum(well,p.shadow,1.107,-.08,.58,1.107,0,tau,true);
  drum(well,p.line,1.11,.56,.59);
  const joists=group(front);
  for(let i=-4;i<=4;i++){
    const beam=group(joists,i*step);
    box(beam,p.rail,.15,.214,3,0,H-.014,2.995,.009);
    box(beam,p.shadow,.134,.027,3,0,H-.122,2.995);
  }
  for(const [r,h,t,m] of [[1.464,H-.021,.091,p.rail],[1.465,H-.096,.031,p.raised],[4.423,H-.092,.067,p.shadow]]){
    put(joists,new T.TorusGeometry(r,t,10,96,Math.PI),m,0,h).rotation.x=Math.PI/2;
  }
  batch(joists);batch(ceiling);
  room.visible=false;
  return room;
}
