'use strict';
const $ = s => document.querySelector(s);
const escapeHTML = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const { themes, pages, paths } = window.SUNDAY_DESIGN;
Object.assign(paths, {
  shortcut:'<rect x="3" y="5" width="18" height="14" rx="4"/><path d="M7 9h3m4 0h3M7 13h2m3 0h5M9 16h6"/>',
  edit:'<path d="m15 4 5 5M4 20l5-1L21 7l-5-5L4 14Z"/>',
  search:'<circle cx="10" cy="10" r="6"/><path d="m15 15 5 5"/>',
  volume:'<path d="m4 9 4 0 5-5v16l-5-5H4ZM17 8a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14"/>',
  mute:'<path d="m4 9 4 0 5-5v16l-5-5H4Zm13 0 5 6m0-6-5 6"/>',
  previous:'<path d="M5 5v14m14-14L7 12l12 7Z"/>',
  next:'<path d="M19 5v14M5 5l12 7-12 7Z"/>',
  bolt:'<path d="m13 2-8 12h6l-1 8 9-13h-6Z"/>',
  refresh:'<path d="M20 7v5h-5M4 17v-5h5M5 7a8 8 0 0 1 14-1M19 17a8 8 0 0 1-14 1"/>',
  trash:'<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 10v7M14 10v7"/>',
  info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7h.01"/>',
  test:'<rect x="3" y="4" width="18" height="16" rx="4"/><path d="m7 12 3 3 7-7"/>',
  palette:'<circle cx="12" cy="12" r="9"/><circle cx="8" cy="9" r="1"/><circle cx="13" cy="7" r="1"/><circle cx="17" cy="11" r="1"/><path d="M6 16c6-5 9-1 7 4"/>'
});
const icon = name => `<svg viewBox="0 0 24 24" aria-hidden="true">${paths[name] || paths.flower}</svg>`;
const PLATE_KEYS = new Set(['K49', 'K99', 'K100', 'K101']);
const keys = KEYBOARD_DATA.keys.filter(k => !PLATE_KEYS.has(k.id));
const availableEffects=KEYBOARD_DATA.effects.filter(e=>!(KEYBOARD_DATA.lighting.disabledMask&(1<<(e.option-1))));
const compatibleLighting=s=>!s||availableEffects.some(e=>e.option===s.effect)?s:{...s,effect:s.effect===9?12:20,speed:0,brightness:s.effect===9?s.brightness:0};
const effectById = id => KEYBOARD_DATA.effects.find(e => e.option === Number(id));
const forcedRainbow = new Set([3, 15, 16, 17]);
const effectHints = {
  1:'所有按键保持同一种颜色。',2:'灯光一起缓缓亮起、暗下。',3:'全部按键同步渐变换色。',4:'按下按键，对应一排灯光亮起并消退。',5:'光点从上向下落下。',6:'光线围绕键盘中心旋转，支持单色与多彩。',7:'点击按键，光圈向外扩散。',8:'光点在不同位置柔和闪烁。',9:'点击按键，留下渐渐消退的光。',10:'光点沿着键位逐行穿行。',11:'光线像波浪一样起伏。',12:'按住键帽时亮起，松开后柔和消退。',13:'一条正弦光波穿过键盘。',14:'光带在左右两侧往返。',15:'四束彩光围绕中心旋转。',16:'彩色光带从上向下流淌。',17:'彩光从中心向四周展开。',18:'光线沿着旋涡轨迹旋转。',19:'单击多选或拖拽框选，一次设置多个按键。',20:'关闭所有按键灯光。'
};
const state = {
 theme:'sage',page:'home',key:'K1',layer:'base',category:'shortcut',shortcut:'Ctrl + S',drafts:{},bindings:{},
 effect:2,color:'#b7cca7',multicolor:false,brightness:3,speed:0,customColors:{},
 connection:'offline',resident:true,startup:false,liveLighting:true,recentColors:[],linked:true,closeBehavior:'tray',minimized:false,
 settingsTab:'appearance',appVersion:'0.7.0',installationMode:'portable',profile:'当前键盘',profiles:[],lightingPresets:[],
 deviceLayers:{},battery:null,busy:false,ready:false,dirtyLight:false,firmware:'未读取',lightZone:'main',emblemLighting:{mode:1,color:0,brightness:4,speed:2},dirtyEmblem:false
};
let appState={version:1,settings:{},profiles:[],macros:[],activeProfile:''};
const layerNumber={base:0,fn1:1};
const layerLabel=()=>state.layer==='base'?'基础层':'FN'+layerNumber[state.layer]+' 层';
const lightSettings=()=>({effect:state.effect,color:state.color,multicolor:forcedRainbow.has(state.effect)||state.multicolor,brightness:state.brightness,speed:state.speed,customColors:state.customColors});
let persistTimer,colorPicker,lastRenderedPage,themeTransition,lastWriteMessage='已读取键盘配置';
let inputModality='pointer',deletedProfile=null;const viewMemory=new Map();
document.addEventListener('pointerdown',()=>{inputModality='pointer';document.documentElement.dataset.input='pointer';},true);
document.addEventListener('keydown',()=>{inputModality='keyboard';document.documentElement.dataset.input='keyboard';},true);
function viewContext(){return state.page+':'+(state.page==='mapping'?state.layer+':'+state.key:state.page==='lighting'?state.lightZone+':'+state.effect+':'+(state.effect===19?state.key:'all'):state.page==='settings'?state.settingsTab:state.page==='profiles'?state.profile:'');}
const keyTest=new SundayKeyTest.Session();let testerActive=false;
pages.splice(2,0,['testing','test','按键测试']);
let lightTimer,pendingLight,autoWriting=false,lightRevision=0;
const lightPresets=[{name:'薄荷呼吸',color:'#a8dab5',effect:2,speed:0,icon:'leaf'},{name:'奶油微光',color:'#ffd49c',effect:1,speed:0,icon:'flower'},{name:'浅紫流光',color:'#c4a8e8',effect:10,speed:0,icon:'light'}];
function presetButtons(){return lightPresets.map((p,i)=>`<button class="light-preset" data-light-preset="${i}" style="--preset:${p.color}"><span class="preset-flower">${icon(p.icon)}</span><span>${p.name}</span>${icon('arrow')}</button>`).join('');}
function markLightDraft(){state.dirtyLight=true;lightRevision++;const tag=$('#sync-state');if(tag)tag.textContent=state.liveLighting?'预览中':'手动应用';}
function cancelLiveLight(){clearTimeout(lightTimer);pendingLight=null;lightRevision++;}
function rememberColor(){state.recentColors=[state.color,...state.recentColors.filter(c=>c!==state.color)].slice(0,6);persist();}
function commitLight(){rememberColor();if(state.effect===19&&!selectedLightKeys.size)return;if(!state.liveLighting||state.connection==='offline')return;pendingLight={settings:structuredClone(lightSettings()),revision:++lightRevision};const tag=$('#sync-state');if(tag)tag.textContent='待同步';clearTimeout(lightTimer);if(!autoWriting)lightTimer=setTimeout(flushLiveLight,350);}
async function flushLiveLight(){if(autoWriting||!pendingLight)return;if(state.busy){lightTimer=setTimeout(flushLiveLight,350);return;}const job=pendingLight;pendingLight=null;autoWriting=true;try{await sunday.applyLighting(job.settings);if(job.revision===lightRevision){state.dirtyLight=false;lastWriteMessage='灯光已同步并校验';persist();const tag=$('#sync-state');if(tag)tag.textContent='已同步';$('#write-status').textContent='灯光已同步并校验';}}catch(e){const tag=$('#sync-state');if(tag)tag.textContent='同步未完成';toast(e.message);}finally{autoWriting=false;if(pendingLight)lightTimer=setTimeout(flushLiveLight,350);}}
function initColorPicker(){const mount=$('#color-picker-mount');colorPicker=mount?SundayColor.mount(mount,state.color,c=>setLightColor(c,true),commitLight):null;}
function decorativeHeader(){return `<div class="spring-sprig" aria-hidden="true"><span>${icon('flower')}</span><i>${icon('flower')}</i><b>${icon('flower')}</b><svg class="spring-trail" viewBox="0 0 140 45"><path d="M4 31C30 3 63 47 85 19S124 7 137 17"/></svg></div>`;}

for (const id of Object.keys(state.drafts)) if (PLATE_KEYS.has(id.split(':')[1])) delete state.drafts[id];
let toastTimer, tooltipTimer, frameId = 0, currentSeconds = 0, lastFrame = 0, origin = 0, lightEvents = [], lightNodes = [], pendingInputFrame;
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
function persist() {
 if(!state.ready)return;
 clearTimeout(persistTimer);persistTimer=setTimeout(()=>saveLocal().catch(e=>toast(e.message)),200);
}
async function saveLocal(){
 clearTimeout(persistTimer);
 const settings=Object.fromEntries(['theme','liveLighting','recentColors','linked','resident','startup','closeBehavior'].map(k=>[k,state[k]]));
 const workspace={version:1,bindings:structuredClone(state.bindings),lighting:state.dirtyLight?structuredClone(lightSettings()):null,emblemLighting:state.dirtyEmblem?structuredClone(state.emblemLighting):null};
 appState={version:1,settings,profiles:state.profiles,lightingPresets:state.lightingPresets,macros:appState.macros||[],activeProfile:state.profile,workspace:Object.keys(workspace.bindings).length||workspace.lighting||workspace.emblemLighting?workspace:null};
 await sunday.saveState(appState);
}
function busy(value){state.busy=value;document.body.classList.toggle('device-busy',value);document.querySelectorAll('[data-action="save-light"],[data-action="save-drafts"],[data-action="apply-profile"],[data-action="apply-shortcuts"],[data-action="save-emblem"]').forEach(e=>e.disabled=value||state.connection==='offline'||(e.dataset.action==='apply-shortcuts'&&!Object.keys(state.bindings).some(k=>k.startsWith('fn1:'))));$('#write-status').textContent=value?'正在读取或写入键盘…':state.connection==='offline'?'设备未连接 · 更改保留在本机':state.dirtyLight||state.dirtyEmblem||Object.keys(state.bindings).length?'有待应用的更改':lastWriteMessage;}
function mappingLayers(){const layers={};for(const [id,b]of Object.entries(state.bindings)){const [l,k]=id.split(':');(layers[layerNumber[l]]||={})[k]=b;}return layers;}
function acceptMappings(layers){for(const [l,values]of Object.entries(layers)){Object.assign(state.deviceLayers[l]||={},values);const layer=Object.keys(layerNumber).find(k=>layerNumber[k]===Number(l));for(const [k,b]of Object.entries(values)){const id=layer+':'+k;if(JSON.stringify(state.bindings[id])===JSON.stringify(b)){delete state.bindings[id];delete state.drafts[id];}}}}
async function applyProfile(){cancelLiveLight();const layers=mappingLayers(),revision=lightRevision,sideRevision=emblemRevision;await sunday.applyProfile({layers,lighting:lightSettings(),emblemLighting:structuredClone(state.emblemLighting)});if(sideRevision===emblemRevision)state.dirtyEmblem=false;acceptMappings(layers);if(revision===lightRevision)state.dirtyLight=false;lastWriteMessage='当前配置已应用并校验';await saveLocal();render();flashSuccess();toast('键位与灯光均已应用，校验通过');}
function restoreWorkspace(workspace){if(!workspace)return;state.bindings=workspace.bindings||{};state.drafts=Object.fromEntries(Object.entries(state.bindings).map(([id,b])=>[id,b.value||'自定义']));if(workspace.emblemLighting){state.emblemLighting=workspace.emblemLighting;state.dirtyEmblem=true;}if(workspace.lighting){Object.assign(state,compatibleLighting(workspace.lighting));state.dirtyLight=true;}if(Object.keys(state.bindings).length||state.dirtyLight||state.dirtyEmblem)toast('已恢复上次未应用的更改');}

function flashSuccess(){document.body.classList.remove('saved-moment');requestAnimationFrame(()=>{document.body.classList.add('saved-moment');setTimeout(()=>document.body.classList.remove('saved-moment'),650);});}
async function applyMappings(){if(!Object.keys(state.bindings).length){toast('没有待应用的键位更改');return;}await saveLocal();const layers=mappingLayers();await sunday.applyMappings({layers});acceptMappings(layers);lastWriteMessage='键位已写入并校验';await saveLocal();render();flashSuccess();toast('键位已写入，回读校验通过');}

async function applyLight(){clearTimeout(lightTimer);pendingLight=null;const revision=lightRevision;await sunday.applyLighting(lightSettings());if(revision===lightRevision)state.dirtyLight=false;lastWriteMessage='灯光已写入并校验';await saveLocal();render();flashSuccess();toast('灯光已写入，回读校验通过');}
async function refreshDevice(initial=false){const d=await sunday.refreshDevice();acceptDevice(d,true);if(!initial)toast('已重新读取键盘配置');}
function acceptDevice(d,readConfig=false){state.connection=d.connected?d.connection:'offline';state.battery=d.battery;state.firmware=d.firmware||'未读取';if(readConfig&&d.layers){state.deviceLayers=d.layers;if(d.emblemLighting&&!state.dirtyEmblem){state.emblemLighting=structuredClone(d.emblemLighting);}if(!state.dirtyLight)Object.assign(state,compatibleLighting(d.lighting));}render();}
function chooseMappingKey(id){state.key=id;const binding=state.bindings[state.layer+':'+id]||state.deviceLayers[layerNumber[state.layer]]?.[id];if(binding&&['key','shortcut','media','mouse','disabled'].includes(binding.type)){state.category=binding.type==='disabled'?'disable':binding.type;if(['key','shortcut'].includes(binding.type))state.shortcut=binding.value;}else if(binding?.type==='raw'){state.category=binding.value==='FN'?'key':'device';if(state.category==='key')state.shortcut='Fn';}}
function currentMapping(){return state.drafts[state.layer+':'+state.key]||(state.layer!=='base'&&state.deviceLayers[layerNumber[state.layer]]?.[state.key]?.type==='disabled'?'跟随基础层':state.deviceLayers[layerNumber[state.layer]]?.[state.key]?.value)||'尚未读取';}
function profileSnapshot(name){const layers=structuredClone(state.deviceLayers);for(const [id,b]of Object.entries(state.bindings)){const[l,k]=id.split(':');(layers[layerNumber[l]]||={})[k]=b;}return {name,desc:'键位与灯光',icon:'folder',layers,lighting:lightSettings(),emblemLighting:structuredClone(state.emblemLighting)};}
function useProfile(i){const p=state.profiles[i];state.profile=p.name;state.bindings={};state.drafts={};for(const [l,bindings]of Object.entries(p.layers)){const name=Object.keys(layerNumber).find(k=>layerNumber[k]===Number(l));if(!name)continue;for(const [key,b]of Object.entries(bindings)){if(PLATE_KEYS.has(key))continue;if(b.bytes&&JSON.stringify(b.bytes)===JSON.stringify(state.deviceLayers[l]?.[key]?.bytes))continue;state.bindings[name+':'+key]=b.bytes?{type:'raw',bytes:b.bytes,value:b.value}:b;state.drafts[name+':'+key]=b.value||'自定义';}}if(p.emblemLighting){state.emblemLighting=structuredClone(p.emblemLighting);state.dirtyEmblem=true;}if(p.lighting)Object.assign(state,compatibleLighting(p.lighting));markLightDraft();persist();render();toast('配置已载入，应用后写入键盘');}
async function importProfile(){const p=await sunday.importData();if(!p)return;if(p.format!=='sunday98-profile-v1'||!p.profile||typeof p.profile.name!=='string'||p.profile.name.length>60||!p.profile.layers)throw Error('请选择 Sunday98 配置文件');const copy=structuredClone(p.profile);copy.name=uniqueName(copy.name);const candidate={...appState,profiles:[...state.profiles,copy]};await sunday.saveState(candidate);state.profiles.push(copy);persist();render();toast('配置已导入');}
function uniqueName(name){let result=name,n=2;while(state.profiles.some(p=>p.name===result)){const suffix=' '+n++;result=name.slice(0,60-suffix.length)+suffix;}return result;}

function hideToast(){const node=$('#toast');node.classList.remove('visible');node.inert=true;}
function toast(message){const kind=/失败|无效|无法|不匹配|不一致|未确认|未完成/.test(message)?'error':/已|通过|完成/.test(message)?'success':'info';const node=$('#toast');node.inert=false;node.dataset.kind=kind;node.innerHTML=`<span class="toast-icon" aria-hidden="true">${icon(kind==='success'?'check':'info')}</span><span class="toast-message">${escapeHTML(message)}</span><button data-action="dismiss-toast" aria-label="关闭提示">${icon('x')}</button>`;node.classList.add('visible');clearTimeout(toastTimer);const expire=()=>{if(node.matches(':hover,:focus-within')){toastTimer=setTimeout(expire,1500);return;}hideToast();};toastTimer=setTimeout(expire,kind==='error'?5000:3000);}

function currentTheme() { return themes.find(t=>t.id===state.theme) || themes[7]; }
function applyTheme(id) {
  state.theme=themes.some(t=>t.id===id) ? id : 'sage';
  const t=currentTheme();
  document.documentElement.dataset.theme=state.theme;
  document.documentElement.dataset.themeSwitching='true';
  for (const k of ['accent','soft','wash','case','warm']) document.documentElement.style.setProperty('--'+k,t[k]);
  document.documentElement.style.setProperty('--accent-rgb',t.rgb);
  document.documentElement.style.setProperty('--case-dark',t.dark);
  $('#footer-theme').textContent=t.name;
  requestAnimationFrame(()=>delete document.documentElement.dataset.themeSwitching);
  persist();
}
function select(id, options, value, label, disabled=false) {
  return `<select id="${id}" name="${id}" aria-label="${label}" ${disabled?'disabled':''}>${options.map(o=>{const [v,t]=Array.isArray(o)?o:[o,o];return `<option value="${escapeHTML(v)}" ${String(v)===String(value)?'selected':''}>${escapeHTML(t)}</option>`;}).join('')}</select>`;
}
function toggle(id,on,label) { return `<button class="switch" role="switch" aria-checked="${on}" aria-label="${label}" data-switch="${id}"></button>`; }
function swatches() { return themes.map(t=>`<button class="swatch ${t.id===state.theme?'active':''}" style="--swatch:${t.sample}" data-theme="${t.id}" aria-label="${t.name}主题" aria-pressed="${t.id===state.theme}" title="${t.name}"></button>`).join(''); }
function keyLabel(k) {
  const n={K97:'Enter',K86:'Ctrl',K87:'Win',K88:'Alt',K98:'Alt',K90:'Fn',K70:'Shift',K81:'Shift',K54:'Caps',K27:'Backspace',K30:'Num',K48:'PgDn',K29:'PgUp',K91:'End',K89:'Space',K82:'↑',K92:'←',K93:'↓',K94:'→'};
  return n[k.id] || (k.label.startsWith('Num')?k.label.replace('Num','').trim():k.label);
}
function keyPosition(k) { return `left:${k.x/676*100}%;top:${k.y/KEYBOARD_DATA.layout.height*100}%;width:${(k.right-k.x)/676*100}%;height:${(k.bottom-k.y)/KEYBOARD_DATA.layout.height*100}%;`; }
function layoutBox(b){return `left:${b.x/676*100}%;top:${b.y/KEYBOARD_DATA.layout.height*100}%;width:${b.width/676*100}%;height:${b.height/KEYBOARD_DATA.layout.height*100}%;`;}
function keyboardWells(){const l=KEYBOARD_DATA.layout;return '<svg class="keyboard-wells" viewBox="0 0 '+l.width+' '+l.height+'" aria-hidden="true"><polygon points="'+l.mainWell+'"/>'+l.wells.map(w=>'<rect x="'+w.x+'" y="'+w.y+'" width="'+w.width+'" height="'+w.height+'" rx="1.9"/>').join('')+'</svg>';}
function springSticker(place){return '<span class="spring-sticker '+place+'" aria-hidden="true"><img src="assets/spring-daisy.png" alt=""><i></i><b></b></span>';}
function keyboard(options={}){return referenceKeyboard(options);}
function batteryTitle(){return state.battery?`${state.battery.charging?'充电中':'电池电量'} · 更新于 ${new Intl.DateTimeFormat('zh-CN',{hour:'2-digit',minute:'2-digit',second:'2-digit'}).format(new Date(state.battery.updatedAt))}`:'';}
function refreshBatteryLabel(){document.querySelectorAll('.battery-pill').forEach(e=>e.title=batteryTitle());}
function deviceButton(){const d={usb:['usb','USB 有线'],wireless:['wireless','2.4G 无线'],offline:['usb','未连接']}[state.connection];return '<div class="connection-cluster"><button class="device-pill" data-action="connection" title="重新读取键盘">'+icon(d[0])+'<i class="'+(state.connection==='offline'?'off':'')+'"></i>'+d[1]+'</button>'+(state.battery?'<span class="battery-pill '+(!state.battery.charging&&state.battery.percent<=20?'low-battery':'')+'" title="'+batteryTitle()+'"><i class="battery-icon"><b style="width:'+state.battery.percent+'%"></b></i>'+state.battery.percent+'%'+(state.battery.charging?icon('bolt'):'')+'</span>':'')+'</div>';}

function heading(title,subtitle='',tools='') { return `<header class="page-heading"><div><h1 tabindex="-1">${title}</h1>${subtitle?`<p>${subtitle}</p>`:''}</div><div class="heading-tools">${tools||deviceButton()}</div></header>`; }




function home() {
  const t=currentTheme(), effect=effectById(state.effect), off=state.effect===20;
  return heading('我的键盘','Sunday98 · FOXORA',deviceButton())+`
    <section class="hero home-hero">${decorativeHeader()}<img class="spring-bunny" src="assets/spring-bunny-v031.png" alt=""><div class="hero-label"><b>Sunday98</b><span>${t.name} <i class="surface-dot"></i> ${layerLabel()}</span></div><div class="keyboard-wrap">${keyboard()}</div><div class="hero-bottom"><div class="case-colors"><span class="color-label">外壳配色</span>${swatches()}<span class="current-color">${t.name}</span></div><button class="text-button" data-page="mapping">设置键位 ${icon('arrow')}</button></div></section>
    ${usageMarkup()}<div class="home-panels"><section class="home-light-panel"><div class="panel-heading"><span class="round-icon">${icon('light')}</span><h2>键盘灯光</h2><button class="text-button" data-page="lighting">调整 ${icon('arrow')}</button></div><div class="light-summary"><span class="color-sample ${off?'light-disabled':state.multicolor||forcedRainbow.has(state.effect)?'is-rainbow':''}" style="--sample:${off?'#e1e4d9':state.color}"></span><div><h3>${off?'灯光已关闭':effect.name}</h3>${off?'<p>开启灯光后可设置模式与颜色</p>':`<p>${forcedRainbow.has(state.effect)?'彩虹配色':state.multicolor?'多彩':state.color.toUpperCase()} <span>亮度 ${state.brightness*25}%</span><span>速度 ${state.speed+1}/5</span></p>`}</div></div>${springSticker('home-sticker')}</section>
    <section class="home-profile-panel"><div class="panel-heading"><span class="round-icon">${icon('folder')}</span><h2>当前配置</h2><button class="text-button" data-page="profiles">管理 ${icon('arrow')}</button></div><div class="active-profile-row">${select('active-profile',[['当前键盘','当前键盘'],...state.profiles.map(p=>[p.name,p.name])],state.profile,'当前配置')}</div><div class="profile-summary"><span>${layerLabel()}</span><span>${Object.keys(state.drafts).length?'已修改 '+Object.keys(state.drafts).length+' 个按键':'已读取配置'}</span></div></section></div>
    <section class="light-presets home-light-presets"><div class="preset-heading"><span>灯光小搭配</span><small>点一下，试试新配色</small></div><div>${presetButtons()}</div></section><div class="home-shortcuts"><button data-page="mapping">${icon('keyboard')}按键映射</button><button data-page="shortcuts">${icon('shortcut')}快捷键</button><button data-page="profiles">${icon('folder')}配置管理</button><button data-page="settings">${icon('palette')}外观与设置</button></div>`;
}

function testing(){return heading('按键测试','检查按下、松开与组合键输入。')+`<section class="test-workbench"><div class="test-toolbar"><div><span class="test-status-dot"></span><b id="test-status">${testerActive?'正在测试':'等待开始'}</b><span>只接收当前窗口的输入</span></div><div><button class="quiet small" data-action="clear-test">清空记录</button><button class="primary small" data-action="toggle-test">${testerActive?'暂停测试':'开始测试'}</button></div></div><div id="key-test-stage" class="test-stage" tabindex="0" role="region" aria-label="按键测试区" aria-describedby="test-help"><div class="keyboard-wrap">${keyboard()}</div><div class="test-legend"><span><i class="seen"></i>已按过 · 浅红</span><span><i class="held"></i>正按住 · 红光</span><span id="test-help">Esc 暂停 · Tab 离开</span></div></div></section><div class="test-fn-note">${icon('info')}<span><strong>Fn 不单独上报</strong>：Fn 由键盘内部处理，不会单独发送到电脑。可通过组合键的实际输出检查功能。</span></div><div class="test-feedback"><section><div class="test-stats"><div><b id="test-count">0</b><span>次按下</span></div><div><b id="test-seen">0</b><span>种按键</span></div><div><b id="test-combo">0</b><span>最多同时按下</span></div></div><div class="pressed-line"><span>当前按住</span><div id="test-held">—</div></div><p class="fine test-note">此处显示系统收到的键值，改键后按新键值显示。Fn 不会单独上报；来自其他键盘的输入也会被接收。</p></section><section class="test-event-panel"><h2>最近输入</h2><ol id="test-events"><li>开始测试后，按下键盘上的按键。</li></ol></section></div>`;}
function updateTester(){if(state.page!=='testing')return;const byCode=new Map(keys.map(k=>[SundayKeyTest.code(k),keyLabel(k)]));const display=c=>c.startsWith('Numpad')?'数字区 '+(byCode.get(c)||c.slice(6)):byCode.get(c)||c;document.querySelectorAll('.test-stage [data-key]').forEach(node=>{const k=keys.find(k=>k.id===node.dataset.key),code=SundayKeyTest.code(k);node.classList.toggle('test-seen',keyTest.seen.has(code));node.classList.toggle('test-held',keyTest.held.has(code));});$('#test-count').textContent=keyTest.count;$('#test-seen').textContent=keyTest.seen.size;$('#test-combo').textContent=keyTest.maxHeld;$('#test-held').textContent=[...keyTest.held].map(display).join(' + ')||'—';$('#test-status').textContent=testerActive?'正在测试':'已暂停';$('[data-action="toggle-test"]').textContent=testerActive?'暂停测试':'开始测试';$('#key-test-stage').classList.toggle('listening',testerActive);$('#test-events').innerHTML=keyTest.events.map(e=>`<li><b>${escapeHTML(display(e.code))}</b><span>${e.down?'按下':'松开'}</span></li>`).join('')||'<li class="empty-message">按下键盘上的按键，开始检查输入。</li>';}
async function stopTester(){if(!testerActive)return;testerActive=false;keyTest.release();updateTester();}
document.addEventListener('keydown',e=>{if(!testerActive||state.page!=='testing'||!$('#key-test-stage')?.contains(document.activeElement))return;keyTest.input(e.code,true,e.repeat);updateTester();if(e.code==='Escape'){e.preventDefault();stopTester();$('[data-action="toggle-test"]').focus();}else if(e.code!=='Tab')e.preventDefault();},true);
document.addEventListener('keyup',e=>{if(!testerActive||state.page!=='testing')return;keyTest.input(e.code,false);updateTester();if(e.code!=='Tab')e.preventDefault();},true);
window.addEventListener('blur',()=>stopTester());
document.addEventListener('focusout',e=>{if(e.target.id==='key-test-stage'&&testerActive)stopTester();});
function layers(){return '<div class="segmented" aria-label="按键层">'+Object.entries(layerNumber).map(([id,n])=>'<button data-layer="'+id+'" class="'+(state.layer===id?'active':'')+'" aria-pressed="'+(state.layer===id)+'">'+(n?'FN'+n+' 层':'基础层')+'</button>').join('')+'</div>';}

function savebar(){return '<div class="save-bar"><span>更改将在应用后写入键盘。</span><div><button class="quiet" data-action="reset-drafts">撤销更改</button><button class="primary" data-action="save-drafts">'+icon('check')+'应用到键盘</button></div></div>';}

function assignmentField() {
  if(state.category==='device')return '<p class="fine">保留当前设备内置功能。选择其他指派类型可替换。</p>';
  if(state.category==='disable') return '<div class="field"><span>按键动作</span><p class="fine">'+(state.layer==='base'?'此按键将不执行任何操作。':'清除此层指派，跟随基础层按键。')+'</p></div>';
  if(['media','mouse'].includes(state.category)) {
    const values={media:['播放 / 暂停','音量 +','音量 −','静音','上一曲','下一曲','计算器'],mouse:['左键','右键','中键','前进','后退']}[state.category];
    return `<div class="field"><label for="assignment-value">选择功能</label>${select('assignment-value',values,values.includes(currentMapping())?currentMapping():values[0],'选择功能')}</div>`;
  }
  return `<label class="field"><span>${state.category==='key'?'按键':'组合键'}</span><input id="assignment-value" type="text" value="${escapeHTML(state.shortcut)}" placeholder="例如 Ctrl + S" maxlength="48"></label><div class="input-shortcut" id="shortcut-display">${state.shortcut.split('+').map(x=>`<kbd>${escapeHTML(x.trim())}</kbd>`).join('<span>+</span>')}</div>`;
}
function mappings() {
  const key=keys.find(k=>k.id===state.key)||keys[0], draft=state.drafts[state.layer+':'+key.id];
  return heading('按键映射','选择按键，设置它的功能。')+`<div class="editor-grid"><div><section class="editor-stage"><div class="stage-top">${layers()}<span class="tag">方向键选键</span></div><div class="keyboard-wrap">${keyboard({selectable:true})}</div><div class="stage-bottom"><span><i class="legend-dot outline"></i>当前键位</span><span><i class="legend-dot"></i>待应用</span><span style="margin-left:auto">铭牌与图案不可指派</span></div></section><section class="under-editor"><h3>待应用的按键</h3><div class="assignment-list">${Object.entries(state.drafts).length?Object.entries(state.drafts).map(([id,v])=>`<div class="assignment"><b>${escapeHTML(keys.find(k=>k.id===id.split(':')[1])?.label||id)}</b><span>${escapeHTML(v)}</span></div>`).join(''):'<span class="fine">没有待应用的更改。</span>'}</div></section></div><aside class="inspector"><div class="inspector-top">按键设置 <span class="tag">${layerLabel()}</span></div><div class="key-preview"><div class="key-cap">${escapeHTML(keyLabel(key))}</div><div><h3>${escapeHTML(key.label)}</h3><p>${escapeHTML(currentMapping())}</p></div></div><div class="field"><label for="assignment-type">指派类型</label>${select('assignment-type',[['shortcut','组合键'],['key','单键'],['media','多媒体'],['mouse','鼠标按键'],['disable',state.layer==='base'?'禁用按键':'跟随基础层'],...(state.category==='device'?[['device','保留设备功能']]:[])],state.category,'指派类型')}</div>${assignmentField()}<button class="primary full" data-action="assign-key">${icon('check')}设置按键</button><button class="text-button full" style="justify-content:center;margin-top:12px" data-action="restore-key">撤销此键更改</button></aside></div>${savebar()}`;
}
function colorControls(){return `<div class="field picker-field"><div class="color-title"><span>颜色</span><span class="color-mode-note" ${state.multicolor?'':'hidden'}>选色后切换为单色</span></div><div id="color-picker-mount">${SundayColor.markup()}</div><div class="hex-field"><i style="background:${state.color}" id="color-chip"></i><label class="sr-only" for="light-color">灯光颜色 HEX</label><input type="text" value="${state.color.toUpperCase()}" id="light-color" maxlength="7" spellcheck="false" pattern="#[0-9A-Fa-f]{6}" aria-label="灯光颜色 HEX"></div><div class="palette-preset">${['#ff6d8c','#ffa95b','#ffe084','#a8dab5','#6fd4dd','#75aaf0','#b8a1e4','#f5bbd2','#ffffff','#202328'].map(c=>`<button class="${c===state.color?'active':''}" style="--swatch:${c}" data-color="${c}" aria-label="选择颜色 ${c}" aria-pressed="${c===state.color}"></button>`).join('')}</div>${state.recentColors.length?`<div class="recent-colors"><span>最近使用</span>${state.recentColors.map(c=>`<button style="--swatch:${c}" data-color="${c}" aria-label="最近颜色 ${c}"></button>`).join('')}</div>`:''}</div>`;}
function lighting() {
 if(state.lightZone==='emblem')return emblemStudio();
 const effect=effectById(state.effect),v=effect.values,fixed=forcedRainbow.has(state.effect),trigger=SundayLighting.triggerEffects.includes(state.effect);
 return heading('灯光工作室',state.liveLighting?'调整模式与颜色，松手后同步至键盘。':'调整模式与颜色，点击“立即应用”后生效。')+`<div class="editor-grid lighting-grid"><div><section class="editor-stage lighting-stage">${springSticker('light-sticker')}<div class="stage-top"><span class="effect-title">${icon('light')}<b>${effect.name}</b></span><span class="autoplay-label"><i></i>${state.effect===19?'逐键配色':'自动预览'}</span></div><div class="keyboard-wrap">${keyboard({selectable:state.effect===19,lit:true})}</div><div class="stage-bottom"><span>${effectHints[state.effect]}</span><span class="preview-state">${trigger?(state.effect===12?'按住键帽触发':'点击键帽触发'):state.effect===20?'灯光关闭':state.effect===19?'批量配色':'自动预览'}</span></div></section>${lightingBrowser()}</div><aside class="inspector light-controls">${lightingZoneTabs()}<div class="inspector-top">灯光设置 <span class="tag" id="sync-state">${state.connection==='offline'?'离线预览':state.liveLighting?'实时同步':'手动应用'}</span></div><div class="live-setting"><span>实时同步至键盘</span>${toggle('liveLighting',state.liveLighting,'实时同步灯光至键盘')}</div><div class="parameter-pair">${v[3]?`<label class="field"><span>亮度 <b id="brightness-value">${state.brightness*25}%</b></span><input type="range" min="0" max="4" step="1" value="${state.brightness}" id="brightness" aria-label="键盘灯光亮度，五档"><span class="range-captions"><i>关灯</i><i>明亮</i></span></label>`:''}${v[2]?`<label class="field"><span>速度 <b id="speed-value">${state.speed+1} / 5</b></span><input type="range" min="0" max="4" step="1" value="${state.speed}" id="speed" aria-label="灯效速度"><span class="range-captions"><i>慢</i><i>快</i></span></label>`:''}</div>${state.effect===20?'<div class="light-off-note"><span class="sleepy-flower" aria-hidden="true">'+icon('flower')+'</span><p>灯光已关闭</p></div>':fixed?'<div class="field"><span>配色</span><div class="rainbow-strip"></div><p class="fine">此模式使用内置彩虹配色。</p></div>':`${state.effect!==19?`<div class="field color-mode-field"><label for="color-mode">配色方式</label>${select('color-mode',[['single','自选单色'],['multi','多彩']],state.multicolor?'multi':'single','灯光配色')}</div>`:selectionControls()}${colorControls()}`}<div class="light-apply-row"><p class="fine">${state.liveLighting?'松手后同步，写入后自动校验。':'当前为手动模式，点击应用后生效。'}</p><button class="primary full" data-action="save-light">${icon('check')}立即应用</button></div></aside></div>`;
}

function profiles() {
  return heading('配置管理','载入后可编辑，应用后写入键盘。')+`<div class="profile-toolbar"><span class="fine">${state.profiles.length} 份配置</span><div><button class="quiet" data-action="update-profile" ${state.profiles.some(p=>p.name===state.profile)?'':'disabled'}>更新当前配置</button><button class="primary" data-action="apply-profile">应用当前配置</button><button class="quiet" data-action="import-profile">${icon('upload')}导入</button><button class="quiet" data-action="new-profile">${icon('plus')}保存为新配置</button></div></div><div class="profile-list">${state.profiles.map((p,i)=>`<article class="profile-row"><div class="profile-icon">${icon(p.icon)}</div><div><label class="sr-only" for="profile-name-${i}">配置名称</label><input type="text" id="profile-name-${i}" class="profile-name" data-profile-name="${i}" value="${escapeHTML(p.name)}" maxlength="60"><p>${escapeHTML(p.desc)}</p></div><span class="tag">${state.profile===p.name?'编辑中':'已保存'}</span><div class="profile-controls"><button data-use-profile="${i}">${state.profile===p.name?'已载入':'载入'}</button><button data-copy-profile="${i}" data-tooltip="复制配置" aria-label="复制${escapeHTML(p.name)}">${icon('copy')}</button><button data-delete-profile="${i}" data-tooltip="删除配置" aria-label="删除配置">${icon('trash')}</button><button data-export-profile="${i}" data-tooltip="导出配置" aria-label="导出${escapeHTML(p.name)}">${icon('download')}</button></div></article>`).join('')||'<div class="profile-empty"><i aria-hidden="true"></i><h3>保存一份顺手的配置</h3><p>当前键位与灯光，随时都能切换回来。</p></div>'}</div>${deletedProfile?'<button class="text-button profile-undo" data-action="undo-profile-delete">撤销上次删除</button>':''}<div class="portable-note">${icon('folder')}<span>导出的配置可以备份，也可以带到另一台电脑。</span></div><input type="file" id="profile-file" accept="application/json,.json" hidden>`;
}
function settingRow(title,detail,control) { return `<div class="setting-row"><div><h4>${title}</h4>${detail?`<p>${detail}</p>`:''}</div>${control}</div>`; }
function settings() {
  return heading('设置','调整外观与常驻方式。',`<span class="theme-current">${icon('flower')}${currentTheme().name}</span>`)+`<div class="settings-tabs">${[['appearance','外观'],['general','常驻与启动'],['device','设备'],['about','关于驱动']].map(([id,t])=>`<button class="${state.settingsTab===id?'active':''}" data-settings-tab="${id}" aria-pressed="${state.settingsTab===id}">${t}</button>`).join('')}</div>${{appearance,general,device:deviceSettings,about:aboutDriver}[state.settingsTab]()}`;
}

function appearance() {
  return `<div class="appearance-heading"><div><h2>主题颜色</h2><p>选择与键盘外壳相配的颜色。</p></div><span class="tag">${currentTheme().name}</span></div><div class="theme-grid">${themes.map(t=>`<button class="theme-tile ${t.id===state.theme?'active':''}" data-theme="${t.id}" aria-pressed="${t.id===state.theme}" style="--sample-bg:${t.soft};--sample-case:${t.sample}"><i class="theme-check">${icon('check')}</i><div class="theme-sample"><div class="mini-shell"><i></i></div></div><span>${t.name}</span></button>`).join('')}</div><div class="settings-columns"><section class="setting-section"><h3>显示</h3>${settingRow('联动键盘外观','切换主题时同步更换预览外壳颜色',toggle('linked',state.linked,'联动键盘外观'))}</section><section class="setting-section"><h3>语言</h3>${settingRow('界面语言','',select('language',[['zh','简体中文']], 'zh','界面语言'))}</section></div>`;
}
function general() {
  return `<div class="settings-columns" style="margin-top:0"><section class="setting-section"><h3>窗口与托盘</h3>${settingRow('后台常驻','关闭窗口后保留托盘图标',toggle('resident',state.resident,'后台常驻'))}${settingRow('关闭窗口时','',select('close-behavior',[['tray','收起到托盘'],['exit','退出应用']],state.closeBehavior,'关闭窗口时'))}<button class="text-button" data-action="minimize">试试收起到托盘 ${icon('arrow')}</button></section><section class="setting-section"><h3>启动</h3>${settingRow('开机自动启动','登录 Windows 后启动 Sunday98',toggle('startup',state.startup,'开机自动启动'))}<p class="fine setting-footnote">移动应用文件夹后，请重新关闭并开启自动启动。</p></section></div>`;
}

function deviceSettings(){return '<div class="device-info"><dl><dt>设备</dt><dd>Sunday98</dd></dl><dl><dt>连接方式</dt><dd>'+({usb:'USB 有线',wireless:'2.4G 无线',offline:'未连接'})[state.connection]+'</dd></dl><dl><dt>固件标识</dt><dd>'+escapeHTML(state.firmware)+'</dd></dl></div><section class="device-options">'+settingRow('恢复初始配置','恢复应用初次连接时备份的键位与灯光','<button class="quiet small" data-action="reset-config">从备份恢复</button>')+settingRow('本地数据',state.installationMode==='installed'?'配置与备份保存在当前用户的数据目录':'配置与备份保存在应用旁的 data 文件夹','<button class="quiet small" data-action="open-data">打开文件夹</button>')+'</section>';}

function offline() {
  return heading('设备未连接','连接键盘后即可读取配置。',deviceButton())+`<div class="offline"><img src="assets/spring-fox.png" alt=""><h2>连接你的 Sunday98</h2><p>插入 USB 线或无线接收器。<br>如果键盘已休眠，按一下按键唤醒。</p><div class="connection-options"><button class="primary" data-action="connection">重新连接</button><button class="quiet" data-page="mapping">离线编辑</button></div></div>`;
}
function stopAnimation() { if(frameId)cancelAnimationFrame(frameId); frameId=0; }
function drawLight(time=currentSeconds) {
  const output=SundayLighting.frame(state.effect,time,keys,{color:state.color,brightness:state.brightness,speed:state.speed,multicolor:state.multicolor,customColors:state.customColors,height:KEYBOARD_DATA.layout.height,reducedMotion:reducedMotion.matches},lightEvents);
  for(let i=0;i<output.length;i++) {
    const node=lightNodes[i]; if(!node)continue;
    const f=output[i];
    const rgb=f.rgb.join(' '),energy=String(f.energy);
    const changed=node.style.getPropertyValue('--led-rgb')!==rgb||node.style.getPropertyValue('--led-level')!==energy;
    if(changed){node.style.setProperty('--led-rgb',rgb);node.style.setProperty('--led-level',energy);const label=SundayLighting.legendStyle(f.rgb,f.energy);node.style.setProperty('--legend-ink',label.color);node.style.setProperty('--legend-shadow',label.shadow);}
  }
  drawEmblemPreview(time);document.querySelector('.keyboard.has-leds')?.setAttribute('data-effect',String(state.effect));
}
function startAnimation() {
  stopAnimation();
  if(state.page!=='lighting'||reducedMotion.matches||document.hidden||state.minimized||(![1,19,20].every(v=>v!==state.effect)&&(state.emblemLighting.mode===3||state.emblemLighting.brightness===0)))return;
  origin=performance.now()-currentSeconds*1000;
  function tick(now) {
    if(now-lastFrame>=33) { currentSeconds=(now-origin)/1000; drawLight(currentSeconds); lastFrame=now; }
    frameId=requestAnimationFrame(tick);
  }
  frameId=requestAnimationFrame(tick);
}
function bindLights() {
  stopAnimation(); lightNodes=[...document.querySelectorAll('.keyboard.has-leds .key')];
  if(!lightNodes.length)return;
  if(state.effect===2&&currentSeconds===0)currentSeconds=SundayLighting.period(state.speed)*.25;
  drawLight(currentSeconds);startAnimation();
}
function triggerKey(id,held=false) {
  state.key=id;document.querySelectorAll('.keyboard .key').forEach(n=>n.tabIndex=n.dataset.key===id?0:-1);
  if(state.effect===19){if(!suppressLightClick)selectLightKey(id);return;}
  if(!SundayLighting.triggerEffects.includes(state.effect))return;
  const key=keys.find(k=>k.id===id); if(!key)return;
  const event={key:id,row:key.matrix%6,x:(key.x+key.right)/2/676,y:(key.y+key.bottom)/2/676,time:currentSeconds,held:true};lightEvents.push(event);if(!held&&state.effect===12)setTimeout(()=>{event.held=false;event.releasedAt=currentSeconds;drawLight();},170);
  lightEvents=lightEvents.slice(-97);
  drawLight();startAnimation();
}
function updatePreviewStatus(){const node=$('.preview-state');if(node)node.textContent=reducedMotion.matches?'静态预览':state.effect===20?'灯光关闭':state.effect===19?'批量配色':SundayLighting.triggerEffects.includes(state.effect)?state.effect===12?'按住键帽触发':'点击键帽触发':'自动预览';}
function render() {
  SundayMotion.before();stopAnimation();
  const previousPage=state.page;if($('#content>.page-content'))viewMemory.set(previousPage,SundayViewMemory.capture($('#content')));
  const requested=location.hash.slice(1).split('?')[0]||'home';const page=requested==='macros'?'shortcuts':requested;
  state.page=['home','mapping','testing','lighting','shortcuts','profiles','settings','offline'].includes(page)?page:'home';
  

  if(previousPage==='testing'&&state.page!=='testing')stopTester();
  $('#navigation').innerHTML=pages.map(([id,i,label])=>`<button class="nav-item ${state.page===id?'active':''}" data-page="${id}" ${state.page===id?'aria-current="page"':''}>${icon(i)}<span>${label}</span></button>`).join('');
  $('.settings-nav').innerHTML=icon('settings')+'<span>设置</span>';
  $('.settings-nav').classList.toggle('active',state.page==='settings');$('#brand-mark').innerHTML=icon('flower');
  $('#content').innerHTML=`<div class="page-content" data-context="${escapeHTML(viewContext())}">${{home,mapping:mappings,testing,lighting,shortcuts:shortcutPage,profiles,settings,offline}[state.page]()}</div>`;
  document.title='Sunday98 · '+($('#content h1')?.textContent||'键盘设置');
  $('#connection-status').textContent={usb:'USB 有线',wireless:'2.4G 无线',offline:'设备未连接'}[state.connection];
  if(!state.linked)document.querySelectorAll('.keyboard').forEach(k=>{k.style.setProperty('--case','#d3d1d6');k.style.setProperty('--case-dark','#b1afb8');});
  if(state.page==='testing'){updateTester();if(testerActive)$('#key-test-stage').focus({preventScroll:true});}
  if(state.page==='home')refreshUsage();
  bindLights();initColorPicker();if(state.page==='lighting'&&state.effect===19&&state.lightZone==='main')updateLightSelection();enhanceSelectFallbacks();updatePreviewStatus();busy(state.busy);SundayViewMemory.restore($('#content'),viewMemory.get(state.page),viewContext(),{focus:previousPage===state.page});if(state.page==='shortcuts')filterShortcuts();SundayMotion.after();lastRenderedPage=state.page;
}
function navigate(page) {if(testerActive&&page!=='testing')stopTester(); $('#tray-preview').hidden=true;if(page===state.page)render();else location.hash=page; }
function exportJSON(name,data) { const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000); }
async function exportProfile(i){if(await sunday.exportData({kind:'profile',data:{format:'sunday98-profile-v1',profile:state.profiles[i]}}))toast('配置已导出');}

function minimize(){sunday.windowAction('minimize').catch(e=>toast(e.message));}
function restore(){state.minimized=false;startAnimation();}
function enhanceSelectFallbacks() {
  if(CSS.supports('appearance','base-select'))return;
  document.querySelectorAll('select:not([disabled])').forEach(selectNode=>{
    const wrap=document.createElement('div');wrap.className='select-fallback';
    selectNode.before(wrap);wrap.append(selectNode);selectNode.classList.add('sr-only');
    const button=document.createElement('button');button.className='select-trigger';button.type='button';button.setAttribute('role','combobox');button.setAttribute('aria-label',selectNode.getAttribute('aria-label'));button.setAttribute('aria-expanded','false');
    const list=document.createElement('div');list.className='select-options';list.id=selectNode.id+'-options';list.setAttribute('role','listbox');list.hidden=true;button.setAttribute('aria-controls',list.id);
    function close(){list.hidden=true;button.setAttribute('aria-expanded','false');}
    function pick(index){selectNode.selectedIndex=index;button.textContent=selectNode.options[index].text;close();button.focus();selectNode.dispatchEvent(new Event('change',{bubbles:true}));}
    button.textContent=selectNode.selectedOptions[0].text;
    [...selectNode.options].forEach((o,i)=>{const opt=document.createElement('button');opt.textContent=o.text;opt.type='button';opt.setAttribute('role','option');opt.setAttribute('aria-selected',o.selected);opt.onclick=()=>pick(i);opt.onkeydown=e=>{if(e.key==='Escape'){e.preventDefault();close();button.focus();}if(['ArrowDown','ArrowUp'].includes(e.key)){e.preventDefault();list.children[(i+(e.key==='ArrowDown'?1:-1)+list.children.length)%list.children.length].focus();}};list.append(opt);});
    button.onclick=()=>{const open=list.hidden;document.querySelectorAll('.select-options').forEach(x=>x.hidden=true);list.hidden=!open;button.setAttribute('aria-expanded',open);if(open)list.children[selectNode.selectedIndex].focus();};
    button.onkeydown=e=>{if(['ArrowDown','ArrowUp','Enter',' '].includes(e.key)){e.preventDefault();button.click();}if(e.key==='Escape')close();};
    wrap.append(button,list);
  });
}
document.addEventListener('click',async event=>{
 const e=event.target.closest('button,a');if(!e||e.disabled)return;
 try{
 if(e.dataset.page){if(e.dataset.settingsTarget)state.settingsTab=e.dataset.settingsTarget;navigate(e.dataset.page);if(event.detail===0)requestAnimationFrame(()=>$('#content h1')?.focus({preventScroll:true}));return;}
 if(e.dataset.theme){SundayMotion.change(()=>{applyTheme(e.dataset.theme);render();},'theme');return;}
 if(e.dataset.editShortcut){openShortcutEditor(e.dataset.editShortcut);return;}
 if(e.dataset.deleteShortcut){const id='fn1:'+e.dataset.deleteShortcut;shortcutUndo={id,previous:state.bindings[id]?structuredClone(state.bindings[id]):null,binding:structuredClone(SundayShortcuts.effective(state.deviceLayers[1],state.bindings,e.dataset.deleteShortcut))};state.bindings[id]=SundayShortcuts.empty();state.drafts[id]='跟随基础层';await saveLocal();render();toast('已加入删除更改，可撤销');return;}
 if(e.dataset.lightZone){state.lightZone=e.dataset.lightZone;render();return;}
 if(e.dataset.key){if(state.page==='mapping'){chooseMappingKey(e.dataset.key);render();document.querySelector('.keyboard [data-key="'+state.key+'"]')?.focus({preventScroll:true});}else if(state.page==='lighting'&&state.lightZone==='main'&&!suppressLightClick){if(!SundayLighting.triggerEffects.includes(state.effect)||event.detail===0)triggerKey(e.dataset.key);}return;}
 if(e.dataset.layer){state.layer=e.dataset.layer;chooseMappingKey(state.key);render();return;}
 if(e.dataset.lightPreset!==undefined){const p=lightPresets[Number(e.dataset.lightPreset)];Object.assign(state,{effect:p.effect,color:p.color,speed:p.speed,brightness:3,multicolor:false,dirtyLight:true});currentSeconds=SundayLighting.period(state.speed)*.23;commitLight();navigate('lighting');return;}
 if(e.dataset.effect&&!availableEffects.some(f=>f.option===Number(e.dataset.effect)))return;
 if(e.dataset.effect){lightLibraryView='effects';state.effect=Number(e.dataset.effect);markLightDraft();lightEvents=[];currentSeconds=SundayLighting.triggerEffects.includes(state.effect)?0:SundayLighting.period(state.speed)*.23;render();commitLight();return;}
 if(e.dataset.color){markLightDraft();setLightColor(e.dataset.color);commitLight();busy(state.busy);return;}
 if(e.dataset.switch){const id=e.dataset.switch;state[id]=!state[id];if(id==='liveLighting'&&!state[id])cancelLiveLight();try{await saveLocal();}catch(err){state[id]=!state[id];throw err;}render();return;}
 if(e.dataset.settingsTab){state.settingsTab=e.dataset.settingsTab;render();return;}
 if(e.dataset.useProfile!==undefined){useProfile(Number(e.dataset.useProfile));return;}
 if(e.dataset.copyProfile!==undefined){const p=structuredClone(state.profiles[Number(e.dataset.copyProfile)]);p.name=uniqueName(p.name+' 副本');state.profiles.push(p);await saveLocal();render();return;}
 if(e.dataset.deleteProfile!==undefined){const i=Number(e.dataset.deleteProfile);deletedProfile={profile:structuredClone(state.profiles[i]),index:i};state.profiles.splice(i,1);if(state.profile===deletedProfile.profile.name)state.profile='当前键盘';await saveLocal();render();toast('配置已删除，可撤销');return;}
 if(e.dataset.exportProfile!==undefined){await exportProfile(Number(e.dataset.exportProfile));return;}
 switch(e.dataset.action){
 case 'edit-emblem':state.lightZone='emblem';render();break;
 case 'save-emblem':await applyEmblem();break;
 case 'add-shortcut':openShortcutEditor();break;
 case 'close-shortcut':closeShortcutEditor();break;
 case 'capture-shortcut':shortcutRecording=!shortcutRecording;$('#shortcut-value').readOnly=shortcutRecording;e.textContent=shortcutRecording?'取消录入':'按键录入';$('#shortcut-value').placeholder=shortcutRecording?'请按下组合键':'例如 Ctrl + S';$('#shortcut-value').focus();break;
 case 'shortcut-preset':{const changes=SundayShortcuts.preset(state.deviceLayers[1],state.bindings,keys);if(!Object.keys(changes).length){toast('方向键已有功能，可逐条编辑');break;}Object.assign(state.bindings,changes);for(const[id,b]of Object.entries(changes))state.drafts[id]=b.value;await saveLocal();render();toast('媒体快捷键已加入，应用后生效');break;}
 case 'apply-shortcuts':await applyShortcuts();break;
 case 'reset-shortcuts':for(const id of Object.keys(state.bindings).filter(k=>k.startsWith('fn1:'))){delete state.bindings[id];delete state.drafts[id];}shortcutUndo=null;await saveLocal();render();toast('已撤销未应用的快捷键更改');break;
 case 'undo-shortcut-delete':if(shortcutUndo){const{id,previous,binding}=shortcutUndo;if(previous||JSON.stringify(state.deviceLayers[1]?.[id.slice(4)])!==JSON.stringify(binding)){state.bindings[id]=previous||binding;state.drafts[id]=(previous||binding).value;}else{delete state.bindings[id];delete state.drafts[id];}shortcutUndo=null;await saveLocal();render();}break;
 case 'connection':await refreshDevice();break;
 case 'dismiss-toast':clearTimeout(toastTimer);hideToast();break;
 case 'undo-profile-delete':if(deletedProfile){const p=deletedProfile.profile;p.name=uniqueName(p.name);state.profiles.splice(Math.min(deletedProfile.index,state.profiles.length),0,p);deletedProfile=null;await saveLocal();render();toast('已恢复删除的配置');}break;
 case 'toggle-test':if(testerActive)await stopTester();else{testerActive=true;$('#key-test-stage').focus();updateTester();}break;
 case 'clear-test':keyTest.clear();updateTester();break;
 case 'assign-key':{if(state.category==='device'){toast('当前设备功能已保留');break;}const value=state.category==='disable'?(state.layer==='base'?'禁用按键':'跟随基础层'):$('#assignment-value')?.value?.trim();if(!value)throw Error('请先输入或选择按键功能');const binding={type:state.category==='disable'?'disabled':state.category,value};await sunday.validateBinding(binding);const id=state.layer+':'+state.key;state.bindings[id]=binding;state.drafts[id]=value;persist();render();toast('已加入更改，应用后生效');break;}
 case 'restore-key':delete state.bindings[state.layer+':'+state.key];delete state.drafts[state.layer+':'+state.key];chooseMappingKey(state.key);persist();render();break;
 case 'save-drafts':await applyMappings();break;
 case 'reset-drafts':state.bindings={};state.drafts={};chooseMappingKey(state.key);persist();render();toast('已撤销未应用的键位更改');break;
 case 'save-light':await applyLight();break;
 case 'minimize':minimize();break;
 case 'close-window':await saveLocal();await sunday.windowAction('close');break;
 case 'reset-config':{const d=await sunday.restoreDevice();if(d){state.dirtyLight=false;state.dirtyEmblem=false;state.bindings={};state.drafts={};acceptDevice(d,true);await saveLocal();toast('初始配置已恢复并通过校验');}break;}
 case 'open-data':await sunday.openData();break;
 case 'new-profile':{if(state.connection==='offline'&&!Object.keys(state.deviceLayers).length)throw Error('请先连接键盘读取配置');state.profiles.push(profileSnapshot(uniqueName('新配置')));await saveLocal();render();toast('已保存当前键位与灯光');break;}
 case 'update-profile':{const i=state.profiles.findIndex(p=>p.name===state.profile);if(i<0)throw Error('请先选择一份配置');state.profiles[i]=profileSnapshot(state.profile);await saveLocal();toast('配置已更新');break;}
 case 'apply-profile':await applyProfile();break;
 case 'import-profile':await importProfile();break;

 }
 }catch(error){toast(error.message);}
});

function setLightColor(color,fromPicker=false) {
  if(!/^#[0-9a-f]{6}$/i.test(color))return;
  state.color=color.toLowerCase();if(state.effect!==19||selectedLightKeys.size)markLightDraft();if(!fromPicker)colorPicker?.set(state.color);if(state.effect!==19){state.multicolor=false;const mode=$('#color-mode');if(mode)mode.value='single';}const note=$('.color-mode-note');if(note)note.hidden=true;if(state.effect===19)for(const id of selectedLightKeys)state.customColors[id]=state.color;
  const input=$('#light-color');if(input){input.value=state.color.toUpperCase();input.removeAttribute('aria-invalid');}const chip=$('#color-chip');if(chip)chip.style.background=state.color;
  document.querySelectorAll('[data-color]').forEach(b=>{b.classList.toggle('active',b.dataset.color===state.color);b.setAttribute('aria-pressed',b.dataset.color===state.color);});drawLight();busy(state.busy);
}
document.addEventListener('input', event=>{
  const e=event.target;
  if(e.id==='brightness'){markLightDraft();state.brightness=Number(e.value);$('#brightness-value').textContent=`${state.brightness*25}%`;drawLight();}
  if(e.id==='speed'){markLightDraft();state.speed=Number(e.value);$('#speed-value').textContent=`${state.speed+1} / 5`;drawLight();}
  if(e.id==='light-color'){if(/^#[0-9a-f]{6}$/i.test(e.value))setLightColor(e.value);}
  if(e.id==='assignment-value'&&e.tagName==='INPUT'){state.shortcut=e.value;$('#shortcut-display').innerHTML=state.shortcut.split('+').map(x=>`<kbd>${escapeHTML(x.trim())}</kbd>`).join('<span>+</span>');}
});
document.addEventListener('change',async event=>{
  const e=event.target;
  if(e.dataset.profileName!==undefined){const p=state.profiles[Number(e.dataset.profileName)];const value=e.value.trim();if(!value){e.value=p.name;toast('配置名称不能为空');return;}if(state.profiles.some((other,i)=>i!==Number(e.dataset.profileName)&&other.name===value)){e.value=p.name;toast('已有同名配置，请换一个名称');return;}if(state.profile===p.name)state.profile=value;p.name=value;persist();}
  if(['brightness','speed'].includes(e.id))commitLight();
  if(e.id==='light-color'&&/^#[0-9a-f]{6}$/i.test(e.value))commitLight();
  if(e.id==='assignment-type'){state.category=e.value;render();}
  if(e.id==='color-mode'){state.multicolor=e.value==='multi';markLightDraft();render();commitLight();}
  if(e.id==='close-behavior'){state.closeBehavior=e.value;persist();}
  if(e.id==='active-profile'){const i=state.profiles.findIndex(p=>p.name===e.value);if(i>=0)useProfile(i);}
  if(e.id==='light-color'&&!/^#[0-9a-f]{6}$/i.test(e.value)){e.setAttribute('aria-invalid','true');toast('请输入六位颜色，例如 #B7CCA7');}

});
document.addEventListener('pointerdown',event=>{if(!event.target.closest('#tray-preview,#tray-icon,[data-action="tray"]'))$('#tray-preview').hidden=true;if(!event.target.closest('.select-fallback'))document.querySelectorAll('.select-options').forEach(e=>e.hidden=true);});
document.addEventListener('keydown',e=>{if(e.key==='Escape'){$('#tray-preview').hidden=true;}if(e.key==='Escape'&&state.minimized)restore();});
window.addEventListener('hashchange',()=>{$('#tray-preview').hidden=true;if($('#shortcut-editor').open)closeShortcutEditor();SundayMotion.change(render,'route');});
document.addEventListener('visibilitychange',()=>{document.documentElement.classList.toggle('window-hidden',document.hidden);document.hidden?stopAnimation():startAnimation();});
reducedMotion.addEventListener('change',()=>{drawLight();startAnimation();updatePreviewStatus();});
document.addEventListener('keydown',event=>{
 const target=event.target;if(event.ctrlKey&&event.key==='s'&&state.page==='mapping'&&!target.matches('input,select,textarea')){event.preventDefault();applyMappings().catch(e=>toast(e.message));}
});
sunday.on('device-busy',busy);
sunday.on('window-visible',visible=>{state.minimized=!visible;document.documentElement.classList.toggle('window-hidden',!visible);if(visible)startAnimation();else{stopAnimation();stopTester();}});
sunday.on('device-reconnected',d=>{if(d?.layers){acceptDevice(d,true);toast('键盘已重新连接，配置已刷新');}});
sunday.on('device-status',d=>{if(!d.connected)cancelLiveLight();const changed=state.connection!==(d.connected?d.connection:'offline')||JSON.stringify(state.battery&&{percent:state.battery.percent,charging:state.battery.charging})!==JSON.stringify(d.battery&&{percent:d.battery.percent,charging:d.battery.charging});state.connection=d.connected?d.connection:'offline';state.battery=d.battery;if(changed)render();else refreshBatteryLabel();});
document.addEventListener('keydown',event=>{const node=event.target.closest('.keyboard .key');if(!node||!['mapping','lighting'].includes(state.page)||!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Home','End'].includes(event.key)||event.ctrlKey||event.altKey||event.metaKey)return;const current=keys.find(k=>k.id===node.dataset.key);if(!current)return;event.preventDefault();let target;if(event.key==='Home')target=keys[0];else if(event.key==='End')target=keys.at(-1);else{const horizontal=['ArrowLeft','ArrowRight'].includes(event.key),sign=['ArrowLeft','ArrowUp'].includes(event.key)?-1:1,cx=(current.x+current.right)/2,cy=(current.y+current.bottom)/2;target=keys.map(k=>({k,dx:(k.x+k.right)/2-cx,dy:(k.y+k.bottom)/2-cy})).filter(p=>(horizontal?p.dx:p.dy)*sign>1).sort((a,b)=>(Math.hypot(a.dx,a.dy)+Math.abs(horizontal?a.dy:a.dx)*3)-(Math.hypot(b.dx,b.dy)+Math.abs(horizontal?b.dy:b.dx)*3))[0]?.k;}if(target){if(state.page==='mapping')chooseMappingKey(target.id);else{state.key=target.id;if(state.effect===19&&event.shiftKey)selectedLightKeys.add(target.id);}render();document.querySelector('.keyboard [data-key="'+state.key+'"]').focus({preventScroll:true});}});
document.addEventListener('dblclick',e=>{if(e.target.closest('.window-bar')&&!e.target.closest('button'))sunday.windowAction('maximize');});
applyTheme(state.theme);render();
(async()=>{try{const result=await sunday.initialize();appState=result.state;state.appVersion=result.version;state.installationMode=result.installationMode;Object.assign(state,appState.settings);state.profiles=appState.profiles;state.lightingPresets=appState.lightingPresets||[];state.profile=appState.activeProfile||'当前键盘';state.recentColors=Array.isArray(state.recentColors)?state.recentColors:[];state.ready=true;applyTheme(state.theme);acceptDevice(result.device,true);restoreWorkspace(appState.workspace);render();$('#app-version').textContent='v'+result.version;busy(false);}catch(e){toast('初始化失败：'+e.message);}})();

window.addEventListener('focus',()=>{if(document.hidden)return;state.minimized=false;document.documentElement.classList.remove('window-hidden');if(state.page==='lighting')bindLights();});
