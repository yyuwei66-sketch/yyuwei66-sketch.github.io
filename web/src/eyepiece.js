import {randomStream,tau} from './joinery.js';

// A periodic sky plate: the first and last longitude share the same noise samples.
export function skyPlate(){
  const plate=document.createElement('canvas'),w=plate.width=3072,h=plate.height=768;
  const ctx=plate.getContext('2d'),rand=randomStream(1729);
  ctx.fillStyle='#061327';ctx.fillRect(0,0,w,h);
  ctx.globalCompositeOperation='screen';
  for(let n=4;n<=256;n*=2){
    const cloud=document.createElement('canvas');cloud.width=4*n+1;cloud.height=n;
    const g=cloud.getContext('2d'),data=g.createImageData(cloud.width,n);
    for(let j=0;j<n;j++)for(let i=0;i<=4*n;i++){
      const k=4*(j*cloud.width+i),a=tau*i/(4*n);
      const y=j/n-.48-.28*Math.sin(2*a+.5)-.09*Math.sin(5*a);
      const density=Math.exp(-y*y*29)*(.35+.65*Math.sin(3*a+1)**2);
      const rose=.5+.5*Math.sin(4*a+9*y);
      const strength=(.064+density)*rand()**2/(n**.16);
      data.data.set([(22+112*rose)*strength,(110-38*rose)*strength,180*strength,255],k);
      if(i===4*n)data.data.copyWithin(k,k-i*4,k-i*4+4);
    }
    g.putImageData(data,0,0);ctx.drawImage(cloud,.5,0,4*n,n,0,0,w,h);
  }
  for(let i=0;i<27000;i++){
    const x=rand()*w,a=x/w*tau;
    const y=i<15000?rand()*h:(.48+.28*Math.sin(2*a+.5)+.09*Math.sin(5*a)+(rand()+rand()-1)*.21)*h;
    const r=.28+rand()**8*(i<15000?1.28:.6);
    ctx.globalAlpha=.16+rand()*.7;ctx.fillStyle=i%7?'#d1e8ff':'#ffdaac';
    ctx.beginPath();ctx.arc(x,y,r,0,tau);ctx.fill();
    if(r>1.49)flare(ctx,x,y,6,'#adddff');
  }
  return plate;
}

// Paired profiles, engraved in a 1000-unit celestial atlas.
export function engraveTwins(ctx){
  ctx.save();ctx.scale(.001,.001);ctx.lineWidth=1.8;ctx.lineCap='round';
  const profile=new Path2D(`M-40 58 Q-38 87 -63 101 C-109 127 -128 127 -147 187
    Q-61 166 5 198 Q46 177 91 192 Q79 132 47 116 Q24 110 26 73
    Q62 83 61 60 L68 54 63 49 69 46 66 36 80 33 Q57 7 63 -8
    Q66 -25 49 -49 C-9 -99 -99 -53 -75 11 Q-82 47 -40 58
    M64 1 Q50 -6 32 4 M59 7 L40 8 Q53 16 59 7 M62 48 L53 47
    M48 60 Q27 63 9 42 M-17 36 C-44 10 -16 -8 -9 15 Q-10 27 -17 23
    M-62 101 Q-11 138 47 116 M-75 108 Q-23 155 60 127 M-92 117 Q-23 179 66 134
    M-81 -1 Q-20 -8 49 -49 M-76 4 Q-15 2 53 -43 M-39 61 Q-11 52 -12 30`);
  for(const side of [-1,1]){
    ctx.save();ctx.translate(544+side*112,side===1?356:337);ctx.scale(-side*.86,.86);ctx.stroke(profile);
    for(let i=0;i<12;i++){
      const a=1.8+i*.28;ctx.beginPath();ctx.arc(73*Math.cos(a)-8,61*Math.sin(a),10+i%4,0,5.4);ctx.stroke();
      ctx.beginPath();ctx.moveTo(-39+i*4,66-i);ctx.lineTo(-49+i*5,100-i);ctx.stroke();
      ctx.beginPath();ctx.moveTo(-103+i*3,126+i*2);ctx.lineTo(-126+i*4,176-i*.3);ctx.stroke();
    }
    ctx.restore();
  }
  ctx.restore();
}

export function flare(ctx,x,y,r,color){
  const glow=ctx.createRadialGradient(x,y,0,x,y,r);
  glow.addColorStop(0,'white');glow.addColorStop(.12,color);glow.addColorStop(.32,color+'59');glow.addColorStop(1,color+'00');
  ctx.fillStyle=glow;ctx.fillRect(x-r,y-r,2*r,2*r);
  ctx.fillStyle='#fffbea';ctx.beginPath();
  for(let i=0;i<8;i++){
    const a=i*tau/8,s=i%2?.09:i%4?.96:.66;
    ctx.lineTo(x+r*s*Math.cos(a),y+r*s*Math.sin(a));
  }
  ctx.closePath();ctx.fill();
}

// Draw the stationary machined rim once per resize, separate from the rotating plate.
export function engrave(canvas,size){
  const c=canvas.getContext('2d');canvas.width=canvas.height=Math.round(size*Math.min(2,devicePixelRatio));
  c.scale(canvas.width/1000,canvas.height/1000);c.translate(500,500);
  const brass=c.createConicGradient(-.45,0,0);
  ['#916239','#f8d999','#875421','#422a19','#c8924b','#fff0be','#925222','#472b14','#ce9e59','#916239'].forEach((v,i)=>brass.addColorStop(i/9,v));
  const ring=(r,w,color)=>{c.strokeStyle=color;c.lineWidth=w;c.beginPath();c.arc(0,0,r,0,tau);c.stroke();};
  ring(466,64,'#160f0c');ring(466,60,brass);ring(466,49,'#482c19');ring(466,45,brass);
  ring(466,40,'#281d16');ring(466,37,'#503925');ring(466,35,'#241e19');ring(440,4,'#f4ca82');
  ring(434,8,'#0a0e13');ring(430,1.8,brass);
  c.fillStyle=brass;c.font='19px Georgia';c.textAlign='center';
  for(let i=0;i<360;i++){
    if(i%90===0)c.fillText('NESW'[i/90],0,-459);
    else if(i%30===0){c.save();c.translate(0,-466);c.rotate(Math.PI/4);c.fillRect(-4,-4,8,8);c.restore();}
    else c.fillRect(-.75,-482,1.5,i%5?7:17);
    c.rotate(tau/360);
  }
  const glass=c.createRadialGradient(0,0,270,0,0,430);
  glass.addColorStop(0,'#10253700');glass.addColorStop(.85,'#00091566');glass.addColorStop(.96,'#316c8055');glass.addColorStop(1,'#030810ee');
  c.fillStyle=glass;c.beginPath();c.arc(0,0,430,0,tau);c.fill();
  for(const a of [3.55,.6]){c.strokeStyle='#ccf4ff44';c.lineWidth=3;c.beginPath();c.arc(0,0,412,a,a+.51);c.stroke();}
}
