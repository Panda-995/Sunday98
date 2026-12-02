(function(root){'use strict';
 // Insets are physical distances in the 676-unit reference, not a fraction of a long cap.
 function insets(key){const width=key.right-key.x,height=key.bottom-key.y;return {left:Math.min(2.1,width/5)/width*100,right:Math.min(2.1,width/5)/width*100,top:.7/height*100,bottom:Math.min(4.1,height/4)/height*100};}
 function style(key){const p=insets(key);return Object.entries(p).map(([name,value])=>'--cap-'+name+':'+value+'%').join(';')+';';}
 const api={insets,style};if(typeof module!=='undefined'&&module.exports)module.exports=api;root.SundayKeyMaterial=api;
})(typeof window!=='undefined'?window:globalThis);
