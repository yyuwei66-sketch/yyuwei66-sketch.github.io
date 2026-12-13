import * as T from 'three';
import { randomStream, tau } from './joinery.js';

function texture(w,h,draw) {
  const c=document.createElement('canvas');
  c.width=w; c.height=h;
  draw(c.getContext('2d',{willReadFrequently:true}),w,h);
  const map=new T.CanvasTexture(c);
  map.colorSpace=T.SRGBColorSpace;
  map.anisotropy=8;
  return map;
}

// Long tapered fibres, curved growth rings and a darker edge at the join.
function veneer() {
  const rand=randomStream(617);
  return texture(512,1024,(c,w,h)=>{
    const g=c.createLinearGradient(0,0,w,0);
    ['#bd997e','#efcfaf','#ffdec3','#f9dabb','#d8ad90'].forEach((s,i)=>g.addColorStop(i/4,s));
    c.fillStyle=g;c.fillRect(0,0,w,h);
    for(let i=0;i<970;i++){
      const x=rand()*w,y=rand()*h, f=rand()*.38;
      c.beginPath();c.moveTo(x,0);
      for(let j=0;j<=h;j+=8){
        const bend=Math.sin(j*.007+x*.012)*9+Math.sin(j*.024+x*.008)*2;
        const swirl=Math.exp(-((x-305)**2/4700+(j-682)**2/49000));
        c.lineTo(x+bend+swirl*(x-305)*1.64+rand(),j);
      }
      c.strokeStyle=i%4?'rgba(82,30,12,'+f*.43+')':'rgba(255,246,210,'+f+')';
      c.lineWidth=.45+rand()**4*4;c.stroke();
      c.fillStyle='#54220226';c.fillRect(x,y,1,rand()*45);
    }
  });
}

export function woodwork() {
  const grain=veneer();
  const cross=grain.clone();
  cross.center.set(.5,.5);cross.rotation=Math.PI/2;
  function wood(color,horizontal=false) {
    return new T.MeshStandardMaterial({color,map:horizontal?cross:grain,roughness:.66});
  }
  return {
    oak:wood(0xbe9070), raised:wood(0xce9c77), shadow:wood(0x956447),
    line:wood(0x805239), rail:wood(0xc69471,true), glint:wood(0xffd5a4,true),
    brass:new T.MeshStandardMaterial({color:0xd1964b,roughness:.33,metalness:.63}),
    board:wood(0xdbab82),
  };
}

export function floorMap() {
  const rand=randomStream(1345);
  return texture(2048,2048,(c,w,h)=>{
    c.translate(w/2,h/2);c.rotate(-.43);
    const grain=veneer().image;
    for(let x=-1500;x<1500;x+=53){
      for(let y=-2000+rand()*400;y<1500;){
        const len=320+rand()*225;
        c.drawImage(grain,x,y,53,len);
        c.fillStyle='rgba(80,38,12,'+rand()*.2+')';c.fillRect(x,y,53,len);
        c.strokeStyle='#693819ac';c.lineWidth=1.45;c.strokeRect(x,y,53,len);
        c.fillStyle='#ffdfbfaa';c.fillRect(x+1,y,1.5,len);
        y+=len;
      }
    }
  });
}

// Hand-drawn rose sprigs on a worn woven field, including the narrow guard borders.
export function rugMap(round=false) {
  const rand=randomStream(734);
  return texture(1536,round?1536:1152,(c,w,h)=>{
    c.fillStyle='#e1be9c';c.fillRect(0,0,w,h);
    function band(inset,width,color) {
      c.strokeStyle=color;c.lineWidth=width;c.strokeRect(inset,inset,w-2*inset,h-2*inset);
    }
    band(5,10,'#99594b');band(14,6,'#fff3c8');band(27,18,'#bb7367');
    band(84,91,'#f2dab8');band(138,11,'#a46156');band(153,12,'#fde3b4');
    c.fillStyle='#d49a92';c.fillRect(159,159,w-318,h-318);
    band(171,6,'#f6cfae');
    function leaf(x,y,r,a,color){
      c.save();c.translate(x,y);c.rotate(a);
      c.beginPath();c.moveTo(-r,0);c.quadraticCurveTo(0,-r,r,0);
      c.quadraticCurveTo(0,r,-r,0);c.fillStyle=color;c.fill();c.restore();
    }
    function sprig(x,y,scale,angle,invert){
      c.save();c.translate(x,y);c.rotate(angle);c.scale(scale,scale);
      for(let i=0;i<8;i++){
        const a=i*tau/8;
        leaf(Math.cos(a)*26,Math.sin(a)*21,14+rand()*8,a+.5,i%2?'#868254':'#a6a074');
      }
      const colors=invert?['#fde6c7','#d0a177','#fff1d2','#cd9678']:['#ab5350','#df9284','#f5bfa5','#b56157'];
      for(let i=0;i<4;i++)for(let j=0;j<6;j++){
        const a=j*tau/6+i*.34;
        leaf(Math.cos(a)*(18-i*5),Math.sin(a)*(18-i*5),15-i*3,a+1.25,colors[i]);
      }
      c.restore();
    }
    for(let edge=0;edge<4;edge++){
      c.save();c.translate(w/2,h/2);c.rotate(edge*Math.PI/2);
      const len=edge%2?h:w, y=84-(edge%2?w:h)/2;
      for(let x=84-len/2;x<len/2-90;x+=96){
        sprig(x,y,.95,0,false);leaf(x+43,y+10,22,-.75,'#908657');
        leaf(x+52,y-12,19,.57,'#b48459');
      }
      c.restore();
    }
    for(let x=245;x<w-210;x+=131)for(let y=245;y<h-210;y+=133){
      const flip=(x+y)%2;
      sprig(x,y,flip?.82:1.3,rand()*tau,!flip);
      for(let i=0;i<4;i++){
        const a=(i+.5)*tau/4;
        leaf(x+Math.cos(a)*74,y+Math.sin(a)*74,22,a,'#f2cdab');
      }
    }
    if(round){
      c.save();c.translate(w/2,h/2);
      for(const [r,color] of [[767,'#9b5653'],[749,'#efd8b7'],[737,'#b56862'],[717,'#f5dabc'],[606,'#b46a65'],[591,'#f7dec2'],[578,'#d89891']]){
        c.fillStyle=color;c.beginPath();c.arc(0,0,r,0,tau);c.fill();
      }
      for(const [radius,count,size] of [[660,36,1.27],[503,16,1.33],[352,12,1.02],[191,8,1.39]]){
        for(let i=0;i<count;i++){
          const a=tau*i/count;
          sprig(radius*Math.cos(a),radius*Math.sin(a),size,a,radius!==660);
          const b=a+Math.PI/count;
          leaf(radius*Math.cos(b),radius*Math.sin(b),29,b+1.87,radius===660?'#96a072':'#f9d0b4');
        }
      }
      sprig(0,0,2.24,0,true);c.restore();
    }
    for(let i=0;i<90000;i++){
      c.fillStyle=i%2?'#fff5cc30':'#6545291f';c.fillRect(rand()*w,rand()*h,1,4);
    }
  });
}

export function falloff() {
  return texture(128,128,c=>{
    const g=c.createRadialGradient(64,64,0,64,64,64);
    g.addColorStop(0,'#fff');g.addColorStop(.27,'#ffffff9c');g.addColorStop(.63,'#ffffff30');
    g.addColorStop(1,'#ffffff00');c.fillStyle=g;c.fillRect(0,0,128,128);
  });
}
