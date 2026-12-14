import { createOrb } from './orb.js';
import { createNetwork } from './network.js?v=2';
import { drawGalaxy } from './galaxy.js';
import { personalGraph, personalPosition, pathPosition, portraitsReady } from './about.js?v=5';

const slide = document.querySelector('.knowledge');
const { ctx, glow, orb } = createOrb(slide.querySelector('canvas'));
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const tau = 2*Math.PI;
const clamp = x => Math.max(0,Math.min(1,x));
const ease = x => clamp(x)**2*(3-2*clamp(x));
const network=createNetwork(ctx,glow);
const family=personalGraph(ctx);
const recall=slide.querySelector('.recall');
const questions={
  6:'רגע… איפה כבר ראינו <em>משהו כזה?</em>',
  7:'כבר ראיתם <em>גרף ידע!</em>',
  8:'מה הקשר <em>בין הצמתים?</em>',
  9:'איפה אבא של <em>כפיר</em> עובד?',
  10:'איפה אבא של <em>כפיר</em> עובד?'
};

function familyView(scale,time) {
  if(scale<=0) return;
  ctx.save();
  ctx.translate(640,330);
  ctx.scale(scale,scale);
  ctx.translate(-640,-330);
  ctx.globalAlpha=ease(scale*2);
  family.draw(5,5,10,time);
  ctx.restore();
}

const familyPath=route=>route?[2,0,10]:[1,0,10];
const returnDuration=1.1;
function traceFamily(route,t,time) {
  const ids=familyPath(route);
  const labels=route?['הבן של','עובד ב־']:['נשוי ל־','עובד ב־'];
  const focus=ease(t/.95);
  // Keep the surrounding branches attached until the selected path separates.
  if(focus<1) family.draw(5,5,10,time,ids,focus,true);
  const positions=ids.map((id,i)=>pathPosition(personalPosition(id,time),i,focus));
  const start=route?1.1:2;
  const progress=[ease((t-start)/1.2),ease((t-start-1.65)/1.2)];
  ctx.save();
  ctx.textAlign='center';
  ctx.textBaseline='middle';
  ctx.direction='rtl';
  ctx.font='700 34px Heebo';
  for(let i=0;i<2;i++) {
    const [a,b]=route||i===1?[i,i+1]:[1,0];
    const [x,y]=positions[a], [endX,endY]=positions[b];
    const p=progress[i];
    ctx.strokeStyle='#527478';
    ctx.lineWidth=3;
    ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(endX,endY);ctx.stroke();
    if(!p) continue;
    const u=x+(endX-x)*p,v=y+(endY-y)*p;
    ctx.strokeStyle='#ffd185';
    ctx.lineWidth=5;
    ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(u,v);ctx.stroke();
    glow(u,v,34,'#ffd185',.95);
    ctx.globalAlpha=1;
    ctx.fillStyle='#fff';
    ctx.beginPath();ctx.arc(u,v,8,0,tau);ctx.fill();
    ctx.fillStyle='#ffd185';
    ctx.globalAlpha=ease(p*3);
    ctx.fillText(labels[i],(x+endX)/2,300);
    ctx.globalAlpha=1;
  }
  ids.forEach((id,i)=>{
    const [x,y,r]=positions[i];
    const lit=route ? (i===0?focus:progress[i-1]) : ease((t-[1.25,.8,3.2][i])/.55);
    if(lit){
      ctx.strokeStyle=route?'#ffd185':'#91ffda';
      ctx.lineWidth=4;
      ctx.beginPath();ctx.arc(x,y,r+11,-Math.PI/2,tau*lit-Math.PI/2);ctx.stroke();
      if(!route) {
        ctx.fillStyle='#91ffda';
        ctx.globalAlpha=lit;
        ctx.fillText('צומת',x,176);
      }
    }
    ctx.globalAlpha=route ? 1-.67*focus*(1-lit) : 1;
    family.node(id,positions[i],10,time,5);
    ctx.globalAlpha=1;
  });
  ctx.globalAlpha=ease((t-start-2.8)/.55);
  ctx.fillStyle='#91ffda';
  ctx.font='700 43px Heebo';
  ctx.fillText(route?'אבא של כפיר עובד ב־AT&T.':'המילים על הקו מסבירות מה הקשר.',640,610);
  ctx.restore();
}

function draw(stage,t,time,previousPath) {
  ctx.clearRect(0,0,1280,720);
  ctx.globalAlpha=1;
  if(previousPath) {
    if(t<returnDuration) {
      const focus=1-ease((t-.15)/(returnDuration-.15));
      family.draw(5,5,10,time,previousPath.ids,focus*previousPath.focus);
      // Fade the actual annotations, even if the presenter advanced mid-trace.
      ctx.globalAlpha=1-ease(t/.35);
      if(ctx.globalAlpha) ctx.drawImage(previousPath.image,0,0,1280,720);
      ctx.globalAlpha=1;
      return;
    }
  }
  if(stage===5 || stage===6) {
    // Reverse the same camera movement when the class gets the question.
    const pullTime=stage===5 ? t : Math.max(0,1.75-t*1.5);
    network(5,pullTime,time);
    return;
  }
  if(stage>=7) {
    const zoom=stage===7 ? ease(t/1.45) : 1;
    if(zoom<1) {
      ctx.save();
      ctx.translate(640,360);
      ctx.scale(1+zoom*2,1+zoom*2);
      ctx.translate(-640,-360);
      network(4,9,time);
      ctx.restore();
      ctx.fillStyle='rgba(5,12,16,'+zoom+')';
      ctx.fillRect(0,0,1280,720);
    }
    if(stage===7 || stage===9) familyView(zoom,time);
    if(stage===8 || stage===10) traceFamily(stage===10,t,time);
    return;
  }
  const focus=stage===1 ? ease(t/1.35) : 0;
  const light=[1,1-.81*focus,.09,.34,.34-.28*ease(t/5)][stage];
  drawGalaxy(ctx,glow,640,407,.83+focus*1.7,light,time,1,96,0);
  if(stage===1 && t<1.2) {
    const fade=1-ease(t/1.2);
    ctx.save();
    ctx.strokeStyle='#ffbe6a';
    ctx.lineWidth=4;
    ctx.globalAlpha=fade;
    ctx.beginPath();
    ctx.arc(640,407,104*fade,0,tau);
    ctx.stroke();
    orb(640,407,44*fade,time,0);
    ctx.restore();
  }
  if(stage>=3) network(stage,t,time);
}

const words=[...slide.querySelectorAll('.trip-note span')];
const names=[...slide.querySelectorAll('.concept b')];
let frame, animations=[], lastTime=0;
function syncGraph(event) {
  // Carry the last traced path into the agent slide while its network appears.
  const next=event?.currentSlide;
  if(event?.previousSlide===slide && next?.id==='agent' && !motion.matches && window===window.top) {
    const outgoing=ctx.canvas.cloneNode();
    outgoing.getContext('2d').drawImage(ctx.canvas,0,0);
    next.append(outgoing);
    const fade=outgoing.animate([{opacity:1},{opacity:0}],{duration:550,fill:'forwards'});
    fade.onfinish=()=>outgoing.remove();
    next.querySelector('canvas').animate([{opacity:0},{opacity:1}],{duration:550});
  }
  cancelAnimationFrame(frame);
  for(const animation of animations) animation.cancel();
  animations=[];
  if(deck.getCurrentSlide()!==slide || document.hidden || deck.isPaused()) return;
  const stage=1+slide.querySelectorAll('.fragment.visible').length;
  const still=motion.matches || window!==window.top || deck.isOverview();
  const start=performance.now();
  const prior=slide.dataset.stage;
  let previousPath;
  if(!still && prior==='8' && stage===9) {
    const image=ctx.canvas.cloneNode();
    image.getContext('2d').drawImage(ctx.canvas,0,0);
    previousPath={image,ids:familyPath(false),focus:ease(lastTime/.95)};
  }
  const note=slide.querySelector('.trip-note');
  const sentence=note.querySelector('p');
  const before=sentence.getBoundingClientRect();
  slide.dataset.stage=stage;
  recall.innerHTML=questions[stage]||'';
  if(questions[stage] && !still) animations.push(recall.animate([{opacity:0},{opacity:1}],
    {duration:500,delay:stage===7?850:stage===6||previousPath?450:0,fill:'backwards'}));
  if(stage===2 && !still) {
    const scale=deck.getScale();
    const dy=prior==='1' ? (before.top-sentence.getBoundingClientRect().top)/scale : 0;
    names.forEach((name,i)=>{
      const a=words[i].getBoundingClientRect(),b=name.getBoundingClientRect();
      const x=(a.left+a.width/2-b.left-b.width/2)/scale;
      const y=(a.top+a.height/2-b.top-b.height/2)/scale;
      animations.push(name.animate([
        {transform:`translate(${x}px,${y}px) scale(1.46)`,opacity:0},
        {opacity:1,offset:.2},
        {transform:'none',opacity:1}
      ],{delay:640+i*120,duration:850,fill:'backwards',easing:'ease-in-out'}));
    });
    animations.push(note.animate([{transform:`translateY(${dy}px)`},{transform:'none'}],
      {duration:650,easing:'ease-in-out'}));
  }
  let last=-Infinity;
  function tick(now) {
    if(!still) frame=requestAnimationFrame(tick);
    if(now-last<30) return;
    last=now;
    lastTime=still?9:(now-start)/1000;
    draw(stage,lastTime,still?0:now/1000,previousPath);
  }
  tick(start);
}
for(const event of ['ready','slidechanged','fragmentshown','fragmenthidden','paused','resumed','overviewshown','overviewhidden']) deck.on(event,syncGraph);
document.addEventListener('visibilitychange',syncGraph);
motion.addEventListener('change',syncGraph);
if(deck.isReady()) syncGraph();
portraitsReady.then(()=>{if(motion.matches || window!==window.top) syncGraph();});
