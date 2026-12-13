import * as T from 'three';
import {parlorBays} from './floors.js';
import {arch, batch, box, drum, group, pipe, polar, put, randomStream, tau, v} from './joinery.js';

// Shared curved sheets. The vertex tint keeps the folds visible at tower scale.
function blade(cols,rows,sample){
  const geo=new T.PlaneGeometry(1,1,cols,rows),pos=geo.attributes.position;
  const rgb=[];
  for(let i=0;i<pos.count;i++){
    const [x,y,z,shade]=sample(2*pos.getX(i),pos.getY(i)+.5);
    pos.setXYZ(i,x,y,z);
    rgb.push(shade,shade,shade);
  }
  geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
  geo.computeVertexNormals();
  return geo;
}

export function plantGarden(parent,p,plants) {
  const rand=randomStream(141);
  const blush={'Blush porcelain':0xf08eac,'Shell pink':0xec739d,'Warm ivory':0xff9cb8};
  plants.getObjectByName('rose').traverse(node=>{
    const m=node.material;
    if(m && blush[m.name]) {
      m.color.set(blush[m.name]);
      m.roughness=.9;
    }
  });
  const turf=new T.MeshStandardMaterial({color:0x4d6318});
  const path=new T.MeshStandardMaterial({color:0xb88757});
  const bed=group(parent);
  drum(bed,turf,.744,.009,.058,.73);
  drum(bed,path,.732,.056,.059,.732,-.134,.268);
  const stone=new T.MeshStandardMaterial({color:0xd3b28a,roughness:1});
  for(let i=0;i<6;i++){
    const z=.482+i*.041;
    box(bed,stone,z*.216,.009,.038,.003*Math.sin(i*2),.06,z,.004).rotation.y=.022*Math.cos(i);
  }
  arch(bed,p.wood,.12,.054,.244,.648,.006);
  arch(bed,p.wood,.12,.054,.244,.676,.006);
  for(let i=0;i<=10;i++) {
    const a=Math.PI*i/10;
    pipe(bed,p.edge,[v(.12*Math.cos(a),.244+.12*Math.sin(a),.645),
      v(.12*Math.cos(a),.244+.12*Math.sin(a),.678)],.003,2);
  }
  batch(bed);
  function plant(name,angle,radius,y,size,rotation=0) {
    const model=plants.getObjectByName(name).clone();
    model.position.copy(polar(angle,radius,y));
    model.rotation.y=angle+rotation;
    model.scale.setScalar(size);
    parent.add(model);
    return model;
  }
  const windows=parlorBays.map(({angle})=>T.MathUtils.degToRad(angle));
  const borders=[[.74,.616,.188],[1.47,.545,.15],[2.51,.59,.192],[2.97,.565,.14]];
  for(const a of windows)plant('rose',a,.487,.237,.137,a*.18);
  for(const s of [-1,1]) {
    plant('tree',1.46*s,.622,.057,.454,-1.46*s).scale.z*=1.8;
    plant('rose',s*.411,.585,.059,.246,s*.7);
    plant('rose',s*1.12,.535,.061,.173,s);
    plant('tree',s*2.04,.608,.057,s<0?.56:.49,-s*1.8);
    plant('tree',s*1.16,.654,.057,s<0?.26:.32,-s*1.45);
    for(const [a,d,h] of borders)
      plant('rose',s*a,d,.059,h,s*a*.6);
  }
  // A ground cover of individual leaves and small flowers in one draw per shape.
  const leaf=blade(4,5,(u,t)=>{
    const w=.012+Math.sin(Math.PI*t)**.86;
    return [u*w,2*t-1,.21*w*Math.abs(u)+.19*t*t,.52+.36*t+(u===0?.15:0)];
  });
  const tissue=new T.MeshStandardMaterial({side:T.DoubleSide,vertexColors:true,roughness:.82});
  const leaves=new T.InstancedMesh(leaf,tissue,7200);
  const flowers=new T.InstancedMesh(new T.IcosahedronGeometry(1,1),turf.clone(),1300);
  const floret=blade(3,3,(u,t)=>[u*(.14+.83*Math.sin(2.6*t)),t*(1-.23*u*u),.29*t*t,.7+.3*t]);
  const meadow=new T.InstancedMesh(floret,tissue,4800);
  const wild=randomStream(361);
  const face=new T.Matrix4();
  let m=0;
  leaves.material.color.set(0xffffff);
  flowers.material.color.set(0xffffff);
  const item=new T.Object3D();
  const color=new T.Color();
  let l=0,f=0;
  function sprig(x,y,z,size) {
    for(let j=0;j<6;j++) {
      const a=rand()*tau, h=(.012+rand()*.033)*size;
      item.position.set(x+Math.sin(a)*h*.5,y+h*.32,z+Math.cos(a)*h*.5);
      item.rotation.set(.35+rand(),a,.16,'YXZ');
      item.scale.set(h*.33,h*.8,h*.65);
      item.updateMatrix();
      leaves.setMatrixAt(l,item.matrix);
      leaves.setColorAt(l++,color.setHSL(.207+rand()*.066,.38+rand()*.32,.105+rand()*.145));
    }
    const drift=Math.sin(27*x+9*z)+Math.sin(38*z-8*x);
    if(rand()<.36+.22*drift || size<.6) {
      const r=(.006+rand()*.006)*size;
      item.position.set(x,y+.03*size,z);
      item.scale.setScalar(.24*r);
      item.updateMatrix();
      flowers.setMatrixAt(f,item.matrix);flowers.setColorAt(f++,color.set(0xf4b451));
      face.makeRotationFromEuler(new T.Euler(-.58-wild()*.82,Math.atan2(x,z),wild()*tau,'YXZ'));
      face.setPosition(item.position);
      color.set(rand()<.45+.16*drift ? 0xfff1d4 : 0xffaac2);
      for(let k=0;k<5;k++){
        item.position.set(0,0,0);item.rotation.set(0,0,k*tau/5);
        item.scale.set(.43*r,r,r);item.updateMatrix();
        meadow.setMatrixAt(m,item.matrix.premultiply(face));meadow.setColorAt(m++,color);
      }
    }
  }
  for(let i=0;i<800;i++) {
    const a=.175+rand()*(tau-.35),r=.46+rand()*.245;
    sprig(r*Math.sin(a),.056,r*Math.cos(a),.68+rand()*.62);
  }
  for(let i=0;i<28;i++) {
    const a=i*Math.PI/27;
    sprig(.119*Math.cos(a),.233+.12*Math.sin(a),.679,.39);
  }
  parent.add(leaves,flowers,meadow);

  // Overlapping curled petals, deepest blush nearest the centre.
  const petal=blade(6,5,(u,t)=>{
    const w=.12+.91*Math.sin(2.16*t);
    const rim=t**4;
    return [u*w,t*(1-.24*u*u)+rim*.042*Math.cos(u*7),
      .29*u*u*w+.32*t*t-.24*rim+.06*u*t,.42+.58*t];
  });
  const petals=new T.InstancedMesh(petal,tissue,4800);
  const heart=new T.Color(0xd7577a),outer=new T.Color(0xffd1d5);
  const bloomRand=randomStream(222);
  let n=0;
  function rose(x,y,z,r,turn) {
    const tilt=y>.34?.09+rand()*.52:.46+rand()*.74;
    const anchor=new T.Matrix4().makeRotationFromEuler(new T.Euler(-tilt,turn,bloomRand()*tau,'YXZ'));
    anchor.setPosition(x,y,z);
    const tint=rand(),open=.82+.3*bloomRand();
    for(let k=0;k<20;k++) {
      const a=k*2.4,t=k/19,base=r*(.035+.23*t);
      item.position.set(-Math.sin(a)*base,Math.cos(a)*base,-r*.13);
      item.rotation.set(1.62-t*open*1.39,.22*bloomRand(),a,'ZYX');
      item.scale.set(r*(.21+.34*t),r*(.63+.27*t+.1*bloomRand()),r*(.45+.5*t));
      item.updateMatrix();
      petals.setMatrixAt(n,item.matrix.premultiply(anchor));
      petals.setColorAt(n++,color.lerpColors(heart,outer,t*(.8+tint*.2)));
    }
  }
  for(const s of [-1,1]) {
    for(let j=0;j<14;j++) {
      const a=s*(.235+rand()*.38), d=.55+rand()*.12;
      rose(Math.sin(a)*d,.15+rand()*.048,Math.cos(a)*d,.018+rand()*.013,a);
    }
    for(const [a,d,h] of borders) {
      for(let j=0;j<9;j++) {
        const angle=s*(a+(rand()-.5)*.24),r=d+(rand()-.5)*.095;
        const y=.06+h*(.36+rand()*.23);
        const pos=polar(angle,r,y);
        sprig(pos.x,y-.023,pos.z,.75);
        rose(pos.x,y,pos.z,.012+rand()*.009,angle);
      }
    }
  }
  const canes=group(parent),stem=new T.MeshStandardMaterial({color:0x51632a});
  function shoot(points,thick,clusters){
    const curve=new T.CatmullRomCurve3(points);
    const length=curve.getLength();
    put(canes,new T.TubeGeometry(curve,Math.ceil(length/.009),thick,6),stem);
    let side=1;
    for(let t=.012/length;t<1;t+=(.011+rand()*.011)/length){
      const base=curve.getPointAt(t),a=Math.atan2(base.x,base.z);
      side*=-1;
      const h=(.014+rand()*.012)*(1-.54*t**5);
      for(const sign of [side,-side]){
        const tilt=sign*(.74+rand()*.84);
        item.rotation.set(-.18-rand()*.5,a,-tilt,'YXZ');
        item.position.set(0,h*.85,0).applyQuaternion(item.quaternion).add(base);
        item.scale.set(h*.51,h,h*.76);
        item.updateMatrix();
        leaves.setMatrixAt(l,item.matrix);
        leaves.setColorAt(l++,color.setHSL(.21+rand()*.065,.48+rand()*.28,.13+rand()*.11+.10*t**5));
      }
    }
    for(const t of clusters){
      const base=curve.getPointAt(t),a=Math.atan2(base.x,base.z);
      for(const s of [0,-1,1]){
        const bud=s!==0&&rand()<.45;
        const end=base.clone().add(polar(a+s*1.03,s?.041:.024,.012+s*.014));
        pipe(canes,stem,[base,base.clone().lerp(end,.5),end],.0017,3);
        if(bud){
          item.position.copy(end);item.rotation.set(.42,a,-s*.52,'YXZ');
          item.scale.set(.006,.011,.006);item.updateMatrix();
          flowers.setMatrixAt(f,item.matrix);flowers.setColorAt(f++,color.set(0xed87a0));
        }else rose(end.x,end.y,end.z,s?.012+rand()*.005:.019+rand()*.006,a+s*.61);
      }
    }
  }
  // The canes follow the wall, curl over the projecting tiles and fork at the sill.
  for(const s of [-1,1]){
    const at=(a,r,y)=>polar(s*a,r,y),left=s<0;
    const fork=at(left?.62:.51,.411,.691);
    const crown=at(left?.49:.83,.408,left?.88:.84);
    shoot([at(.52,.553,.064),at(.47,.477,.214),at(left?.57:.42,.469,.335),
      at(left?.46:.59,.464,.47),at(.56,.493,.542),at(.6,.534,.58),
      at(.63,.486,.622),at(.64,.417,.661),fork],.0054,[.28,.52,.71,.91]);
    shoot([fork,at(.36,.415,.71),at(.22,.421,.696),at(left?-.08:.11,.42,.724)],.0026,[.37]);
    shoot([fork,at(left?.7:.63,.403,.773),crown,at(left?.59:.72,.426,.997),
      at(left?.79:.53,.431,1.04),at(left?.88:.48,.41,left?1.134:1.078)],.0038,[.14,.44,.72]);
    shoot(left?[crown,at(.38,.407,.938),at(.19,.411,.986),at(-.04,.421,1.004)]:
      [crown,at(1.04,.406,.865),at(1.13,.409,.934),at(1.3,.405,.962)],.0024,[.42]);
  }
  batch(canes);
  for(const angle of windows)for(let j=-2;j<=2;j++){
    const a=angle+j*.072+(rand()-.5)*.021;
    rose(Math.sin(a)*.508,.285+rand()*.023,Math.cos(a)*.508,.012+rand()*.011,a);
  }
  for(let i=0;i<10;i++) {
    const a=i*Math.PI/9+.065*Math.sin(2*i),d=.116+rand()*.012;
    rose(d*Math.cos(a),.245+d*Math.sin(a),.694,.009+rand()*.011,.45*Math.cos(a));
  }
  leaves.count=l;
  meadow.count=m;
  flowers.count=f;
  petals.count=n;
  parent.add(petals);
}
