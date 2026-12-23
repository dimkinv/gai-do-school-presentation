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
const [place,meeting]=slide.querySelectorAll('.fact');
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
let captionScale=1;
function fitBackground(){
  captionScale=parseFloat(getComputedStyle(slide).getPropertyValue("--caption-scale")) || 1;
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

function shadeGraph(){
  ctx.save();
  ctx.globalCompositeOperation='destination-out';
  const vertical=ctx.createLinearGradient(0,0,0,720);
  for(const [y,alpha] of [[0,.88],[.1,.9],[.24,0],[.75,0],[.91,.9],[1,.86]]) {
    vertical.addColorStop(y,`rgba(0,0,0,${alpha})`);
  }
  const side=ctx.createLinearGradient(795,0,964,0);
  side.addColorStop(0,'transparent');
  side.addColorStop(1,'rgba(0,0,0,.91)');
  for(const mask of [vertical,side]){
    ctx.fillStyle=mask;
    ctx.fillRect(-padX,-padY,1280+2*padX,720+2*padY);
  }
  ctx.restore();
}
const points=graphPoints.map(({x,y,z})=>new Vector3(x,y,z));
const projected=points.map(()=>({}));
const origin=new Vector3();
const focus=new Vector3(), offset=new Vector3(), tmp=new Vector3();
// The camera and the visitor follow the same world-space segments.
// An extra stop at Dana lets the class decide before the first traversal.
const route=[
  {id:8, name:'חדר האוצר', color:gold},
  {id:3, name:'מפתח הירח', color:blue, link:'נפתח בעזרת'},
  {id:2, name:'יומן שומרת האוצר', color:gold, link:'המחבוא מתועד ביומן'},
  {id:7, name:'העדכון', color:violet, link:'מחבוא חדש בדף האחרון'}
];
const prompts=[
  'איפה כדאי להתחיל לחפש?',
  'איזה פרט בכרטיס של חדר האוצר יעזור לנו?',
  'באיזה קשר נבחר?',
  'מצאנו את המפתח הדרוש. מי תיעדה את המחבוא?',
  'אפשר כבר לענות, או שכדאי לבדוק גם את העדכון?',
  'מה השתנה ומה נשאר אותו דבר?',
  ''
];
const choices=[[3,'נפתח בעזרת'],[13,'מעוטר בדרקון'],[16,'מוגן בידי שומר']];
const rest=[
  [origin,850,.04,375],
  [points[8],365,-.54,278],
  [points[8],525,-.63,366],
  [points[3],350,-.21,278],
  [points[2],345,.62,278],
  [points[7],350,-.35,278],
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
  return p;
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
function field(detail,launch,p) {
  ctx.save();
  ctx.globalCompositeOperation='lighter';
  if(launch && p<1) projected.forEach((point,i)=>{
    const start=launch.points[i];
    point.x=mix(start.x,point.x,p);
    point.y=mix(start.y,point.y,p);
  });
  for(const [a,b] of graphLinks) {
    const u=projected[a],v=projected[b];
    if(Math.min(u.depth,v.depth)<85) continue;
    stroke(u,v,graphPoints[a].color,(a<18 ? .48 : .22)*(1-detail*.56),a<18?1.6:1);
  }
  projected.forEach((p,i)=>{
    if(p.depth<80) return;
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
function caption(value,x,y,color=gold,font=26) {
  font *= captionScale;
  ctx.save();
  ctx.globalAlpha=1;
  ctx.font=`650 ${font}px Heebo, Arial,sans-serif`;
  const w=ctx.measureText(value).width+28;
  x=Math.max(w/2+12,Math.min(width-w/2-12,x));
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
function selection(t,time) {
  const dana=projected[8];
  for(const [id,value] of choices) {
    const end=projected[id];
    stroke(dana,end,mint,.8,2);
    const u=(time*.36)%1;
    dot({x:mix(dana.x,end.x,u),y:mix(dana.y,end.y,u)},3,mint,1);
    dot(end,9,mint,1);
    if(t>1) caption(value,end.x,end.y+(id===16?39:-39),mint,23);
  }
  if(t>1) caption('חדר האוצר',dana.x,dana.y+52);
}
function trace(stage,t,time,p) {
  const index=[-1,0,0,1,2,3,3][stage];
  const crossing=stage>=3 && stage<=5;
  for(let i=1;i<=index;i++){
    const a=projected[route[i-1].id], b=projected[route[i].id];
    if(Math.min(a.depth,b.depth)<40) continue;
    const moving=crossing && i===index;
    const head=moving?project(focus):b;
    if(moving) stroke(a,b,gold,.48,2);
    ctx.save();
    ctx.shadowColor=gold;
    ctx.shadowBlur=12;
    stroke(a,head,gold,.96,3.5);
    ctx.restore();
    dot(a,8,gold,1);
    dot(b,8,gold,1);
    if(moving && p>0 && p<1) {
      for(let j=0;j<46;j++){
        const u=Math.max(0,p-j*.006);
        const v=project(new Vector3().lerpVectors(points[route[i-1].id],points[route[i].id],u));
        spark(v.x,v.y+Math.sin(j*.53)*j*.16,j===0?6:2,(1-j/46)**2);
      }
      const above=head.y-74;
      stroke(head,{x:head.x,y:above+22},gold,.85,1.7);
      caption(route[i].link,head.x,above,gold,29);
    }
  }
  if(stage===2) selection(t,time);
  if(stage===4 && t>6) {
    const email=projected[2], update=projected[7];
    const pulse=.5+.5*Math.sin(time*4);
    stroke(email,update,violet,.55,2);
    glow(update.x,update.y,32+15*pulse,violet,.64);
    dot(update,9,violet,1);
    caption('דף חדש',update.x,Math.max(121,update.y-45),violet,22);
  }
  if(stage===6) {
    if(p===1) route.forEach(({id,name},i)=>{
      const node=projected[id];
      caption(name,node.x+(i===3?-42:0),node.y+(i===1 || i===3?43:-43),gold,22);
    });
  } else if(stage>0) {
    const head=stage<=2 ? projected[8] : project(focus);
    beacon(head,time);
  }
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
      note.style.transform=`translate(455px,320px) translateX(-50%) scale(${close})`;
      note.style.opacity=close;
      return;
    }
    note.hidden=i!==index || !open;
    if(note.hidden) return;
    const node=projected[route[i].id];
    note.style.setProperty('--ink',route[i].color);
    note.style.transform=`translate(${node.x}px,${node.y+42}px) translateX(-50%) scale(${open})`;
    note.style.opacity=open;
    note.classList.toggle('selected',t>(stage===1?3.5:4.35));
  });
  place.classList.toggle('filled',stage>3 || stage===3 && flight===1);
  meeting.classList.toggle('filled',stage>4 || stage===4 && flight===1);
  meeting.classList.toggle('receiving',stage===5 && flight>0 && flight<1);
  meeting.classList.toggle('revised',stage>5 || stage===5 && flight===1);
  flying.hidden=!(index>0 && flight>0 && flight<1);
  if(!flying.hidden) {
    const mark=notes[index].querySelector('mark');
    const a=mark.getBoundingClientRect(), b=slide.getBoundingClientRect();
    const x=(a.left+a.width/2-b.left)*1280/b.width;
    const y=(a.top+a.height/2-b.top)*720/b.height;
    flying.textContent=mark.textContent;
    flying.style.color=route[index].color;
    // Approach the correction from below so it clears the crossed-out time.
    const u=index===3 ? Math.min(1,flight*1.19) : flight;
    const arc=index===1 ? 52 : index===3 ? 164 : 111;
    flying.style.transform=`translate(${mix(x,index===3?1134:1085,u)}px,${mix(y,index===1?452:562,flight)+arc*Math.sin(flight*Math.PI)}px) translate(-50%,-50%)`;
  }
  cue.style.opacity=ease((t-[0,3.6,1.45,6,6,6,0][stage])/.45);
  answer.hidden=stage!==6 || t<3;
}

let frame;
const entrance=[];
const designSlide=document.querySelector('#human-design');
function showDesignGraph() {
  designSlide.prepend(canvas);
  fitBackground();
  aim(6,9,0);
  field(.35,null,1);
  if(designSlide.querySelector('.fragment.visible')) trace(6,9,0,1);
  shadeGraph();
}
function syncJourney(event) {
  cancelAnimationFrame(frame);
  for(const animation of entrance.splice(0)) animation.cancel();
  if(deck.getCurrentSlide()===designSlide) { showDesignGraph(); return; }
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
    ctx.save();
    trace(stage,t,time,progress);
    ctx.restore();
    shadeGraph();
    if(launch && t<.62) connect(Math.min(launch.launchTime,2.4-t*2.4));
    context(stage,t,time,launch,p);
    reveal(stage,launch?t-1.35:t,previous);
  }
  tick(start);
}
for(const event of ['ready','slidechanged','fragmentshown','fragmenthidden','paused','resumed','overviewshown','overviewhidden']) deck.on(event,syncJourney);
reduced.addEventListener('change',syncJourney);
deck.on('resize',()=>{
  if(deck.getCurrentSlide()===designSlide) { showDesignGraph(); return; }
  if(deck.getCurrentSlide()!==slide) return;
  if(reduced.matches || window!==window.top || deck.isOverview()) syncJourney();
  else fitBackground();
});
document.addEventListener('visibilitychange',syncJourney);
if(deck.isReady()) syncJourney();
