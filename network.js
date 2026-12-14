import { cloud, palette } from './galaxy.js';

const tau = 2*Math.PI;
const clamp = x => Math.max(0,Math.min(1,x));
const ease = x => clamp(x)**2*(3-2*clamp(x));
const mix = (a,b,p) => a+(b-a)*p;
const colors = [palette[2],palette[3],palette[0],palette[1],palette[4],palette[5]];

// Each little map starts with three points. Its points move into nearby
// communities, where a few shared nodes link the communities together.
const groups = 18;
const triples = 144;
const centers = Array.from({length:groups},(_,i)=>{
  const a=i*2.4, r=Math.sqrt(i/groups);
  return [Math.cos(a)*r*487,Math.sin(a)*r*273,Math.sin(i*4)*165];
});
const nodes = Array.from({length:triples*3},(_,i)=>{
  const p=cloud[i], group=i%groups;
  const [x,y,z]=centers[group];
  const radius=i<groups ? 0 : 28+p.delay*88;
  return {
    color:colors[group%6], radius:i<groups ? 8 : 1.7+p.size,
    x:x+Math.cos(p.angle)*radius, y:y+Math.sin(p.angle)*radius*.74,
    z:z+Math.sin(p.distance)*radius, u:0, v:0
  };
});
const edges=[];
for(let i=1;i<nodes.length;i++){
  if(i<groups){
    const nearest=centers.slice(0,i).map(([x,y],j)=>({j,d:Math.hypot(x-centers[i][0],y-centers[i][1])}));
    for(const {j} of nearest.sort((a,b)=>a.d-b.d).slice(0,2)) edges.push([i,j]);
  } else {
    edges.push([i,i%groups]);
    if(i>=groups*2) edges.push([i,i-groups]);
  }
}

// The agent camera follows the same world-space graph as slides 7 and 8.
export const graphPoints = nodes.map(({x,y,z,radius,color})=>({x,y:-y,z,radius,color}));
export const graphLinks = edges;
export function createNetwork(ctx,glow) {
  function line(a,b,color,opacity,width=1) {
    ctx.strokeStyle=color;
    ctx.lineWidth=width;
    ctx.globalAlpha=clamp(opacity);
    ctx.beginPath();
    ctx.moveTo(a.u,a.v);
    ctx.lineTo(b.u,b.v);
    ctx.stroke();
  }
  function point(x,y,r,color,alpha) {
    ctx.fillStyle=color;
    ctx.globalAlpha=clamp(alpha);
    ctx.beginPath();
    ctx.arc(x,y,r,0,tau);
    ctx.fill();
  }

  const page=new Path2D('M-9-12H3L9-6V12H-9Z M-5-3H4 M-5 2H4 M-5 7H1');
  return function network(stage,t,time) {
    const gathering=stage===4;
    const reveal=stage===3 ? ease(t/3.5) : 1;
    const pull=stage===5 ? ease(t/1.75) : 0;
    const formed=stage===3 ? 0 : gathering ? ease(t/6.6) : 1;
    const angle=.33*Math.sin(time*.21)+tau*formed;
    const c=Math.cos(angle),s=Math.sin(angle);
    const centerX=mix(640,365,pull);
    const zoom=.92-.32*pull;
    ctx.save();
    ctx.globalCompositeOperation='lighter';
    for(let i=0;i<nodes.length;i++){
      const n=nodes[i], j=Math.floor(i/3), slot=i%3, p=cloud[j];
      const appear=j===0 ? 1 : ease((reveal-p.delay*.63)/.16);
      const arrive=j===0 ? 1 : ease((reveal-p.delay*.63-.14)/.22);
      const shrink=j===0 && stage===3 ? 1-ease(t/1.3) : 0;
      const spin=j*2.4+time*.048;
      const radius=Math.sqrt(j/triples)*(.8+.2*appear);
      const offset=(1-slot)*mix(23,420,shrink)*arrive;
      const x0=640+Math.cos(spin)*radius*644+offset;
      const y0=360-14*shrink+Math.sin(spin)*radius*334+Math.sin(spin*3)*offset*.38*(1-shrink);
      if(slot===1 && appear>0 && arrive<1) {
        ctx.save();
        ctx.translate(x0,y0);
        ctx.globalAlpha=appear*(1-arrive);
        ctx.strokeStyle='#b9edf4';
        ctx.lineWidth=1.6;
        ctx.stroke(page);
        ctx.restore();
      }
      const depth=n.z*c-n.x*s;
      const perspective=1500/(1500-depth);
      const f=stage===3 ? 0 : gathering ? ease((t-p.delay*1.6)/4.4) : 1;
      const arc=Math.sin(f*Math.PI);
      const targetX=centerX+(n.x*c+n.z*s)*zoom*perspective;
      const targetY=360+(n.y+depth*.09)*zoom*perspective;
      n.u=mix(x0,targetX,f)+arc*(y0-360)*.57;
      n.v=mix(y0,targetY,f)-arc*(x0-640)*.29;
      n.size=mix(3.4+shrink*26,n.radius*perspective*zoom,f);
      n.alpha=arrive*mix(.85,clamp(perspective*.88),f);
      n.ink=f<.48 ? colors[slot] : n.color;
    }
    if(formed<.5) {
      for(let i=0;i<nodes.length;i+=3) {
        for(let k=i;k<i+2;k++) line(nodes[k],nodes[k+1],'#b4efff',nodes[k].alpha*(.56-formed*1.12),1.2);
      }
    }
    if(formed>0) {
      for(const [i,j] of edges) {
        const a=nodes[i],b=nodes[j];
        const bridge=i<groups;
        const lit=stage===5 ? 1 : ease((t-2.2-cloud[i].delay*2.7)/1.4);
        if(!lit) continue;
        const end={u:mix(a.u,b.u,lit),v:mix(a.v,b.v,lit)};
        const strength=bridge ? .52 : j<groups ? .34 : .16;
        line(a,end,bridge?'#c9f5ff':a.color,lit*strength,bridge?1.8:1);
        if(bridge || i%11===0) {
          const f=(time*.26+i*.31+j*.22)%1;
          point(mix(a.u,end.u,f),mix(a.v,end.v,f),1.9,'#ffffff',lit*.86);
        }
      }
    }
    for(const n of nodes) {
      if(n.alpha===0) continue;
      glow(n.u,n.v,n.size*4.7,n.ink,n.alpha*.36);
      point(n.u,n.v,n.size,n.ink,n.alpha);
      if(n.size>5) point(n.u,n.v,n.size*.5,'#ffffff',n.alpha);
    }
    ctx.restore();
    return nodes;
  };
}
