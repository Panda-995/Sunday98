'use strict';
const {_electron:electron}=require('playwright');const path=require('node:path');const fs=require('node:fs');
(async()=>{const out=path.resolve('artifacts');fs.mkdirSync(out,{recursive:true});const env={...process.env,SUNDAY98_TEST_DATA:path.resolve('.smoke-data')};delete env.ELECTRON_RUN_AS_NODE;const app=await electron.launch({executablePath:path.resolve('node_modules/electron/dist/electron.exe'),args:[path.resolve('.'),'--smoke-test'],env});const w=await app.firstWindow();const errors=[];w.on('pageerror',e=>errors.push(e.message));w.on('console',m=>{if(m.type()==='error')errors.push(m.text());});try{
 await w.waitForFunction(()=>document.querySelector('#write-status')?.textContent==='已读取键盘配置',{timeout:20000});
 const report={pages:[],errors};for(const page of ['home','mapping','testing','lighting','shortcuts','profiles','settings']){await w.evaluate(p=>location.hash=p,page);await w.waitForTimeout(450);await w.screenshot({path:path.join(out,page+'.png')});report.pages.push({page,keys:await w.locator('.keyboard .key').count(),overflow:await w.evaluate(()=>document.documentElement.scrollWidth>innerWidth)});}
 report.device=await app.evaluate(async({ipcMain,BrowserWindow})=>{const win=BrowserWindow.getAllWindows()[0];return {visible:win.isVisible(),title:win.getTitle(),sandbox:win.webContents.getLastWebPreferences().sandbox};});
 fs.writeFileSync(path.join(out,'smoke.json'),JSON.stringify(report,null,2));console.log(JSON.stringify(report));if(errors.length)process.exitCode=1;
 }finally{await app.close();}})().catch(e=>{console.error(e);process.exitCode=1;});

