'use strict';
const {Worker}=require('node:worker_threads');const path=require('node:path');
class DeviceClient{
 constructor(dataDir){this.seq=0;this.pending=new Map();this.worker=new Worker(path.join(__dirname,'device-worker.cjs'),{workerData:{dataDir}});this.worker.on('message',({id,result,error})=>{const p=this.pending.get(id);if(!p)return;clearTimeout(p.timer);this.pending.delete(id);error?p.reject(Error(error)):p.resolve(result);});this.worker.on('error',e=>{for(const p of this.pending.values()){clearTimeout(p.timer);p.reject(e);}this.pending.clear();});}
 call(method,args){return new Promise((resolve,reject)=>{const id=++this.seq;const timer=setTimeout(()=>{this.pending.delete(id);reject(Error('设备操作超时，请重新连接键盘'));},30000);this.pending.set(id,{resolve,reject,timer});this.worker.postMessage({id,method,args});});}
 async close(){await this.call('close').catch(()=>{});await this.worker.terminate();}
}
module.exports=DeviceClient;
