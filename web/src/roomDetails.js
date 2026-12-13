import * as T from 'three';
import {box, group, randomStream} from './joinery.js';

export function artwork(w,h,paint){
  const c=document.createElement('canvas');
  c.width=w;c.height=h;paint(c.getContext('2d'));
  const map=new T.CanvasTexture(c);
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
  return map;
}

export function bookMaker(wood){
  const rand=randomStream(391);
  const covers=[0x543930,0x6b7152,0x765451,0x4b5b54,0x996243,0x4d535e,0x95605f,0x887956]
    .map(color=>new T.MeshStandardMaterial({color,roughness:.82}));
  const pages=new T.MeshStandardMaterial({color:0xdac49c,roughness:.94});
  function book(g,x,y,z,w,h,d,flat=false){
    const m=covers[Math.floor(rand()*covers.length)];
    const b=group(g);b.position.set(x,y,z);
    if(flat)b.rotation.z=Math.PI/2;
    box(b,pages,w-.01,h-.017,d-.018,0,0,-.004);
    for(const s of [-1,1])box(b,m,.009,h,d,s*w*.5,0,0);
    box(b,m,w+.01,h,.022,0,0,d*.5);
    for(const f of [-.39,.21,.34])box(b,wood.brass,w*.98,.009,.009,0,f*h,d*.5+.013);
  }
  function stack(g,x,y,z,n){
    for(let j=0;j<n;j++){
      book(g,x+rand()*.04,y+.047+j*.094,z,.081,.42+rand()*.11,.31,true);
    }
  }
  return {rand,book,stack};
}
