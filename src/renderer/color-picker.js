(function(root){
 'use strict';
 const clamp=(n,a=0,b=1)=>Math.max(a,Math.min(b,n));let cachedDisk;
 function hsvToHex(h,s,v){const k=n=>(n+h/60)%6;return '#'+[5,3,1].map(n=>Math.round(255*v*(1-s*Math.max(0,Math.min(k(n),4-k(n),1))))).map(n=>n.toString(16).padStart(2,'0')).join('');}
 function hexToHsv(hex){const c=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255),max=Math.max(...c),min=Math.min(...c),d=max-min;let h=0;if(d){const i=c.indexOf(max);h=(i===0?(c[1]-c[2])/d+(c[1]<c[2]?6:0):i===1?(c[2]-c[0])/d+2:(c[0]-c[1])/d+4)*60;}return {h,s:max?d/max:0,v:max};}
 function markup(){return '<div class="color-picker"><div class="wheel-row"><div class="color-wheel" role="group" aria-label="色轮，拖动选择色相与饱和度"><canvas width="320" height="320" aria-hidden="true"></canvas><i class="wheel-cursor" aria-hidden="true"></i></div><label class="value-rail"><span>明度</span><input class="picker-value" type="range" min="0" max="100" step="1" aria-label="颜色明度"><b class="picker-value-label">100</b></label></div><div class="hsv-fields"><label>色相<input class="picker-h" type="number" min="0" max="359" step="1" aria-label="色相角度"></label><label>饱和度<input class="picker-s" type="number" min="0" max="100" step="1" aria-label="颜色饱和度百分比"></label><label>明度<input class="picker-v" type="number" min="0" max="100" step="1" aria-label="颜色明度百分比"></label></div></div>';}
 function mount(container,initial,onChange,onCommit){
  let hsv=hexToHsv(initial),pointer=null;const wheel=container.querySelector('.color-wheel'),canvas=wheel.querySelector('canvas'),cursor=wheel.querySelector('i'),rail=container.querySelector('.picker-value');
  const ctx=canvas.getContext('2d'),size=320,r=158;
  if(!cachedDisk){cachedDisk=ctx.createImageData(size,size);for(let y=0;y<size;y++)for(let x=0;x<size;x++){const dx=x-size/2,dy=y-size/2,s=Math.hypot(dx,dy)/r;if(s>1)continue;const h=(Math.atan2(dy,dx)*180/Math.PI+360)%360,hex=hsvToHex(h,s,1),i=(y*size+x)*4;cachedDisk.data[i]=parseInt(hex.slice(1,3),16);cachedDisk.data[i+1]=parseInt(hex.slice(3,5),16);cachedDisk.data[i+2]=parseInt(hex.slice(5,7),16);cachedDisk.data[i+3]=Math.round(clamp((1-s)*r)*255);}}
  ctx.putImageData(cachedDisk,0,0);
  function update(){const rad=hsv.h*Math.PI/180;cursor.style.transform=`translate(${Math.cos(rad)*hsv.s*49}cqw,${Math.sin(rad)*hsv.s*49}cqw)`;cursor.style.background=hsvToHex(hsv.h,hsv.s,hsv.v);rail.style.setProperty('--rail-color',hsvToHex(hsv.h,hsv.s,1));rail.value=Math.round(hsv.v*100);container.querySelector('.picker-value-label').textContent=Math.round(hsv.v*100);container.querySelector('.picker-h').value=Math.round(hsv.h)%360;container.querySelector('.picker-s').value=Math.round(hsv.s*100);container.querySelector('.picker-v').value=Math.round(hsv.v*100);}
  function emit(commit=false){update();onChange(hsvToHex(hsv.h,hsv.s,hsv.v));if(commit)onCommit();}
  function point(e){const b=wheel.getBoundingClientRect(),x=(e.clientX-b.left)/b.width-.5,y=(e.clientY-b.top)/b.height-.5;hsv.h=(Math.atan2(y,x)*180/Math.PI+360)%360;hsv.s=clamp(Math.hypot(x,y)*2);if(hsv.v===0)hsv.v=1;emit();}
  wheel.addEventListener('pointerdown',e=>{if(e.button!==0||pointer!==null)return;e.preventDefault();pointer=e.pointerId;wheel.setPointerCapture(pointer);wheel.classList.add('dragging');point(e);});
  wheel.addEventListener('pointermove',e=>{if(e.pointerId===pointer)point(e);});
  wheel.addEventListener('lostpointercapture',()=>{if(pointer!==null){pointer=null;wheel.classList.remove('dragging');onCommit();}});
  wheel.addEventListener('pointerup',e=>{if(e.pointerId===pointer)wheel.releasePointerCapture(pointer);});
  rail.addEventListener('input',()=>{hsv.v=Number(rail.value)/100;emit();});rail.addEventListener('change',onCommit);
  for(const [cls,key,scale,max]of [['h','h',1,359],['s','s',100,100],['v','v',100,100]])container.querySelector('.picker-'+cls).addEventListener('change',e=>{hsv[key]=clamp(Number(e.target.value)||0,0,max)/scale;emit(true);});
  update();return {set(hex){hsv=hexToHsv(hex);update();}};
 }
 const api={hsvToHex,hexToHsv,markup,mount};if(typeof module!=='undefined'&&module.exports)module.exports=api;root.SundayColor=api;
})(typeof window!=='undefined'?window:globalThis);
