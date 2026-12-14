import { cloud, drawGalaxy, palette } from './galaxy.js';
import { createOrb } from './orb.js';

const slide = document.querySelector('.capacity');
const { ctx, glow, orb } = createOrb(slide.querySelector('canvas'));
const label = slide.querySelector('.core-label');
const meter = slide.querySelector('.capacity-meter');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const tau = 2*Math.PI;
const clamp = x => Math.max(0,Math.min(1,x));
const smooth = x => clamp(x)**2*(3-2*clamp(x));
const stream = cloud.slice(0,1600);
// Camera center, model radius, context radius, field zoom and brightness.
const views = [
  [340,360,192,0,4,0],
  [640,360,48,0,1,1],
  [640,360,81,192,1.12,.87],
  [340,360,116,260,1.55,.42],
  [640,407,44,96,.83,1]
];
function boundary(x,y,r,fill) {
  const color=fill<.8 ? '#91ffda' : '#ffbe6a';
  ctx.save();
  ctx.globalAlpha=.9*smooth(r/70);
  ctx.translate(x,y);
  const glass=ctx.createRadialGradient(0,0,0,0,0,r);
  glass.addColorStop(0,'#07121a');
  glass.addColorStop(.76,'#0a1923');
  glass.addColorStop(1,color+'45');
  ctx.fillStyle=glass;
  ctx.beginPath();
  ctx.arc(0,0,r,0,tau);
  ctx.fill();
  ctx.strokeStyle=color;
  ctx.lineWidth=1.3;
  ctx.stroke();
  ctx.lineWidth=4;
  ctx.shadowColor=color;
  ctx.shadowBlur=15;
  ctx.beginPath();
  ctx.arc(0,0,r+8,-Math.PI/2,tau*fill-Math.PI/2);
  ctx.stroke();
  ctx.restore();
  meter.textContent=Math.floor(fill*100)+'%';
  meter.style.color=color;
  meter.style.transform=`translate(${x}px,${y+r*.71}px) translate(-50%,-50%) scale(${r/192})`;
}

function influx(x,y,r,t) {
  ctx.save();
  ctx.translate(x,y);
  ctx.globalCompositeOperation='lighter';
  for (const p of stream) {
    const arrival=.95+p.delay*4.5;
    const age=t-arrival;
    if (age<-.9 || age>.6) continue;
    const overflow=arrival>=4.1;
    const a=p.angle+p.distance;
    const color=overflow && age>0 ? '#ffc47c' : palette[p.type];
    const d=age<0 ? r-age*(320+p.distance*.46) :
      r+(overflow ? 1 : -1)*age*(120+p.distance*.24);
    const angle=a+Math.max(-age,0)**2*.42;
    const dx=Math.cos(angle)*d, dy=Math.sin(angle)*d;
    ctx.globalAlpha=clamp(1-age/.6)*clamp((age+.9)*4);
    ctx.strokeStyle=color;
    ctx.lineWidth=p.size;
    ctx.beginPath();
    ctx.moveTo(dx,dy);
    const tail=overflow && age>0 ? -6 : 14;
    ctx.lineTo(dx+tail*Math.cos(angle),dy+tail*Math.sin(angle));
    ctx.stroke();
    if (overflow && age>0 && age<.12) glow(dx,dy,14,color,.75);
  }
  ctx.restore();
}

let frame, current=views[0], lastPhase=-1;
function syncCapacity() {
  cancelAnimationFrame(frame);
  if (deck.getCurrentSlide()!==slide) {
    lastPhase=-1;
    current=views[0];
    return;
  }
  if (document.hidden || deck.isPaused()) return;
  const phase=slide.querySelectorAll('.fragment.visible').length;
  slide.dataset.phase=phase;
  const from=current;
  const previous=lastPhase;
  lastPhase=phase;
  const still=reduced.matches || window!==window.top || deck.isOverview();
  const start=performance.now();
  let last=-Infinity;
  function tick(now) {
    if (!still) frame=requestAnimationFrame(tick);
    if (now-last<30) return;
    last=now;
    const t=still?8:(now-start)/1000;
    const time=still?0:now/1000;
    const f=smooth(t/(phase===1 && previous===0 ? 2.65 : 1.32));
    current=views[phase].map((goal,i)=>from[i]+(goal-from[i])*f);
    const [x,y,size,r,zoom,brightness]=current;
    ctx.clearRect(0,0,1280,720);
    if (brightness>0) {
      const reveal=phase===1 && previous===0 ? t/2.9 : 1;
      const shade=phase===3 ? f : previous===3 ? 1-f : 0;
      drawGalaxy(ctx,glow,x,y,zoom,brightness,time,reveal,Math.max(size*1.25,r),shade);
    }
    const fill=phase===2 ? clamp((t-.95)/3.15) : 1;
    if (r>4) boundary(x,y,r,fill);
    if (phase===2 && t<6.1) influx(x,y,r,t);
    orb(x,y,size,time,phase===2 ? Math.sin(fill*Math.PI)*.8 : 0);
    label.style.transform=`translate(${x}px,${y}px) translate(-50%,-50%) scale(${Math.max(.48,size/130)})`;
  }
  tick(start);
}
for (const event of ['ready','slidechanged','fragmentshown','fragmenthidden','paused','resumed','overviewshown','overviewhidden']) deck.on(event,syncCapacity);
document.addEventListener('visibilitychange',syncCapacity);
reduced.addEventListener('change',syncCapacity);
if (deck.isReady()) syncCapacity();
