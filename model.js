import * as THREE from './vendor/three/build/three.module.js';

const slide = document.querySelector('.inside');
const canvas = slide.querySelector('canvas');
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const clamp = x => Math.max(0, Math.min(1, x));
const smooth = x => clamp(x) ** 2 * (3 - 2 * clamp(x));
const layers = 24;
const camera = new THREE.PerspectiveCamera(43, 16/9, .1, 100);
const scene = new THREE.Scene();
const gl = canvas.getContext('webgl2', { alpha: true, antialias: true });
const renderer = gl && new THREE.WebGLRenderer({ canvas, context: gl, alpha: true, antialias: true });
const ctx = !gl && canvas.getContext('2d');
if (renderer) {
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
  renderer.setSize(1280, 720, false);
}

// Batch the lattice and the moving light into two draw calls.
function batch(points) {
  const geometry = new THREE.BufferGeometry();
  const positions = new THREE.BufferAttribute(new Float32Array(24000 * 3), 3);
  const light = new THREE.BufferAttribute(new Float32Array(24000 * 2), 2);
  geometry.setAttribute('position', positions);
  geometry.setAttribute('light', light);
  const material = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `
      attribute vec2 light;
      varying float intensity;
      void main(){
        vec4 p = modelViewMatrix * vec4(position,1.);
        gl_Position = projectionMatrix * p;
        gl_PointSize = clamp(light.y * ${(renderer?.getPixelRatio() || 1).toFixed(2)} * 30. / -p.z, 1., 96.);
        intensity = light.x * smoothstep(.3, 3., -p.z);
      }`,
    fragmentShader: `
      varying float intensity;
      void main(){
        float a = intensity;
        ${points ? 'float r = length(gl_PointCoord - .5); a *= exp(-24.*r*r)*.32 + exp(-220.*r*r);' : ''}
        gl_FragColor = vec4(mix(vec3(.17,.76,.89),vec3(.78,1.,.81),min(intensity,1.)), a);
      }`
  });
  const mesh = points ? new THREE.Points(geometry, material) : new THREE.LineSegments(geometry, material);
  mesh.frustumCulled = false;
  scene.add(mesh);
  let n = 0;
  const v = new THREE.Vector3();
  return {
    add(x,y,z,a,size=1) {
      positions.setXYZ(n,x,y,z);
      light.setXY(n++,a,size);
    },
    flush() {
      geometry.setDrawRange(0,n);
      positions.needsUpdate = light.needsUpdate = true;
      // Use the same perspective and choreography when WebGL is unavailable.
      if (ctx) {
        for (let i=0; i<n; i++) {
          v.fromBufferAttribute(positions,i).applyMatrix4(camera.matrixWorldInverse);
          const depth = -v.z;
          if (depth < .3) continue;
          v.applyMatrix4(camera.projectionMatrix);
          const x = 640*(1+v.x), y = 360*(1-v.y);
          const a = light.getX(i);
          ctx.globalAlpha = clamp(a) * smooth((depth-.3)/2.7);
          if (points) {
            const r = Math.min(16, light.getY(i)*5/depth);
            ctx.fillStyle = a>.6 ? '#baffd8' : '#50cbdc';
            ctx.fillRect(x-r,y-r,r*2,r*2);
          } else if (i%2===0) {
            ctx.beginPath();
            ctx.moveTo(x,y);
          } else {
            ctx.lineTo(x,y);
            ctx.stroke();
          }
        }
      }
      n = 0;
    }
  };
}
const dots = batch(true), lines = batch(false);
const eye = new THREE.Vector3(-24,7,17);
const target = new THREE.Vector3(0,0,0);
const grid = Array.from({length: layers}, (_,k) =>
  Array.from({length: 17*13}, (_,i) => ({
    x: (i%17-8)*.42, y: (Math.floor(i/17)-6)*.42,
    z: 11.5-k, value: .5+.5*Math.sin(i*43.2+k*32.1+Math.cos(i*k)*7)
  })));

function draw(step, t) {
  const flight = step === 2;
  const progress = flight ? smooth(t/5.4) : step===4 ? clamp((t-.65)/1.5) : step===3 ? 1 : -1;
  const wave = progress*23;
  const zoom = step===1 ? 1-smooth(t/1.65) : 0;
  const enter = flight ? smooth(t/2.25) : 0;
  const exit = flight ? smooth((t-3.55)/1.85) : 0;
  const end = flight ? exit : step===3 ? 1 : step===4 ? 1-smooth(t/.75) : 0;
  const inside = enter-exit;
  camera.position.copy(eye);
  camera.position.lerp(new THREE.Vector3(0,0,21),zoom);
  camera.position.lerp(new THREE.Vector3(-.45, .32, 15.8-wave),inside);
  camera.position.lerp(new THREE.Vector3(-19,5,-25),end);
  if (step===4) camera.position.x -= 8*Math.sin(end*Math.PI);
  target.set(0,0,zoom*11.5);
  target.z += inside*(10-wave) - end*7;
  camera.lookAt(target);
  camera.updateMatrixWorld();
  canvas.style.opacity = step===3 ? .12 : step===4 ? .92-.83*smooth((t-2.12)/.65) : 1-zoom;
  if (ctx) {
    ctx.clearRect(0,0,1280,720);
    ctx.strokeStyle = '#76f7e5';
    ctx.globalCompositeOperation = 'lighter';
  }
  for (const [k,layer] of grid.entries()) {
    const active = Math.exp(-.66*(wave-k)**2);
    const z = 11.5-k;
    const corners = [[-3.65,-2.8],[3.65,-2.8],[3.65,2.8],[-3.65,2.8]];
    for (let j=0; j<8; j++) lines.add(...corners[Math.ceil(j/2)%4],z,.37+.6*active);
    for (const [i,p] of layer.entries()) {
      const power = (.16+.34*p.value + active*(.33+p.value)) * (1-.63*inside);
      dots.add(p.x,p.y,z,power,8+active*5);
      if (k===23 || i%5) continue;
      const q = grid[k+1][(i+Math.round(32*p.value)-16+layer.length)%layer.length];
      const strength = .035+.35*active;
      lines.add(p.x,p.y,z,strength);
      lines.add(q.x,q.y,z-1,strength);
      if (active>.01) {
        const f = (t*2+p.value)%1;
        dots.add(p.x+(q.x-p.x)*f,p.y+(q.y-p.y)*f,z-f,active,12);
      }
    }
  }
  if (flight) {
    const f = smooth(t/1.15);
    const burst = smooth((t-4.6)/.65);
    for (let i=0; i<540; i++) {
      const p = grid[0][i%221];
      const spread = Math.sin(i*123.45);
      if (f<1) dots.add((i%3-1)*3*(1-f)+p.x*f, 6*(1-f)+p.y*f+spread*f*(1-f)*6,11.5+4*(1-f),1-f,9);
      if (burst) dots.add(p.x*(1-burst)+spread*.22,p.y*(1-burst)+.2*Math.cos(i),-11.5-burst*3,burst*.58,16);
    }
  }
  lines.flush();
  dots.flush();
  renderer?.render(scene,camera);
}

let frame, timer, transfer;
function sync() {
  cancelAnimationFrame(frame);
  clearTimeout(timer);
  transfer?.cancel();
  if (deck.getCurrentSlide() !== slide) return;
  const step = slide.querySelectorAll('.fragment.visible').length;
  slide.dataset.step = step;
  slide.classList.toggle('chosen',step===4);
  slide.classList.remove('done');
  const still = motion.matches || window !== window.top;
  if (!step) { canvas.style.opacity = 0; return; }
  if (step===3) {
    const choose = () => {
      const from = slide.querySelector('.scores strong').getBoundingClientRect();
      slide.classList.add('chosen');
      const water = slide.querySelector('.water');
      const to = water.getBoundingClientRect();
      const scale = deck.getScale()*.74;
      if (!still) transfer = water.animate([
        {transform: `translate(${(from.x+from.width/2-to.x-to.width/2)/scale}px,${(from.y+from.height/2-to.y-to.height/2)/scale}px) scale(.75)`},
        {transform:'none'}
      ], {duration:750,easing:'ease-in-out'});
    };
    if (still) choose();
    else timer = setTimeout(choose,2000);
  }
  const duration = [0,1.65,5.4,0,2.8][step];
  const start = performance.now();
  function tick(now) {
    const t = still ? duration : Math.min(duration,(now-start)/1000);
    draw(step,t);
    if (step===4 && t>=2.15) slide.classList.add('done');
    if (t<duration) frame = requestAnimationFrame(tick);
  }
  tick(start);
}
for (const event of ['ready','slidechanged','fragmentshown','fragmenthidden']) deck.on(event,sync);
motion.addEventListener('change',sync);
if (deck.isReady()) sync();
