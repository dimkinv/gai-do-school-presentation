import { Vector3, Euler, Matrix4 } from './vendor/three/build/three.module.js';

const tau = Math.PI*2;
const mint = '#91ffda';
const clamp = x => Math.min(1,Math.max(0,x));
const smooth = x => clamp(x)**2*(3-2*clamp(x));

// Project a rotating, rippling shell of latitude rings onto the slide.
const points = Array.from({length: 36*108},(_,i)=>{
  const lat = (Math.floor(i/108)-17.5)*Math.PI/36;
  const lon = i%108*tau/108;
  return {
    pos:new Vector3(Math.cos(lat)*Math.cos(lon),Math.sin(lat),Math.cos(lat)*Math.sin(lon)),
    wave:lon*4+lat*6, size: .7+.3*Math.sin(i*32.71)
  };
});
const rotation = new Matrix4(), v = new Vector3();
export function createOrb(canvas) {
  const ctx = canvas.getContext('2d');
  const ratio = Math.min(devicePixelRatio, 1.5);
  canvas.width = 1280*ratio;
  canvas.height = 720*ratio;
  canvas.style.width = '1280px';
  canvas.style.height = '720px';
  ctx.scale(ratio,ratio);
  function glow(x,y,r,color,opacity) {
    ctx.globalAlpha = opacity;
    const g = ctx.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,color);
    g.addColorStop(1,'transparent');
    ctx.fillStyle = g;
    ctx.fillRect(x-r,y-r,2*r,2*r);
  }
  function orb(x,y,r,t,energy) {
    ctx.save();
    glow(x,y,r*1.75,mint,.14+energy*.13);
    const spin = t*.24 + energy*.4;
    rotation.makeRotationFromEuler(new Euler(.34+.25*Math.sin(t*.42),spin,-.46));
    ctx.translate(x,y);
    ctx.scale(r/130,r/130);
    ctx.globalCompositeOperation = 'lighter';
    for (const p of points) {
      v.copy(p.pos).applyMatrix4(rotation);
      const wave = Math.sin(p.wave+t*1.8);
      const perspective = 116*(1+.09*wave+energy*.06)/(1-v.z*.22);
      const radius = Math.hypot(v.x,v.y)*perspective;
      const alpha = smooth((radius-47)/55)*(.57+.3*v.z+.12*wave);
      if (alpha<.025) continue;
      ctx.globalAlpha = alpha;
      ctx.fillStyle = wave>.35 ? '#a9ffce' : '#47cedf';
      const size = (2.1+.7*v.z+energy)*p.size;
      ctx.fillRect(v.x*perspective,v.y*perspective,size,size);
    }
    for (let j=0;j<3;j++) {
      ctx.save();
      ctx.rotate(j*1.08+spin*.52);
      ctx.beginPath();
      ctx.ellipse(0,0,164,68+12*Math.sin(t+j),0,0,tau);
      ctx.strokeStyle = mint;
      ctx.globalAlpha = .32;
      ctx.stroke();
      const angle = t*(.76+j*.15)+j*2;
      const px = 164*Math.cos(angle), py = (68+12*Math.sin(t+j))*Math.sin(angle);
      glow(px,py,15,mint,.78);
      glow(px,py,4,'white',1);
      ctx.restore();
    }
    ctx.restore();
  }

  return { ctx, glow, orb };
}
