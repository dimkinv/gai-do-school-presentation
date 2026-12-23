const slide = document.querySelector('#opening');
const title = slide.querySelector('h2');
const canvas = slide.querySelector('canvas');
const ctx = canvas.getContext('2d');
const game = slide.classList.contains('challenge');
const clock = slide.querySelector('.clock');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const words = game ? [
  'באיזו כיתה מתקיים<br><strong>שיעור הפיזיקה?</strong>',
  'באיזו כיתה מתקיים <strong>שיעור הפיזיקה?</strong>',
  '<em>מי מצא את התשובה?</em>',
  'באיזו כיתה מתקיים <strong>שיעור הפיזיקה?</strong>',
  'עכשיו דמיינו שיש כאן<br><strong>מיליון מסמכים.</strong><small>והתשובה מסתתרת איפשהו ביניהם.</small>',
  'איך מוצאים <em>אותה?</em>',
  'זה בדיוק <em>האתגר שלי בעבודה.</em><small>ללמד בינה מלאכותית למצוא את התשובה הנכונה<br>בתוך כמויות עצומות של מידע.</small>'
] : [
  'כמה זמן ייקח לכם לקרוא <strong>עמוד אחד?</strong>',
  'וכמה זמן ייקח לקרוא<br><strong>מיליון עמודים?</strong>',
  'איך תמצאו תשובה אחת<br><em>בתוך חמש שניות?</em>',
  'זה מה שאני עושה<br><strong>בעבודה שלי.</strong>'
];

if (game) {
  const wall = slide.querySelector('.notices');
  const activities = ['חוג הציור','שיעור המדעים','חוג השחמט','חוג הצילום','שיעור האנגלית',
    'חוג התיאטרון','חוג התכנות','שיעור המוזיקה','חוג הקומיקס','שיעור המתמטיקה',
    'חוג הקסמים','חוג הריקוד','שיעור ההיסטוריה','חוג הכתיבה','חוג הקולנוע',
    'שיעור הערבית','חוג הפיסול','חוג האנימציה','חוג הגיטרה','חוג האלקטרוניקה'];
  for (let i=0; i<100; i++) {
    const line = document.createElement('span');
    line.textContent = activities[(i*7 + Math.floor(i/20)*3)%20] + ' בכיתה ' + (10+i*37%89);
    if (i===68) {
      line.className = 'match';
      line.textContent = 'שיעור הפיזיקה בכיתה 17';
    }
    wall.append(line);
  }
}

// Cache the folded pages so the spiral can draw thousands of them per frame.
function paper(color) {
  const page = document.createElement('canvas');
  page.width=240;
  page.height=300;
  const c=page.getContext('2d');
  c.shadowColor=color;
  c.shadowBlur=22;
  c.fillStyle='#0b252d';
  c.strokeStyle=color;
  c.lineWidth=4;
  const outline=new Path2D('M40 40 Q40 30 50 30 H151 L200 79 V260 Q200 270 190 270 H50 Q40 270 40 260 Z');
  c.fill(outline);
  c.stroke(outline);
  c.shadowBlur=0;
  c.fillStyle=color;
  c.fill(new Path2D('M151 30 V70 Q151 79 160 79 H200 Z'));
  c.fillRect(66,100,108,10);
  c.globalAlpha=.65;
  for(let i=0;i<6;i++) {
    const w=[85,108,99,61,108,72][i];
    c.fillRect(174-w,132+i*18,w,5);
  }
  return page;
}
const pages=['#8af7d7','#70cfff','#ffd182','#b6a2ff'].map(paper);
const spiral=Array.from({length:2400},(_,i)=>{
  const r=Math.sqrt(Math.random());
  return {r, angle:i%3*2*Math.PI/3 + 4*r + Math.random()*.68,
    lift:(Math.random()-.5)*.27, spin:Math.random()*1.4-.7,
    size:Math.random()**4, page:pages[i%4]};
});
let width,height;
function resize() {
  const root=deck.getRevealElement();
  width=Math.ceil(root.clientWidth/deck.getScale());
  height=Math.ceil(root.clientHeight/deck.getScale());
  Object.assign(canvas.style,{width:width+'px',height:height+'px',left:(1280-width)/2+'px',top:(720-height)/2+'px'});
  const ratio=Math.min(devicePixelRatio*deck.getScale(),2);
  canvas.width=Math.round(width*ratio);
  canvas.height=Math.round(height*ratio);
  ctx.setTransform(ratio,0,0,ratio,canvas.width/2,canvas.height/2);
}
function draw(step,t,now) {
  ctx.clearRect(-width/2,-height/2,width,height);
  if (!step) {
    ctx.save();
    ctx.translate(0,-70+8*Math.sin(now*1.4));
    ctx.rotate(-.10+.04*Math.sin(now));
    ctx.drawImage(pages[0],-144,-180,288,360);
    ctx.restore();
    return;
  }
  const expanding=game ? step===4 : step===1;
  if(game && expanding) t-=.75;
  const finale=game && step===6;
  const scale=Math.max(width/1280,height/720);
  const count=expanding ? (t<.65 ? 10 : t<1.35 ? 100 : 2400) : 2400;
  ctx.save();
  ctx.rotate(-.23);
  for(let i=0;i<count;i++) {
    const p=spiral[i];
    const age=expanding ? t-(i<10 ? 0 : i<100 ? .65 : 1.35+i/3000) : 5;
    if(age<0) continue;
    const spread=1-Math.pow(1-Math.min(1,age/1.25),3);
    const angle=p.angle+(finale ? now-t+.2*t : now)*.068+(1-spread)*1.3;
    const depth=Math.sin(angle)*p.r;
    const distance=scale*spread*820*p.r;
    const x=Math.cos(angle)*distance;
    const y=(Math.sin(angle)*.52+p.lift)*distance;
    const size=(1-spread)*(game ? 38 : i<10 ? 230 : 65)+(6+p.size*39)*(1+depth*.63);
    ctx.globalAlpha=(.32+.53*p.size)*(finale ? .48 : step===3 ? .68 : 1);
    ctx.save();
    ctx.translate(x,y);
    ctx.rotate(p.spin+Math.sin(angle)*.36);
    ctx.drawImage(p.page,-size/2,-size*.625,size,size*1.25);
    ctx.restore();
  }
  ctx.restore();
  if(finale) {
    // A moving light traces the search, then settles on one document.
    const progress=Math.min(1,t/1.65);
    ctx.save();
    ctx.shadowColor='#ffd589';
    ctx.shadowBlur=18;
    ctx.fillStyle='#ffe3ab';
    for(let i=35;i>=0;i--) {
      const u=1-Math.max(0,progress-i*.006);
      ctx.globalAlpha=(1-i/36)*Math.min(1,Math.max(0,(2-t)*3));
      ctx.beginPath();
      ctx.arc(Math.sin(u*9)*u*640,-195+u*(190+Math.cos(u*10)*220),10-i*.25,0,Math.PI*2);
      ctx.fill();
    }
    const size=Math.min(1,Math.max(0,(t-1.45)*2.5))*152;
    ctx.globalAlpha=1;
    ctx.drawImage(pages[2],-size/2,-195-size*.625,size,size*1.25);
    ctx.restore();
  }
}
let frame;
function syncOpening() {
  cancelAnimationFrame(frame);
  if(deck.getCurrentSlide()!==slide || deck.isPaused() || document.hidden) return;
  const step=slide.querySelectorAll('.fragment.visible').length;
  slide.dataset.step=step;
  const still=reduced.matches || window!==window.top || deck.isOverview();
  title.getAnimations().forEach(animation=>animation.cancel());
  title.innerHTML=words[step];
  if(game && step<4) {
    if(step>=2) {
      if(step===2 && !still) title.animate([{opacity:0},{opacity:1}],{duration:350});
      return;
    }
    clock.firstElementChild.textContent='5';
    clock.style.setProperty('--time','100%');
    if(!step || window!==window.top || deck.isOverview()) return;
    const end=performance.now()+5000;
    function countdown(now) {
      if(now>=end) return deck.next();
      clock.firstElementChild.textContent=Math.ceil((end-now)/1000);
      if(!still) clock.style.setProperty('--time',(end-now)/50+'%');
      frame=requestAnimationFrame(countdown);
    }
    frame=requestAnimationFrame(countdown);
    return;
  }
  resize();
  const start=performance.now();
  if(game && !still) {
    const delay=step===4 ? 2100 : step===6 ? 1550 : 0;
    title.animate([{opacity:0},{opacity:1}],{delay,duration:600,fill:'backwards'});
    title.querySelector('small')?.animate([{opacity:0},{opacity:1}],{delay:delay+1300,duration:700,fill:'backwards'});
  }
  if(!game && !still && step===1) title.animate([{opacity:0},{opacity:1}],{delay:1800,duration:650,fill:'backwards'});
  let last=-Infinity;
  function render(now) {
    if(!still) frame=requestAnimationFrame(render);
    if(now-last<30) return;
    last=now;
    draw(step,still?5:(now-start)/1000,still?0:now/1000);
  }
  render(start);
}
for(const event of ['ready','slidechanged','fragmentshown','fragmenthidden','paused','resumed','overviewshown','overviewhidden'])
  deck.on(event,syncOpening);
deck.on('resize',()=>{
  if(deck.getCurrentSlide()===slide && (!game || Number(slide.dataset.step)>=4)) {
    resize();
    draw(Number(slide.dataset.step),5,0);
  }
});
document.addEventListener('visibilitychange',syncOpening);
reduced.addEventListener('change',syncOpening);
if(deck.isReady()) syncOpening();
