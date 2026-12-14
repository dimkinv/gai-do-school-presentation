const tau = 2*Math.PI;
const clamp = x => Math.max(0,Math.min(1,x));
const smooth = x => clamp(x)**2*(3-2*clamp(x));
export const palette = ['#7fdbff','#ffc47c','#d5b1ff','#91ffda','#9babff','#b7e7ea'];
const icons = [
  'M-10-7H10V7H-10Z M-10-7L0 1L10-7',
  'M-7-10H2L7-5V10H-7Z M-3-2H3 M-3 3H3',
  'M-10-8H10V5H0L-6 10V5H-10Z M-5-2H5',
  'M-10 0A10 10 0 1 1 10 0A10 10 0 1 1-10 0H10 M0-10Q-9 0 0 10Q9 0 0-10',
  'M0-5Q-5-9-11-8V7Q-5 6 0 10Q5 6 11 7V-8Q5-9 0-5V10',
  'M-10-8H10V8H-10Z M-10 5L-3-2L1 3L5-1L10 5 M4-5H6'
].map(path=>new Path2D(path));

// Keep the same spiral arms and documents when the presenter rewinds.
let seed = 41;
function random() {
  seed = seed*16807 % 2147483647;
  return seed/2147483647;
}
export const cloud = Array.from({length: 3200},(_,i)=>({
  distance: 142+random()**.88*820,
  angle: i%5*tau/5+(random()-.5)*(i%4 ? .74 : 3),
  height: (random()-.5)*180,
  size: .4+random()**3*2,
  type: Math.floor(random()*6),
  delay: random()
}));
export function drawGalaxy(ctx,glow,x,y,zoom,brightness,time,reveal,edge,shade) {
  ctx.save();
  ctx.translate(x,y);
  ctx.rotate(-.23);
  ctx.save();
  ctx.scale(1,.55);
  glow(0,0,790,'#176b89',.26*brightness*(1-shade));
  ctx.restore();
  for (let i=0;i<cloud.length;i++) {
    const p=cloud[i];
    const appear=clamp((reveal-p.delay*.82)*6);
    if (!appear) continue;
    const a=p.angle+p.distance*.0046+time*.028;
    const z=Math.sin(a)*p.distance;
    const scale=zoom*1050/(1150-z*.55);
    const dx=Math.cos(a)*p.distance*scale;
    const dy=(z*.59+p.height)*scale;
    const dist=Math.hypot(dx,dy);
    if (dist<edge || Math.abs(dx)>1100 || Math.abs(dy)>820) continue;
    const alpha=brightness*appear*smooth((dist-edge)/62)*(1-shade*smooth((dx-140)/200));
    const color=palette[p.type];
    if (i<165) {
      const size=Math.min(1.6,scale*(.46+p.size*.34));
      ctx.save();
      ctx.translate(dx,dy);
      ctx.rotate(.23+Math.sin(a)*.27);
      ctx.scale(size,size);
      ctx.lineWidth=1.6;
      ctx.strokeStyle=color;
      ctx.globalAlpha=alpha*.95;
      ctx.stroke(icons[p.type]);
      ctx.restore();
    } else {
      ctx.globalAlpha=alpha*(.28+p.size*.26);
      ctx.fillStyle=color;
      ctx.fillRect(dx,dy,p.size*scale,p.size*scale);
    }
  }
  ctx.restore();
}

