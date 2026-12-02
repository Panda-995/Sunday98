'use strict';
const fs=require('node:fs'),path=require('node:path');
const {PHYSICAL}=require('./protocol.cjs'),{code}=require('../renderer/key-test.js');
const IDS=new Set(PHYSICAL.map(k=>k.id)),BY_CODE=new Map(PHYSICAL.map(k=>[code(k),k.id]).filter(([c])=>c));
function dayKey(date){return [date.getFullYear(),String(date.getMonth()+1).padStart(2,'0'),String(date.getDate()).padStart(2,'0')].join('-');}
function localDate(value){const [y,m,d]=value.split('-').map(Number);return new Date(y,m-1,d);}
function dateValid(value){return typeof value==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(value)&&dayKey(localDate(value))===value;}
function addDays(date,n){const d=new Date(date);d.setDate(d.getDate()+n);return d;}
function countsValid(value){return value&&typeof value==='object'&&!Array.isArray(value)&&Object.entries(value).every(([key,n])=>IDS.has(key)&&Number.isSafeInteger(n)&&n>=0);}
function validate(value){if(!value||value.version!==1||typeof value.enabled!=='boolean'||!dateValid(value.firstDay)||!countsValid(value.allTime)||!value.days||Array.isArray(value.days)||Object.keys(value.days).length>401||!Object.entries(value.days).every(([date,counts])=>dateValid(date)&&countsValid(counts)))throw Error('按键统计文件无效');return value;}
function range(period,offset,now){const today=localDate(dayKey(now));let start=new Date(today),end;
 if(period==='week'){start=addDays(start,-((start.getDay()+6)%7)+offset*7);end=addDays(start,6);}
 else if(period==='month'){start=new Date(start.getFullYear(),start.getMonth()+offset,1);end=new Date(start.getFullYear(),start.getMonth()+1,0);}
 else if(period==='all'){start=null;end=today;}
 else{start=addDays(start,offset);end=start;}
 return{start,end};
}
class UsageStore{
 constructor(folder,{now=()=>new Date(),onChange=()=>{}}={}){this.file=path.join(folder,'usage.json');this.now=now;this.onChange=onChange;this.held=new Set();this.dirty=false;this.timer=null;this.currentValid=false;this.value={version:1,enabled:true,firstDay:dayKey(now()),allTime:{},days:{}};
  for(const file of [this.file,this.file+'.previous'])try{if(fs.statSync(file).size>2000000)continue;this.value=validate(JSON.parse(fs.readFileSync(file,'utf8')));this.currentValid=file===this.file;if(!this.currentValid)this.dirty=true;break;}catch{}this.prune();
 }
 prune(){const first=dayKey(addDays(this.now(),-399));for(const date of Object.keys(this.value.days))if(date<first){delete this.value.days[date];this.dirty=true;}}
 record({code:input,down}){if(typeof down!=='boolean'||!BY_CODE.has(input))return false;if(!down){this.held.delete(input);return false;}if(this.held.has(input))return false;this.held.add(input);if(!this.value.enabled)return false;
  const id=BY_CODE.get(input),date=dayKey(this.now());const day=this.value.days[date]||(this.value.days[date]={});day[id]=(day[id]||0)+1;this.value.allTime[id]=(this.value.allTime[id]||0)+1;this.prune();this.dirty=true;this.schedule();this.onChange();return true;
 }
 release(){this.held.clear();}
 schedule(){if(!this.timer){this.timer=setTimeout(()=>{this.timer=null;try{this.flush();}catch(error){this.lastError=error.message;this.onChange();}},5000);this.timer.unref();}}
 setEnabled(enabled){if(typeof enabled!=='boolean')throw Error('统计开关无效');this.value.enabled=enabled;this.dirty=true;this.flush();this.onChange();}
 flush(){clearTimeout(this.timer);this.timer=null;if(!this.dirty)return;validate(this.value);fs.mkdirSync(path.dirname(this.file),{recursive:true});fs.writeFileSync(this.file+'.tmp',JSON.stringify(this.value));if(this.currentValid&&fs.existsSync(this.file))fs.copyFileSync(this.file,this.file+'.previous');fs.renameSync(this.file+'.tmp',this.file);this.dirty=false;this.currentValid=true;this.lastError=null;}
 summary({period='today',offset=0}={}){if(!['today','week','month','all'].includes(period)||!Number.isInteger(offset)||offset>0||offset< -400)throw Error('统计时间范围无效');this.prune();const now=this.now(),r=range(period,period==='all'?0:offset,now),counts={},days=[];
  const firstRetained=Object.keys(this.value.days).sort()[0]||dayKey(now);if(period==='all')Object.assign(counts,this.value.allTime);else for(const [date,day]of Object.entries(this.value.days))if(date>=dayKey(r.start)&&date<=dayKey(r.end))for(const [id,n]of Object.entries(day))counts[id]=(counts[id]||0)+n;
  const start=period==='all'?addDays(now,-13):r.start,end=r.end;
  for(let date=localDate(dayKey(start));date<=end;date=addDays(date,1)){const key=dayKey(date),total=Object.values(this.value.days[key]||{}).reduce((a,b)=>a+b,0);days.push({date:key,total});}
  const total=Object.values(counts).reduce((a,b)=>a+b,0),top=Object.entries(counts).filter(([,n])=>n>0).sort((a,b)=>b[1]-a[1]).slice(0,5).map(([id,count])=>({id,count}));
  return{period,offset,enabled:this.value.enabled,counts,total,activeKeys:Object.values(counts).filter(n=>n>0).length,max:top[0]?.count||0,top,days,firstDay:this.value.firstDay,start:period==='all'?this.value.firstDay:dayKey(r.start),end:dayKey(r.end),canPrevious:period!=='all'&&dayKey(r.start)>firstRetained,canNext:offset<0,error:this.lastError||null};
 }
 close(){this.flush();this.release();}
}
module.exports={UsageStore,dayKey,range,validate,BY_CODE};
