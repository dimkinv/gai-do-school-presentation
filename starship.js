import * as T from './vendor/three/build/three.module.js';

// The nose points along +Z. All dimensions are relative to the hull radius.
export function buildStarship(glow) {
  const craft=new T.Group();
  const parts=[];
  function moduleAt(dx,dy,dz) {
    const group=new T.Group();
    craft.add(group);
    parts.push([group,new T.Vector3(dx,dy,dz)]);
    return group;
  }
  const hull=moduleAt(0,0,-1.55);
  let parent=hull;
  const paint=(color,specular=0x383531,shininess=42)=>new T.MeshPhongMaterial({color,specular,shininess});
  const lit=color=>new T.MeshBasicMaterial({color});
  const ivory=paint(0xe7e2ce), orange=paint(0xf5621b), gold=paint(0xb58242,0xffca78);
  const alloy=paint(0x526678,0x9bbed6,26), black=paint(0x111b29), glass=paint(0x092642,0xc4f7ff,75);
  const cyan=lit(0x59faff), white=lit(0xefffff), red=lit(0xff4a21);
  const tau=Math.PI*2;
  function add(g,m,x=0,y=0,z=0) {
    const mesh=new T.Mesh(g,m);
    mesh.position.set(x,y,z);
    parent.add(mesh);
    return mesh;
  }
  const ball=new T.SphereGeometry(1,48,28);
  function oval(m,x,y,z,a,b,c) {
    const o=add(ball,m,x,y,z);
    o.scale.set(a,b,c);
    return o;
  }
  function ring(m,x,y,z,r,t) {
    return add(new T.TorusGeometry(r,t,8,56),m,x,y,z);
  }
  function tube(m,x,y,z,r,len,end=r) {
    const o=add(new T.CylinderGeometry(end,r,len,48),m,x,y,z);
    o.rotation.x=Math.PI/2;
    return o;
  }
  function rod(m,a,b,r) {
    const start=new T.Vector3(...a), finish=new T.Vector3(...b);
    const o=add(new T.CylinderGeometry(r,r,start.distanceTo(finish),10),m);
    o.position.lerpVectors(start,finish,.5);
    o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),finish.sub(start).normalize());
  }
  function panel(m,profile,start=0,span=tau) {
    const points=profile.map(([z,r])=>new T.Vector2(r,z));
    const g=new T.LatheGeometry(points,Math.ceil(80*span/tau),start,span);
    g.rotateX(Math.PI/2);
    add(g,m);
  }
  // Individual ceramic fairings over a recessed pressure hull.
  const profile=[[-2.24,.7],[-2.07,.95],[-1.78,1.08],[-1.4,1.15],[-.92,1.2],
    [-.5,1.23],[0,1.24],[.56,1.21],[.98,1.14],[1.32,1.04],[1.6,.88],[1.81,.68],[1.94,.46]];
  panel(black,profile.map(([z,r])=>[z,r-.028]));
  for(const [a,b] of [[0,2],[2,4],[4,5],[5,7],[7,9],[9,12]]) {
    for(let i=0;i<12;i++) {
      const section=profile.slice(a,b+1).map(([z,r])=>[z,r]);
      section[0][0]+=.008;
      section.at(-1)[0]-=.008;
      const accent=a===4 || (i===5 || i===6) && a>=7 || a===2 && i%3===0;
      panel(accent?orange:ivory,section,i*tau/12+.006,tau/12-.012);
    }
  }
  // Separate shells meet at the canopy seal. The cockpit pivots at its rim.
  const cockpit=new T.Group(), canopy=new T.Group();
  cockpit.position.set(0,.91,.33);
  craft.add(cockpit);
  cockpit.add(canopy);
  parent=cockpit;
  add(new T.SphereGeometry(1,48,16,0,tau,Math.PI/2,Math.PI/2),black).scale.set(.98,.8,1.25);
  oval(black,0,0,0,.98,.04,1.25);
  ring(alloy,0,0,0,.97,.036).rotateX(Math.PI/2).scale.y=1.28;
  parent=canopy;
  const dome=glass.clone();
  dome.side=T.DoubleSide;
  add(new T.SphereGeometry(1,48,16,0,tau,0,Math.PI/2),dome).scale.set(.947,.735,1.22);
  for(const z of [-.77,-.02,.71]) {
    const size=Math.sqrt(1-(z/1.22)**2);
    add(new T.TorusGeometry(.95*size,.032,8,32,Math.PI),alloy,0,0,z).scale.y=.78;
  }
  ring(alloy,0,0,0,.95,.028).rotateX(Math.PI/2).scale.y=1.28;
  parent=hull;
  oval(orange,0,1.06,-1.12,.42,.24,.73);
  rod(alloy,[0,1.2,-1.3],[0,1.89,-1.63],.035);
  oval(ivory,0,1.89,-1.63,.32,.075,.24);
  oval(red,0,1.965,-1.63,.045,.045,.045);

  // Layered optical port with a pulsing lens.
  const sensor=parent=moduleAt(0,0,2.17);
  tube(black,0,0,1.97,.49,.31,.43);
  ring(alloy,0,0,1.95,.47,.045);
  ring(gold,0,0,2.11,.41,.045);
  ring(cyan,0,0,2.14,.33,.014);
  oval(glass,0,0,2.13,.31,.31,.095);
  ring(cyan,0,0,2.2,.205,.025);
  const iris=oval(white,0,0,2.22,.154,.154,.05);
  const light=glow(sensor,0,0,2.31,0x39ffff,2);
  for(let i=0;i<16;i++) {
    const a=i*tau/16;
    oval(black,.41*Math.sin(a),.41*Math.cos(a),2.15,.017,.017,.014);
  }

  const engines=[];
  const pods=[], wings=[];
  for(const s of [-1,1]) {
    // Swept wings with separate leading edges and navigation lights.
    const wingMount=parent=moduleAt(.52*s,-1.85,-.65);
    wings.push(wingMount);
    const wing=new T.Shape();
    wing.moveTo(.72,1.12);
    wing.lineTo(3.25,-.97);
    wing.quadraticCurveTo(3.5,-1.22,3.31,-1.8);
    wing.lineTo(.75,-1.48);
    wing.closePath();
    const foil=add(new T.ExtrudeGeometry(wing,{depth:.11,bevelSize:.06,bevelThickness:.05,bevelSegments:3}),[ivory,orange],0,-.34,0);
    foil.rotation.x=Math.PI/2;
    foil.scale.x=s;
    const x=1.73*s;
    parent=moduleAt(1.83*s,.05,-1.18);
    pods.push(parent);
    oval(black,x,-.15,-.69,.47,.47,1.69);
    tube(ivory,x,-.15,-.38,.56,1.45,.53);
    tube(orange,x,-.15,.36,.54,.24,.52);
    tube(alloy,x,-.15,.55,.51,.18,.45);
    tube(black,x,-.15,.65,.4,.04);
    ring(gold,x,-.15,.67,.415,.024);
    ring(cyan,x,-.15,.68,.333,.014);
    oval(alloy,x,-.15,.69,.21,.21,.14);
    for(let j=0;j<12;j++){
      const a=j*tau/12;
      rod(alloy,[x+.21*Math.cos(a),-.15+.21*Math.sin(a),.69],
        [x+.31*Math.cos(a+.23),-.15+.31*Math.sin(a+.23),.69],.021);
    }
    for(let j=0;j<6;j++) ring(j===3?gold:alloy,x,-.15,-1.2-j*.105,.5,.05);
    tube(orange,x,-.15,-1.9,.53,.55,.56);
    tube(alloy,x,-.15,-2.3,.4,.32,.48);
    ring(cyan,x,-.15,-2.46,.32,.04);
    const jet=oval(cyan,x,-.15,-2.47,.25,.25,.42);
    engines.push([jet,glow(parent,x,-.15,-2.77,0x40daff,2.4)]);
    parent=wingMount;
    rod(orange,[s*3.15,-.36,-.96],[s*3.29,.27,-1.78],.086);
    oval(s===1?red:cyan,s*3.29,.27,-1.78,.08,.08,.08);
    parent=hull;
    for(let j=0;j<5;j++){
      const z=.86-j*.12, r=1.19+.015*j;
      rod(black,[s*r*.974,r*.23,z],[s*r*.91,r*.42,z-.076],.034);
    }
    parent=pods.at(-1);
    for(let j=0;j<3;j++) {
      const z=-.68+j*.16;
      ring(j===1?gold:alloy,x,-.15,z,.555,.018);
    }
    parent=hull;
    rod(gold,[s*.8,-.85,1],[s*.85,-.94,-1.48],.05);
    for(let j=0;j<3;j++) oval(cyan,s*.55,-1.09,.3-j*.24,.13,.05,.056);
  }
  tube(alloy,0,0,-2.28,.69,.19);
  ring(cyan,0,0,-2.39,.5,.04);
  return {craft,parts,cockpit,canopy,sensor,pods,wings,ivory,orange,update(t,thrust,speech) {
    const beat=.5+.5*Math.sin(3*t+speech*2*Math.sin(6*t));
    iris.scale.setScalar(.13+.055*beat);
    light.scale.setScalar(1.7+beat*(.5+speech));
    engines.forEach(([jet,flare])=>{
      jet.scale.z=.4+thrust*1.2;
      flare.scale.setScalar(2.2+thrust*1.9+.16*beat);
    });
  }};
}
