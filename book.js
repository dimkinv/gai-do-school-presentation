import * as T from './vendor/three/build/three.module.js';
import {buildStarship} from './starship.js';
import {flightScene,texture} from './flight-scene.js';

const slide=document.querySelector('#book');
const canvas=slide.querySelector('canvas');
const art=slide.querySelector('.book-art');
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const clamp=x=>Math.min(1,Math.max(0,x));
const ease=x=>clamp(x)**2*(3-2*clamp(x));
const mix=(a,b,p)=>a+(b-a)*p;

function makeBook() {
  const volume=new T.Group(), hinge=new T.Group();
  const cover=texture(768,1080,c=>{
    c.fillStyle='#081123'; c.fillRect(0,0,768,1080);
    c.drawImage(art,0,0,1050,art.naturalHeight,0,227,900,853);
    const shade=c.createLinearGradient(0,220,0,465);
    shade.addColorStop(0,'#081123'); shade.addColorStop(1,'#08112300');
    c.fillStyle=shade; c.fillRect(0,220,768,250);
    c.direction='rtl'; c.textAlign='center';
    c.fillStyle='#ffda91'; c.font='850 180px Heebo'; c.fillText('גאי־דו',370,191);
    c.fillStyle='#fff4dc'; c.font='550 47px Heebo'; c.fillText('קיר בוליצ׳וב',370,261);
    c.strokeStyle='#ffd696'; c.lineWidth=3; c.strokeRect(20,20,716,1040);
    const spine=c.createLinearGradient(719,0,768,0);
    for(const [i,color] of [[0,'#0000'],[.26,'#010916b0'],[.55,'#fff5cb50'],[1,'#0009']]) spine.addColorStop(i,color);
    c.fillStyle=spine; c.fillRect(719,0,49,1080);
  });
  const edge=texture(64,512,c=>{
    c.fillStyle='#fff1d4'; c.fillRect(0,0,64,512);
    for(let i=0;i<64;i+=2) {
      c.fillStyle=i%3?'#dbcaa6':'#bca27a'; c.fillRect(i,0,1,512);
    }
  });
  const paper=texture(384,540,c=>{
    c.fillStyle='#fff2d1'; c.fillRect(0,0,384,540);
    c.fillStyle='#524935';
    for(let i=0;i<29;i++){
      const len=i%6===5?202:300;
      c.fillRect(337-len,68+14*i,len,3);
    }
  });
  const cloth=new T.MeshPhongMaterial({color:0x102335});
  const spine=new T.MeshBasicMaterial({map:texture(144,1024,c=>{
    const grad=c.createLinearGradient(0,0,144,0);
    grad.addColorStop(0,'#10233b'); grad.addColorStop(.55,'#27455a'); grad.addColorStop(1,'#08121f');
    c.fillStyle=grad; c.fillRect(0,0,144,1024);
    c.translate(72,512); c.rotate(-Math.PI/2);
    c.fillStyle='#ffda91'; c.textAlign='center'; c.direction='rtl';
    c.font='800 93px Heebo'; c.fillText('גאי־דו',0,30);
  })});
  const trim=new T.MeshPhongMaterial({color:0xffb745});
  const sheet=new T.MeshPhongMaterial({map:paper});
  const cut=new T.MeshPhongMaterial({map:edge});
  function block(parent,w,h,d,m,x,z) {
    const obj=new T.Mesh(new T.BoxGeometry(w,h,d),m);
    parent.add(obj);
    obj.position.set(x,0,z);
    return obj;
  }
  block(volume,3.65,5.15,.1,cloth,0,-.33);
  block(volume,3.52,5.04,.56,[cut,cut,cut,cut,sheet,sheet],0,0);
  block(volume,.14,5.15,.75,[spine,cloth,cloth,cloth,cloth,cloth],1.76,0);
  for(const y of [-2.28,-2.16,2.16,2.28]) block(volume,.16,.045,.756,trim,1.76,0).position.y=y;
  volume.add(hinge);
  hinge.position.set(1.82,0,.33);
  const jacket=new T.MeshBasicMaterial({map:cover});
  block(hinge,3.65,5.15,.1,[cloth,cloth,cloth,cloth,jacket,sheet],-1.82,0);
  const pages=Array.from({length:9},()=>{
    const leaf=new T.Group();
    leaf.position.set(1.75,0,.29);
    volume.add(leaf);
    block(leaf,3.51,5.03,.009,sheet,-1.755,0);
    return leaf;
  });
  return {volume,open(p){
    hinge.rotation.y=2.99*p;
    pages.forEach((leaf,i)=>{leaf.rotation.y=(2.93-i*.048)*ease((p-.05-i*.034)/.65);});
  }};
}

function createFlight(gl) {
  const {renderer,scene,camera,glow,halo}=flightScene(canvas,gl);
  const book=makeBook(), ship=buildStarship(glow);
  scene.add(book.volume,ship.craft);
  const flash=glow(scene,-2.6,-1.5,2,0x7ffff2,8);
  const cloud=glow(scene,-5,0,-11,0x176285,26);
  const dust=new T.BufferGeometry();
  const positions=new Float32Array(1100*3);
  for(let i=0;i<positions.length;i+=3) {
    positions[i]=(Math.random()-.5)*34;
    positions[i+1]=(Math.random()-.5)*20;
    positions[i+2]=Math.random()*32;
  }
  dust.setAttribute('position',new T.BufferAttribute(positions,3));
  const stars=new T.Points(dust,new T.ShaderMaterial({
    uniforms:{travel:{value:0},alpha:{value:1}},transparent:true,depthWrite:false,
    vertexShader:`
      uniform float travel;
      varying float fade;
      void main(){
        vec3 p=position;
        p.z=7.-mod(p.z-travel,32.);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
        gl_PointSize=clamp(20./gl_Position.w,1.,4.);
        fade=smoothstep(0.,7.,7.-p.z)*smoothstep(0.,5.,p.z+25.);
      }`,
    fragmentShader:`
      uniform float alpha;
      varying float fade;
      void main(){
        gl_FragColor=vec4(.67,.9,1.,alpha*fade*(1.-smoothstep(.1,.5,length(gl_PointCoord-.5))));
      }`
  }));
  scene.add(stars);
  // Two streams spiral out of the binding, then orbit the ship at different depths.
  const sparks=Array.from({length:2},(_,i)=>{
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.BufferAttribute(new Float32Array(240*3),3));
    const points=new T.Points(g,new T.PointsMaterial({
      color:i?0xffc576:0x76fbe6,map:halo,size:.18,transparent:true,
      depthWrite:false,blending:T.AdditiveBlending
    }));
    points.frustumCulled=false;
    scene.add(points);
    return points;
  });
  slide.classList.add('in-flight');

  return (t,entry,launch,dock)=>{
    const v=book.volume, craft=ship.craft;
    const tilt=ease(launch/.53), rise=ease((launch-.31)/.64);
    const opening=ease((launch-.12)/.57);
    const vanish=ease((launch-.62)/.38);
    const bank=Math.sin(dock*Math.PI);
    book.open(opening);
    v.visible=vanish<1;
    v.position.set(-2.66-1.44*opening,-.05+.09*Math.sin(t)-2.63*tilt-3*vanish,-10*(1-entry)-1.4*tilt);
    v.rotation.set(-.08-1.18*tilt,(-.24+.115*Math.sin(t*.65))*(1-tilt)-1.65*(1-entry),.09-.09*tilt,'YXZ');
    flash.material.opacity=Math.sin(Math.PI*rise);
    cloud.material.opacity=.78-.61*dock;
    craft.visible=rise>0;
    const size=mix(.88,.285,dock)*rise;
    craft.scale.setScalar(size);
    craft.position.set(mix(-1.86,3.92,dock),mix(-2,.12,rise)-.15*dock+.74*bank+.09*Math.sin(t*1.4)*size,
      -1+rise+1.25*bank);
    craft.rotation.set(.3+.07*Math.sin(t*.87)-.83*(1-rise),
      mix(.98,-1.02,dock)+.23*Math.sin(t*.54)+1.8*(1-rise),
      -.16+.11*Math.cos(t*.7)+.72*bank,'ZXY');
    ship.update(t,Math.max(bank,1-rise),1-dock);
    sparks.forEach((points,i)=>{
      const pos=points.geometry.attributes.position;
      points.visible=launch>.25 && dock<1;
      if(!points.visible) return;
      points.material.opacity=(1-dock)*ease((launch-.25)*6)*(.83-.48*vanish);
      for(let j=0;j<pos.count;j++){
        const u=(j/pos.count+t*.085)%1;
        const a=u*Math.PI*2+i*Math.PI+t*.27+j*.002;
        const rad=(.35+2.96*rise)*(1+.032*Math.cos(j*87));
        const x=Math.cos(a)*rad;
        pos.setXYZ(j,mix(-2.4,craft.position.x,rise)+x,
          mix(-1.9+u*2,.06,vanish)+x*(i?.39:-.34)+.36*Math.sin(a)*rise+.06*Math.sin(j*21),
          Math.sin(a)*rad);
      }
      pos.needsUpdate=true;
    });
    stars.material.uniforms.travel.value=t*.33+entry*4+rise*8+dock*3;
    stars.material.uniforms.alpha.value=.75-.52*dock;
    renderer.render(scene,camera);
  };
}

let render,frame,previous=-1,started,from,pose=[0,0,0];
function play() {
  cancelAnimationFrame(frame);
  if(deck.getCurrentSlide()!==slide || deck.isPaused() || deck.isOverview() || document.hidden) {
    previous=-1;
    return;
  }
  if(!render) {
    const gl=canvas.getContext('webgl2',{alpha:true,antialias:true});
    if(!gl) return; // The illustrated version remains available without WebGL.
    render=createFlight(gl);
  }
  const stage=slide.querySelectorAll('.fragment.visible').length;
  const still=reduced.matches || window!==window.top;
  if(previous!==stage){
    slide.classList.toggle('launching',previous===0 && stage===1 && !still);
    slide.classList.toggle('docking',previous===1 && stage===2 && !still);
    from=previous<0 ? [0,0,0] : pose;
    started=performance.now();
    if(previous<0 && stage>0) started-=4000;
    previous=stage;
  }
  const target=[1,Number(stage>0),Number(stage>1)];
  const duration=[1.6,stage===0?1.45:2.75,1.55];
  function tick(now) {
    const age=(now-started)/1000;
    pose=target.map((v,i)=>mix(from[i],v,still?1:ease(age/duration[i])));
    render(still?0:now/1000,...pose);
    if(!still) frame=requestAnimationFrame(tick);
  }
  tick(performance.now());
}
Promise.all([art.decode(),document.fonts.load('850 180px Heebo')]).then(()=>{
  for(const event of ['ready','slidechanged','fragmentshown','fragmenthidden','paused','resumed','overviewshown','overviewhidden']) deck.on(event,play);
  reduced.addEventListener('change',play);
  document.addEventListener('visibilitychange',play);
  if(deck.isReady()) play();
});
