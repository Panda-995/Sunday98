'use strict';
const assert = require('node:assert/strict');
const { keys, effects } = require('../shared/keyboard.json');
const {capabilities}=require('../shared/lighting.cjs');
const PLATES = new Set(['K49','K99','K100','K101']);
const PHYSICAL = keys.filter(k=>!PLATES.has(k.id));
const KEY_BY_ID = new Map(PHYSICAL.map(k=>[k.id,k]));
const REPORT_SIZE = 520, KEY_BYTES = 512, CONFIG_BYTES = 128, RGB_BYTES = 512, CUSTOM_BYTES = 378;
const COMMANDS = Object.freeze({getKeys:0x83,setKeys:0x03,getConfig:0x84,setConfig:0x04,getPalette:0x8a,setPalette:0x0a,getCustom:0x86,setCustom:0x06,getBattery:0x87});
const ALLOWED = new Set(Object.values(COMMANDS));
function packet(reportId,command,length,{layer=0,page=0,pages=1,payload}={}) {
  assert([6,9].includes(reportId));assert(ALLOWED.has(command));assert(Number.isInteger(length)&&length>0&&length<=512);
  assert(Number.isInteger(layer)&&layer>=0&&layer<=3);assert(page>=0&&page<pages&&pages<=32);
  const p=Buffer.alloc(REPORT_SIZE);p.set([reportId,command,layer,0,pages,page,length&255,length>>8]);
  if(payload){assert(payload.length===length);Buffer.from(payload).copy(p,8);}
  return p;
}
function response(buffer,request) {
  const b=Buffer.from(buffer),size=request.readUInt16LE(6);
  if(b.length<size+8||b[0]!==request[0]||b[1]!==request[1]||b[2]!==request[2]||b[5]!==request[5])throw Error('设备应答不匹配，请重新连接后重试');
  return Buffer.from(b.subarray(8,8+size));
}
function decodeBattery(bytes) {
  if(bytes.length!==2||bytes[0]>100)throw Error('设备未提供有效电量');
  return {percent:bytes[0],charging:!!(bytes[1]&0xf0)&&!(bytes[1]&0x0f),rawFlags:bytes[1],updatedAt:Date.now()};
}
const aliases = {NUMADD:'NUM+',ESC:'ESCAPE',CONTROL:'CTRL','左CTRL':'CTRL',SUPER:'WIN',WINDOWS:'WIN',META:'WIN',RETURN:'ENTER','空格':'SPACE','空格键':'SPACE',DEL:'DELETE',PGUP:'PAGEUP',PGDN:'PAGEDOWN',BACK:'BACKSPACE','左SHIFT':'SHIFT','左ALT':'ALT'};
const modifiers={CTRL:1,SHIFT:2,ALT:4,WIN:8,RCTRL:16,RSHIFT:32,RALT:64,RWIN:128};
const hidCodes={ESCAPE:0x29,ENTER:0x28,TAB:0x2b,BACKSPACE:0x2a,SPACE:0x2c,CAPSLOCK:0x39,CAPS:0x39,DELETE:0x4c,HOME:0x4a,END:0x4d,PAGEUP:0x4b,PAGEDOWN:0x4e,INSERT:0x49,UP:0x52,DOWN:0x51,LEFT:0x50,RIGHT:0x4f,ARROWUP:0x52,ARROWDOWN:0x51,ARROWLEFT:0x50,ARROWRIGHT:0x4f,NUMLOCK:0x53,NUM:0x53,'NUM/':0x54,'NUM*':0x55,'NUM-':0x56,'NUM+':0x57,'NUMENTER':0x58,'NUM.':0x63,'NUM0':0x62,'-':0x2d,'=':0x2e,'[':0x2f,']':0x30,'\\':0x31,';':0x33,"'":0x34,'`':0x35,',':0x36,'.':0x37,'/':0x38,PRINTSCREEN:0x46,SCROLLLOCK:0x47,PAUSE:0x48};
for(let i=0;i<26;i++)hidCodes[String.fromCharCode(65+i)]=4+i;
for(let i=1;i<=9;i++){hidCodes[String(i)]=0x1d+i;hidCodes['NUM'+i]=0x58+i;}
hidCodes['0']=0x27;for(let i=1;i<=12;i++)hidCodes['F'+i]=0x39+i;for(let i=13;i<=24;i++)hidCodes['F'+i]=0x68+i-13;
function normalize(text){const s=String(text).trim().toUpperCase().replace(/\s+/g,'');return aliases[s]||s;}
function encodeBinding(binding) {
  if(!binding||typeof binding!=='object')throw Error('请选择按键功能');
  const type=binding.type,value=String(binding.value||'');
  if(type==='key'&&value.trim().toUpperCase()==='FN')return Buffer.from([13,0,0,0]);
  if(type==='disabled')return Buffer.alloc(4);
  if(type==='raw'){if(!Array.isArray(binding.bytes)||binding.bytes.length!==4||binding.bytes.some(n=>!Number.isInteger(n)||n<0||n>255))throw Error('按键数据无效');return Buffer.from(binding.bytes);}
  if(type==='macro'){const i=Number(binding.slot);if(!Number.isInteger(i)||i<0||i>11)throw Error('最多同时绑定 12 个后台宏');return Buffer.from([0,0,0,0x68+i]);}
  if(type==='media'){
    const c={'播放 / 暂停':0xcd,'音量 +':0xe9,'音量 −':0xea,'音量 -':0xea,'静音':0xe2,'上一曲':0xb6,'下一曲':0xb5,'停止播放':0xb7,'计算器':0x192,'浏览器':0x223}[value];
    if(c===undefined)throw Error('不支持的多媒体功能');return Buffer.from([2,0,c>>8,c&255]);
  }
  if(type==='mouse'){
    const c={'左键':1,'右键':2,'中键':3,'后退':4,'前进':5}[value];
    if(!c)throw Error('不支持的鼠标功能');return Buffer.from([1,c,1,0]);
  }
  if(!['key','shortcut'].includes(type))throw Error('不支持的按键类型');
  const tokens=value.replace(/NUM\s*\+/gi,'NUMADD').split('+').map(normalize).filter(Boolean);let mods=0;const normal=[];
  for(const token of tokens){if(modifiers[token])mods|=modifiers[token];else normal.push(token);}
  if(normal.length>2||(!normal.length&&!mods))throw Error('请输入一个按键，或修饰键加最多两个按键');
  if(normal.some(x=>hidCodes[x]===undefined))throw Error('无法识别按键：'+normal.filter(x=>hidCodes[x]===undefined).join('、'));
  return Buffer.from([0,mods,normal[1]?hidCodes[normal[1]]:0,normal[0]?hidCodes[normal[0]]:0]);
}
function defaultBinding(key) {
  if(key.id==='K97')return Buffer.from([0,0,0,0x58]);
  const label=key.label;
  const values={LCtrl:'Ctrl',LWin:'Win',LAlt:'Alt',RAlt:'RAlt',LShift:'Shift',RShift:'RShift',FN:'Fn'};
  if(label==='FN')return Buffer.from([0x0d,0,0,0]);
  return encodeBinding({type:'key',value:values[label]||label.replace(/^Num /,'Num').replace('NumLock','NumLock')});
}
function decodeBinding(bytes) {
  const b=Buffer.from(bytes),reverse=new Map(Object.entries(hidCodes).map(([name,n])=>[n,name]));
  if(b.every(x=>x===0))return {type:'disabled',value:'禁用按键',bytes:[...b]};
  if(b[0]===0){
    const names=[];for(const [name,bit]of Object.entries(modifiers))if(b[1]&bit)names.push({CTRL:'Ctrl',SHIFT:'Shift',ALT:'Alt',WIN:'Win',RCTRL:'RCtrl',RSHIFT:'RShift',RALT:'RAlt',RWIN:'RWin'}[name]);
    if(b[3])names.push(reverse.get(b[3])||'HID '+b[3]);if(b[2])names.push(reverse.get(b[2])||'HID '+b[2]);
    return {type:'shortcut',value:names.join(' + '),bytes:[...b]};
  }
  if(b[0]===2){const usage=b[2]*256+b[3],m={205:'播放 / 暂停',233:'音量 +',234:'音量 −',226:'静音',182:'上一曲',181:'下一曲',183:'停止播放',402:'计算器',547:'浏览器'};return {type:'media',value:m[usage]||'多媒体 '+usage,bytes:[...b]};}
  if(b[0]===1)return {type:'mouse',value:({1:'左键',2:'右键',3:'中键',4:'后退',5:'前进'})[b[1]]||'鼠标功能',bytes:[...b]};
  if(b[0]===0x0d)return {type:'raw',value:b[1]?'FN2':'FN',bytes:[...b]};
  return {type:'raw',value:'设备功能',bytes:[...b]};
}
function patchMappings(raw,bindings,layer) {
  if(!Buffer.isBuffer(raw)||raw.length!==KEY_BYTES)throw Error('尚未读取键盘配置');
  const next=Buffer.from(raw);
  for(const [id,binding]of Object.entries(bindings||{})){
    const key=KEY_BY_ID.get(id);if(!key)throw Error('不能修改铭牌或未知键位');
    if(key.matrix<0||key.matrix>=126)throw Error('键位矩阵索引无效');
    const encoded=binding.restore?defaultBinding(key):encodeBinding(binding.bytes?{type:'raw',bytes:binding.bytes}:binding);encoded.copy(next,key.matrix*4);
  }
  if(raw[510]===0x5a&&raw[511]===0xa5){next[510]=0x5a;next[511]=0xa5;}
  return next;
}
function parseLighting(config,palette,custom) {
  const effect=effects.find(e=>e.values[0]===config[10])||effects.at(-1);
  const i=Math.min(18,effect.option-1),base=58+i*2;
  const packed=config[base+1]||0;
  const p=effect.values[0]*21;
  const rgb=Array.from(palette.subarray(p,p+3));
  const color='#'+rgb.map(x=>x.toString(16).padStart(2,'0')).join('');
  const colors={};for(const k of PHYSICAL){const m=k.matrix;if(m<126)colors[k.id]='#'+[custom[m],custom[m+126],custom[m+252]].map(x=>(x||0).toString(16).padStart(2,'0')).join('');}
  const caps=capabilities(effect.option);
  return {effect:effect.option,speed:caps.speed?Math.min(4,packed>>4):0,brightness:caps.off?0:caps.brightness?Math.min(4,config[base]||0):4,multicolor:caps.multicolor&&(packed&15)===7,color:color.length===7?color:'#b7cca7',customColors:colors};
}
function patchLighting(raw,rawPalette,rawCustom,settings) {
  if(raw.length!==128||rawPalette.length!==512||rawCustom.length!==378)throw Error('灯光配置长度无效');
  const effect=effects.find(e=>e.option===Number(settings.effect));if(!effect)throw Error('灯效模式无效');
  for(const name of ['brightness','speed'])if(!Number.isInteger(settings[name])||settings[name]<0||settings[name]>4)throw Error('灯效参数必须是 1–5 档');
  if(!/^#[0-9a-f]{6}$/i.test(settings.color))throw Error('颜色格式无效');
  const config=Buffer.from(raw),palette=Buffer.from(rawPalette),custom=Buffer.from(rawCustom);
  config[9]=effect.option===19?1:0;config[10]=effect.values[0];
  const caps=capabilities(effect.option);
  // OEM UI captures prove: first byte = brightness; upper nibble of second = speed.
  // Keep the original option index, including entries hidden by LedMask.
  if(caps.speed||caps.brightness||caps.multicolor){const i=Math.min(18,effect.option-1),base=58+i*2;if(caps.brightness)config[base]=settings.brightness;config[base+1]=(caps.speed?settings.speed<<4:config[base+1]&240)|(caps.multicolor&&settings.multicolor?7:0);}
  const index=effect.values[0]*21;
  if(index+3<510)Buffer.from(settings.color.slice(1),'hex').copy(palette,index);
  if(effect.option===19)for(const [id,hex]of Object.entries(settings.customColors||{})){
    const key=KEY_BY_ID.get(id);if(!key||key.matrix>=126||!/^#[0-9a-f]{6}$/i.test(hex))throw Error('逐键颜色数据无效');
    const rgb=Buffer.from(hex.slice(1),'hex');for(let c=0;c<3;c++)custom[key.matrix+c*126]=rgb[c];
  }
  return {config,palette,custom};
}
// Recovered from CDevG5KB SideLED serialization (0x49ebe2–0x49ec0c).
// Mode 1 native gradient and mode 3 steady were observed on this Sunday98.
const EMBLEM_COLORS=['#ff0000','#00ff00','#0000ff','#ffff00','#ff00ff','#00ffff','#ffffff'];
function parseEmblem(config){return {mode:config[18],color:config[19],brightness:config[20],speed:config[21]};}
function patchEmblem(raw,settings){
 if(!Buffer.isBuffer(raw)||raw.length!==128)throw Error('尚未读取铭牌灯配置');
 if(!settings||![1,2,3].includes(settings.mode))throw Error('不支持的铭牌灯模式');
 for(const [name,max]of [['color',7],['brightness',4],['speed',4]])if(!Number.isInteger(settings[name])||settings[name]<0||settings[name]>max)throw Error('铭牌灯参数无效：'+name);
 const next=Buffer.from(raw);next.set([settings.mode,settings.color,settings.brightness,settings.speed],18);return next;
}
module.exports={PHYSICAL,PLATES,KEY_BY_ID,REPORT_SIZE,KEY_BYTES,CONFIG_BYTES,RGB_BYTES,CUSTOM_BYTES,COMMANDS,packet,response,decodeBattery,encodeBinding,decodeBinding,defaultBinding,patchMappings,parseLighting,patchLighting,parseEmblem,patchEmblem,EMBLEM_COLORS};
