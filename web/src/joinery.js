import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export const tau = 2 * Math.PI;
export const v = (x,y,z) => new T.Vector3(x,y,z);
export const polar = (a,r,y) => v(r*Math.sin(a),y,r*Math.cos(a));
export function randomStream(seed) {
  return () => ((seed = (Math.imul(1664525,seed)+1013904223) >>> 0) / 4294967296);
}
export function group(parent, angle=0) {
  const g = new T.Group();
  parent.add(g);
  g.rotation.y = angle;
  return g;
}
export function put(parent, geo, mat, x=0, y=0, z=0) {
  const m = new T.Mesh(geo,mat);
  parent.add(m);
  m.position.set(x,y,z);
  return m;
}
export function box(g,m,w,h,d,x,y,z,round=0) {
  const geo = round ? new RoundedBoxGeometry(w,h,d,1,round) : new T.BoxGeometry(w,h,d);
  return put(g,geo,m,x,y,z);
}
export function drum(g,m,r,y0,y1,top=r,start=0,arc=tau,open=false,n=96) {
  return put(g,new T.CylinderGeometry(top,r,y1-y0,n,1,open,start,arc),m,0,(y0+y1)/2);
}
export function ring(g,m,r,y,t) {
  const mesh = put(g,new T.TorusGeometry(r,t,8,96),m,0,y);
  mesh.rotation.x = Math.PI/2;
  return mesh;
}
export function pipe(g,m,points,r,steps=16) {
  const curve = new T.CatmullRomCurve3(points);
  return put(g,new T.TubeGeometry(curve,steps,r,6,false),m);
}
export function arch(g,m,r,y0,spring,z,t) {
  for (const s of [-1,1]) box(g,m,2*t,spring-y0,2*t,s*r,(spring+y0)/2,z);
  return put(g,new T.TorusGeometry(r,t,8,36,Math.PI),m,0,spring,z);
}

// Collapse static pieces in their local frame, leaving each hinge independent.
export function batch(g) {
  g.updateWorldMatrix(true,true);
  const inverse = g.matrixWorld.clone().invert();
  const buckets = new Map();
  g.traverse(o => {
    if (!o.isMesh) return;
    const geo = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
    geo.applyMatrix4(new T.Matrix4().multiplyMatrices(inverse,o.matrixWorld));
    if (!buckets.has(o.material)) buckets.set(o.material,[]);
    buckets.get(o.material).push(geo);
  });
  g.clear();
  for (const [mat,list] of buckets) put(g,mergeGeometries(list),mat);
}

// Periodic grain and mottling so the texture wraps continuously round the drums.
function grain(kind) {
  const rand = randomStream(438);
  const n = 512, data = new Uint8Array(n*n*4);
  const field = Float32Array.from({length: n*n},rand);
  function noise(x,y,f) {
    const i=Math.floor(x), j=Math.floor(y);
    const value=(a,b) => field[(a&(f-1)) + n*(b&(f-1))];
    const lerp=T.MathUtils.lerp;
    return lerp(lerp(value(i,j),value(i+1,j),x-i),lerp(value(i,j+1),value(i+1,j+1),x-i),y-j);
  }
  for(let y=0;y<n;y++) for(let x=0;x<n;x++) {
    const u=x/n, w=y/n, i=(y*n+x)*4;
    const a=noise(u*8,w*8,8), b=noise(u*32,w*32,32), c=noise(u*128,w*128,128);
    let d = 196+rand()*59;
    if(kind==='oak') {
      const j=u*128+1.8*noise(u*4,w*4,4)+.26*b;
      d=126+noise(j,4*w,128)*70+rand()*24+23*a+12*Math.sin(tau*j);
    }
    if(kind==='copper') d=80+85*a+43*b+45*c;
    data[i]=data[i+1]=data[i+2]=d;
    if(kind==='copper' && d<141) { data[i]=180; data[i+1]=100; data[i+2]=54; }
    data[i+3]=255;
  }
  const map=new T.DataTexture(data,n,n);
  map.wrapS=map.wrapT=T.RepeatWrapping;
  map.generateMipmaps=true;
  map.minFilter=T.LinearMipmapLinearFilter;
  map.magFilter=T.LinearFilter;
  map.needsUpdate=true;
  return map;
}
export function palette() {
  const oak=grain('oak'), copper=grain('copper'), plaster=grain('lime');
  oak.repeat.x=3;
  copper.repeat.x=4;
  plaster.repeat.set(5,1);
  const mat=(color,map=null,opts={}) => new T.MeshStandardMaterial({color,map,roughness:.69,...opts});
  return {
    wood:mat(0xa35a27,oak), edge:mat(0xd48a41,oak), dark:mat(0x572510,oak),
    gold:mat(0xe79d49,null,{metalness:.66,roughness:.32}),
    green:mat(0x498976,null,{metalness:.21,roughness:.56}),
    wall:mat(0xffe4bb,plaster), inlay:mat(0xb8bf54,copper,{emissive:0x3b2502}),
    light:new T.MeshBasicMaterial({color:0xffeb9d,toneMapped:false}),
    glass:mat(0xb4d5c5,null,{metalness:.36,roughness:.14,transparent:true,opacity:.55,side:T.DoubleSide}),
    tiles:[0x995026,0xae602d,0xab5924,0xa8582b,0x8b431e].map(color=>mat(color,oak)),
  };
}
