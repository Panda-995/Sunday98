(function (root) {
  'use strict';
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const fract = n => n - Math.floor(n);
  const hash = n => fract(Math.sin(n * 127.1 + 311.7) * 43758.5453);
  const pulse = (distance, width) => Math.exp(-Math.pow(distance / width, 2));
  function hexRGB(hex) { return [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16)); }
  function hsv(h, s = .85, v = 1) {
    const k = n => (n + h * 6) % 6;
    return [5, 3, 1].map(n => Math.round(v * (1 - s * Math.max(0, Math.min(k(n), 4 - k(n), 1))) * 255));
  }
  function legendStyle(){return {color:'#26352b',shadow:'0 .4px #ffffff70'};}
  function frame(effect, seconds, keys, options = {}, events = []) {
    const speed = clamp(Number(options.speed ?? 2), 0, 4);
    const period = [20, 15, 11, 8, 5.5][speed];
    const phase = options.reducedMotion && effect===2 ? .5 : seconds / period;
    const single = hexRGB(/^#[0-9a-f]{6}$/i.test(options.color) ? options.color : '#b7cca7');
    const brightness = effect===19?1:[0, .25, .5, .75, 1][clamp(Number(options.brightness ?? 3), 0, 4)];
    const forcedRainbow = [3, 15, 16, 17].includes(effect);
    const height=Number(options.height??235.58)/676;
    const ordered=effect===10?[...keys].sort((a,b)=>Math.round(a.y/18)-Math.round(b.y/18)||((Math.round(a.y/18)%2)?b.x-a.x:a.x-b.x)):[];
    const snakeOrder=new Map(ordered.map((k,i)=>[k.id,i/Math.max(1,keys.length-1)]));
    return keys.map((key, index) => {
      const x = (key.x + key.right) / 2 / 676;
      const y = (key.y + key.bottom) / 2 / 676;
      const dx = x - .5, dy = y - Number(options.height??238.5) / 676 / 2;
      const radius = Math.hypot(dx, dy);
      const angle = Math.atan2(dy, dx);
      let energy = 1, hue = fract(x + phase), rgb = single;
      switch (effect) {
        case 1: energy = 1; hue=x; break;
        case 2: energy = .5 - .5 * Math.cos(phase * Math.PI * 2); break;
        case 3: hue = fract(phase); break;
        case 4:
        case 7:
        case 9:
        case 12: {
          energy = 0;
          for (const event of events) {
            const age = (seconds - event.time) * 7 / period;
            if (age < 0 || (effect!==12&&age > 5)) continue;
            const distance = Math.hypot(x - event.x, y - event.y);
            let hit = 0;
            if (effect === 4) {const row=event.row??keys.find(k=>k.id===event.key)?.matrix;hit=(row!==undefined&&key.matrix!==undefined?key.matrix%6===row%6:Math.abs(y-event.y)<.025)?Math.exp(-age*1.8):0;}
            if (effect === 7) hit = pulse(distance - age * .12, .035) * Math.exp(-age * .52);
            if (effect === 9) hit = (event.key === key.id ? 1 : 0) * Math.exp(-age * .66);
            if (effect === 12 && event.key===key.id) {const released=(seconds-(event.releasedAt??event.time))*7/period;hit=event.held!==false?1:options.reducedMotion?0:Math.pow(clamp(1-released/1.3),2);}
            energy = Math.max(energy, hit);
          }
          break;
        }
        case 5: {
          const column = Math.floor(x * 20);
          const head = fract(phase * 1.4 + hash(column)) * (height+.12) - .06;
          energy = .035 + pulse(y - head, .055) * (.5 + hash(column + 31) * .5);
          break;
        }
        case 6: hue = fract(angle / (Math.PI * 2) - phase); energy=.10+.90*Math.pow(.5+.5*Math.cos(angle-phase*Math.PI*2),3); break;
        case 8: energy = .03 + Math.pow(Math.max(0, Math.sin((phase * .7 + hash(index + 9)) * Math.PI * 2)), 9); break;
        case 10: energy = pulse(fract(snakeOrder.get(key.id)-phase+1)-.5,.12); break;
        case 11: energy = .12 + .88 * (.5 + .5 * Math.sin((x + y * .8 - phase) * Math.PI * 2)); break;
        case 13: energy = pulse(y - (height*.5 + Math.sin(x * Math.PI * 3 - phase * Math.PI * 2) * height*.34), .04); break;
        case 14: energy = .035 + pulse(x - (1 - Math.abs(fract(phase) * 2 - 1)), .10); break;
        case 15: energy = .05 + Math.pow(Math.max(0, Math.cos(angle * 4 - phase * Math.PI * 2)), 8); hue = fract(angle / (Math.PI * 2) + phase); break;
        case 16: energy = .08 + pulse(fract(y * 2.5 - phase + hash(Math.floor(x * 14)) * .3) - .4, .20); hue = fract(y * 1.8 - phase + x * .1); break;
        case 17: energy = .04 + pulse(radius - fract(phase) * .65, .055) * (.6 + .4 * Math.pow(Math.cos(angle * 3), 2)); hue = fract(radius * 2 - phase); break;
        case 18: energy = .06 + Math.pow(.5 + .5 * Math.cos(angle * 3 + radius * 30 - phase * Math.PI * 2), 6); hue = fract(angle / (Math.PI * 2) + radius * 2 - phase); break;
        case 19: rgb = hexRGB(options.customColors?.[key.id] || '#000000'); energy = rgb.some(v=>v>0)?1:0; break;
        case 20: energy = 0; break;
      }
      if (effect !== 19 && (forcedRainbow || options.multicolor)) rgb = hsv(hue);
      return { id: key.id, rgb, energy: clamp(energy) * brightness };
    });
  }
  const api = { frame, hexRGB, hsv, legendStyle, period: speed => [20, 15, 11, 8, 5.5][speed], triggerEffects: [4, 7, 9, 12] };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.SundayLighting = api;
})(typeof window !== 'undefined' ? window : globalThis);
