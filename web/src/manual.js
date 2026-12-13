import './notebook.css';
import {tr,onLanguage,switchLanguage} from './language.js';
import {order,pages} from './pages.js';

const cover='<span class="cover" aria-hidden="true"></span>';
export function createManual(root,toggle){
  let page='profile';
  toggle.innerHTML=cover;
  toggle.setAttribute('aria-haspopup','dialog');
  root.innerHTML=`
    <div class="spread">
      <article class="paper right">
        <header><select class="contents"></select><small></small><button class="language"></button></header>
        <div class="reading" aria-live="polite" tabindex="0"></div>
        <div class="m-nav">
          <button data-step="-1"></button><span></span><button data-step="1"></button>
        </div>
      </article>
      <div class="leaf">
        ${cover}
        <section class="paper left"><h2></h2><nav></nav></section>
      </div>
      <button class="close" autofocus>×</button>
    </div>`;
  const find=q=>root.querySelector(q);
  const spread=find('.spread'),right=find('.right'),reading=find('.reading');
  const select=find('select'),lang=find('.language');
  const prev=find('[data-step="-1"]'),next=find('[data-step="1"]');
  const number=i=>String(i+1).padStart(2,'0');
  let entries;
  function render(){
    const p=entries[page],i=order.indexOf(page);
    select.value=String(i);
    root.querySelectorAll('[data-index]').forEach((b,k)=>b.setAttribute('aria-current',String(i===k)));
    find('small').textContent=typeof page==='number'?tr('Floor '+page,'第 '+page+' 层'):tr('Sylvia’s notebook','雨薇的手记');
    reading.innerHTML=`
      <h3>${p.heading??p.title}</h3>
      ${p.story.map(t=>`<p class="story">${t}</p>`).join('')}
      ${p.steps?.map((t,k)=>`<p><i>${number(k)}</i><span>${t}</span></p>`).join('')??''}
      ${p.links?`<div class="links">${p.links.map(([href,label])=>`<a href="${href}" target="_blank" rel="noopener noreferrer">${label}</a>`).join('')}</div>`:''}`;
    prev.disabled=!i;next.disabled=i===order.length-1;
    find('.m-nav span').textContent=(i+1)+' / '+order.length;
    reading.scrollTop=0;
  }
  onLanguage(()=>{
    entries=pages();
    toggle.setAttribute('aria-label',tr('Open notebook and guide','打开手记与指南'));
    toggle.title=tr('About me, research and guide','关于我、研究与指南');
    root.setAttribute('aria-label',tr('Sylvia’s notebook','雨薇的手记'));
    find('.close').setAttribute('aria-label',tr('Close notebook','合上手记'));
    lang.textContent=tr('中文','English');lang.lang=tr('zh-CN','en');
    const title=tr('Contents','目录');
    find('h2').textContent=title;select.setAttribute('aria-label',title);
    find('nav').setAttribute('aria-label',title);
    find('nav').innerHTML=order.map((key,i)=>`<button data-index="${i}">${entries[key].title}<span>${number(i)}</span></button>`).join('');
    select.innerHTML=order.map((key,i)=>`<option value="${i}">${number(i)} · ${entries[key].title}</option>`).join('');
    prev.textContent=tr('‹ Previous','‹ 上一页');next.textContent=tr('Next ›','下一页 ›');
    render();
  });
  lang.onclick=switchLanguage;
  select.onchange=()=>turn(Number(select.value));
  function turn(i){
    page=order[i];render();
    if(!reduced.matches)reading.animate([{transform:'perspective(900px) rotateY(-18deg)',opacity:.45},{transform:'none',opacity:1}],270);
  }

  // Scale the right-hand cover from the actual position of the little book.
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  function animateBook(closing) {
    const box = root.getBoundingClientRect();
    const icon = toggle.querySelector('.cover').getBoundingClientRect();
    const width = root.querySelector('.leaf').offsetWidth;
    const dx = icon.left - (box.right - width), dy = icon.top - box.top;
    spread.style.transformOrigin = (box.width - width) + 'px 0';
    const options = { duration: reduced.matches ? 0 : 900, easing: 'cubic-bezier(.45,0,.23,1)',
      direction: closing ? 'reverse' : 'normal' };
    root.querySelector('.leaf').animate([
      { transform: 'rotateY(0deg)' },
      { transform: 'rotateY(0deg)', offset: 0.22 },
      { transform: 'rotateY(-180deg)' }
    ], options);
    return spread.animate([
      { transform: `translate(${dx}px,${dy}px) scale(${icon.width / width},${icon.height / box.height}) rotate(5deg)` },
      { transform: 'none' }
    ], options).finished;
  }
  let turning=false;
  async function lift() {
    if(root.open||turning)return;
    turning=true;
    root.showModal();
    await animateBook(false);
    turning=false;
  }
  toggle.onclick = lift;
  async function closeBook() {
    if (!root.open||turning||root.classList.contains('closing')) return;
    root.classList.add('closing');
    await animateBook(true);
    root.close();
    root.classList.remove('closing');
  }
  root.oncancel = e => { e.preventDefault(); closeBook(); };
  root.onclick=e=>{
    if(e.target===root||e.target.closest('.close'))return closeBook();
    const b=e.target.closest('button');
    if(!b||b.disabled)return;
    if(b.dataset.index!==undefined)turn(Number(b.dataset.index));
    if(b.dataset.step){
      turn(order.indexOf(page)+Number(b.dataset.step));
      if(b.disabled)(b===prev?next:prev).focus({preventScroll:true});
    }
  };
  return {
    profile(){page='profile';render();lift();},
    show(key){page=key==='home'?'profile':key;render();}
  };
}
