import * as T from 'three';
import { group, put, randomStream, tau, v } from './joinery.js';
import { falloff } from './parlorMaterials.js';
import { bay } from './parlorArchitecture.js';

export const furnitureNames=['armchair','bookshelf_curved','sofa','coffee_table','rose_bouquet_large',
  'window_seat','fireplace','side_table','candle_holders','spiral_staircase','wall_lamp','table_lamp_vintage'];

// Restrict the pink glaze to the blossoms above the neck of the vase.
function glaze(mat,cutoff,kind) {
  mat.customProgramCacheKey=()=>kind;
  mat.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec3 detailPos;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\n detailPos=position;');
    let color;
    if(kind==='hearth') color=`
      float hot=smoothstep(.3,.82,diffuseColor.r)*step(abs(detailPos.x),.235)*step(detailPos.y,.52);
      totalEmissiveRadiance+=hot*vec3(1.32,.47,.08);`;
    else if(kind==='lamp'||kind==='sconce')color=`
      float glow=smoothstep(${cutoff},${cutoff+.07},detailPos.y)*smoothstep(.21,.65,diffuseColor.r);
      totalEmissiveRadiance+=vec3(1.17,.56,.14)*glow;`;
    else color=`
      float flower=smoothstep(${cutoff},${cutoff+.04},detailPos.y)*smoothstep(.15,.48,diffuseColor.r)
        *smoothstep(-.02,.08,diffuseColor.r-diffuseColor.g);
      diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.r*vec3(1.08,.43,.57),flower*.69);`;
    shader.fragmentShader='varying vec3 detailPos;\n'+shader.fragmentShader.replace('#include <map_fragment>',
      '#include <map_fragment>\n'+color);
  };
}

export function roomProps(models) {
  const halo=falloff();
  function light(parent,pos,power,range,color=0xffb660){
    const l=new T.PointLight(color,power,range,1.65);parent.add(l);l.position.copy(pos);return l;
  }
  function glow(g,pos,scale,opacity,color=0xffb045){
    const m=new T.SpriteMaterial({map:halo,color,opacity,transparent:true,depthWrite:false,
      blending:T.AdditiveBlending,toneMapped:false});
    const spr=new T.Sprite(m);spr.position.copy(pos);spr.scale.setScalar(scale);g.add(spr);return spr;
  }
  function shade(g,x,z,w,d,y=.025,opacity=.75){
    const shadow=put(g,new T.PlaneGeometry(w,d),new T.MeshBasicMaterial({color:0x31140d,map:halo,
      depthWrite:false,transparent:true,opacity}),x,y,z);
    shadow.rotation.x=-Math.PI/2;
  }
  function place(g,name,x,y,z,w,h=w,d=w,angle=0){
    const obj=models[name].clone();
    obj.position.set(x,y,z);obj.rotation.y=angle;obj.scale.set(w,h,d);
    obj.traverse(o=>{
      if(!o.isMesh)return;
      o.castShadow=true;o.receiveShadow=true;
      const m=o.material=o.material.clone();
      if(m.map)m.map.anisotropy=8;
      if(name==='rose_bouquet_large')glaze(m,.34,'bouquet');
      if(name==='coffee_table')glaze(m,.504,'tea');
      if(name==='fireplace')glaze(m,0,'hearth');
      if(name==='wall_lamp')glaze(m,.235,'sconce');
      if(name==='table_lamp_vintage')glaze(m,.48,'lamp');
    });
    g.add(obj);return obj;
  }
  return {light,glow,shade,place};
}

export function singleSconce(models){
  // The wall-lamp export contains two disjoint fixtures, split along local X.
  const singleLamp=models.wall_lamp.clone();
  singleLamp.traverse(o=>{
    if(!o.isMesh)return;
    const geo=o.geometry=o.geometry.clone();
    const indices=geo.getIndex().array, x=geo.getAttribute('position');
    const left=[];
    for(let i=0;i<indices.length;i+=3){
      if(x.getX(indices[i])<0)left.push(indices[i],indices[i+1],indices[i+2]);
    }
    geo.setIndex(left);
    geo.translate(.31,0,0);
  });
  return roomProps({wall_lamp:singleLamp});
}

export function furnish(scene,models,windowBay) {
  const {light,glow,shade,place}=roomProps(models);
  const rand=randomStream(123);
  place(scene,'spiral_staircase',.99,.002,-2.86,4.48,4.02,4.48,-.46);
  shade(scene,1.07,-2.73,3.1,2.8,.014);
  const library=bay(scene,67,3.87);
  place(library,'bookshelf_curved',0,0,0,3.54,5.15,3.16);
  shade(library,0,.13,4.95,2.4,.013);
  const hearth=bay(scene,-18);
  place(hearth,'fireplace',0,0,.456,2.32,2.56,2.28);
  shade(hearth,0,.7,3.44,1.15,.015);
  const mantel=2.56*.773;
  place(hearth,'rose_bouquet_large',.012,mantel,.42,1.06);
  place(hearth,'candle_holders',-.69,mantel,.48,.68);
  shade(hearth,0,.45,.73,.48,mantel+.01);
  const fire=light(hearth,v(0,.59,.86),1.46,2.6,0xff7422);
  const radiance=glow(hearth,v(0,.58,.78),1.76,.65,0xff7620);
  const inner=glow(hearth,v(0,.51,.718),.76,.52,0xffb239);
  const embers=Array.from({length:13},()=>glow(hearth,v(0,0,.68),.024+rand()*.018,.55,0xffbc56));
  const flames=[];
  for(const [x,y,z] of [[-.918,mantel+.685,.38],[-.83,mantel+.593,.55]]){
    const flame=put(hearth,new T.SphereGeometry(.014,9,7),new T.MeshBasicMaterial({color:0xffedac,toneMapped:false}),x,y+.025,z);
    flames.push(flame);glow(hearth,flame.position,.23,.71);
  }
  for(const angle of [-35,31]){
    const s=bay(scene,angle);
    place(s,'wall_lamp',0,2.36,.24,.43,.77,.48);
    light(s,v(0,2.68,.6),.75,1.7);
    glow(s,v(0,2.68,.5),1.15,.33);
  }
  place(windowBay,'window_seat',0,.012,.73,2.77,2.42,1.72);
  shade(windowBay,0,.86,3.4,1.85,.017);
  place(windowBay,'rose_bouquet_large',.782,.96,.26,.57,.63,.54,-.56);
  const set=group(scene,-.66);set.position.set(.39,.02,.68);
  place(set,'sofa',.34,0,-1.21,2.64,2.88,2.22);
  shade(set,.31,-1.14,3.7,1.76,.007,.87);
  place(set,'coffee_table',-.06,0,.072,1.68,1.47,1.54);
  shade(set,-.06,.12,2.65,1.56,.009);
  place(set,'armchair',-.75,0,2.13,1.31,1.18,1.3,Math.PI-.31);
  shade(set,-.75,2.13,1.99,1.73,.008,.9);
  const side=group(scene,.18);side.position.set(-2.43,.022,.57);
  place(side,'side_table',0,0,0,.83,.75,.83);
  shade(side,0,0,1.18,1.22,.008);
  place(side,'table_lamp_vintage',0,.746,0,.75);
  glow(side,v(0,1.254,.226),.85,.42);
  light(side,v(.03,1.186,.176),.42,1.82);
  return time=>{
    const flicker=.87+.087*Math.sin(time*7)+.06*Math.sin(time*13.7)+.038*Math.sin(time*21);
    fire.intensity=flicker*.78;radiance.material.opacity=flicker*.47;
    inner.scale.set(.72,.94*flicker,1);inner.position.x=.052*Math.sin(time*4);
    flames.forEach((o,i)=>{o.scale.y=2+.5*Math.sin(i*7+time*9);});
    embers.forEach((o,i)=>{
      const t=(i*.271+time*(.32+.023*i))%1;
      o.position.y=.38+t*.88;o.position.x=.31*Math.sin(i*36+t*2)*(1-t*.6);
      o.material.opacity=Math.sin(t*Math.PI)*.83;
    });
  };
}

export function breeze(room) {
  const rand=randomStream(913),n=42;
  const petal=new T.SphereGeometry(1,9,6);
  const a=petal.attributes.position;
  for(let i=0;i<a.count;i++){
    a.setY(i,a.getY(i)*.09+.33*a.getX(i)**2+.17*a.getZ(i)**2);
    a.setX(i,a.getX(i)*(.8+.26*a.getZ(i)));
  }
  petal.computeVertexNormals();
  const petals=new T.InstancedMesh(petal,new T.MeshStandardMaterial({color:0xffffff,side:T.DoubleSide}),n);
  const item=new T.Object3D(), states=[];
  for(let i=0;i<n;i++){
    petals.setColorAt(i,new T.Color(i%3?0xffafbd:0xef809c));
    states.push([rand()*3.6,rand()*1.44-.72,1.57+rand()*.88,1.93+rand()*2.77,rand()*tau,.036+rand()*.031]);
  }
  room.add(petals);petals.frustumCulled=false;
  return elapsed=>{
    petals.visible=elapsed>=0&&elapsed<11;
    if(!petals.visible)return;
    states.forEach(([delay,offset,height,travel,phase,size],i)=>{
      const t=T.MathUtils.clamp((elapsed-delay)/5.6,0,1),move=1-(1-t)**2;
      item.position.set(offset+.25*Math.sin(phase+t*10)+t*.86,
        height*(1-t**1.35)+.055+Math.sin(t*14+phase)*.12,move*travel+.12);
      item.rotation.set(phase+15*t,phase+8*t,2*t+Math.sin(t*18));
      item.scale.setScalar(size*Math.min(1,t*12,(1-t)*7));item.updateMatrix();
      petals.setMatrixAt(i,item.matrix);
    });
    petals.instanceMatrix.needsUpdate=true;
  };
}
