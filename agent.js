import { createAgentArt } from './agent-art.js';
import { createOrb } from './orb.js';
import { createNetwork } from './network.js?v=2';

const slide = document.querySelector('.agent-slide');
const { ctx, glow, orb } = createOrb(slide.querySelector('canvas'));
const network = createNetwork(ctx,glow);
const core = slide.querySelector('.agent-core');
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const clamp = x => Math.max(0,Math.min(1,x));
const ease = x => clamp(x)**2*(3-2*clamp(x));
const mix = (a,b,p) => a+(b-a)*p;
// Model center and radius, followed by the graph center and scale.
const poses = [
  [970,425,146,340,425,.84],
  [1065,330,106,184,330,.44],
  [640,390,106,-420,360,.7],
  [340,360,96,-420,360,.7],
  [975,405,94,314,405,.78]
];
const { shell, cycle, connect } = createAgentArt(ctx,glow);

let frame;
let pose=[970,425,0,365,360,1];
let lastNetwork, launchTime=0;
// Capture the actual outgoing positions, including a click during the launch.
export function launchFrame() {
  if(!lastNetwork || slide.dataset.stage!=='4') return;
  const [x,y,r,gx,gy,scale]=pose;
  return {x,y,r,launchTime,points:lastNetwork.map(n=>({
    x:gx+(n.u-365)*scale,y:gy+(n.v-360)*scale,r:n.size*scale
  }))};
}
function syncAgent(event) {
  cancelAnimationFrame(frame);
  if(deck.getCurrentSlide()!==slide) return;
  if(document.hidden || deck.isPaused()) return;
  const step=slide.querySelectorAll('.fragment.visible').length;
  const stage=slide.dataset.condensed && step > 0 ? 4 : step;
  slide.dataset.stage=stage;
  const still=motion.matches || window!==window.top || deck.isOverview();
  const returning=event?.previousSlide?.id==='journey' && stage===4 && !still;
  if(returning) pose=[1085,232,49,455,375,1.25];
  else if(event?.type==='slidechanged') pose=[970,425,0,365,360,1];
  const start=performance.now();
  const from=pose;
  let last=-Infinity;
  function tick(now) {
    if(!still) frame=requestAnimationFrame(tick);
    if(now-last<30) return;
    last=now;
    const t=still?8:(now-start)/1000;
    const time=still?0:now/1000;
    pose=poses[stage].map((value,i)=>mix(from[i],value,ease(t/1.05)));
    const [x,y,r,gx,gy,scale]=pose;
    ctx.clearRect(0,0,1280,720);
    ctx.globalAlpha=1;
    if(gx+390*scale>0) {
      ctx.save();
      ctx.translate(gx,gy);
      ctx.scale(scale,scale);
      ctx.translate(-365,-360);
      lastNetwork=network(5,2,time);
      ctx.restore();
    }
    if(stage===4) {
      launchTime=t;
      connect(t);
    }
    ctx.save();
    ctx.translate(x,y);
    orb(0,0,r,time,stage===2 ? Math.exp(-4*(t-3.1)**2) : 0);
    if(returning) ctx.scale(r/94,r/94);
    if(stage>=2) shell(stage,t,time);
    if(stage===3) cycle(t);
    ctx.restore();
    core.style.transform=`translate(${x}px,${y}px) translate(-50%,-50%) scale(${r/130})`;
  }
  tick(start);
}
for(const event of ['ready','slidechanged','fragmentshown','fragmenthidden','paused','resumed','overviewshown','overviewhidden']) deck.on(event,syncAgent);
document.addEventListener('visibilitychange',syncAgent);
motion.addEventListener('change',syncAgent);
if(deck.isReady()) syncAgent();
