import * as T from './vendor/three/build/three.module.js';

export function texture(w,h,paint) {
  const surface=document.createElement('canvas');
  surface.width=w; surface.height=h;
  paint(surface.getContext('2d'));
  const map=new T.CanvasTexture(surface);
  map.colorSpace=T.SRGBColorSpace;
  map.anisotropy=4;
  return map;
}

export function flightScene(canvas,gl) {
  const renderer=new T.WebGLRenderer({canvas,context:gl,alpha:true,antialias:true});
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));
  renderer.setSize(1280,720,false);
  const scene=new T.Scene();
  const camera=new T.PerspectiveCamera(39.6,16/9,.1,120);
  camera.position.z=10;
  scene.add(new T.HemisphereLight(0xd9f3ff,0x546991,1.15));
  for(const [color,power,x,y,z] of [[0xffedcc,2.45,-4,6,3],[0x62cdff,3,2,3,-4],[0xff8c3e,2.8,-4,1,-4]]) {
    const light=new T.DirectionalLight(color,power);
    light.position.set(x,y,z); scene.add(light);
  }
  const halo=texture(256,256,c=>{
    const g=c.createRadialGradient(128,128,0,128,128,128);
    for(const [p,a] of [[0,1],[.12,.6],[.28,.2],[.52,.06],[1,0]]) g.addColorStop(p,'rgba(255,255,255,'+a+')');
    c.fillStyle=g; c.fillRect(0,0,256,256);
  });
  function glow(parent,x,y,z,color,size) {
    const flare=new T.Sprite(new T.SpriteMaterial({map:halo,color,depthWrite:false,blending:T.AdditiveBlending}));
    parent.add(flare);
    flare.position.set(x,y,z); flare.scale.setScalar(size);
    return flare;
  }
  return {renderer,scene,camera,glow,halo};
}
