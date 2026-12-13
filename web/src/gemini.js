import {tr,onLanguage} from './language.js';
import * as T from 'three';
import {v} from './joinery.js';
import {skyPlate,engrave,flare,engraveTwins} from './eyepiece.js';
import './gemini.css';

// Right ascension and declination (J2000 degrees), east to the left.
const stars=[
  ['Castor',113.65,31.89],['Tau Geminorum',107.78,30.25],['Iota Geminorum',113.98,26.90],
  ['Pollux',116.33,28.03],['Kappa Geminorum',116.11,24.40],['Mekbuda',110.03,21.98],
  ['Wasat',106.03,20.57],['Alhena',99.43,16.40],['Propus',94.29,22.51],
  ['Mebsuta',100.98,25.13],['Lambda Geminorum',109.52,16.54]
];

export function stargaze(pivot,tube){
  const launch=document.createElement('button'),sky=document.createElement('dialog');
  launch.id='observe';launch.hidden=true;launch.textContent='Stargaze';
  sky.id='gemini';sky.setAttribute('aria-label','Gemini');
  sky.innerHTML=`<div class='scope'><canvas class='plate' tabindex='0' aria-label='Sweep the sky with the arrow keys'></canvas>
    <div class='meteor' aria-hidden='true'></div><canvas class='rim' aria-hidden='true'></canvas></div><h2>Gemini</h2><output aria-live='polite'></output>
    <button class='exit' title='Back to the observatory' aria-label='Back to the observatory'>×</button>
    <button class='reset' title='Reset telescope' aria-label='Reset telescope'>↻</button>`;
  document.body.append(launch,sky);
  const starName=i=>tr(stars[i][0],i===0?'北河二':'北河三');
  const pair=()=>starName(0)+'  ·  '+starName(3);
  const scope=sky.querySelector('.scope'),canvas=sky.querySelector('.plate'),ctx=canvas.getContext('2d');
  const output=sky.querySelector('output'),reset=sky.querySelector('.reset');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const twins=[0,3],lit=new Set();
  const buttons=twins.map(i=>{
    const btn=document.createElement('button');btn.className='star';btn.setAttribute('aria-label',stars[i][0]);
    btn.onclick=()=>{
      if(btn.disabled)return;
      lit.add(i);btn.disabled=true;
      if(lit.size===2){
        output.textContent=pair();reset.focus({preventScroll:true});
        animate(3200,k=>{reveal=k;paint();if(k===1)sky.classList.add('complete');});
      }else{
        output.textContent=starName(i);paint();buttons.find(b=>!b.disabled).focus({preventScroll:true});
      }
    };
    scope.append(btn);return btn;
  });
  let plate,size,offset,drag,raf,reveal;
  const wrap=a=>T.MathUtils.euclideanModulo(a+180,360)-180;
  const positions=stars.map(([,ra,dec])=>[.5+(105.3-ra)*.031,.5+(24.15-dec)*.034]);
  // Two wavefronts start at the twins and follow the actual branches of the chart.
  const routes=[[0,1,0],[3,2,0],[3,4,0],[1,9,1],[1,2,1],[2,5,1],[9,8,2],[5,10,2],[5,6,2],[6,7,3]];
  function animate(ms,draw){
    cancelAnimationFrame(raf);
    if(reduced.matches)return draw(1);
    const start=performance.now();
    function tick(now){const k=T.MathUtils.clamp((now-start)/ms,0,1);draw(k);if(k<1)raf=requestAnimationFrame(tick);}
    raf=requestAnimationFrame(tick);
  }
  function paint(){
    const n=canvas.width,x=offset/90*n;
    ctx.drawImage(plate,x-1.5*n,0,4*n,n);
    if(x>1.5*n)ctx.drawImage(plate,x-5.5*n,0,4*n,n);
    if(x< -1.5*n)ctx.drawImage(plate,x+2.5*n,0,4*n,n);
    ctx.save();ctx.translate(x,0);ctx.scale(n,n);
    const gold='#ffdb92';
    if(reveal){
      ctx.save();ctx.globalAlpha=.36*T.MathUtils.smoothstep(reveal,.55,1);
      ctx.strokeStyle=gold;ctx.lineWidth=.0013;
      for(let i=-3;i<=3;i++){
        ctx.beginPath();ctx.moveTo(.5+i*.175,0);ctx.quadraticCurveTo(.5+i*.125,.5,.5+i*.16,1);ctx.stroke();
        const y=.49+i*.14;ctx.beginPath();ctx.moveTo(0,y);ctx.quadraticCurveTo(.5,y+.11,1,y);ctx.stroke();
      }
      engraveTwins(ctx);ctx.restore();
      ctx.strokeStyle=gold;ctx.lineWidth=.0025;
      for(const [a,b,t] of routes){
        const k=T.MathUtils.smoothstep(reveal*5-t,0,1);
        if(!k)continue;
        const [u,v]=positions[a],[p,q]=positions[b];
        const end=[u+(p-u)*k,v+(q-v)*k];
        ctx.beginPath();ctx.moveTo(u,v);ctx.lineTo(...end);ctx.stroke();flare(ctx,...end,.019,gold);
      }
    }
    for(const i of twins){
      const [u,v]=positions[i];flare(ctx,u,v,lit.has(i)?.093:.065,i===0?'#8bdbff':gold);
      if(lit.has(i)){
        ctx.font='italic .043px Georgia';ctx.fillStyle='#fff0c5';ctx.shadowBlur=5;ctx.shadowColor='#000';
        ctx.fillText(starName(i),u+.056,v-.03);ctx.shadowBlur=0;
      }
    }
    ctx.restore();
  }
  function resize(){
    if(!sky.open)return;
    size=canvas.getBoundingClientRect().width;
    canvas.width=canvas.height=Math.round(size*Math.min(devicePixelRatio,2));
    engrave(sky.querySelector('.rim'),scope.offsetWidth);
    buttons.forEach((b,j)=>{
      const [u,v]=positions[twins[j]];b.style.left=(7+86*u)+'%';b.style.top=(7+86*v)+'%';
    });
    paint();
  }
  const found=()=>offset>=-4&&offset<=32;
  function sweep(dx){
    offset=wrap(offset+dx);paint();
    output.textContent=found()?pair():offset>0?'✧   ›':'‹   ✧';
  }
  function snap(){
    if(!sky.classList.contains('searching')||!found())return;
    sky.classList.remove('searching');canvas.tabIndex=-1;
    const from=offset;
    animate(850,k=>{
      offset=from*(1-T.MathUtils.smoothstep(k,0,1));paint();
      if(k===1){for(const b of buttons)b.hidden=b.disabled=false;buttons[0].focus({preventScroll:true});}
    });
  }
  sky.onpointerdown=e=>{
    if(!sky.classList.contains('searching')||drag||e.button!==0||e.target.closest('button'))return;
    drag={id:e.pointerId,x:e.clientX};sky.setPointerCapture(drag.id);
  };
  sky.onpointermove=e=>{
    if(drag?.id!==e.pointerId)return;
    sweep((e.clientX-drag.x)*90/size);drag.x=e.clientX;
  };
  sky.onpointerup=e=>{if(drag?.id===e.pointerId){drag=null;snap();}};
  sky.onlostpointercapture=e=>{if(drag?.id===e.pointerId)drag=null;};
  sky.onkeydown=e=>{
    if(!sky.classList.contains('searching')||drag||!['ArrowLeft','ArrowRight'].includes(e.key))return;
    e.preventDefault();e.stopPropagation();sweep(e.key==='ArrowRight'?-5:5);
  };
  sky.onkeyup=e=>{if(!drag&&['ArrowLeft','ArrowRight'].includes(e.key))snap();};
  function restart(){
    cancelAnimationFrame(raf);drag=null;lit.clear();offset=72;reveal=0;
    sky.className='searching';canvas.tabIndex=0;
    for(const b of buttons)b.hidden=b.disabled=true;
    plate??=skyPlate();resize();sweep(0);canvas.focus({preventScroll:true});
  }
  onLanguage(()=>{
    launch.textContent=tr('Stargaze','观星');
    sky.querySelector('h2').textContent=tr('Gemini','双子座');
    sky.setAttribute('aria-label',tr('Gemini','双子座'));
    canvas.setAttribute('aria-label',tr('Sweep the sky with the arrow keys','用方向键移动视野'));
    buttons.forEach((btn,j)=>btn.setAttribute('aria-label',starName(twins[j])));
    const exit=sky.querySelector('.exit');
    exit.title=tr('Back to the observatory','回到观星台');
    reset.title=tr('Reset telescope','重置望远镜');
    for(const b of [exit,reset])b.setAttribute('aria-label',b.title);
  });
  reset.onclick=restart;
  sky.querySelector('.exit').onclick=()=>sky.close();
  sky.onclose=()=>{drag=null;cancelAnimationFrame(raf);};
  window.addEventListener('resize',resize);
  function open(){
    if(sky.open||!current)return;
    const eye=pivot.localToWorld(v(1.4,-.14,0)).project(current);
    sky.style.setProperty('--eye-x',T.MathUtils.clamp(50+50*eye.x,0,100)+'%');
    sky.style.setProperty('--eye-y',T.MathUtils.clamp(50-50*eye.y,0,100)+'%');
    sky.showModal();restart();
  }
  launch.onclick=open;
  const ray=new T.Raycaster(),surface=document.querySelector('#scene');
  let down=null,current=null;
  surface.addEventListener('pointerdown',e=>{down=current&&e.button===0?[e.clientX,e.clientY]:null;});
  surface.addEventListener('pointerup',e=>{
    if(!current||!down||Math.hypot(e.clientX-down[0],e.clientY-down[1])>6)return;
    ray.setFromCamera({x:e.clientX/innerWidth*2-1,y:1-e.clientY/innerHeight*2},current);
    if(ray.intersectObject(tube,true).length)open();
  });
  function hide(){current=down=null;launch.hidden=true;if(sky.open)sky.close();}
  function frame(camera,interactive){
    if(!interactive)return hide();
    current=camera;
    const p=pivot.localToWorld(v(.12,-.25,0)).project(camera);
    launch.hidden=sky.open||Math.abs(p.z)>1||Math.abs(p.y)>.96||Math.abs(p.x)>1;
    launch.style.left=T.MathUtils.clamp((1+p.x)*innerWidth/2,52,innerWidth-52)+'px';
    launch.style.top=T.MathUtils.clamp((1-p.y)*innerHeight/2,90,innerHeight-90)+'px';
  }
  return {frame,hide};
}
