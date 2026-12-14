'use strict';
const $ = id => document.getElementById(id);
const he = new URLSearchParams(location.search).get('lang') === 'he';
const tr = (en, hebrew) => he ? hebrew : en;
const stages = [
  [tr('Sample the world', 'דוגמים מהעולם'), tr('A batch of examples enters the model.', 'קבוצת דוגמאות מתוך נתוני האימון נכנסת למודל.')],
  [tr('Make a prediction', 'מנבאים את ההמשך'), tr('The model predicts the next token in each example.', 'המודל מנבא את הטוקן הבא בכל דוגמה.')],
  [tr('Measure the error', 'מודדים את הטעות'), tr('The score depends on the probability assigned to the actual token.', 'הציון תלוי בהסתברות שהמודל נתן לטוקן שהופיע בפועל.')],
  [tr('Update the weights', 'מעדכנים את המשקלים'), tr('Connections adjust to make future predictions more accurate.', 'משנים את עוצמת הקשרים כדי לשפר את התחזיות הבאות.')]
];
if (he) {
  document.documentElement.lang = 'he';
  document.documentElement.dir = 'rtl';
  const copy = {brand:'השדה העצבי', kicker:'אימון מודל', subtitle:'דוגמאות מהעולם משנות בהדרגה את הקשרים ברשת עצבית מלאכותית.', source:'נתוני מקור', model:'המודל', phase:'מחזור האימון'};
  for (const [id, value] of Object.entries(copy)) $(id).textContent = value;
  $('title').innerHTML = 'ממידע <em>ללמידה.</em>';
  document.title = 'ממידע ללמידה · אימון מודל';
  document.querySelector('figure').ariaLabel = 'מידע זורם מכדור הארץ אל רשת עצבית משתנה';
}
const unpack = (data, Type) => new Type(Uint8Array.from(atob(data), c => c.charCodeAt(0)).buffer);
const vertices = unpack(geometry.brain, Int8Array), faces = unpack(geometry.faces, Uint16Array);
const coast = unpack(geometry.land, Int16Array);
const globe = [];
const tau = Math.PI * 2;
for (let i = 0; i < coast.length; i += 2) {
  const lon = coast[i]*Math.PI/18000, lat = coast[i+1]*Math.PI/18000;
  globe.push([Math.cos(lat)*Math.sin(lon), Math.sin(lat), Math.cos(lat)*Math.cos(lon)]);
}
const canvas = $('field'), ctx = canvas.getContext('2d'), brain = $('cortex');
const gl = brain.getContext('webgl', {alpha:true, antialias:true, premultipliedAlpha:false});
let drawBrain;
if (gl) {
  const program = gl.createProgram();
  function shader(type, source) {
    const obj = gl.createShader(type);
    gl.shaderSource(obj,source); gl.compileShader(obj);
    if (!gl.getShaderParameter(obj,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(obj));
    gl.attachShader(program,obj);
  }
  shader(gl.VERTEX_SHADER,`
    attribute vec4 vertex;
    uniform float turn, time, layer, density, update;
    varying vec3 tint;
    void main(){
      vec3 p=vec3(-(vertex.y+18.), vertex.z-15., vertex.x)/106.;
      float a=turn, b=.23;
      vec3 q=vec3(p.x*cos(a)+p.z*sin(a),p.y,-p.x*sin(a)+p.z*cos(a));
      q.yz=mat2(cos(b),-sin(b),sin(b),cos(b))*q.yz;
      float k=1.07/(1.-q.z*.13);
      gl_Position=vec4(q.x*k,q.y*k,-q.z*.8,1.);
      float ridge=clamp(.58-vertex.w/145.,0.,1.);
      float light=clamp(.41+q.z*.52+q.y*.2,0.,1.);
      float wave=exp(-pow((q.x+1.25-fract(time*.22)*2.55)*5.,2.));
      vec3 base=mix(vec3(.025,.11,.12),vec3(.44,.86,.68),ridge*light);
      tint=base + layer*vec3(.06,.14,.13)*ridge + wave*(.16+.68*update)*vec3(.34,.6,.28);
      gl_PointSize=density*(1.1+.5*wave);
      if(layer>1.5) tint=mix(tint,vec3(.87,1.,.76),.52);
    }`);
  shader(gl.FRAGMENT_SHADER,'precision mediump float; varying vec3 tint; void main(){gl_FragColor=vec4(tint,1.);}');
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  function buffer(target,data) {
    gl.bindBuffer(target,gl.createBuffer()); gl.bufferData(target,data,gl.STATIC_DRAW);
  }
  buffer(gl.ARRAY_BUFFER,vertices); buffer(gl.ELEMENT_ARRAY_BUFFER,faces);
  const v = gl.getAttribLocation(program,'vertex');
  gl.enableVertexAttribArray(v); gl.vertexAttribPointer(v,4,gl.BYTE,false,0,0);
  const uniforms = Object.fromEntries(['time','turn','layer','density','update'].map(k=>[k,gl.getUniformLocation(program,k)]));
  gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL);
  drawBrain = (t,stage,dpr) => {
    gl.viewport(0,0,brain.width,brain.height);
    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    gl.uniform1f(uniforms.time,t); gl.uniform1f(uniforms.turn,.37+Math.sin(t*.13)*.32);
    gl.uniform1f(uniforms.density,dpr); gl.uniform1f(uniforms.update,Number(stage===3));
    gl.uniform1f(uniforms.layer,0); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1,1);
    gl.drawElements(gl.TRIANGLES,faces.length,gl.UNSIGNED_SHORT,0); gl.disable(gl.POLYGON_OFFSET_FILL);
    gl.uniform1f(uniforms.layer,1); gl.drawElements(gl.LINES,faces.length,gl.UNSIGNED_SHORT,0);
    gl.uniform1f(uniforms.layer,2); gl.vertexAttribPointer(v,4,gl.BYTE,false,24,0);
    gl.drawArrays(gl.POINTS,0,Math.floor(vertices.length/24)); gl.vertexAttribPointer(v,4,gl.BYTE,false,0,0);
  };
} else {
  const c = brain.getContext('2d');
  drawBrain = (t,stage) => {
    const size=brain.width, a=.37+Math.sin(t*.13)*.32;
    c.clearRect(0,0,size,size);
    for(let i=0;i<vertices.length;i+=4){
      const x=-(vertices[i+1]+18), y=vertices[i+2]-15, z=vertices[i];
      const depth=z*Math.cos(a)-x*Math.sin(a);
      if(depth<0) continue;
      const light=Math.max(.08,Math.min(.95,.4-vertices[i+3]/180+depth/220));
      c.fillStyle='rgba(161,248,196,'+light+')';
      const px=.5+(x*Math.cos(a)+z*Math.sin(a))/201;
      c.fillRect(px*size,(.5-(y*.97+depth*.23)/201)*size,size/220*(stage===3?1.35:1),size/215);
    }
  };
}
let seed=19;
function random(){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296;}
const stars=Array.from({length:180},()=>[random(),random(),random()]);
const paths=Array.from({length:48},()=>({lat:(random()-.5)*2.4,lon:(random()-.5)*2.3,wind:(random()-.5)*1.7,end:(random()-.5)*.68,offset:random(),speed:.12+random()*.09}));
let w,h,r,dpr,brainSize;
function resize(){
  const box=canvas.getBoundingClientRect();w=box.width;h=box.height;dpr=Math.min(devicePixelRatio,2);
  canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);
  r=Math.min(w*.168,h*.357);brainSize=r*2.36;
  brain.style.cssText='width:'+brainSize+'px;height:'+brainSize+'px;left:'+(w*.77-brainSize/2)+'px;top:'+(h*.46-brainSize/2)+'px';
  brain.width=brain.height=Math.round(brainSize*dpr);
  render();
}
function point(x,y,rad,color){ctx.beginPath();ctx.arc(x,y,rad,0,tau);ctx.fillStyle=color;ctx.fill();}
function halo(x,y,rad,color){const g=ctx.createRadialGradient(x,y,0,x,y,rad);g.addColorStop(0,color);g.addColorStop(1,'transparent');ctx.fillStyle=g;ctx.fillRect(x-rad,y-rad,2*rad,2*rad);}
function drawWorld(t){
  const cx=w*.23,cy=h*.46,a=.18-t*.055,ca=Math.cos(a),sa=Math.sin(a);
  halo(cx,cy,r*1.38,'#2bbad548');
  const ocean=ctx.createRadialGradient(cx-r*.3,cy-r*.4,0,cx,cy,r);
  ocean.addColorStop(0,'#163e49');ocean.addColorStop(.85,'#071e2c');ocean.addColorStop(1,'#205263');
  point(cx,cy,r,ocean);
  ctx.save();ctx.translate(cx,cy);ctx.rotate(-.16);
  ctx.beginPath();ctx.arc(0,0,r,0,tau);ctx.clip();ctx.strokeStyle='#5bc5d623';ctx.lineWidth=.7;
  for(let i=-6;i<=6;i++){const lat=i*Math.PI/14;ctx.beginPath();ctx.ellipse(0,-r*Math.sin(lat)*.985,r*Math.cos(lat),r*.17*Math.cos(lat),0,0,Math.PI);ctx.stroke();}
  for(let j=-6;j<=6;j++){ctx.beginPath();for(let i=0;i<=44;i++){const b=-Math.PI/2+i*Math.PI/44,s=Math.sin(j*.23+a%(.23));const x=r*Math.cos(b)*s,y=r*(-Math.sin(b)*.985+Math.cos(b)*Math.sqrt(1-s*s)*.17);if(i===0)ctx.moveTo(x,y);else ctx.lineTo(x,y);}ctx.stroke();}
  const dot=Math.max(.72,r*.0095);
  for(const [x,y,z] of globe){
    const xx=x*ca+z*sa, zz=z*ca-x*sa,depth=zz*.985+y*.17;
    if(depth<0)continue;
    ctx.fillStyle=depth>.72?'#b0eeee':depth>.35?'#75c7cd':'#4d9eac';
    ctx.fillRect(xx*r,-r*(y*.985-zz*.17),dot,dot);
  }
  ctx.restore();
  ctx.strokeStyle='#84e7ee88';ctx.beginPath();ctx.arc(cx,cy,r,0,tau);ctx.stroke();
}
function streams(t,stage){
  const cy=h*.46;
  for(const [i,p] of paths.entries()){
    const x0=w*.23+r*Math.cos(p.lat)*Math.sin(p.lon),y0=cy-r*Math.sin(p.lat);
    const x1=w*.77-r*.48,y1=cy+r*p.end;
    const c1=x0+r*.75,c2=x1-r*.95,dy=p.wind*r;
    const yA=y0+dy,yB=y1-dy*.65;
    ctx.beginPath();ctx.moveTo(x0,y0);ctx.bezierCurveTo(c1,yA,c2,yB,x1,y1);
    ctx.strokeStyle=i%5===0?'#a5f0cf40':'#71c5b718';ctx.lineWidth=.8;ctx.stroke();
    const u=(t*p.speed+p.offset)%1,v=1-u;
    const x=v*v*v*x0+3*v*v*u*c1+3*v*u*u*c2+u*u*u*x1;
    const y=v*v*v*y0+3*v*v*u*yA+3*v*u*u*yB+u*u*u*y1;
    if(i%4===0){halo(x,y,7,'#91ffda77');point(x0,y0,1.6,'#b9ffde');}
    point(x,y,i%4===0?2:1.1,stage===2?'#ffe2a4':'#cffff0');
  }
}
let t=0,playing=!matchMedia('(prefers-reduced-motion: reduce)').matches,last=null,frame=0,displayed=-1;
const duration=5;
const tracks=document.querySelector('.tracks');
stages.forEach(([label],i)=>{
  const b=document.createElement('button');b.ariaLabel=label;b.title=label;b.append(document.createElement('i'));
  b.onclick=()=>{t=i*duration;render();};tracks.append(b);
});
function render(){
  if(!w)return;
  const phase=t/duration%4,stage=Math.floor(phase);
  ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,w,h);
  for(const [x,y,b] of stars){ctx.fillStyle=b>.88?'#77a6a6':'#304849';ctx.fillRect(w*x,h*y,b+.45,b+.45);}
  halo(w*.77,h*.46,r*1.6,'#40896342');drawWorld(t);streams(t,stage);drawBrain(t,stage,dpr);
  if(stage!==displayed){$('step').textContent=stages[stage][0];$('detail').textContent=stages[stage][1];displayed=stage;}
  [...tracks.children].forEach((b,i)=>{b.style.setProperty('--p',(i<stage?100:i===stage?(phase-stage)*100:0)+'%');b.setAttribute('aria-pressed',String(i===stage));});
}
function tick(now){if(last!==null)t+=Math.min((now-last)/1000,.1);last=now;render();frame=requestAnimationFrame(tick);}
function playback(){
  cancelAnimationFrame(frame);last=null;
  $('play').textContent=playing?'Ⅱ':'▶';$('play').ariaLabel=$('play').title=playing?tr('Pause animation','השהיית ההנפשה'):tr('Play animation','הפעלת ההנפשה');
  if(playing&&!document.hidden)frame=requestAnimationFrame(tick);
}
$('play').onclick=()=>{playing=!playing;playback();};
if(!document.fullscreenEnabled)$('full').hidden=true;
$('full').onclick=async()=>{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen();};
function fullscreenLabel(){$('full').ariaLabel=$('full').title=document.fullscreenElement?tr('Exit fullscreen','יציאה ממסך מלא'):tr('Enter fullscreen','מסך מלא');}
document.addEventListener('fullscreenchange',fullscreenLabel);fullscreenLabel();
document.addEventListener('visibilitychange',playback);
new ResizeObserver(resize).observe(canvas);
resize();playback();
