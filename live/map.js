// Project a gently rotating star field onto Reveal's fixed 1280 x 720 stage.
const palette=['#91ffda','#ffd280','#bfa1ff','#7fdbff','#ffaab5','#beef7f','#e1d6be'];
const turn=Math.PI*2, gold=2.39996323;
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
function disk(ctx,x,y,r,color){
  ctx.fillStyle=color;ctx.beginPath();ctx.arc(x,y,r,0,turn);ctx.fill();
}
function glow(ctx,x,y,r,color){
  const g=ctx.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,color+'60');g.addColorStop(1,color+'00');
  disk(ctx,x,y,r,g);
}
function stroke(c,a,b,color){
  c.strokeStyle=color;c.beginPath();c.moveTo(a.x,a.y);c.lineTo(b.x,b.y);c.stroke();
}
const groupCenters={
  1:[[420,305]],
  2:[[238,245],[605,380]],
  3:[[204,255],[600,221],[395,490]],
  4:[[226,203],[618,194],[219,467],[612,473]],
  5:[[168,202],[428,201],[684,202],[285,468],[562,463]],
  6:[[159,195],[425,210],[688,188],[165,459],[423,473],[688,449]],
  7:[[156,184],[423,167],[687,184],[423,343],[154,491],[423,524],[689,491]]
};
const dust=Array.from({length:370},(_,i)=>{
  const a=i*gold, r=Math.sqrt((i+.5)/370);
  return [Math.cos(a)*r,Math.sin(a)*r,Math.cos(i*1.7)*.48];
});
function spread(i,n,rx,ry){
  const a=i*gold+.25,r=Math.sqrt((i+.35)/n);
  return [Math.cos(a)*r*rx,Math.sin(a)*r*ry];
}
export function createMap(canvas,layer,choose){
  const c=canvas.getContext('2d');
  c.scale(2,2);
  let nodes=[],hubs=[],mode='',frame=0,selected=[],start=0,hover=0;
  const xy=event=>{
    const b=canvas.getBoundingClientRect();
    return [(event.clientX-b.left)*1280/b.width,(event.clientY-b.top)*720/b.height];
  };
  function hit(event){
    const [x,y]=xy(event);
    return nodes.find(n=>Math.hypot(n.x-x,n.y-y)<22)?.id;
  }
  canvas.onpointermove=e=>{
    hover=hit(e);canvas.style.cursor=mode==='graph'&&hover?'pointer':'default';
  };
  canvas.onpointerleave=()=>hover=0;
  canvas.onclick=e=>{const id=hit(e);if(id&&mode==='graph')choose(id)};
  function configure(phase,items,focus,ids=[]){
    mode=phase;selected=ids;start=performance.now();
    const map=mode==='graph',old=new Map(nodes.map(n=>[n.id,n]));
    const visible=focus?items.filter(x=>[x.topic,x.link].includes(focus)):items;
    layer.replaceChildren();
    const topics=focus?[focus]:map?[...new Set(items.map(i=>i.topic))]:[];
    hubs=topics.map((topic,i)=>{
      const [x,y]=groupCenters[topics.length][i],color=palette[i];
      const label=document.createElement('button');
      label.textContent=topic;label.style.cssText='left:'+x+'px;top:'+y+'px;color:'+color;
      label.onclick=()=>choose(topic);layer.append(label);
      return {x,y,color,topic};
    });
    nodes=visible.map((item,i)=>{
      const hub=focus?hubs[0]:hubs.find(h=>h.topic===item.topic);
      let tx,ty;
      if(hub){
        const group=focus?visible:visible.filter(n=>n.topic===item.topic),j=group.indexOf(item);
        const a=focus?turn*j/group.length+.5:j*gold+.7,r=68+Math.sqrt(j)*19;
        tx=hub.x+Math.cos(a)*(focus?276:r*1.19);ty=hub.y+Math.sin(a)*(focus?185:r);
      }else{
        const [dx,dy]=spread(i,map?visible.length:Math.max(10,visible.length),map?348:282,map?231:116);
        tx=(map?420:854)+dx;ty=(map?328:470)+dy;
      }
      const prev=old.get(item.id);
      return {...item,tx,ty,x:prev?.x??(map?420:850),y:prev?.y??(map?333:455),
        color:palette[(item.id-1)%6],hub,other:focus?null:hubs.find(h=>h.topic===item.link)};
    });
    // Reserve space for labels, including a heavily unbalanced class.
    for(let step=0;step<85;step++){
      for(const [i,a] of nodes.entries()){
        for(const b of nodes.slice(i+1)){
          const dx=a.tx-b.tx,dy=a.ty-b.ty,d=Math.hypot(dx,dy)||.01;
          if(d<45){const k=(45-d)/d*.51;a.tx+=k*dx;a.ty+=k*dy;b.tx-=k*dx;b.ty-=k*dy}
        }
        for(const h of hubs){
          const dx=a.tx-h.x,dy=a.ty-h.y;
          if(Math.abs(dx)<98 && Math.abs(dy)<51){
            if(98-Math.abs(dx)<51-Math.abs(dy))a.tx=h.x+Math.sign(dx||1)*98;
            else a.ty=h.y+Math.sign(dy||1)*51;
          }
        }
        if(map){a.tx=Math.max(45,Math.min(793,a.tx));a.ty=Math.max(99,Math.min(577,a.ty))}
        else a.ty=Math.max(355,Math.min(592,a.ty));
      }
    }
    if(!frame)frame=requestAnimationFrame(draw);
  }
  let last=0;
  function draw(now){
    frame=requestAnimationFrame(draw);
    if(now-last<30)return;
    const dt=Math.min(64,now-last);last=now;
    const t=reduced.matches?0:now/1000;
    const map=mode==='graph',busy=mode==='busy';
    const cover=!map&&!busy&&!nodes.length&&mode!=='open';
    const cx=map?419:cover||busy?909:852,cy=map?332:cover||busy?340:448;
    c.clearRect(0,0,1280,720);
    const angle=t*.106,cs=Math.cos(angle),sn=Math.sin(angle);
    for(const [x,y,z] of dust){
      const depth=z*cs+x*sn,scale=1/(1+depth*.48);
      const px=(x*cs-z*sn)*scale*(map?408:285),py=y*scale*(map?253:133);
      disk(c,cx+px,cy+py,.95*scale,depth>0?'#8cb6de49':'#a4eedd92');
    }
    if(cover){
      const points=Array.from({length:23},(_,i)=>{
        const a=i*gold, r=240*Math.sqrt(i/23), depth=Math.sin(a)*r;
        return {x:cx+r*Math.cos(a+t*.052),y:cy+depth*.76+Math.cos(a+t*.29)*24};
      });
      for(const [i,p] of points.entries()){
        const near=points.slice(0,i).sort((a,b)=>Math.hypot(a.x-p.x,a.y-p.y)-Math.hypot(b.x-p.x,b.y-p.y));
        for(const other of near.slice(0,2))stroke(c,p,other,'#b89fff70');
      }
      for(const [i,p] of points.entries()){
        const color=i%3?'#b996ff':'#91ffda';
        glow(c,p.x,p.y,i?38:98,color);disk(c,p.x,p.y,i?4+i%5:14,color);disk(c,p.x,p.y,i?2:6,'#ffffff');
      }
    }
    const elapsed=now-start;
    for(const n of nodes){
      const ease=reduced.matches?1:1-Math.exp(-dt/(map?258:180));
      const inner=n.id>28;
      const a=inner?(n.id-29)*turn/(nodes.length-28)-t*.55:n.id*turn/Math.min(nodes.length,28)+t*.48;
      const dx=busy?cx+(inner?142:236)*Math.cos(a):n.tx+Math.sin(t+n.id)*2;
      const dy=busy?cy+(inner?119:201)*Math.sin(a):n.ty+Math.cos(t*.85+n.id)*2;
      n.x+=(dx-n.x)*ease;n.y+=(dy-n.y)*ease;
    }
    for(const hub of hubs)glow(c,hub.x,hub.y,99,hub.color);
    c.lineWidth=1.65;
    for(const n of nodes){
      if(!n.hub)continue;
      const strong=selected.includes(n.id)||hover===n.id;
      c.globalAlpha=(reduced.matches?1:Math.min(1,elapsed/780))*(strong?1:selected.length?.14:.59);
      stroke(c,n,n.hub,n.hub.color);
      if(n.other){
        c.setLineDash([5,6]);stroke(c,n,n.other,n.other.color);c.setLineDash([]);
      }
      c.globalAlpha=1;
    }
    c.textAlign='center';c.textBaseline='middle';c.font='750 18px Heebo, Arial';
    for(const n of nodes){
      const lit=selected.includes(n.id)||n.id===hover;
      c.globalAlpha=selected.length&&!lit?.42:1;
      glow(c,n.x,n.y,lit?52:33,n.color);
      if(lit){disk(c,n.x,n.y,24,'#ffffff');disk(c,n.x,n.y,22,'#061217')}
      disk(c,n.x,n.y,lit?19:16,n.color);
      c.fillStyle='#0b1c20';c.fillText(n.id,n.x,n.y+1);
      c.globalAlpha=1;
    }
  }
  return {configure,stop(){cancelAnimationFrame(frame);frame=0}};
}
