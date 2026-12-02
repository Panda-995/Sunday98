'use strict';
const normal={1:'Escape',14:'Backspace',15:'Tab',28:'Enter',29:'ControlLeft',42:'ShiftLeft',54:'ShiftRight',56:'AltLeft',57:'Space',58:'CapsLock',69:'NumLock',70:'ScrollLock',71:'Numpad7',72:'Numpad8',73:'Numpad9',74:'NumpadSubtract',75:'Numpad4',76:'Numpad5',77:'Numpad6',78:'NumpadAdd',79:'Numpad1',80:'Numpad2',81:'Numpad3',82:'Numpad0',83:'NumpadDecimal',55:'NumpadMultiply',87:'F11',88:'F12',100:'F13',12:'Minus',13:'Equal',26:'BracketLeft',27:'BracketRight',43:'Backslash',39:'Semicolon',40:'Quote',41:'Backquote',51:'Comma',52:'Period',53:'Slash'};
for(let i=0;i<10;i++)normal[2+i]=i===9?'Digit0':'Digit'+(i+1);
for(let i=0;i<10;i++)normal[59+i]='F'+(i+1);
for(const [start,letters]of [[16,'QWERTYUIOP'],[30,'ASDFGHJKL'],[44,'ZXCVBNM']])for(let i=0;i<letters.length;i++)normal[start+i]='Key'+letters[i];
const extended={28:'NumpadEnter',29:'ControlRight',53:'NumpadDivide',56:'AltRight',71:'Home',72:'ArrowUp',73:'PageUp',75:'ArrowLeft',77:'ArrowRight',79:'End',80:'ArrowDown',81:'PageDown',82:'Insert',83:'Delete',91:'MetaLeft',92:'MetaRight',93:'ContextMenu'};
function code({scan,flags,vk}){if(vk>=255||!Number.isInteger(scan)||scan<0||scan>255)return null;return ((flags&2)?extended:normal)[scan]||null;}
module.exports={code};
