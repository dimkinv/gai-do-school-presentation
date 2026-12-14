const tau = 2*Math.PI;
const gold = '#ffd280';
const clamp = x => Math.max(0,Math.min(1,x));
const ease = x => clamp(x)**2*(3-2*clamp(x));

export function createAgentArt(ctx,glow) {
  const modules = [
    [1,-1,'M-11 0a11 11 0 1 0 11-11 M-5 0a5 5 0 1 0 5-5 M0 0L11-11 M6-11h5v5'],
    [-1,-1,'M-11-3a8 8 0 1 0 16 0a8 8 0 1 0-16 0 M3 3L11 11'],
    [1,1,'M-10-11H5V5H-10Z M-5 10H10V-5 M-6-6H1 M-6-1H-2'],
    [-1,1,'M-11 0a11 11 0 0 1 20-6 M9-12v6H3 M11 0a11 11 0 0 1-20 6 M-9 12V6H-3']
  ].map(([dx,dy,d])=>({dx,dy,icon:new Path2D(d)}));

  function arc(r,start,length,width,alpha,color=gold) {
    ctx.beginPath();
    ctx.arc(0,0,r,start,start+length);
    ctx.strokeStyle=color;
    ctx.globalAlpha=alpha;
    ctx.lineWidth=width;
    ctx.stroke();
  }
  function spark(x,y,size,alpha) {
    glow(x,y,4*size,'#ffac30',alpha*.72);
    ctx.globalAlpha=alpha;
    ctx.fillStyle='#fff3c4';
    ctx.beginPath();
    ctx.arc(x,y,size,0,tau);
    ctx.fill();
  }
  function pulse(r,angle,alpha) {
    for(let j=0;j<38;j++) {
      const a=angle-j*.014;
      spark(Math.cos(a)*r,Math.sin(a)*r,j===0?4:2,alpha*(1-j/38)**2);
    }
  }

  // Each quarter of the shell flies in along its own diagonal and locks in.
  function shell(stage,t,time) {
    const assembling=stage===2;
    const power=assembling ? ease((t-2.55)/.8) : 1;
    ctx.save();
    ctx.globalCompositeOperation='lighter';
    modules.forEach(({dx,dy,icon},i)=>{
      const progress=assembling ? ease((t-.35-i*.55)/.86) : 1;
      if(!progress) return;
      const a=Math.atan2(dy,dx);
      ctx.save();
      ctx.translate(dx*(1-progress)*290,dy*(1-progress)*190);
      ctx.rotate((1-progress)*dx*.8);
      arc(149,a-.72,1.44,2,progress*.88);
      arc(155,a-.65,1.3,5,progress*.24);
      arc(139,a-.75,1.5,1,progress*.6);
      for(let j=-7;j<=7;j++) arc(163,a+j*.09,.012,j%4===0?9:4,progress*.7);
      if(assembling) {
        ctx.translate(dx*134,dy*134);
        glow(0,0,49,'#ffb24d',progress*.28);
        arc(26,0,tau,1.6,progress);
        ctx.globalAlpha=progress;
        ctx.strokeStyle=gold;
        ctx.lineWidth=2;
        ctx.stroke(icon);
      }
      ctx.restore();
    });
    if(power>0) {
      arc(149,0,tau,9,.13*power);
      pulse(148,time*1.25,power);
      pulse(148,time*1.25+Math.PI,power);
      for(let j=0;j<100;j++) {
        const a=j*2.4+time*.25;
        const radius=149+Math.sin(time*1.3+j*4)*16;
        spark(radius*Math.cos(a),radius*Math.sin(a),1,power*.55);
      }
    }
    ctx.restore();
  }

  function cycle(t) {
    const alpha=ease((t-.52)/.6);
    arc(218,0,tau,1.8,alpha*.62);
    for(let i=0;i<4;i++) {
      ctx.save();
      ctx.rotate(Math.PI/4+i*Math.PI/2);
      ctx.translate(218,0);
      ctx.beginPath();
      ctx.moveTo(-7,-7);
      ctx.lineTo(0,9);
      ctx.lineTo(7,-7);
      ctx.strokeStyle=gold;
      ctx.stroke();
      ctx.restore();
    }
    pulse(218,-Math.PI/2+Math.max(0,t-1)*tau/7,alpha);
  }

  function connect(t) {
    const f=ease((t-1)/1.4);
    if(!f) return;
    ctx.save();
    ctx.translate(825,405);
    ctx.scale(-1,1);
    const path=new Path2D();
    path.moveTo(0,0);
    path.lineTo(511*f,0);
    ctx.strokeStyle=gold;
    ctx.shadowBlur=16;
    ctx.shadowColor=gold;
    ctx.lineWidth=2.4;
    ctx.globalAlpha=.75;
    ctx.stroke(path);
    ctx.shadowBlur=0;
    for(let i=0;i<90;i++) {
      const x=511*f-i*3;
      if(x<0) break;
      const offset=Math.sin(i*.28+t*4)*12*Math.sin(x/511*Math.PI);
      spark(x,offset,i===0?6:1.5,(1-i/90)*.9);
    }
    spark(511*f,0,6,1);
    ctx.restore();
  }
  return { shell, cycle, connect, spark };
}
