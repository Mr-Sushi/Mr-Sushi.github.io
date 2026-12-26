// The desk by the window: the soft picture of the room far behind, the wood, the sun through the panes, and what shiny things mirror
import * as T from 'three';
import * as C from './case.js';
import * as X from './tex.js';
import {MARK} from './mark.js';
// from light to screen: true colours up to the bright parts, which then roll off softly
T.ShaderChunk.tonemapping_pars_fragment=T.ShaderChunk.tonemapping_pars_fragment.replace('vec3 CustomToneMapping( vec3 color ) { return color; }','vec3 CustomToneMapping(vec3 c){c*=toneMappingExposure;float l=max(c.r,max(c.g,c.b)),t=.6,m=l>t?t+(1.-t)*(1.-exp(-(l-t)/(1.-t)*.72)):l;c*=m/max(l,1e-5);return mix(c,vec3(m),1.-1./(.12*(l-m)+1.));}');
const bitmap=async f=>{const r=await fetch(f+MARK);if(!r.ok)throw new Error(f+' '+r.status);return createImageBitmap(await r.blob(),{colorSpaceConversion:'none',premultiplyAlpha:'none'})};
export async function room(R,scene,info,base=''){
 R.toneMapping=T.CustomToneMapping;R.toneMappingExposure=.62;R.shadowMap.enabled=true;R.shadowMap.type=T.PCFShadowMap;
 const [env,far]=await Promise.all([bitmap(base+'env.jpg'),bitmap(base+'room.jpg')]);
 {const c=document.createElement('canvas'),w=c.width=env.width,h=c.height=env.height,g=c.getContext('2d');g.drawImage(env,0,0);const d=g.getImageData(0,0,w,h).data,f=new Uint16Array(w*h*4),one=T.DataUtils.toHalfFloat(1);for(let y=0;y<h;y++)for(let x=0;x<w;x++){const a=(y*w+x)*4,b=((h-1-y)*w+x)*4;for(let k=0;k<3;k++)f[b+k]=T.DataUtils.toHalfFloat((d[a+k]/255)**2*3);f[b+3]=one}
  const t=new T.DataTexture(f,w,h,T.RGBAFormat,T.HalfFloatType);t.mapping=T.EquirectangularReflectionMapping;t.minFilter=t.magFilter=T.LinearFilter;t.needsUpdate=true;const pm=new T.PMREMGenerator(R);scene.environment=pm.fromEquirectangular(t).texture;t.dispose()}
 // the desk, 240 x 159 cm, a little more of it in front of the case than behind
 const desk=new T.Mesh(new T.PlaneGeometry(240,159),C.lit(new T.MeshStandardMaterial(),1,{wood:{value:X.wood(R,Math.min(2048,R.capabilities.maxTextureSize))}}));desk.rotation.x=-Math.PI/2;desk.position.z=15.5;desk.receiveShadow=true;scene.add(desk);
 const edge=new T.Mesh(new T.BoxGeometry(240,3.5,159),new T.MeshStandardMaterial({color:'#8d6239',roughness:.6}));edge.position.set(0,-1.77,15.5);scene.add(edge);
 // the sun, low and from the left, in front of the case
 const s=info.sun,dir=new T.Vector3(s[0],s[2],-s[1]).normalize(),sun=new T.SpotLight();sun.color.setRGB(...info.sunl);sun.decay=0;sun.angle=Math.atan(78/300);sun.penumbra=.05;const at=new T.Vector3(2,0,6);sun.position.copy(at).addScaledVector(dir,300);sun.target.position.copy(at);
 sun.castShadow=true;sun.shadow.mapSize.setScalar(Math.min(R.capabilities.maxTextureSize,2048));Object.assign(sun.shadow.camera,{near:180,far:420});sun.shadow.radius=2.4;sun.shadow.bias=-.0002;sun.shadow.normalBias=.03;sun.map=X.panes();scene.add(sun,sun.target);
 // the room itself: one round picture, taken from where the case stands and laid on the walls, so that it moves as walls do
 const bt=new T.Texture(far);bt.colorSpace=T.SRGBColorSpace;bt.flipY=false;bt.wrapS=T.RepeatWrapping;bt.generateMipmaps=false;bt.minFilter=T.LinearFilter;bt.needsUpdate=true;
 const back=new T.Mesh(new T.BoxGeometry(480,264,386),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,toneMapped:false,uniforms:{m:{value:bt}},vertexShader:'varying vec3 p;void main(){vec4 w=modelMatrix*vec4(position,1.);p=w.xyz-vec3(0.,26.,0.);gl_Position=projectionMatrix*viewMatrix*w;}',fragmentShader:'varying vec3 p;uniform sampler2D m;void main(){vec3 d=normalize(p);gl_FragColor=vec4(textureLod(m,vec2(atan(d.x,-d.z)/6.2831853+.5,.5-asin(d.y)/3.14159265),0.).rgb,1.);\n#include <colorspace_fragment>\n}'}));back.position.set(0,56,127);back.renderOrder=-1;scene.add(back);
 return{desk,sun,back,edge}}
