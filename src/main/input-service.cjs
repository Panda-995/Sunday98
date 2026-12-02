'use strict';
const {EventEmitter}=require('node:events'),{spawn}=require('node:child_process'),path=require('node:path'),readline=require('node:readline');
const {code}=require('./raw-key.cjs');
class InputService extends EventEmitter{
 constructor(){super();this.child=null;this.status={available:false,devices:0,error:null};this.stopped=false;this.retries=0;}
 start(){if(this.stopped||this.child)return;if(process.platform!=='win32'){this.status.error='此功能需要 Windows';return;}
  const child=this.child=spawn(path.join(__dirname,'../native/Sunday98.Input.exe'),[String(process.pid)],{windowsHide:true,stdio:['ignore','pipe','ignore']});
  const lines=readline.createInterface({input:child.stdout});lines.on('line',line=>{if(line.length>1024)return;try{this.accept(JSON.parse(line));}catch{}});
  child.on('error',e=>{this.status={...this.status,available:false,error:e.message};this.emit('status',this.status);});
  child.on('exit',()=>{lines.close();this.child=null;this.status.available=false;this.emit('release');this.emit('status',this.status);if(!this.stopped&&this.retries++<3){this.restart=setTimeout(()=>this.start(),3000);this.restart.unref();}});
 }
 accept(event){if(event.kind==='ready'||event.kind==='reset'){this.status={...this.status,available:true,devices:Math.max(0,Number(event.devices)||0),error:null};this.emit('release');this.emit('status',this.status);return;}if(event.kind==='error'){this.status.error=String(event.message).slice(0,200);this.emit('status',this.status);return;}
  if(event.kind!=='key'||typeof event.down!=='boolean')return;const value=code(event);if(!value)return;
  this.emit('key',{code:value,down:event.down});
 }
 close(){this.stopped=true;clearTimeout(this.restart);this.child?.kill();this.child=null;}
}
module.exports=InputService;
