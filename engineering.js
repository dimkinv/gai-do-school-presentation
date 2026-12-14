import * as T from './vendor/three/build/three.module.js';
import {flightScene} from './flight-scene.js';
import {buildStarship} from './starship.js';

const slide=document.querySelector('#engineering');
const canvas=slide.querySelector('canvas');
const paths=slide.querySelectorAll('path');
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const mix=(a,b,f)=>a+(b-a)*f;
function ease(x) {
  x=Math.min(1,Math.max(0,x));
  return x*x*(3-2*x);
}

function makeCrew(cockpit,floor) {
  const crew=new T.Group();
  cockpit.add(crew);
  const paint=color=>new T.MeshPhongMaterial({color,shininess:12,specular:0x171717});
  const graphite=paint(0x182437), dark=paint(0x281821), cream=paint(0xfff2cc);
  const light=new T.MeshBasicMaterial({color:0x66faff});
  const sphere=new T.SphereGeometry(1,20,14);
  function oval(parent,material,x,y,z,w,h,d) {
    const shape=new T.Mesh(sphere,material);
    shape.position.set(x,y,z);
    shape.scale.set(w,h,d);
    parent.add(shape);
    return shape;
  }
  for(const side of [-1,1]) {
    const x=.41*side;
    const suit=paint(side<0?0xff6426:0x12adad);
    const skin=paint(side<0?0xb96840:0xffbc88);
    skin.emissive.copy(skin.color).multiplyScalar(.34);
    const hair=side<0?dark:paint(0x713319);
    oval(crew,graphite,x,.31,-.34,.36,.52,.15);
    oval(crew,suit,x,.21,0,.324,.335,.21);
    oval(crew,cream,x,.45,0,.206,.063,.17);
    const head=new T.Group();
    head.position.set(x,.68,.045);
    head.rotation.set(-.15,-.09*side,side*.052);
    crew.add(head);
    oval(head,hair,0,.06,-.07,.296,.32,.244);
    oval(head,skin,0,0,.015,.259,.29,.235);
    oval(head,hair,0,.214,.08,.268,.117,.198).rotation.z=side*.27;
    if(side<0) {
      for(let i=-2;i<=2;i++) oval(head,hair,i*.092,.265-.016*i*i,.117,.117,.11,.122);
    } else {
      oval(head,hair,.12,.28,-.2,.175,.168,.158);
      oval(head,hair,.192,.12,.159,.077,.161,.069).rotation.z=.41;
    }
    oval(head,skin,0,-.05,.242,.046,.05,.045);
    for(const s of [-1,1]) {
      oval(head,dark,s*.104,0,.227,.025,.037,.018);
      oval(head,cream,s*.104-.006,.013,.243,.009,.01,.005);
      oval(head,hair,s*.108,.071,.226,.05,.012,.011).rotation.z=s*.08;
      oval(head,graphite,s*.278,0,0,.064,.119,.105);
      oval(head,light,s*.309,0,.042,.034,.081,.062);
      oval(crew,cream,x+s*.156,.254,.174,.036,.174,.038).rotation.z=-s*.32;
      oval(crew,suit,x+s*.24,.19,.22,.088,.092,.24).rotation.x=.27;
      oval(crew,skin,x+s*.23,.133,.44,.076,.07,.089);
    }
    const smile=new T.QuadraticBezierCurve3(new T.Vector3(-.073,-.116,.215),
      new T.Vector3(0,-.18,.23),new T.Vector3(.073,-.116,.215));
    head.add(new T.Mesh(new T.TubeGeometry(smile,12,.009,6),dark));
    oval(crew,graphite,x,.094,.6,.34,.13,.16);
    for(let i=-1;i<=1;i++) oval(crew,light,x+i*.104,.133,.75,.036,.014,.014);
  }
  crew.traverse(part=>{
    if(part.isMesh) part.material.clippingPlanes=[floor];
  });
  return crew;
}

function makeWorkshop(gl) {
  const {renderer,scene,camera,glow}=flightScene(canvas,gl);
  const ship=buildStarship(glow);
  const {craft,cockpit,canopy,sensor,pods,wings,parts}=ship;
  // Keep the rising seats and controls above the rim, even as the cabin turns.
  renderer.localClippingEnabled=true;
  const rim=new T.Plane(new T.Vector3(0,1,0),0);
  const floor=rim.clone();
  const crew=makeCrew(cockpit,floor);
  const viewRotation=new T.Quaternion(), viewPosition=new T.Vector3();
  scene.add(craft);
  const original=ship.ivory.color.clone(), stripe=ship.orange.color.clone();
  const blue=new T.Color(0x244776), gold=new T.Color(0xffad31);
  const metal=new T.MeshPhongMaterial({color:0xe7dfb7,specular:0xabcfff});
  const plasma=new T.MeshBasicMaterial({color:0x7effed});
  const copper=new T.MeshPhongMaterial({color:0xe88f36,specular:0xffcd9a});
  function mesh(parent,geometry,material,x,y,z) {
    const m=new T.Mesh(geometry,material);
    m.position.set(x,y,z);
    parent.add(m);
    return m;
  }
  function hoop(parent,r,t,material,z=0,angle=Math.PI*2) {
    return mesh(parent,new T.TorusGeometry(r,t,8,96,angle),material,0,0,z);
  }
  const core=new T.Group();
  craft.add(core);
  core.position.z=1.57;
  const chip=mesh(core,new T.IcosahedronGeometry(.43,1),plasma,0,0,0);
  mesh(core,new T.IcosahedronGeometry(.58,1),new T.MeshBasicMaterial({wireframe:true,color:0x58e5e5}),0,0,0);
  hoop(core,.74,.04,copper).rotation.x=1.1;
  hoop(core,.81,.022,metal).rotation.y=1.3;
  glow(core,0,0,0,0x4affec,3.8);

  const upgrade=new T.Group();
  craft.add(upgrade);
  const rings=new T.Group();
  upgrade.add(rings);
  rings.position.z=-1.95;
  hoop(rings,2.73,.08,metal);
  hoop(rings,2.61,.04,plasma);
  for(let i=0;i<8;i++) {
    const a=i*Math.PI/4;
    hoop(rings,2.85,.052,copper,0,.52).rotation.z=a;
    hoop(rings,2.85,.03,plasma,0,.17).rotation.z=a+.565;
    glow(rings,2.61*Math.cos(a),2.61*Math.sin(a),0,0x47ffff,1.5);
  }
  for(const s of [-1,1]) {
    const motor=new T.Group();
    motor.position.set(2.93*s,-.33,-1.29);
    upgrade.add(motor);
    const casing=mesh(motor,new T.CylinderGeometry(.23,.39,1.95,32),metal,0,0,0);
    casing.rotation.x=Math.PI/2;
    for(let i=0;i<5;i++) hoop(motor,.39-.018*i,.045,i%2?plasma:copper,-.95+i*.17);
    const cap=mesh(motor,new T.SphereGeometry(.23,24,16),copper,0,0,.96);
    cap.scale.z=2.8;
    glow(motor,0,0,-1.1,0x76ffff,2);
    for(let i=0;i<3;i++) {
      const fin=mesh(upgrade,new T.BoxGeometry(.075,.82-i*.16,1.32),i===1?plasma:metal,s*(2.7+.16*i),.08,-1.77);
      fin.rotation.x=-.58;
    }
  }

  const haze=glow(scene,0,0,-7,0x18769c,21);
  const flare=glow(scene,0,0,2,0x8effff,9);
  const hyper=new T.BufferGeometry();
  const rays=Array.from({length:460},()=>[Math.random()*Math.PI*2,Math.random()]);
  const coords=new T.BufferAttribute(new Float32Array(rays.length*6),3);
  hyper.setAttribute('position',coords);
  const trails=new T.LineSegments(hyper,new T.LineBasicMaterial({
    color:0x85eafa,transparent:true,blending:T.AdditiveBlending,depthWrite:false
  }));
  trails.frustumCulled=false;
  scene.add(trails);

  // Label leaders follow the projected parts as the ship turns.
  const targets=[[cockpit,.88,0,.22],[pods[0],-1.73,-.15,.69],[sensor,0,0,2.24],[wings[0],-2.75,-.36,-1.2]];
  const pt=new T.Vector3();
  function leaders() {
    paths.forEach((path,i)=>{
      const [parent,x,y,z]=targets[i];
      parent.localToWorld(pt.set(x,y,z)).project(camera);
      const endX=640*(1+pt.x), endY=360*(1-pt.y);
      const startX=i%2?52:1228, startY=i<2?174:529;
      const elbow=i===3?268:i%2?320:960;
      path.setAttribute('d',`M${startX} ${startY} H${elbow} L${endX} ${endY} m-4 0 a4 4 0 1 0 8 0 a4 4 0 1 0 -8 0`);
    });
  }

  return (t,[arrival,split,build,depart])=>{
    const open=ease(split);
    const turn=ease(depart/.56);
    const boost=ease((depart-.48)/.52);
    const suit=ease(build);
    const power=Math.sin(boost*Math.PI);
    const enter=ease(arrival);
    const size=mix(.285,mix(.97,.65,open)-.22*suit,enter);
    craft.scale.setScalar(size);
    craft.position.set(3.92*(1-enter)+.72*(1-open)*(1-turn)*enter,
      -.03-.24*suit+.08*Math.sin(t*1.35)+.22*Math.sin(enter*Math.PI),-boost*82);
    craft.rotation.set(.31*(1-turn)+.06*Math.sin(.8*t)*(1-turn),
      mix(-1.02,.8+.24*open,enter)+.155*Math.sin(t*.55)*(1-turn)+turn*2.34,
      -.15+.13*Math.sin(t*.7)+.6*Math.sin(turn*Math.PI),'ZXY');
    craft.visible=depart<1;
    for(const [module,offset] of parts) module.position.copy(offset).multiplyScalar(open);
    // Turn the cabin toward the audience, then lift the glass clear of the seats.
    viewRotation.copy(craft.quaternion).invert();
    viewPosition.set(.92,2.72,.55).applyQuaternion(viewRotation);
    cockpit.position.set(0,.91,.33).lerp(viewPosition,open);
    cockpit.quaternion.identity().slerp(viewRotation,open);
    cockpit.rotateX(.16*open);
    cockpit.rotateY(.115*open);
    cockpit.scale.setScalar(1+.64*open);
    cockpit.updateWorldMatrix(true,false);
    floor.copy(rim).applyMatrix4(cockpit.matrixWorld);
    const lift=ease((split-.34)/.66);
    canopy.position.set(-2.17*ease((lift-.22)/.78),.79*Math.sin(lift*2.55),-.45*lift);
    canopy.rotation.z=.37*lift;
    crew.visible=lift>0;
    crew.position.y=-.68*(1-lift);
    core.visible=open>0;
    core.scale.setScalar(open);
    core.rotation.set(t*.53,t*.76,.4);
    chip.scale.setScalar(.94+.09*Math.sin(t*3));
    upgrade.visible=suit>0;
    upgrade.scale.setScalar(suit);
    rings.rotation.z=t*.45+build*2;
    ship.ivory.color.copy(original).lerp(blue,suit);
    ship.orange.color.copy(stripe).lerp(gold,suit);
    ship.update(t,.1+.38*suit+power*3,0);
    haze.material.opacity=(.65+.22*open)*(1-boost);
    flare.material.opacity=.61*Math.sin(suit*Math.PI)+.92*power;
    trails.visible=boost>0 && boost<1;
    if(trails.visible) {
      trails.material.opacity=power*.78;
      rays.forEach(([a,seed],i)=>{
        const r=.16+((seed+boost*1.7)%1)**2*9;
        const x=Math.cos(a), y=Math.sin(a);
        coords.setXYZ(i*2,x*r,y*r,0);
        coords.setXYZ(i*2+1,x*r*(1+.45*power),y*r*(1+.45*power),0);
      });
      coords.needsUpdate=true;
    }
    renderer.render(scene,camera);
    if(open>0) leaders();
  };
}

// Interpolate from the actual pose, including when the presenter reverses mid-flight.
let render,frame,last=-1,pose=[0,0,0,0];
function sync() {
  cancelAnimationFrame(frame);
  if(deck.getCurrentSlide()!==slide || deck.isPaused() || deck.isOverview() || document.hidden) {
    last=-1;
    return;
  }
  if(!render) {
    const gl=canvas.getContext('webgl2',{alpha:true,antialias:true});
    if(gl) render=makeWorkshop(gl);
    else slide.classList.add('no-gl');
  }
  const step=slide.querySelectorAll('.fragment.visible').length;
  const still=reduced.matches || window!==window.top || !render;
  const jump=still || (last<0 && step>0);
  slide.dataset.step=step;
  slide.classList.toggle('entering',!still && last<0 && step===0);
  slide.classList.toggle('forward',!jump && last>=0 && step>last);
  const from=last<0?[0,0,0,0]:pose;
  const to=[1,Number(step===1),Number(step>=2),Number(step>=3)];
  const start=performance.now();
  last=step;
  if(!render) return;
  function tick(now) {
    const age=jump?5:(now-start)/1000;
    const progress=[age/1.45,age/1.32,(age-(step===2?.78:0))/1.12,age/2.24];
    pose=to.map((v,i)=>mix(from[i],v,Math.max(0,Math.min(1,progress[i]))));
    render(still?0:now/1000,pose);
    if(!still && !(step>=3 && pose[3]===1)) frame=requestAnimationFrame(tick);
  }
  tick(start);
}
for(const event of ['ready','slidechanged','fragmentshown','fragmenthidden','paused','resumed','overviewshown','overviewhidden']) deck.on(event,sync);
reduced.addEventListener('change',sync);
document.addEventListener('visibilitychange',sync);
if(deck.isReady()) sync();
