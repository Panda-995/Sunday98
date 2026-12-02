(function(root){'use strict';
 const reduce=matchMedia('(prefers-reduced-motion: reduce)');let transition=null,positions=new Map();
 const pointer=()=>document.documentElement.dataset.input!=='keyboard'&&!reduce.matches;
 function before(){positions=new Map([...document.querySelectorAll('[data-shortcut-row]')].map(e=>[e.dataset.shortcutRow,e.getBoundingClientRect().top]));}
 function after(){
  const item=document.querySelector('.nav-item.active'),marker=document.querySelector('#nav-motion-marker'),side=document.querySelector('.sidebar');
  if(item&&marker){const r=item.getBoundingClientRect(),s=side.getBoundingClientRect();marker.style.width=r.width+'px';marker.style.height=r.height+'px';marker.style.transform=`translate(${r.left-s.left}px,${r.top-s.top}px)`;marker.style.opacity=1;}
  if(pointer())for(const e of document.querySelectorAll('[data-shortcut-row]')){const old=positions.get(e.dataset.shortcutRow);if(old!==undefined){const dy=old-e.getBoundingClientRect().top;if(Math.abs(dy)>2)e.animate([{transform:`translateY(${dy}px)`},{transform:'translateY(0)'}],{duration:260,easing:'cubic-bezier(.22,1,.36,1)'});}}
  for(const e of document.querySelectorAll('#brightness,#speed'))range(e);
 }
 function range(e){const percent=(Number(e.value)-Number(e.min))/(Number(e.max)-Number(e.min))*100;e.style.setProperty('--range-progress',percent+'%');}
 function change(update,kind='route'){
  transition?.skipTransition();if(!pointer()||!document.startViewTransition){update();after();return;}
  document.documentElement.dataset.transition=kind;
  const current=transition=document.startViewTransition(()=>{update();after();});current.ready.catch(()=>{});current.updateCallbackDone.catch(error=>console.error('界面更新失败：',error.message));current.finished.catch(()=>{}).finally(()=>{if(transition===current){transition=null;delete document.documentElement.dataset.transition;}});
 }
 function revealRow(id){if(!pointer())return;const e=document.querySelector(`[data-shortcut-row="${id}"]`);if(e)e.animate([{opacity:.4,transform:'translateY(7px)'},{opacity:1,transform:'translateY(0)'}],{duration:240,easing:'cubic-bezier(.22,1,.36,1)'});}
 document.addEventListener('input',e=>{if(['brightness','speed'].includes(e.target.id))range(e.target);});
 document.addEventListener('pointerdown',e=>{if(e.button!==0||!pointer())return;const button=e.target.closest('button.primary,button.quiet');if(!button||button.disabled)return;const r=button.getBoundingClientRect(),wave=document.createElement('span');wave.className='press-wave';wave.setAttribute('aria-hidden','true');wave.style.left=(e.clientX-r.left)+'px';wave.style.top=(e.clientY-r.top)+'px';button.append(wave);wave.animate([{opacity:.28,transform:'translate(-50%,-50%) scale(.1)'},{opacity:0,transform:'translate(-50%,-50%) scale(2.8)'}],{duration:420,easing:'cubic-bezier(.22,1,.36,1)'}).finished.catch(()=>{}).finally(()=>wave.remove());});
 window.addEventListener('resize',after);root.SundayMotion={before,after,change,revealRow};
})(window);
