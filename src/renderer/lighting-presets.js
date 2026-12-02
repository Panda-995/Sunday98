(function(root){'use strict';
 const regions=[{id:'letters',name:'字母区',color:'#a8dab5'},{id:'wasd',name:'WASD',color:'#75aaf0'},{id:'arrows',name:'方向键',color:'#f5bbd2'},{id:'numpad',name:'数字区',color:'#ffd49c'}];
 function regionKeys(id,keys){return keys.filter(k=>id==='letters'?/^[A-Z]$/.test(k.label):id==='wasd'?/^[WASD]$/.test(k.label):id==='arrows'?['Up','Down','Left','Right'].includes(k.label):id==='numpad'?k.label.startsWith('Num')||k.id==='K97':false);}
 function region(id,keys,color){const preset=regions.find(p=>p.id===id);if(!preset)throw Error('未知灯光分区');return {effect:19,color:color||preset.color,multicolor:false,brightness:4,speed:0,customColors:Object.fromEntries(keys.map(k=>[k.id,regionKeys(id,keys).some(r=>r.id===k.id)?color||preset.color:'#000000']))};}
 function intersect(keys,box){return keys.filter(k=>k.right>=box.x&&k.x<=box.right&&k.bottom>=box.y&&k.y<=box.bottom).map(k=>k.id);}
 const api={regions,regionKeys,region,intersect};if(typeof module!=='undefined'&&module.exports)module.exports=api;root.SundayLightPresets=api;
})(typeof window!=='undefined'?window:globalThis);
