import { PerspectiveCamera, Vector3 } from './vendor/three/build/three.module.js';
import { createOrb } from './orb.js';
import { createAgentArt } from './agent-art.js';
import { graphPoints, graphLinks } from './network.js?v=2';
import { launchFrame } from './agent.js?v=3';

const slide=document.querySelector('.journey');
const canvas=slide.querySelector('canvas');
const {ctx,glow,orb}=createOrb(canvas);
const {shell,spark,connect}=createAgentArt(ctx,glow);
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const cue=slide.querySelector('.journey-cue');
const answer=slide.querySelector('.journey-answer');
const [keyFact,locationFact]=slide.querySelectorAll('.fact');
const notes=[...slide.querySelectorAll('.source-note')];
const flying=document.createElement('div');
flying.className='flying-clue';
flying.setAttribute('aria-hidden','true');
slide.append(flying);

const gold='#ffd280', blue='#7fdbff', violet='#d5b1ff', mint='#91ffda';
const clamp=x=>Math.max(0,Math.min(1,x));
const ease=x=>clamp(x)**2*(3-2*clamp(x));
const mix=(a,b,p)=>a+(b-a)*p;
const tau=2*Math.PI;
const width=910, height=550;
const camera=new PerspectiveCamera(46,width/height,5,3000);
// Preserve the slide's coordinates while drawing into any letterbox space too.
let padX=0, padY=0;
let captionScale=1, captionWidth=width;
function fitBackground(){
  captionScale=parseFloat(getComputedStyle(canvas.parentElement).getPropertyValue("--caption-scale")) || 1;
  captionWidth=canvas.parentElement===slide ? width : 1280;
  const viewport=deck.getRevealElement();
  const scale=deck.getScale();
  padX=Math.max(0,Math.ceil((viewport.clientWidth/scale-1280)/2));
  padY=Math.max(0,Math.ceil((viewport.clientHeight/scale-720)/2));
  const w=1280+2*padX, h=720+2*padY;
  const ratio=Math.min(devicePixelRatio,1.5,4096/Math.max(w,h));
  canvas.width=Math.ceil(w*ratio);
  canvas.height=Math.ceil(h*ratio);
  Object.assign(canvas.style,{left:-padX+'px',top:-padY+'px',width:w+'px',height:h+'px'});
  ctx.setTransform(ratio,0,0,ratio,padX*ratio,padY*ratio);
}

function shadeGraph(ending=false){
  ctx.save();
  ctx.globalCompositeOperation='destination-out';
  const vertical=ctx.createLinearGradient(0,0,0,720);
  const stops=ending
    ? [[0,1],[.14,.95],[.3,0],[.51,0],[.68,.92],[1,1]]
    : [[0,.88],[.1,.9],[.24,0],[.75,0],[.91,.9],[1,.86]];
  for(const [y,alpha] of stops) {
    vertical.addColorStop(y,`rgba(0,0,0,${alpha})`);
  }
  const side=ctx.createLinearGradient(795,0,964,0);
  side.addColorStop(0,'transparent');
  side.addColorStop(1,'rgba(0,0,0,.91)');
  for(const mask of ending ? [vertical] : [vertical,side]){
    ctx.fillStyle=mask;
    ctx.fillRect(-padX,-padY,1280+2*padX,720+2*padY);
  }
  ctx.restore();
}
const points=graphPoints.map(({x,y,z})=>new Vector3(x,y,z));
const projected=points.map(()=>({}));
const origin=new Vector3();
const focus=new Vector3(), offset=new Vector3(), tmp=new Vector3();
// A link always reads from the preceding node to this one, including in the recap.
const route=[
  {id:8, name:'חדר האוצר', color:gold},
  {id:3, name:'מפתח הירח', color:blue, link:'נפתח בעזרת'},
  {id:2, name:'יומן שומרת האוצר', color:gold, link:'מוזכר בתוך'},
  {id:7, name:'הדף האחרון', color:violet, link:'כולל את'}
];
const choices=[
  route[1],
  {id:13, name:'דרקון מוזהב', link:'מעוטר בדמות'},
  {id:16, name:'שומר', link:'מוגן בידי'}
];
const prompts=[
  'איפה כדאי להתחיל לחפש?',
  'איזה פרט בכרטיס של חדר האוצר יעזור לנו?',
  'באיזה קשר נבחר?',
  'מי תיעדה את מחבוא המפתח, ובאיזה מסמך?',
  'אפשר כבר לענות, או שכדאי לבדוק גם את העדכון?',
  'מה השתנה ומה נשאר אותו דבר?',
  ''
];
const recapX=[805,595,345,100];
const rest=[
  [origin,850,.04,375],
  [points[route[0].id],365,-.54,260],
  [points[route[0].id],525,-.63,350],
  [points[route[1].id],350,-.21,260],
  [points[route[2].id],345,.62,260],
  [points[route[3].id],350,-.35,260],
  [new Vector3(70,0,0),825,.18,342]
];

function project(position,out={}) {
  tmp.copy(position).applyMatrix4(camera.matrixWorldInverse);
  out.depth=-tmp.z;
  tmp.applyMatrix4(camera.projectionMatrix);
  out.x=(tmp.x+1)*width/2;
  out.y=(1-tmp.y)*height/2+83;
  return out;
}
function aim(stage,t,time) {
  const [start,d0,a0,h0]=rest[Math.max(0,stage-1)];
  const [end,d1,a1,h1]=rest[stage];
  const crossing=stage>=3 && stage<=5;
  const p=stage===0 ? 1 : ease((t-.25)/(crossing?3.1:stage===2?1.4:2.45));
  focus.lerpVectors(start,end,p);
  const angle=mix(a0,a1,p)+Math.sin(p*Math.PI)*.52+.095*Math.sin(time*.35);
  const distance=mix(d0,d1,p)+(crossing?105:0)*Math.sin(p*Math.PI);
  offset.set(Math.sin(angle),.12*Math.sin(time*.26)+.18*Math.sin(p*Math.PI),Math.cos(angle));
  camera.position.copy(focus).addScaledVector(offset.normalize(),distance);
  camera.lookAt(focus);
  camera.updateMatrixWorld();
  camera.setViewOffset(width,height,0,358-mix(h0,h1,p),width,height);
  points.forEach((v,i)=>project(v,projected[i]));
  frameNodes(stage,p);
  return p;
}

// Reserve space for both ends of each link as the 3D camera turns. Move the
// projected hubs themselves so the surrounding network stays connected.
function frameNodes(stage,p) {
  if(stage<2) return;
  const pan=ease((p-.38)/.62);
  const step=stage===2 ? 0 : stage===6 ? 3 : stage-3+pan;
  const y=stage===2 ? mix(260,350,p) : stage===3 ? mix(350,260,p) : 260;
  const recap=stage===6 ? p : 0;
  route.forEach(({id},i)=>{
    const point=projected[id];
    const x=455+(step-i)*340;
    const weight=stage===2 ? p : 1;
    point.x=mix(point.x,mix(x,recapX[i],recap),weight);
    point.y=mix(point.y,mix(y,350,recap),weight);
  });
  if(stage<=3) {
    const weight=stage===2 ? p : 1-ease(p);
    choices.slice(1).forEach(({id},i)=>{
      const point=projected[id];
      point.x=mix(point.x,775,weight);
      point.y=mix(point.y,i===0?205:495,weight);
    });
  }
}

function stroke(a,b,color,alpha,size=1) {
  ctx.globalAlpha=clamp(alpha);
  ctx.strokeStyle=color;
  ctx.lineWidth=size;
  ctx.beginPath();
  ctx.moveTo(a.x,a.y);
  ctx.lineTo(b.x,b.y);
  ctx.stroke();
}
function dot(p,r,color,alpha) {
  ctx.globalAlpha=clamp(alpha);
  ctx.fillStyle=color;
  ctx.beginPath();
  ctx.arc(p.x,p.y,r,0,tau);
  ctx.fill();
}
function field(detail,launch,p,isolated=-1) {
  ctx.save();
  ctx.globalCompositeOperation='lighter';
  if(launch && p<1) projected.forEach((point,i)=>{
    const start=launch.points[i];
    point.x=mix(start.x,point.x,p);
    point.y=mix(start.y,point.y,p);
  });
  for(const [a,b] of graphLinks) {
    if(a===isolated || b===isolated) continue;
    const u=projected[a],v=projected[b];
    if(Math.min(u.depth,v.depth)<85) continue;
    stroke(u,v,graphPoints[a].color,(a<18 ? .48 : .22)*(1-detail*.56),a<18?1.6:1);
  }
  projected.forEach((p,i)=>{
    if(p.depth<80 || i===isolated) return;
    const {color,radius}=graphPoints[i];
    let size=Math.min(12,radius*650/p.depth);
    if(launch && p<1) size=mix(launch.points[i].r,size,p);
    const alpha=clamp(830/p.depth)*(1-detail*.44)*ease((p.depth-80)/190);
    glow(p.x,p.y,size*4,color,alpha*.38);
    dot(p,size,color,alpha);
    if(i<18) dot(p,size*.55,'white',alpha);
  });
  ctx.restore();
}
function write(value,x,y,size,color) {
  ctx.font=`650 ${size}px Heebo, Arial,sans-serif`;
  ctx.textAlign='center';
  ctx.textBaseline='middle';
  ctx.direction='rtl';
  ctx.fillStyle=color;
  ctx.fillText(value,x,y);
}
function caption(value,x,y,color,font,alpha=1) {
  font *= captionScale;
  ctx.save();
  ctx.globalAlpha=clamp(alpha);
  ctx.font=`650 ${font}px Heebo, Arial,sans-serif`;
  const w=ctx.measureText(value).width+28;
  x=Math.max(w/2+12,Math.min(captionWidth-w/2-12,x));
  ctx.fillStyle='#06131bf5';
  ctx.beginPath();
  ctx.roundRect(x-w/2,y-23,w,46,12);
  ctx.fill();
  write(value,x,y,font,color);
  ctx.restore();
}
function beacon(p,time) {
  glow(p.x,p.y,53,gold,.85);
  dot(p,10,'#fff5c5',1);
  ctx.beginPath();
  ctx.arc(p.x,p.y,20+Math.sin(time*3)*3,0,tau);
  ctx.lineWidth=2;
  ctx.strokeStyle=gold;
  ctx.stroke();
  spark(p.x+22*Math.cos(time*3),p.y+22*Math.sin(time*3),4,1);
}
function nodeLabel(node,alpha=1,below=false) {
  const point=projected[node.id];
  dot(point,15,'#06131b',.85*alpha);
  dot(point,10,gold,alpha);
  caption(node.name,point.x,point.y+(below?49:-49),gold,26,alpha);
}

function edge(from,to,progress,alpha=1) {
  const a=projected[from.id], b=projected[to.id];
  const angle=Math.atan2(b.y-a.y,b.x-a.x);
  const length=Math.hypot(b.x-a.x,b.y-a.y);
  const dx=Math.cos(angle), dy=Math.sin(angle);
  const along=d=>({x:a.x+d*dx,y:a.y+d*dy});
  // Quiet the background immediately behind the arrow so unrelated stars
  // cannot be mistaken for another stop on this path.
  ctx.save();
  ctx.lineCap='round';
  stroke(a,b,'#06131b',.88*alpha,24);
  ctx.restore();
  const tip=along(length-33);
  stroke(a,tip,mint,.85*alpha,2.5);
  const travelled=length*progress;
  if(progress>0) stroke(a,along(Math.min(length-33,travelled)),gold,alpha,3.5);
  const base=along(length-46);
  for(const sign of [-1,1]) {
    stroke(tip,{x:base.x+sign*dy*6,y:base.y-sign*dx*6},progress===1?gold:mint,alpha,3);
  }
  // The light has no node ring or label. Only the line owns the relationship.
  if(progress>0 && progress<1) {
    for(let j=0;j<32;j++) {
      const v=along(Math.max(0,travelled-j*2));
      spark(v.x,v.y,j===0?5:2.5,(1-j/32)**2);
    }
  }
  const mid=along(length/2);
  if(Math.abs(dy)>.1) {
    mid.x-=32;
    mid.y+=Math.sign(dy)*61;
  } else mid.y+=34;
  caption(to.link,mid.x,mid.y,mint,23,alpha);
}

function trace(stage,t,time,p) {
  if(!stage) return;
  const room=route[0];
  if(stage===1) {
    const point=projected[room.id];
    if(p>.9) nodeLabel(room,ease((p-.9)*10));
    beacon(point,time);
    return;
  }
  if(stage===2) {
    const alpha=ease((p-.83)/.17);
    if(alpha) choices.forEach((target,i)=>{
      edge(room,target,0,alpha);
      nodeLabel(target,alpha,i===2);
    });
    nodeLabel(room);
    beacon(projected[room.id],time);
    return;
  }
  if(stage===6) {
    // Reveal the earlier stops as the camera pulls back.
    route.forEach((node,i)=>{
      const alpha=ease((875-projected[node.id].x)/70);
      if(!alpha) return;
      if(i<route.length-1) edge(node,route[i+1],1,alpha);
      nodeLabel(node,alpha);
    });
    return;
  }
  const index=stage-2;
  const from=route[index-1], to=route[index];
  if(index>1) {
    const prior=route[index-2];
    const alpha=1-ease(p/.36);
    if(alpha) {
      edge(prior,from,1,alpha);
      nodeLabel(prior,alpha);
    }
  }
  edge(from,to,p);
  if(stage===4 && t>6) {
    const page=route[3], point=projected[page.id];
    const alpha=ease((t-6)/.5);
    edge(to,page,0,alpha);
    glow(point.x,point.y,40+8*Math.sin(time*4),violet,.65*alpha);
    nodeLabel(page,alpha);
  }
  nodeLabel(from);
  nodeLabel(to);
  if(p===0 || p===1) beacon(projected[p===0?from.id:to.id],time);
}
function context(stage,t,time,launch,p) {
  const arrival=stage===6 ? Math.exp(-5*(t-2.7)**2) : 0;
  ctx.save();
  if(launch && p<1){
    ctx.translate(mix(launch.x,1085,p)+27*Math.sin(Math.PI*p),mix(launch.y,232,p));
    const scale=mix(launch.r/94,.52,p);
    ctx.scale(scale,scale);
  } else {
    ctx.translate(1085,232);
    ctx.scale(.52,.52);
  }
  orb(0,0,94,time,arrival);
  shell(4,8,time);
  ctx.globalAlpha=1;
  write('LLM',0,0,mix(33,45,p),'#e3fff5');
  ctx.restore();
  if(stage===6 && t<3.1) {
    for(const [y,delay,color] of [[450,1.15,blue],[560,1.6,violet]]) {
      const f=ease((t-delay)/1.32);
      if(f===0 || f===1) continue;
      const x=1085-148*Math.sin(f*Math.PI);
      glow(x,mix(y,232,f),28,color,1);
      dot({x,y:mix(y,232,f)},5,color,1);
    }
  }
}

const noteAt=[-1,0,-1,1,2,3,-1];
function reveal(stage,t,previous) {
  const index=noteAt[stage];
  const open=ease((t-(stage===1?2.65:3.35))/.62);
  const flight=ease((t-4.95)/1.18);
  notes.forEach((note,i)=>{
    if(i===previous && t<.25){
      const close=1-ease(t/.25);
      note.style.transform=`translate(455px,327px) translateX(-50%) scale(${close})`;
      note.style.opacity=close;
      return;
    }
    note.hidden=i!==index || !open;
    if(note.hidden) return;
    const node=projected[route[i].id];
    note.style.setProperty('--ink',route[i].color);
    note.style.transform=`translate(${node.x}px,${node.y+67}px) translateX(-50%) scale(${open})`;
    note.style.opacity=open;
    note.classList.toggle('selected',t>(stage===1?3.5:4.35));
  });
  keyFact.classList.toggle('filled',stage>3 || stage===3 && flight===1);
  locationFact.classList.toggle('filled',stage>4 || stage===4 && flight===1);
  locationFact.classList.toggle('receiving',stage===5 && flight>0 && flight<1);
  locationFact.classList.toggle('revised',stage>5 || stage===5 && flight===1);
  flying.hidden=!(index>0 && flight>0 && flight<1);
  if(!flying.hidden) {
    const mark=notes[index].querySelector('mark');
    const a=mark.getBoundingClientRect(), b=slide.getBoundingClientRect();
    const x=(a.left+a.width/2-b.left)*1280/b.width;
    const y=(a.top+a.height/2-b.top)*720/b.height;
    flying.textContent=mark.textContent;
    flying.style.color=route[index].color;
    // Approach the correction from below so it clears the previous location.
    const u=index===3 ? Math.min(1,flight*1.19) : flight;
    const arc=index===1 ? -8 : index===3 ? 164 : 111;
    flying.style.transform=`translate(${mix(x,index===3?1134:1085,u)}px,${mix(y,index===1?452:562,flight)+arc*Math.sin(flight*Math.PI)}px) translate(-50%,-50%)`;
  }
  cue.style.opacity=ease((t-[0,3.6,1.45,6,6,6,0][stage])/.45);
  answer.hidden=stage!==6 || t<3;
}

let frame;
const entrance=[];
const closingX=[1100,805,465,155];
function drawClosingGraph(broken,revealed,t,time) {
  const snap=broken ? ease((t-.45)/.8) : 0;
  const drift=broken ? ease((t-.85)/1.25) : 0;
  const last=route.at(-1);
  const page=projected[last.id], journal=projected[route[2].id];
  // Reuse the journey's graph and the very same node and edge renderers.
  aim(6,9,time);
  for(const point of projected) point.x+=185;
  route.forEach(({id},i)=>{
    projected[id].x=closingX[i];
    projected[id].y=321;
  });
  page.y-=drift*(98+6*Math.sin(time*1.5));
  // This page has exactly one visible way in. No background links survive the cut.
  field(1,null,1,last.id);
  shadeGraph(true);
  if(drift) {
    ctx.save();
    ctx.globalCompositeOperation='destination-out';
    glow(page.x,page.y,250,'#000',drift);
    ctx.restore();
  }
  for(let i=1;i<route.length-1;i++) edge(route[i-1],route[i],1);
  if(snap<1) {
    if(!snap) edge(route[2],last,1);
    else {
      // The two halves recoil from the middle while the label fades.
      const mid=(page.x+journal.x)/2;
      const gap=(journal.x-page.x)*snap/2;
      const ink='#ffae78';
      stroke(journal,{x:mid+gap,y:journal.y},ink,1-snap,3);
      stroke(page,{x:mid-gap,y:page.y},ink,1-snap,3);
      caption(last.link,mid,journal.y+34,mint,23,1-snap);
      glow(mid,journal.y,42,ink,Math.sin(Math.PI*snap));
    }
  }
  for(const node of route) nodeLabel(node);
  if(broken) {
    if(revealed) beacon(journal,time);
    else if(drift) glow(page.x,page.y,45,violet,drift*.5);
  } else {
    const u=clamp((t-.15)/2.3)*3;
    const i=Math.min(2,Math.floor(u));
    const x=mix(closingX[i],closingX[i+1],u-i);
    if(u<3) spark(x,321,7,1);
    else beacon(page,time);
  }
}

let closingStart;
function showClosing(current) {
  const revealed=!!current.querySelector('.fragment.visible');
  const personal=current.id==='your-problem';
  const still=reduced.matches || window!==window.top || deck.isOverview();
  const now=performance.now();
  if(canvas.parentElement!==current) {
    current.prepend(canvas);
    closingStart=now;
  }
  if(revealed || still) closingStart=now-9000;
  if(deck.isPaused() || document.hidden) return;
  fitBackground();
  let last=-Infinity;
  function tick(now) {
    if(!still) frame=requestAnimationFrame(tick);
    if(now-last<30) return;
    last=now;
    const t=(now-closingStart)/1000, time=still?0:now/1000;
    ctx.clearRect(-padX,-padY,1280+2*padX,720+2*padY);
    ctx.save();
    if(personal) {
      const fade=ease(t/1.1), pan=ease((t-.9)/1.25);
      const x=mix(640,307,pan);
      glow(x,360,355,mint,.11*fade);
      if(fade) orb(x,360,fade*182,time,.25);
    } else drawClosingGraph(current.id==='missing-link',revealed,t,time);
    ctx.restore();
  }
  tick(now);
}
function syncJourney(event) {
  cancelAnimationFrame(frame);
  for(const animation of entrance.splice(0)) animation.cancel();
  const current=deck.getCurrentSlide();
  if(current?.matches('.graph-ending,#your-problem')) { showClosing(current); return; }
  if(canvas.parentElement!==slide) slide.prepend(canvas);
  if(deck.getCurrentSlide()!==slide || deck.isPaused() || document.hidden) return;
  fitBackground();
  const stage=slide.querySelectorAll('.fragment.visible').length;
  const prior=noteAt[stage-1];
  const previous=Number(slide.dataset.stage)===stage-1 && prior>=0 && !notes[prior].hidden ? prior : -1;
  slide.dataset.stage=stage;
  cue.textContent=prompts[stage];
  const still=reduced.matches || window!==window.top || deck.isOverview();
  const launch=!still && stage===0 && event?.previousSlide?.id==='agent' && launchFrame();
  if(launch) {
    const heading=slide.querySelector('#journey-question');
    const panel=slide.querySelector('.journey-context');
    const outgoing=heading.cloneNode(false);
    outgoing.removeAttribute('id');
    outgoing.className='launch-echo';
    outgoing.setAttribute('aria-hidden','true');
    outgoing.innerHTML=event.previousSlide.querySelector('.launch').innerHTML;
    slide.append(outgoing);
    const fade=outgoing.animate([{opacity:1},{opacity:0,transform:'translateY(-28px)'}],
      {duration:450,fill:'forwards'});
    fade.onfinish=fade.oncancel=()=>outgoing.remove();
    entrance.push(fade,
      heading.animate([{opacity:0,transform:'translateY(20px)'},{opacity:1,transform:'none'}],
        {delay:450,duration:650,fill:'backwards',easing:'ease-out'}),
      panel.animate([{opacity:0,clipPath:'inset(0 35% 80% round 36px)'},{opacity:1,clipPath:'inset(0 0 0 round 36px)'}],
        {delay:850,duration:850,fill:'backwards',easing:'ease-in-out'}));
  }
  const start=performance.now();
  let last=-Infinity;
  function tick(now){
    if(!still) frame=requestAnimationFrame(tick);
    if(now-last<30) return;
    last=now;
    const t=still?9:(now-start)/1000;
    const time=still?0:now/1000;
    const progress=aim(stage,t,time);
    ctx.clearRect(-padX,-padY,1280+2*padX,720+2*padY);
    ctx.globalAlpha=1;
    const p=launch ? ease((t-.12)/1.42) : 1;
    field(stage===0 ? 0 : stage===6 ? .35 : 1,launch,p);
    shadeGraph();
    ctx.save();
    trace(stage,t,time,progress);
    ctx.restore();
    if(launch && t<.62) connect(Math.min(launch.launchTime,2.4-t*2.4));
    context(stage,t,time,launch,p);
    reveal(stage,launch?t-1.35:t,previous);
  }
  tick(start);
}
for(const event of ['ready','slidechanged','fragmentshown','fragmenthidden','paused','resumed','overviewshown','overviewhidden']) deck.on(event,syncJourney);
reduced.addEventListener('change',syncJourney);
deck.on('resize',()=>{
  if(deck.getCurrentSlide()?.matches('.graph-ending,#your-problem')) { syncJourney(); return; }
  if(deck.getCurrentSlide()!==slide) return;
  if(reduced.matches || window!==window.top || deck.isOverview()) syncJourney();
  else fitBackground();
});
document.addEventListener('visibilitychange',syncJourney);
if(deck.isReady()) syncJourney();
