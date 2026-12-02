'use strict';
const {contextBridge,ipcRenderer}=require('electron');
const calls=['initialize','refresh-device','save-state','get-usage','set-usage-enabled','apply-mappings','apply-lighting','apply-emblem-lighting','apply-profile','validate-binding','restore-device','window-action','export-data','import-data','open-data','open-author-home'];
const api=Object.fromEntries(calls.map(name=>[name.replace(/-([a-z])/g,(_,c)=>c.toUpperCase()),async(...args)=>{const r=await ipcRenderer.invoke(name,...args);if(!r.ok)throw Error(r.error);return r.data;}]));
api.on=(name,callback)=>{if(!['device-status','device-reconnected','device-busy','window-visible','usage-changed','input-status'].includes(name))throw Error('事件无效');const listener=(_event,value)=>callback(value);ipcRenderer.on(name,listener);return()=>ipcRenderer.removeListener(name,listener);};
contextBridge.exposeInMainWorld('sunday',api);
