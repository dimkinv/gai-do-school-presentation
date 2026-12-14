const slide=document.querySelector('#about');
const title=slide.querySelector('h2');
const canvas=slide.querySelector('canvas');

const atlas=new Image();
atlas.src='assets/family.png';
const daughter=new Image();
daughter.src='assets/daughter.png';
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const headings=[
  title.innerHTML,'<span>המשפחה</span> שלי','ויש לנו גם… <span>חתולים!</span>',
  'מה אני עושה <span>בזמן הפנוי?</span>','אני עובד ב־<span dir="ltr">AT&amp;T</span>',
  'למה הצגתי את עצמי <span>דווקא ככה?</span>'
];
const mint='#8cf5d3',gold='#ffd185',blue='#55bfff',purple='#c4a2ff';
const colors=[mint,gold,gold,gold,gold,gold,gold,gold,mint,purple,blue];
const names=['דני','נטליה','כפיר','ליטל','','','','','אופני הרים','משחקי מחשב','AT&T'];
// Each stop frames a different branch. Coordinates are center x, center y and radius.
const layouts=[
  [[640,300,185]],
  [[320,354,151],[675,294,124],[1015,290,112],[865,530,91]],
  [[390,365,120],[169,192,63],[150,395,57],[213,568,52],
    [680,258,101],[1005,245,100],[741,527,106],[1073,517,112]],
  [[882,361,99],[1109,198,53],[1150,370,51],[1100,540,48],
    [694,177,42],[817,165,42],[740,590,42],[872,600,42],
    [257,323,154],[545,455,136]],
  [[880,362,90],[1109,198,53],[1150,370,51],[1100,540,48],
    [711,183,41],[832,166,41],[749,584,41],[875,598,41],
    [571,215,72],[581,527,70],[280,354,150]],
  [[640,330,115],[950,207,79],[1100,394,70],[966,550,63],
    [456,554,52],[584,600,52],[716,600,52],[838,537,52],
    [165,334,88],[294,551,76],[340,192,73]]
];
const clamp=x=>Math.min(1,Math.max(0,x));
const ease=x=>clamp(x)**2*(3-2*clamp(x));
const tau=Math.PI*2;
export const portraitsReady=Promise.all([atlas.decode(),daughter.decode()]);
export function personalPosition(id,time) {
  const [x,y,r]=layouts[5][id];
  return [x,y+Math.sin(time+id)*4,r];
}
export function pathPosition(point,index,focus) {
  const target=[1060-420*index,345,107];
  return point.map((v,k)=>v+(target[k]-v)*focus);
}
export function personalGraph(c) {
  function disc(x,y,r,color) {
    c.fillStyle=color;
    c.beginPath(); c.arc(x,y,r,0,tau); c.fill();
  }
  function stroke(path,color,w) {
    c.strokeStyle=color; c.lineWidth=w; c.stroke(path);
  }
  function controller(time) {
    c.save();
    c.rotate(-.14);
    const body=new Path2D('M-73 27 Q-66 -56 -32 -44 Q0 -36 32 -44 Q66 -56 73 27 Q74 64 51 47 L29 23 H-29 L-51 47 Q-74 64 -73 27Z');
    c.fillStyle='#e7ddff'; c.fill(body); stroke(body,purple,3);
    c.lineCap='round';
    stroke(new Path2D('M-52 -9H-24 M-38 -23V5'),'#271c46',9);
    for(let i=0;i<4;i++){
      c.shadowColor=[mint,gold,'#ff649a',blue][i];
      c.shadowBlur=14*Math.max(0,Math.sin(time*5+i));
      disc(39+14*Math.cos(i*tau/4),-10+14*Math.sin(i*tau/4),6,c.shadowColor);
    }
    c.shadowBlur=0;
    for(const x of [-14,14]) disc(x,8,8,'#433361');
    c.restore();
    const y=-55-14*Math.abs(Math.sin(time*3));
    for(const [i,row] of ['0110110','1111111','1111111','0111110','0011100','0001000'].entries())
      for(let j=0;j<7;j++) if(row[j]==='1') c.fillRect((j-3.5)*4,y+i*4-16,4,4);
  }
  // Project blue latitude bands onto a turning sphere. The varying band width
  // creates the asymmetric white gaps of the AT&T globe as it turns face on.
  function globe(age,time) {
    const turn=4.3*(1-ease((age-.55)/2.1));
    const form=ease((age-.55)/1.6);
    c.globalAlpha=form;
    disc(0,0,99,'#ffffff');
    c.save();
    c.clip();
    for(let i=0;i<10;i++) {
      const path=new Path2D();
      for(let side=0;side<2;side++) for(let k=0;k<=120;k++){
        const lon=((side?120-k:k)/120-.5)*Math.PI;
        const lat=(i-4.5)*.31;
        const a=lon+turn;
        const gap=.035+.064*(1-Math.sin(a));
        const phi=lat+(side?1:-1)*(.31-gap)/2 +.12*Math.cos(a-.65)*Math.cos(lat);
        const x=102*Math.cos(phi)*Math.sin(lon), y=102*Math.sin(phi);
        path.lineTo(x,y);
      }
      path.closePath();
      c.fillStyle='#009fdb'; c.fill(path);
    }
    c.restore();
    c.globalAlpha=1;
    if(age<2.5) for(let i=0;i<380;i++){
      const f=ease((age-i%19*.035)/1.65);
      const a=i*2.4+time*(1-f)*2, r=100+(1-f)*120;
      c.globalAlpha=(1-f)*.95;
      disc(Math.sin(a)*r,Math.cos(a)*r*Math.cos(i*.21),1+i%3,blue);
    }
    c.globalAlpha=1;
  }
  function illustration(id,age,time) {
    if(id===10) return globe(age,time);
    if(id===9) {c.fillStyle='#ff719d';return controller(time);}
    if(id===3) {
      if(daughter.naturalWidth) c.drawImage(daughter,-92.5,-77,185,185);
      return;
    }
    if(!atlas.naturalWidth) return;
    const w=atlas.naturalWidth/3,h=atlas.naturalHeight/3;
    const bike=id===8;
    let size=bike?142:185;
    if(bike){
      c.fillStyle='#18514e';
      const trail=new Path2D('M-110 68L-51 21L-28 39L28 -24L105 55V110H-110Z');
      c.fill(trail);
      stroke(new Path2D('M-110 78L110 30'),mint,3);
      c.translate(-160*(1-ease(age/1.4)), -9+2*Math.sin(time*6));
      c.rotate(-.21);
    }
    c.drawImage(atlas,id%3*w,Math.floor(id/3)*h,w,h,-size/2,bike?-size/2:-77,size,size);
  }
  function node(id,[x,y,r],age,time,step) {
    if(r<1) return;
    c.save();
    c.translate(x,y);
    const color=colors[id];
    c.shadowBlur=22; c.shadowColor=color+'55';
    disc(0,0,r,'#091820');
    c.shadowBlur=0;
    const fill=c.createRadialGradient(0,r*.55,0,0,0,r);
    fill.addColorStop(0,color+'77'); fill.addColorStop(1,color+'0c');
    disc(0,0,r,fill);
    c.save();
    if(id!==10) c.clip();
    c.scale(r/100,r/100);
    illustration(id,age,time);
    c.restore();
    const ring=new Path2D();
    ring.arc(0,0,r,0,tau);
    stroke(ring,color,2);
    const a=time*.7+id;
    disc(Math.cos(a)*r,Math.sin(a)*r,3.6,'#fff');
    if(names[id] && step && (step===5 || id===0 || id>=layouts[step-1].length)){
      c.font='700 '+(r>120?44:r>85?34:26)+'px Heebo';
      c.textAlign='center';c.textBaseline='middle';
      c.shadowBlur=8;c.shadowColor='#050c10';
      c.fillStyle=id===10?'white':color;
      c.fillText(names[id],0,r+(r>120?44:30));
    }
    c.restore();
  }
  const delays=[0,.12,.36,.6,.12,.55,.98,2.15,.1,.56,.05];
  function draw(step,from,t,time,path=[],focus=0,backgroundOnly=false) {
  
    const old=layouts[from]||[];
    const ages=[];
    const points=layouts[step].map(([x,y,r],i)=>{
      const prior=old[i];
      const age=prior ? 10 : t-delays[i];
      ages.push(age);
      if(step===5 && from===5) {
        const point=personalPosition(i,time);
        const index=path.indexOf(i);
        return index<0 ? point : pathPosition(point,index,focus);
      }
      const [ox,oy]=prior||old[0]||[640,165];
      const or=prior?.[2]||0;
      const u=ease(prior?t/1.12:age/.85);
      const arc=Math.sin(u*Math.PI);
      return [ox+(x-ox)*u+arc*(i%2?46:-46),oy+(y-oy)*u+Math.sin(time+i)*4-arc*53,
        or+(r-or)*u+(prior?0:12*Math.sin(Math.PI*clamp((age-.6)/.5)))];
    });
    const alpha=c.globalAlpha;
    const opacity=i=>path.includes(i) ? (backgroundOnly ? 0 : alpha) : alpha*(1-focus);
    const [cx,cy]=points[0];
    points.forEach(([x,y],i)=>{
      if(!i||ages[i]<0) return;
      c.globalAlpha=opacity(i);
      const color=colors[i];
      const line=new Path2D();line.moveTo(cx,cy);line.lineTo(x,y);
      stroke(line,color+'22',8);stroke(line,color+'96',1.8);
      const p=(time*.32+i*.32)%1;
      disc(cx+(x-cx)*p,cy+(y-cy)*p,3,color);
    });
    for(let i=points.length-1;i>=0;i--) {
      c.globalAlpha=opacity(i);
      if(ages[i]>=0 && c.globalAlpha) node(i,points[i],ages[i],time,step);
    }
    c.globalAlpha=alpha;
    if(!step && t<.8) {
      c.save();
      c.translate(640,165+135*ease(t/.85));
      c.scale(1-ease(t/.8),1-ease(t/.8));
      c.shadowColor=gold;c.shadowBlur=15;
      stroke(new Path2D('M-50 -75H20L50 -45V75H-50Z M20 -75V-45H50 M-32 -28H32 M-32 -9H32 M-32 10H32 M-32 29H32'),gold,4);
      c.restore();
    }
  }
  return {draw,node};
}
const c=canvas.getContext('2d');
const {draw}=personalGraph(c);
let frame,previous=-1;
function sync() {
  cancelAnimationFrame(frame);
  if(deck.getCurrentSlide()!==slide){previous=-1;return;}
  if(document.hidden||deck.isPaused()) return;
  const fragment=slide.querySelectorAll('.fragment.visible').length;
  // The school note holds the AT&T layout for one extra click.
  const step=fragment>=5 ? fragment-1 : fragment;
  const from=previous;
  previous=step;
  const still=reduced.matches||deck.isOverview()||window!==window.top;
  slide.dataset.step=step;
  title.innerHTML=headings[step];
  title.getAnimations().forEach(a=>a.cancel());
  if(!still && step!==from) title.animate([{opacity:0},{opacity:1}],{duration:500,delay:step?180:750,fill:'backwards'});
  const start=performance.now();
  let last=-Infinity;
  function tick(now) {
    if(!still) frame=requestAnimationFrame(tick);
    if(now-last<30) return;
    last=now;
    c.clearRect(0,0,1280,720);
    draw(step,from,still?12:(now-start)/1000,still?0:now/1000);
  }
  tick(start);
}
for(const event of ['ready','slidechanged','fragmentshown','fragmenthidden','paused','resumed','overviewshown','overviewhidden']) deck.on(event,sync);
document.addEventListener('visibilitychange',sync);
reduced.addEventListener('change',sync);
atlas.onload=daughter.onload=()=>{if(reduced.matches||window!==window.top) sync();};
if(deck.isReady()) sync();
