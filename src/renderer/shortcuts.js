(function(root){'use strict';
 const media=['上一曲','下一曲','播放 / 暂停','停止播放','音量 +','音量 −','静音','计算器','浏览器'];
 const recommendations=[{key:'K92',value:'上一曲'},{key:'K94',value:'下一曲'},{key:'K82',value:'音量 +'},{key:'K93',value:'音量 −'}];
 const effective=(device,drafts,id)=>drafts['fn1:'+id]||device?.[id];
 const nonzero=b=>b&&b.type!=='disabled'&&(!b.bytes||b.bytes.some(n=>n!==0));
 const reserved=b=>nonzero(b)&&b.type==='raw'&&(!b.bytes||![0,1,2].includes(b.bytes[0]));
 const empty=()=>({type:'disabled',value:'跟随基础层'});
 function entries(device,drafts,keys){return keys.filter(k=>k.label!=='FN').map(k=>({key:k.id,binding:effective(device,drafts,k.id),pending:Object.hasOwn(drafts,'fn1:'+k.id)})).filter(e=>nonzero(e.binding)&&!reserved(e.binding));}
 function plan(device,drafts,keys,{key,binding,editing=null}){
  const target=keys.find(k=>k.id===key);if(!target||target.label==='FN')throw Error('请选择一个实体按键，Fn 键本身不能作为触发键');
  if(!binding||!['key','shortcut','media','mouse'].includes(binding.type)||typeof binding.value!=='string'||!binding.value.trim())throw Error('请选择快捷键功能');
  const current=effective(device,drafts,key);if(reserved(current))throw Error('此按键有键盘内置功能，请选择其他按键');
  if(editing!==key&&nonzero(current))throw Error('此组合已经设置，请编辑现有快捷键');
  const changes={};if(editing&&editing!==key)changes['fn1:'+editing]=empty();changes['fn1:'+key]={type:binding.type,value:binding.value.trim()};return changes;
 }
 function preset(device,drafts,keys){const changes={};for(const r of recommendations){if(nonzero(effective(device,drafts,r.key)))continue;Object.assign(changes,plan(device,{...drafts,...changes},keys,{key:r.key,binding:{type:'media',value:r.value}}));}return changes;}
 const api={media,recommendations,effective,nonzero,reserved,empty,entries,plan,preset};if(typeof module!=='undefined'&&module.exports)module.exports=api;root.SundayShortcuts=api;
})(typeof window!=='undefined'?window:globalThis);
