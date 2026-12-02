'use strict';
const {effects,lighting}=require('./keyboard.json');
function capabilities(id){const e=effects.find(e=>e.option===Number(id));if(!e)throw Error('灯效模式无效');return {available:!(lighting.disabledMask&(1<<(e.option-1))),speed:!!e.values[2],brightness:!!e.values[3],color:!!e.values[6],multicolor:!!e.values[5],custom:e.option===19,off:e.option===20,forcedRainbow:!e.values[5]&&!e.values[6]&&![19,20].includes(e.option)};}
module.exports={capabilities};
