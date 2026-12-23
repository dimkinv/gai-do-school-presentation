import { createOrb } from './orb.js';

const slide = document.querySelector('.retrieval');
const canvas = slide.querySelector('canvas');
const { ctx, glow, orb } = createOrb(canvas);
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const tau = Math.PI*2;
const mint = '#91ffda';
const sources = [...slide.querySelectorAll('.source')].map((element,i) => ({
  answer: [...slide.querySelectorAll('.trip-answer span')].find(span => element.classList.contains(span.className)),
  color: getComputedStyle(element).color,
  x: i<3 ? 933 : 347,
  y: 210 + i%3*180
}));
const layout = getComputedStyle(slide);
const modelX = parseFloat(layout.getPropertyValue('--model-x')) || 640;
const bundleWidth = parseFloat(layout.getPropertyValue('--context-width')) || 466;
const bundleEntryX = modelX + bundleWidth / 2 - 23;
const poses = [[modelX,390,130],[modelX,390,130],[modelX,238,78],[modelX,238,78],[340,360,192]];
const clamp = x => Math.min(1,Math.max(0,x));
const smooth = x => clamp(x)**2*(3-2*clamp(x));
const mix = (a,b,f) => a+(b-a)*f;

function ring(x,y,r,opacity) {
  ctx.strokeStyle = mint;
  ctx.globalAlpha = opacity;
  ctx.beginPath();
  ctx.arc(x,y,r,0,tau);
  ctx.stroke();
}

// A curved path carries a comet and a widening wake of particles.
function route(x,y,u,w,bend,color,progress,opacity) {
  const mx=(x+u)*.5, my=(y+w)*.5+bend;
  ctx.globalAlpha = opacity;
  ctx.strokeStyle = color;
  ctx.beginPath();
  ctx.moveTo(x,y);
  ctx.quadraticCurveTo(mx,my,u,w);
  ctx.stroke();
  if (progress<0 || progress>1.46) return;
  for (let n=0;n<64;n++) {
    const f = progress-n*.007;
    if (f<0 || f>1) continue;
    const spread = n*.24;
    const a = mix(x,u,f)+spread*Math.sin(n*34);
    const b = mix(y,w,f)+2*(1-f)*f*bend+spread*Math.cos(n*13);
    if (!n) glow(a,b,24,color,.85);
    ctx.fillStyle = n<5 ? '#ffffff' : color;
    ctx.globalAlpha = (1-n/64)**2;
    ctx.beginPath();
    ctx.arc(a,b,n<5?3:1.8,0,tau);
    ctx.fill();
  }
}

let frame, pose=poses[0];
function render(phase,from,t,still) {
  pose = poses[phase].map((value,i)=>mix(from[i],value,smooth(t/.95)));
  const [x,y,r] = pose;
  ctx.clearRect(0,0,1280,720);
  if (phase===0) route(640,112,x,y-r,0,mint,(t-.32)/.75,.12);
  if (phase===1) {
    for(let j=0;j<3;j++){
      const p=clamp((t-j*.22)/1.8);
      ring(x,y,r+390*p,.48*(1-p));
    }
  }
  if (phase===2) {
    route(modelX,360,x,y+r,0,mint,(t-2.48)/.6,.35);
  }
  sources.forEach(({color,x:u,y:w,answer},i)=>{
    const side = i<3 ? 1 : -1;
    const delay = (i%3)*.43;
    if (phase<2) {
      const f=phase===1?(t-delay)/.94:-1;
      route(x+side*r*.88,y+(w-y)*.27,u,w,(w-y)*.24,color,
        i===5 ? -1 : f, i===5 ? .07 : .26);
      if (phase===1 && i<3) glow(u+135,w,148,color,Math.max(0,1-Math.abs(f-1))*.24);
    } else if (phase===2 && i<3) {
      route(u,w,bundleEntryX,455+54*i,32,color,(t-.24-delay)/.96,.32);
    } else if (phase===3 && answer && t<3.2) {
      // Follow the answer spans even when the presentation is resized.
      const rect=answer.getBoundingClientRect(), box=slide.getBoundingClientRect();
      const a=(rect.left+rect.width/2-box.left)*1280/box.width;
      const b=(rect.top-box.top)*720/box.height;
      const below=i===1;
      const endY=below ? b+rect.height*720/box.height+5 : b-5;
      route(u,w,a,endY,below?140:-205,color,(t-delay)/1.12,.45*(1-smooth((t-2.4)/.7)));
    }
  });
  ctx.globalAlpha=1;
  const energy = phase===2 ? Math.exp(-4*(t-3.08)**2) : phase===3 ? 1-smooth(t/1.3) : 0;
  orb(x,y,r,still?0:performance.now()/1000,energy);
}
function syncSlide() {
  cancelAnimationFrame(frame);
  if (deck.getCurrentSlide()!==slide || document.hidden || deck.isPaused()) return;
  const phase=slide.querySelectorAll('.fragment.visible').length;
  slide.dataset.phase=phase;
  const still=reduced.matches || window!==window.top || deck.isOverview();
  const start=performance.now(), from=pose;
  let previous=-Infinity;
  function tick(now) {
    if(now-previous>=30) {
      render(phase,from,still?6:(now-start)/1000,still);
      previous=now;
    }
    if(!still) frame=requestAnimationFrame(tick);
  }
  tick(start);
}
for(const event of ['ready','slidechanged','fragmentshown','fragmenthidden','paused','resumed','overviewshown','overviewhidden']) deck.on(event,syncSlide);
document.addEventListener('visibilitychange',syncSlide);
reduced.addEventListener('change',syncSlide);
if(deck.isReady()) syncSlide();
