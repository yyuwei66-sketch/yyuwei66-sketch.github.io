// English is the first-visit default. The current room stays mounted on a language change.
let zh=false;
try{zh=localStorage.getItem('tower-language')==='zh';}catch{}
export const tr=(en,cn)=>zh?cn:en;
const listeners=new Set();
export function onLanguage(render){
  listeners.add(render);
  render();
}
export function switchLanguage(){
  zh=!zh;
  try{localStorage.setItem('tower-language',zh?'zh':'en');}catch{}
  for(const render of listeners)render();
}
onLanguage(()=>{
  document.documentElement.lang=tr('en','zh-CN');
  document.title=tr('Yuwei’s Little Tower','雨薇的小塔');
});
