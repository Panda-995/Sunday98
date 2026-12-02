'use strict';
const {app,BrowserWindow,ipcMain,Tray,Menu,nativeImage,dialog,shell,powerMonitor}=require('electron');
const fs=require('node:fs');const path=require('node:path');
const {Store,validate}=require('./store.cjs');const DeviceClient=require('./device.cjs');const P=require('./protocol.cjs');
const {UsageStore}=require('./usage-store.cjs');const InputService=require('./input-service.cjs');
let usage,input,usageNotice;
function usageStatus(args){return {...usage.summary(args),input:{...input.status}};}
function usageChanged(){if(usageNotice)return;usageNotice=setTimeout(()=>{usageNotice=null;emit('usage-changed',null);},500);usageNotice.unref();}
let trayTooltip='';
const testing=process.argv.includes('--smoke-test');let win,tray,device,store,timer,quitting=false,busy=false,polling=false,status={connected:false,connection:'offline',battery:null};
const root=path.resolve(__dirname,'../..');const {dataDir,installationMode}=require('./paths.cjs').storagePaths({packaged:app.isPackaged,execPath:process.execPath,root,localAppData:process.env.LOCALAPPDATA,appData:app.getPath('appData'),override:process.env.SUNDAY98_TEST_DATA});
fs.mkdirSync(path.join(dataDir,'runtime'),{recursive:true});app.setPath('userData',path.join(dataDir,'runtime'));app.setPath('sessionData',path.join(dataDir,'runtime'));app.setName('Sunday98');
if(!app.requestSingleInstanceLock()){app.quit();}else{
 app.on('second-instance',()=>{win?.show();win?.focus();});app.whenReady().then(start).catch(e=>{dialog.showErrorBox('Sunday98 无法启动',e.message);app.quit();});
}
function emit(channel,value){if(win&&!win.isDestroyed())win.webContents.send(channel,value);}
function updateTray(){if(!tray)return;const battery=status.battery?` · ${status.battery.percent}%${status.battery.charging?' · 充电中':''}`:'';tray.setToolTip(trayTooltip=`Sunday98 · ${status.connected?(status.connection==='usb'?'USB 有线':'2.4G 无线'):'未连接'}${battery}`);tray.setContextMenu(Menu.buildFromTemplate([{label:'打开 Sunday98',click:()=>{win.show();win.focus();}},{label:status.battery?`电量 ${status.battery.percent}%${status.battery.charging?' · 充电中':''}`:status.connected?'电量暂不可用':'设备未连接',enabled:false},{type:'separator'},{label:'退出',click:()=>{quitting=true;app.quit();}}]));}
async function poll(){if(busy||polling){schedule();return;}polling=true;try{const previous=status.connected;status=await device.call('status');if(!previous){status=await device.call('snapshot');emit('device-reconnected',status);}}catch(e){status={connected:false,connection:'offline',battery:null,error:e.message};}finally{polling=false;updateTray();emit('device-status',status);schedule();}}
function schedule(){clearTimeout(timer);timer=setTimeout(poll,win?.isVisible()&&!win.isMinimized()?15000:60000);timer.unref();}
async function runDevice(method,args){if(busy)throw Error('正在操作键盘，请稍候');busy=true;emit('device-busy',true);try{return await device.call(method,args);}finally{busy=false;emit('device-busy',false);}}
function handle(name,fn){ipcMain.handle(name,async(event,...args)=>{if(event.sender!==win.webContents||!event.senderFrame?.url.startsWith('file://'))return {ok:false,error:'操作来源无效'};try{return {ok:true,data:await fn(...args)};}catch(e){return {ok:false,error:e.message};}});}
async function start(){
 store=new Store(dataDir);device=new DeviceClient(dataDir);usage=new UsageStore(dataDir,{onChange:usageChanged});input=new InputService();
 input.on('key',event=>{if(!(testing&&process.env.SUNDAY98_TEST_IGNORE_RAW==='1'))usage.record(event);});input.on('release',()=>usage.release());input.on('status',status=>{emit('input-status',status);usageChanged();});
 win=new BrowserWindow({width:1400,height:960,minWidth:1100,minHeight:740,frame:false,show:false,backgroundColor:'#f6f7f0',title:'Sunday98',icon:path.join(root,'src/renderer/assets/app.ico'),webPreferences:{preload:path.join(__dirname,'preload.cjs'),contextIsolation:true,nodeIntegration:false,sandbox:true,spellcheck:false,devTools:testing}});
 win.webContents.setWindowOpenHandler(()=>({action:'deny'}));win.webContents.on('will-navigate',(e,url)=>{if(!url.startsWith('file://'+path.join(root,'src/renderer/index.html').replace(/\\/g,'/')))e.preventDefault();});win.webContents.session.setPermissionRequestHandler((_wc,_permission,cb)=>cb(false));
 const image=nativeImage.createFromPath(path.join(root,'src/renderer/assets/app.ico'));tray=new Tray(image);tray.on('double-click',()=>{win.show();win.focus();});tray.on('click',()=>{win.show();win.focus();});updateTray();
 win.on('minimize',()=>{emit('window-visible',false);schedule();});win.on('restore',()=>{emit('window-visible',true);poll();});
 win.on('close',event=>{if(!quitting&&store.value.settings.resident&&store.value.settings.closeBehavior==='tray'){event.preventDefault();win.hide();}});win.on('hide',()=>{emit('window-visible',false);schedule();});win.on('show',()=>{emit('window-visible',true);poll();});
 handle('initialize',async()=>{let snapshot;try{snapshot=await runDevice('snapshot');status=snapshot;}catch(e){status={connected:false,connection:'offline',battery:null,error:e.message};}updateTray();return {state:store.value,device:snapshot||status,dataDir,version:app.getVersion(),installationMode};});
 handle('refresh-device',async()=>{if(busy)throw Error('正在操作键盘，请稍候');try{const s=await runDevice('snapshot');status=s;updateTray();return s;}catch(e){status={connected:false,connection:'offline',battery:null,error:e.message};updateTray();emit('device-status',status);throw e;}});
 handle('save-state',value=>{validate(value);if(value.settings.startup!==store.value.settings.startup){if(testing)throw Error('测试中不修改启动项');app.setLoginItemSettings({openAtLogin:value.settings.startup,path:process.execPath,args:['--background']});}store.save(value);return true;});
 handle('get-usage',args=>usageStatus(args));
 handle('set-usage-enabled',enabled=>{usage.setEnabled(enabled);return usageStatus();});
 handle('apply-mappings',async args=>{if(!args||typeof args.layers!=='object')throw Error('按键配置无效');for(const bindings of Object.values(args.layers))for(const[id,b]of Object.entries(bindings)){if(!P.KEY_BY_ID.has(id))throw Error('未知键位');if(!b.restore)P.encodeBinding(b.bytes?{type:'raw',bytes:b.bytes}:b);}return runDevice('mappings',args);});
 handle('apply-lighting',settings=>runDevice('lighting',settings));
 handle('apply-emblem-lighting',settings=>{P.patchEmblem(Buffer.alloc(128),settings);return runDevice('emblemLighting',settings);});
 handle('apply-profile',args=>runDevice('profile',args));
 handle('validate-binding',binding=>{P.encodeBinding(binding);return true;});
 handle('restore-device',async()=>{const r=await dialog.showMessageBox(win,{type:'question',buttons:['取消','恢复初次连接时的配置'],defaultId:0,cancelId:0,message:'恢复键位与灯光？',detail:'当前配置会先备份，再恢复本应用初次读取的键盘配置。'});if(r.response!==1)return null;return runDevice('restore');});
 handle('window-action',action=>{if(action==='minimize')win.hide();else if(action==='close')win.close();else if(action==='maximize')win.isMaximized()?win.unmaximize():win.maximize();else if(action==='quit'){quitting=true;app.quit();}return true;});
 handle('export-data',async payload=>{if(!payload||!['profile','all'].includes(payload.kind)||JSON.stringify(payload.data).length>2000000)throw Error('导出内容无效');const r=await dialog.showSaveDialog(win,{defaultPath:`Sunday98-${payload.kind}.json`,filters:[{name:'Sunday98 配置',extensions:['json']}]});if(r.canceled)return false;fs.writeFileSync(r.filePath,JSON.stringify(payload.data,null,2));return true;});
 handle('import-data',async()=>{const r=await dialog.showOpenDialog(win,{properties:['openFile'],filters:[{name:'Sunday98 配置',extensions:['json']}]});if(r.canceled)return null;const file=r.filePaths[0];if(fs.statSync(file).size>2000000)throw Error('文件过大');return JSON.parse(fs.readFileSync(file,'utf8'));});
 handle('open-data',()=>shell.openPath(dataDir));
 handle('open-author-home',async()=>{const url='https://xhslink.cn/o/2pNNTwJOYjg';if(!testing)await shell.openExternal(url);return {url,opened:!testing};});
 if(testing){globalThis.__sundayTestInfo=()=>({status,tooltip:trayTooltip,visible:win.isVisible(),dataDir,trayIconSize:image.getSize(),trayIconSha256:require('node:crypto').createHash('sha256').update(image.toPNG()).digest('hex')});globalThis.__sundayTestConnection=async connected=>{if(connected)await poll();else{status={connected:false,connection:'offline',battery:null};emit('device-status',status);}};}
 if(testing){globalThis.__sundayTestUsage=event=>{if(event)usage.record(event);return usageStatus();};globalThis.__sundayFlushUsage=()=>usage.flush();}
 for(const event of ['suspend','resume','lock-screen','unlock-screen'])powerMonitor.on(event,()=>usage.release());
 input.start();
 await win.loadFile(path.join(root,'src/renderer/index.html'));if(!process.argv.includes('--background'))win.show();schedule();
}
app.on('window-all-closed',()=>{if(quitting||!store?.value.settings.resident)app.quit();});app.on('before-quit',()=>{quitting=true;clearTimeout(timer);clearTimeout(usageNotice);input?.close();try{usage?.close();}catch(error){console.error('无法保存按键统计：'+error.message);}tray?.destroy();device?.close();});
