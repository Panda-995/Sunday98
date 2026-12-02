'use strict';
const {parentPort,workerData}=require('node:worker_threads');
const fs=require('node:fs');const path=require('node:path');const crypto=require('node:crypto');
const {commitBlocks}=require('./transaction.cjs');
const HID=require('node-hid');const P=require('./protocol.cjs');
const wait=ms=>Atomics.wait(new Int32Array(new SharedArrayBuffer(4)),0,0,ms);
let device,info,reportId;
function disconnect(){try{device?.close();}catch{}device=null;info=null;}
function connect(){
  const all=HID.devices();
  const next=all.find(d=>d.vendorId===0x258a&&d.productId===0x010c&&d.usagePage===0xff00&&/col06/i.test(d.path))||all.find(d=>d.vendorId===0x3554&&d.productId===0xfa09&&d.usagePage===0xff03&&d.usage===2);
  if(!next){disconnect();throw Error('未找到 Sunday98，请检查 USB 连接');}
  if(!device||info?.path!==next.path){disconnect();device=new HID.HID(next.path);info=next;reportId=next.vendorId===0x258a?6:9;}
  const release=next.release||next.releaseNumber;
  return {connected:true,connection:reportId===6?'usb':'wireless',product:'Sunday98',firmware:release?(release>>8)+'.'+(release&255).toString().padStart(2,'0'):'未读取'};
}
function read(cmd,size,layer=0){
  const request=P.packet(reportId,cmd,size,{layer});
  let last;
  for(let i=0;i<3;i++)try{device.sendFeatureReport([...request]);wait(65);return P.response(device.getFeatureReport(reportId,520),request);}catch(e){last=e;wait(60);}
  throw last;
}
function write(cmd,bytes,layer=0){const request=P.packet(reportId,cmd,bytes.length,{layer,payload:bytes});const n=device.sendFeatureReport([...request]);if(n<bytes.length+8)throw Error('设备写入不完整');wait(120);}
function block(name,layer=0){const map={keys:[0x83,512],config:[0x84,128],palette:[0x8a,512],custom:[0x86,378]};return read(...map[name],layer);}
function backup(blocks,reason){
  const folder=path.join(workerData.dataDir,'backups');fs.mkdirSync(folder,{recursive:true});
  const body={format:'sunday98-raw-backup-v1',createdAt:new Date().toISOString(),reason,device:{vendorId:info.vendorId,productId:info.productId},blocks:{}};
  for(const [name,bytes] of Object.entries(blocks))body.blocks[name]={hex:bytes.toString('hex'),sha256:crypto.createHash('sha256').update(bytes).digest('hex')};
  const file=path.join(folder,new Date().toISOString().replace(/[:.]/g,'-')+'-'+reason+'.json');fs.writeFileSync(file,JSON.stringify(body,null,2));return file;
}
function snapshot(){
  const status=connect(),layers={};let blocks={};
  for(let i=0;i<4;i++){const raw=block('keys',i);blocks['keys'+i]=raw;layers[i]=Object.fromEntries(P.PHYSICAL.map(k=>[k.id,P.decodeBinding(raw.subarray(k.matrix*4,k.matrix*4+4))]));}
  for(const n of ['config','palette','custom'])blocks[n]=block(n);
  if(!fs.existsSync(path.join(workerData.dataDir,'initial-backup.json'))){const file=backup(blocks,'initial');fs.copyFileSync(file,path.join(workerData.dataDir,'initial-backup.json'));}
  let battery=null;try{battery=P.decodeBattery(read(0x87,2,2));}catch{}
  return {...status,layers,lighting:P.parseLighting(blocks.config,blocks.palette,blocks.custom),emblemLighting:P.parseEmblem(blocks.config),battery};
}
function applyChanges(args,reason){
 connect();const operations=[];
 for(const [layer,bindings]of Object.entries(args.layers||{})){if(!/^[0-3]$/.test(layer))throw Error('按键层无效');const original=block('keys',Number(layer));operations.push({name:'keys'+layer,block:'keys',layer:Number(layer),command:3,original,next:P.patchMappings(original,bindings,Number(layer))});}
 if(args.lighting){if(!require('../shared/lighting.cjs').capabilities(args.lighting.effect).available)throw Error('该灯效未在原厂驱动中启用，请选择其他灯效');const originals={config:block('config'),palette:block('palette'),custom:block('custom')};const next=P.patchLighting(originals.config,originals.palette,originals.custom,args.lighting);if(args.emblemLighting)next.config=P.patchEmblem(next.config,args.emblemLighting);for(const name of ['palette','custom','config'])operations.push({name,block:name,layer:0,command:({palette:10,custom:6,config:4})[name],original:originals[name],next:next[name]});}
 else if(args.emblemLighting){const original=block('config');operations.push({name:'config',block:'config',layer:0,command:4,original,next:P.patchEmblem(original,args.emblemLighting)});}
 return commitBlocks(operations,{backup:blocks=>backup(blocks,reason),write:(op,bytes)=>write(op.command,bytes,op.layer),read:op=>block(op.block,op.layer)});
}
function applyMappings(args){return applyChanges(args,'mapping');}
function applyLighting(settings){return applyChanges({lighting:settings},'lighting');}
function restoreInitial(){
 connect();const file=path.join(workerData.dataDir,'initial-backup.json');if(!fs.existsSync(file))throw Error('尚无初始设备备份');
 const saved=JSON.parse(fs.readFileSync(file));if(saved.device?.vendorId!==info.vendorId||saved.device?.productId!==info.productId)throw Error('备份与当前设备不匹配');
 const targets=[];for(const name of ['keys0','keys1','keys2','keys3','palette','custom','config']){const key=name.startsWith('keys'),length=key?512:({palette:512,custom:378,config:128})[name],entry=saved.blocks?.[name];if(!entry||typeof entry.hex!=='string'||entry.hex.length!==length*2||!/^[0-9a-f]+$/i.test(entry.hex))throw Error('备份数据不完整：'+name);const next=Buffer.from(entry.hex,'hex');if(crypto.createHash('sha256').update(next).digest('hex')!==entry.sha256)throw Error('备份校验失败：'+name);targets.push({name,block:key?'keys':name,layer:key?Number(name.slice(-1)):0,command:key?3:({palette:10,custom:6,config:4})[name],next});}
 const operations=targets.map(op=>({...op,original:block(op.block,op.layer)}));commitBlocks(operations,{backup:blocks=>backup(blocks,'before-restore'),write:(op,bytes)=>write(op.command,bytes,op.layer),read:op=>block(op.block,op.layer)});return snapshot();
}
parentPort.on('message',({id,method,args})=>{try{
  let result;if(method==='snapshot')result=snapshot();else if(method==='status'){result=connect();try{result.battery=P.decodeBattery(read(0x87,2,2));}catch{result.battery=null;}}else if(method==='mappings')result=applyMappings(args);else if(method==='lighting')result=applyLighting(args);else if(method==='emblemLighting')result=applyChanges({emblemLighting:args},'emblem');else if(method==='profile')result=applyChanges(args,'profile');else if(method==='restore')result=restoreInitial();else if(method==='close'){disconnect();result=true;}else throw Error('未知设备操作');
  parentPort.postMessage({id,result});
}catch(error){if(/not found|disconnected|could not|无法|未找到/i.test(error.message))disconnect();parentPort.postMessage({id,error:error.message});}});
