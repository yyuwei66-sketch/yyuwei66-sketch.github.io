import * as T from 'three';
import {parlorBays,windowOpen} from './floors.js';
import { arch, box, drum, group, batch, pipe, put, randomStream, ring, polar, tau, v, palette } from './joinery.js';
import { addWoodDisc } from './woodDisc.js';
import { plantGarden } from './garden.js';

function shingles(g,p,r,y,inner,seed) {
  const rand=randomStream(seed);
  drum(g,p.dark,r,y,y+.072,inner);
  ring(g,p.edge,r,y,.006);
  const count=Math.round(tau*r/.048);
  for(let j=0;j<4;j++) {
    const bottom=r-(r-inner)*j/4;
    const top=bottom-(r-inner)/4;
    const slope=Math.atan2(.018,bottom-top);
    for(let i=0;i<count;i++) {
      const angle=(i+(j%2)*.5)*tau/count;
      const a=group(g,angle);
      const width=(bottom+top)*Math.tan(Math.PI/count)*.938;
      const tile=box(a,p.tiles[Math.floor(rand()*p.tiles.length)],width,.009,
        Math.hypot(.018,bottom-top)-.001,0,y+.014+j*.018,(bottom+top)/2+.004);
      tile.rotation.x=slope;
      // Taper every shingle toward the narrow edge of the roof.
      const pos=tile.geometry.attributes.position;
      for(let k=0;k<pos.count;k++) pos.setX(k,pos.getX(k)*(pos.getZ(k)>0?bottom:top)*2/(bottom+top));
      tile.geometry.computeVertexNormals();
    }
  }
  ring(g,p.edge,inner,y+.082,.006);
}

function windowPane(parent,mat,r,h,y,z) {
  const face=new T.Shape();
  face.moveTo(-r,0);
  face.lineTo(r,0);
  face.absarc(0,h,r,0,Math.PI,false);
  face.closePath();
  const geo=new T.ShapeGeometry(face,24);
  const {position,uv}=geo.attributes;
  for(let i=0;i<uv.count;i++) uv.setXY(i,position.getX(i)/(2*r)+.5,position.getY(i)/(h+r));
  return put(parent,geo,mat,0,y,z);
}

// The distant tower uses one wide-angle render from each real bay.
// Sample farther to the side as the viewer moves past its mullions.
async function windowView(name){
  const map=await new T.TextureLoader().loadAsync('./'+name+'.webp');
  map.colorSpace=T.SRGBColorSpace;
  return new T.ShaderMaterial({
    uniforms:{room:{value:map}},toneMapped:false,
    vertexShader:`varying vec2 pane;varying vec3 ray;
      void main(){
        vec4 mv=modelViewMatrix*vec4(position,1.);
        ray=(vec4(mv.xyz,0.)*modelViewMatrix).xyz;
        pane=uv;gl_Position=projectionMatrix*mv;
      }`,
    fragmentShader:`uniform sampler2D room;
      varying vec2 pane;varying vec3 ray;
      void main(){
        vec2 shift=normalize(ray).xy*vec2(.31,.24);
        vec2 at=vec2(.5,.46)+(pane-.5)*vec2(.32,.41)+shift;
        vec3 light=texture2D(room,at).rgb;
        gl_FragColor=vec4(light*vec3(1.12,1.,.86),1.);
        #include <colorspace_fragment>
      }`
  });
}

function casement(frame,p,width,y,h,z,{open=false,view=null,fan=true}={}) {
  const r=width/2;
  if(view)windowPane(frame,view,r+.002,h,y,z-.002);
  arch(frame,p.wood,r+.008,y-.008,y+h,z-.018,.016);
  arch(frame,p.dark,r+.008,y-.007,y+h,z,.013);
  arch(frame,p.edge,r+.008,y,y+h,z+.011,.007);
  arch(frame,p.gold,r+.017,y,y+h,z+.003,.002);
  box(frame,p.wood,width+.06,.016,.055,0,y-.008,z,.004);
  box(frame,p.edge,width+.048,.006,.058,0,y,z,.002);
  if(fan){
    const trim=group(frame);
    // Moulded hood with small stepped imposts at either end of the arch.
    put(trim,new T.TorusGeometry(r+.021,.004,8,48,Math.PI),p.wood,0,y+h,z+.003);
    for(const s of [-1,1]){
      box(trim,p.wood,.029,.011,.036,s*(r+.013),y+h,z,.002);
      box(trim,p.gold,.031,.003,.038,s*(r+.013),y+h+.004,z,.001);
    }
    batch(trim);
    box(frame,p.wood,width+.004,.008,.01,0,y+h,z+.005,.001);
    put(frame,new T.TorusGeometry(r*.51,.0025,6,24,Math.PI),p.edge,0,y+h,z+.006);
    for(const i of [-1,0,1]){
      const a=i*Math.PI/4;
      const start=i ? .5*r : 0;
      pipe(frame,p.edge,[v(start*Math.sin(a),y+h+start*Math.cos(a),z+.006),
        v(r*Math.sin(a),y+h+r*Math.cos(a),z+.006)],i ? .0025 : .0035,2);
    }
  }
  const hinges=[];
  for(const s of [-1,1]) {
    const hinge=group(frame);
    hinge.position.set(s*r,y,z+.011);
    const pane=group(hinge);
    pane.position.x=-s*r;
    const rail=(x,a,b,t)=>box(pane,p.edge,t,b-a,.009,x,(a+b)/2,0);
    rail(0,0,fan?h:h+r,.006);
    rail(s*r*.52,0,fan?h:h+r*.85,.004);
    rail(s*r,0,h,.006);
    for (const height of fan?[0,h/3,2*h/3,h]:[0,h/2,h,h+r*.44]) {
      const w=height<=h?r:Math.sqrt(r*r-(height-h)**2);
      box(pane,p.wood,w,.005,.008,s*w/2,height,0);
    }
    if(!fan)put(pane,new T.TorusGeometry(r,.0045,6,16,Math.PI/2),p.edge,0,h).rotation.z=s<0?Math.PI/2:0;
    for(const yy of [.019,h-.012]) box(frame,p.gold,.009,.02,.012,s*r,y+yy,z+.016,.002);
    hinge.rotation.y=open?s*1.72:0;
    batch(hinge);
    hinges.push({hinge,s});
  }
  return hinges;
}

// Recessed front bays. The door, casements and workshop panels have their
// own origins so the camera sees an opening before passing the facade.
// Replace a sector of the round wall with a recessed arched portal.
function portal(g,p,r,lo,hi,w,base,spring) {
  const gap=Math.asin(w/r), z=Math.sqrt(r*r-w*w);
  drum(g,p.wall,r,lo,hi,r,gap,tau-2*gap,true);
  if(base>lo) box(g,p.wall,2*w,base-lo,.025,0,(base+lo)/2,z-.012);
  const top=new T.Shape();
  top.moveTo(-w,hi); top.lineTo(-w,spring);
  top.absarc(0,spring,w,Math.PI,0,true);
  top.lineTo(w,hi);
  put(g,new T.ExtrudeGeometry(top,{depth:.025,bevelEnabled:false}),p.wall,0,0,z-.025);
  for(const s of [-1,1]) box(g,p.wood,.022,spring-base,.062,s*w,(base+spring)/2,z);
  const soffit=put(g,new T.CylinderGeometry(w,w,.062,48,1,true,Math.PI/2,Math.PI),p.wood,0,spring,z);
  soffit.rotation.x=Math.PI/2;
  return z;
}

function entrance(root,shell,p) {
  const hinge=group(root);
  hinge.position.set(-.092,.113,.458);
  const door=group(hinge);
  door.position.x=.092;
  windowPane(door,p.wood,.093,.232,0,0);
  for(let i=-4;i<=4;i++) {
    const x=i*.0205, height=.232+Math.sqrt(.093**2-x*x);
    box(door,p.wood,.02,height,.014,x,height/2,0,.001);
  }
  arch(door,p.edge,.078,.02,.231,.009,.004);
  box(door,p.edge,.16,.012,.012,0,.024,.011);
  // Recessed letter plate and a hinged brass ring on the moving door.
  box(door,p.gold,.085,.021,.005,0,.098,.011,.002);
  box(door,p.dark,.069,.009,.003,0,.098,.014,.001);
  box(door,p.gold,.068,.006,.003,0,.1,.016,.001).rotation.x=-.24;
  put(door,new T.SphereGeometry(.012,20,12),p.gold,0,.223,.012).scale.z=.48;
  put(door,new T.SphereGeometry(.006,12,8),p.gold,0,.185,.012);
  put(door,new T.TorusGeometry(.019,.0034,8,36),p.gold,0,.204,.02);
  box(door,p.gold,.019,.007,.012,0,.223,.017,.003);
  put(door,new T.SphereGeometry(.009,12,8),p.gold,.067,.13,.017);
  box(door,p.gold,.04,.006,.009,.052,.13,.022,.002);
  batch(hinge);

  arch(shell,p.dark,.105,.104,.345,.456,.018);
  arch(shell,p.edge,.108,.108,.345,.472,.009);
  arch(shell,p.gold,.097,.112,.345,.474,.003);
  // Curved botanical fanlight above the door.
  const fan=new T.Shape();
  fan.moveTo(-.157,.368);
  fan.quadraticCurveTo(-.149,.506,0,.56);
  fan.quadraticCurveTo(.149,.506,.157,.368);
  fan.bezierCurveTo(.116,.434,.068,.47,0,.47);
  fan.bezierCurveTo(-.068,.47,-.116,.434,-.157,.368);
  put(shell,new T.ExtrudeGeometry(fan,{depth:.009,bevelEnabled:false}),p.inlay,0,0,.449);
  for(const s of [-1,1]) {
    const curve=[v(s*.151,.352,.46),v(s*.138,.439,.46),v(s*.083,.517,.46),v(0,.56,.46)];
    pipe(shell,p.wood,curve,.014);
    pipe(shell,p.edge,curve.map(q=>v(q.x,q.y+.004,.474)),.005);
    for(let i=0;i<3;i++) pipe(shell,p.gold,[
      v(s*(.01+i*.041),.466-i*i*.009,.461),v(s*(.027+i*.034),.497-i*i*.011,.461),
      v(s*(.017+i*.047),.548-i*.042,.461)],.003);
  }
  for(let i=0;i<3;i++) box(shell,p.wood,.253-i*.014,.017,.11,0,.07+i*.017,.514-i*.029,.005);
  return hinge;
}

function brackets(g,p,r,lo,hi,count,spread) {
  for(let i=0;i<count;i++) {
    const base=group(g,(i+.5)*tau/count);
    box(base,p.wood,.024,hi-lo,.023,0,(lo+hi)/2,r);
    box(base,p.edge,.009,hi-lo,.009,0,(lo+hi)/2,r+.014);
    box(base,p.edge,.05,.014,.04,0,lo+.008,r);
    for(const s of [-1,1]) {
      const path=[v(0,lo+.02,r+.006),v(s*.013,lo+(hi-lo)*.54,r+.012),
        v(s*spread*.52,hi-.02,r+.009),v(s*spread,hi-.004,r-.008)];
      pipe(base,p.wood,path,.011);
      pipe(base,p.edge,path.map(q=>v(q.x,q.y,q.z+.011)),.0035);
    }
    pipe(base,p.wood,[v(0,hi-.09,r),v(0,hi-.047,r+.017),v(0,hi-.01,r+.065)],.009);
  }
}

function workshop(root,shell,p) {
  const gap=.36, r=.392;
  drum(shell,p.wood,r,1.012,1.27,r,gap,tau-gap*2,true);
  for(let i=0;i<16;i++) {
    const a=i*tau/16;
    if(i===0) continue;
    const panel=group(shell,a);
    box(panel,p.dark,.009,.24,.008,0,1.143,r);
    box(panel,p.edge,.004,.238,.008,0,1.143,r+.003);
  }
  const leaves=[];
  for(const s of [-1,1]) {
    const leaf=group(root);
    drum(leaf,p.wood,.399,1.018,1.264,.399,s<0?-.37:0,.37,true,24);
    const stile=group(leaf,s*.18);
    box(stile,p.edge,.117,.007,.009,0,1.045,.4);
    for(const d of [-1,1]) pipe(stile,p.edge,[
      v(d*.046,1.045,.4),v(d*.064,1.064,.398),v(d*.064,1.216,.398),v(d*.044,1.236,.4)],.0035);
    box(leaf,p.dark,.003,.245,.004,s*.002,1.143,.4);
    batch(leaf);
    leaves.push({leaf,s});
  }
  brackets(shell,p,.407,1.02,1.264,6,.195);
  for(let i=0;i<6;i++) {
    const g=group(shell,(i+.5)*tau/6);
    for(const s of [-1,1]) {
      const leaf=new T.Shape();
      leaf.moveTo(0,0); leaf.lineTo(0,.115); leaf.lineTo(s*.11,.115);
      leaf.quadraticCurveTo(s*.024,.082,0,0);
      put(g,new T.ShapeGeometry(leaf),p.inlay,0,1.141,.415);
      pipe(g,p.gold,[v(0,1.132,.418),v(s*.037,1.217,.419),v(s*.116,1.258,.411)],.004);
      pipe(g,p.gold,[v(0,1.185,.418),v(s*.013,1.225,.419),v(s*.048,1.258,.415)],.002);
    }
  }
  // Hang the lantern beside the jamb instead of across the sightline.
  const bracket=group(shell,-.445);
  for(const [y,r,h,m,top] of [[1.244,.005,.05,p.gold,.005],[1.219,.032,.02,p.gold,.009],
    [1.186,.018,.048,p.light,.026],[1.157,.022,.009,p.gold,.022]]) {
    drum(bracket,m,r,y-h/2,y+h/2,top,0,tau,false,6).position.z=.456;
  }
  for(let i=0;i<6;i++) pipe(bracket,p.gold,[polar(i*tau/6,.019,1.16).add(v(0,0,.456)),
    polar(i*tau/6,.027,1.211).add(v(0,0,.456))],.002,2);
  const lamp = new T.PointLight(0xffa13b,.055,.32);
  lamp.position.copy(polar(-.445,.48,1.184));
  root.add(lamp);
  return leaves;
}

function observatory(root,shell,p) {
  const r=.35, cy=1.555;
  const start=Math.asin(.177/r);
  put(shell,new T.SphereGeometry(r,96,32,0,tau,start,Math.PI/2-start),p.green,0,cy);
  ring(shell,p.gold,r,cy,.009);
  ring(shell,p.wood,r,cy-.014,.011);
  const dome=(a,h,lift=0)=>polar(a,Math.sqrt(Math.max(0,r*r-h*h))+lift,h+cy);
  for(let i=0;i<8;i++) {
    const a=(i+.5)*tau/8;
    const rib=Array.from({length:17},(_,k)=>dome(a,.302*k/16,.004));
    pipe(shell,p.wood,rib,.009,24);
    pipe(shell,p.gold,rib.map(q=>q.clone().add(polar(a,.007,0))),.004,24);
    // Matched pairs of curled copper fronds on the curved panels.
    for(const s of [-1,1]) {
      const curl=[];
      for(let j=0;j<=38;j++) {
        const u=j/38, phase=-Math.PI/2+u*2.65*Math.PI;
        const rad=.061*(1-.88*u);
        curl.push(dome(a+s*(.187+rad*Math.cos(phase)/r),.072+rad*Math.sin(phase),.006));
      }
      pipe(shell,p.gold,curl,.005,38);
      const fern=t=>dome(a+s*(.186-.117*t),.128+.14*t,.006);
      pipe(shell,p.gold,[fern(0),fern(.45),fern(1)],.0026);
      for(let j=0;j<10;j++) {
        const t=j/10;
        const leaf=put(shell,new T.SphereGeometry(1,7,4),j%2?p.inlay:p.gold);
        leaf.position.copy(fern(t));
        leaf.position.add(polar(a+s*.18+(j%2?1:-1)*1.57,.011,0));
        leaf.rotation.order='YXZ';
        leaf.rotation.y=a+s*.18;
        leaf.rotation.x=-.8;
        leaf.rotation.z=(j%2?1:-1)*.87;
        leaf.scale.set(.005,.021-t*.008,.004);
      }
    }
  }
  const crown=group(root);
  crown.position.set(0,1.856,-.18);
  const lid=group(crown);
  lid.position.z=.18;
  put(lid,new T.SphereGeometry(.35,64,12,0,tau,0,start),p.glass,0,-.301);
  for(let i=0;i<10;i++) pipe(lid,p.gold,Array.from({length:10},(_,j)=>{
    const angle=start*j/9;
    return polar(tau*i/10,.351*Math.sin(angle),.351*Math.cos(angle)-.301);
  }),.0045);
  ring(lid,p.wood,.179,0,.01);
  ring(lid,p.gold,.18,.007,.004);
  batch(crown);
  return crown;
}

export async function buildTower(plants) {
  const p=palette();
  const [studyView,observatoryView,...parlorViews]=await Promise.all(
    ['study-bay','observatory-bay',...parlorBays.map(b=>b.view)].map(windowView)
  );
  const root=new T.Group();
  const shell=group(root);
  addWoodDisc(root,.752,.051);
  portal(shell,p,.442,.081,.587,.097,.11,.345);
  portal(shell,p,.381,.648,1.025,.099,.737,.853);
  drum(shell,p.wall,.342,1.323,1.56);
  for(const [radius,y] of [[.446,.11],[.456,.579],[.393,.66],[.412,1.021],[.43,1.261],[.36,1.35]]) {
    drum(shell,p.wood,radius,y-.013,y+.009);
    ring(shell,p.edge,radius,y+.006,.0055);
    ring(shell,p.dark,radius,y-.011,.0045);
  }
  shingles(shell,p,.514,.574,.38,18);
  shingles(shell,p,.478,1.256,.341,45);
  brackets(shell,p,.447,.129,.574,6,.186);
  brackets(shell,p,.345,1.35,1.547,8,.128);
  const door=entrance(root,shell,p);
  let flower;
  for(const [index,{angle,working}] of parlorBays.entries()){
    const f=group(root,T.MathUtils.degToRad(angle));
    const leaves=casement(f,p,.17,.247,.144,.45,{open:!working,view:parlorViews[index]});
    if(working)flower=leaves;
    box(f,p.wood,.207,.042,.061,0,.218,.474,.006);
    box(f,p.edge,.215,.009,.065,0,.234,.476,.003);
  }
  const study=group(root);
  casement(study,p,.191,.737,.116,.394,{open:windowOpen(2)});
  const sliders=workshop(root,shell,p);
  casement(group(root),p,.129,1.395,.154,.35,{open:windowOpen(4),view:observatoryView});
  const lid=observatory(root,shell,p);
  const chimney=group(shell,1.87);
  box(chimney,p.wall,.087,.42,.095,0,.733,.403,.007);
  for(const y of [.699,.92,.941]) box(chimney,p.wood,.108,.016,.109,0,y,.403,.004);
  drum(chimney,p.wood,.039,.95,1.004,.029).position.z=.403;
  ring(chimney,p.edge,.032,1.008,.006).position.z=.403;
  // Deepen the shadow line along the eaves.
  for(const [r,y] of [[.514,.574],[.478,1.256]]) {
    ring(shell,p.dark,r,y-.007,.005);
    ring(shell,p.edge,r+.003,y+.004,.004);
  }
  batch(shell);

  root.traverse(o=>{ if(o.isMesh&&!o.material.transparent) {
    o.castShadow=true;
    o.receiveShadow=true;
  }});
  plantGarden(root,p,plants);
  // Recess the live interior behind the full sweep of the entrance leaf.
  const dark=new T.MeshBasicMaterial({color:0x31170e});
  const doorway=put(root,new T.BoxGeometry(.232,.443,.166),dark,0,.343,.333);
  // The entrance projection is viewed from inside this recess.
  doorway.geometry.scale(-1,1,1);
  const pane=windowPane(study,studyView,.098,.116,.737,.386);
  const workshopView=put(root,new T.PlaneGeometry(.35,.255),p.dark,0,1.14,.352);
  const roofView=put(root,new T.CircleGeometry(.178,96),p.dark,0,1.855);
  roofView.rotation.x=-Math.PI/2;
  function setFlower(open){
    for(const {hinge,s} of flower)hinge.rotation.y=open?s*1.69:0;
  }
  function openFloor(id,k) {
    if(id===1) door.rotation.y=k*1.68;
    if(id===3) for(const {leaf,s} of sliders) leaf.rotation.y=s*k*.36;
    if(id===4) lid.rotation.x=-1.3*k;
  }
  return {root,openFloor,setFlower,openings:[null,doorway,pane,workshopView,roofView]};
}
