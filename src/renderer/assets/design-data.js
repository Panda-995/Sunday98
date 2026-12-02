(function(){
'use strict';
// Reviewable visual prototype only: no HID, native hooks, registry, or hardware API.
const $ = s => document.querySelector(s);
const escapeHTML = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const paths = {
  flower:'<path d="M12 8c-6-8-11 1-5 4-9 2-3 10 2 5 0 9 9 7 7 0 7 5 11-4 3-5 6-5-1-11-4-5 0-6-7-7-7-1"/><circle cx="12" cy="12" r="2.5"/>',
  home:'<path d="m3 10 9-7 9 7v10H4V10"/><path d="M9 20v-7h6v7"/>',
  keyboard:'<rect x="2" y="6" width="20" height="12" rx="3"/><path d="M5 10h1m3 0h1m3 0h1m3 0h1M5 13h1m3 0h1m3 0h1m3 0h1M8 16h8"/>',
  light:'<path d="M9 18h6m-6 3h6M8 14a6 6 0 1 1 8 0l-1 2H9l-1-2"/><path d="M12 1v1M2 8h1m18 0h1M4 2l1 1m14-1-1 1"/>',
  macro:'<path d="M5 4v16m0-12h14M5 16h14"/><rect x="9" y="5" width="9" height="6" rx="2"/><rect x="12" y="13" width="9" height="6" rx="2"/>',
  folder:'<path d="M3 6a2 2 0 0 1 2-2h5l2 3h7a2 2 0 0 1 2 2v10H3Z"/>',
  settings:'<path d="m9 3 1-1h4l1 3 3 1 2 2-1 3 1 3-2 3-3 1-1 3h-4l-1-3-3-1-2-3 1-3-1-3 2-2 3-1Z"/><circle cx="12" cy="12" r="3"/>',
  arrow:'<path d="M4 12h15m-5-5 5 5-5 5"/>',
  check:'<path d="m5 12 4 4 10-10"/>',
  chevron:'<path d="m8 4 8 8-8 8"/>',
  usb:'<path d="M12 21V3m-3 3 3-3 3 3M12 15l6-4V7M12 12 6 9V6"/><circle cx="6" cy="5" r="1"/><rect x="17" y="4" width="2" height="3"/>',
  wireless:'<path d="M3 8a14 14 0 0 1 18 0M6 12a9 9 0 0 1 12 0m-9 4a4 4 0 0 1 6 0"/><circle cx="12" cy="20" r=".8"/>',
  plus:'<path d="M12 4v16M4 12h16"/>',
  download:'<path d="M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5"/>',
  upload:'<path d="M12 16V4m-5 5 5-5 5 5M4 16v5h16v-5"/>',
  copy:'<rect x="8" y="8" width="12" height="13" rx="2"/><path d="M15 8V3H3v12h5"/>',
  reset:'<path d="M4 8a9 9 0 1 1-1 7M4 3v6h6"/>',
  play:'<path d="m8 4 12 8-12 8Z"/>',
  pause:'<path d="M8 4v16M16 4v16"/>',
  moon:'<path d="M20 14A9 9 0 0 1 10 3a9 9 0 1 0 10 11Z"/>',
  leaf:'<path d="M20 3C3 2 1 13 7 17S21 14 20 3ZM5 21 17 7m-6 6 6 1m-8 2-1-6"/>',
  x:'<path d="m6 6 12 12M18 6 6 18"/>',
  screen:'<rect x="3" y="3" width="18" height="13" rx="2"/><path d="M12 16v5m-5 0h10"/>',
  info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v6m0-10v1"/>',
  exit:'<path d="M9 4H3v16h6m4-13 5 5-5 5m-5-5h13"/>'
};
const icon = name => `<svg viewBox="0 0 24 24" aria-hidden="true">${paths[name] || paths.flower}</svg>`;
const themes = [
 {id:'klein',name:'克莱因蓝',en:'Klein blue',mood:'蓝调周日',accent:'#315bb5',rgb:'49,91,181',soft:'#dfe8f8',wash:'#f0f4fc',case:'#7196ce',dark:'#4264a4',warm:'#eeeef7',sample:'#345397'},
 {id:'red',name:'红色',en:'Cherry red',mood:'樱桃来信',accent:'#97414c',rgb:'151,65,76',soft:'#f2e0df',wash:'#fbf1ee',case:'#ce8e91',dark:'#ac6068',warm:'#f6eade',sample:'#ad414b'},
 {id:'orange',name:'橙色',en:'Tangerine',mood:'橘子汽水',accent:'#a25b23',rgb:'162,91,35',soft:'#f6e5d0',wash:'#fcf5e9',case:'#e6b178',dark:'#c58c54',warm:'#f1eedc',sample:'#d98a3a'},
 {id:'gold',name:'浅金',en:'Soft gold',mood:'奶油日光',accent:'#83652e',rgb:'131,101,46',soft:'#eee5ce',wash:'#faf6e9',case:'#e0cda3',dark:'#bbaa82',warm:'#f6e9d8',sample:'#d4bd92'},
 {id:'almond',name:'奶杏',en:'Milk almond',mood:'杏仁午后',accent:'#80665c',rgb:'128,102,92',soft:'#eae2db',wash:'#f7f3ee',case:'#c5b6af',dark:'#a6958f',warm:'#f4eadd',sample:'#b6a6a0'},
 {id:'ice',name:'冰蓝',en:'Ice blue',mood:'晴空手记',accent:'#3e6c87',rgb:'62,108,135',soft:'#e0edf2',wash:'#f0f7f8',case:'#b1cbd9',dark:'#8ba9bb',warm:'#f5f1e5',sample:'#aec8d8'},
 {id:'silver',name:'银色',en:'Soft silver',mood:'月光留白',accent:'#646774',rgb:'100,103,116',soft:'#e7e7ec',wash:'#f5f5f7',case:'#d3d1d6',dark:'#b1afb8',warm:'#f3eee5',sample:'#cecbd0'},
 {id:'sage',name:'浅绿',en:'Sage green',mood:'春日花园',accent:'#477050',rgb:'71,112,80',soft:'#e4eddf',wash:'#f2f5ed',case:'#b8cca8',dark:'#8fa481',warm:'#f6efdf',sample:'#a9c395'},
 {id:'lilac',name:'浅紫',en:'Soft lilac',mood:'暮光软糖',accent:'#796191',rgb:'121,97,145',soft:'#eae2f3',wash:'#f6f1fa',case:'#c8b7d9',dark:'#a38bb7',warm:'#f6ebdf',sample:'#b4a0cd'}
];
const pages = [ ['home','home','我的键盘'],['mapping','keyboard','按键映射'],['lighting','light','灯光工作室'],['shortcuts','keyboard','快捷键'],['profiles','folder','配置管理'] ];

window.SUNDAY_DESIGN={paths,themes,pages};
})();