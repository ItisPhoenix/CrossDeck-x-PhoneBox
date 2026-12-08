import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const root=document.getElementById('charlie'), status=document.getElementById('charlie-status'), error=document.getElementById('charlie-error');
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
let work=[], known=false, previous=new Map(), finished=0, waiting=false, load=0, maxQuota=0, touch=0, dataAt=0;
let renderer, scene, camera, pivot, faceNodes=[], preset='', visible=true, raf=0, last=0, disposed=false;
const now=()=>performance.now();
function showError(message){error.textContent=message;error.style.display='grid';status.textContent='Charlie';}
function setFace(name){
 if(preset===name)return;preset=name;
 const allowed=new Set(CHARLIE_FACES[name]||CHARLIE_FACES.idle);
 faceNodes.forEach(n=>{n.visible=allowed.has(n.name);});
}
function mood(t){
 if(t-touch<1500 && touch>0)return ['happy','Charlie'];
 if(!known||t-dataAt>20000)return ['idle','Charlie · waiting for data'];
 if(waiting||work.some(s=>s.status==='waiting'))return ['alert','Approval pending'];
 if(load>=90||maxQuota>=95)return ['concerned','Attention needed'];
 if(work.some(s=>s.status==='busy'||s.status==='shell'))return ['working','AI working'];
 if(finished>0&&t-finished<8000)return ['happy','Task complete'];
 return ['idle','Charlie'];
}
function layout(){
 if(!renderer||!camera||!pivot)return;
 const w=root.clientWidth,h=root.clientHeight;if(w<1||h<1)return;
 renderer.setSize(w,h,false);
 const ratio=w/h, radius=Math.max(1, pivot.userData.height/(1.6),pivot.userData.width/(1.65*ratio));
 camera.left=-radius*ratio;camera.right=radius*ratio;camera.top=radius;camera.bottom=-radius;
 camera.updateProjectionMatrix();renderer.render(scene,camera);
}
function frame(t){
 raf=0;if(disposed||!visible||document.hidden||!renderer||!pivot)return;
 if(t-last>=33||reduced){
  const [name,label]=mood(t);setFace(name);status.textContent=label;
  const angle=reduced?0:Math.sin(t/1800)*0.035;
  pivot.rotation.y=angle+(name==='working'&&!reduced?Math.sin(t/800)*0.035:0);
  pivot.rotation.x=reduced?0:Math.sin(t/2700)*0.018;
  if(!reduced&&name==='idle'){
   const blink=Math.max(0,1-Math.abs((t%5300)-2500)/95);
   for(const key of ['eyeL','eyeR']){
    const ctl=CHARLIE_CONTROLS[key], n=faceNodes.find(x=>x.name===ctl.object);
    if(n)n.traverse(m=>{const i=m.morphTargetDictionary?.Blink;if(i!==undefined&&m.morphTargetInfluences)m.morphTargetInfluences[i]=blink;});
   }
  }
  renderer.render(scene,camera);last=t;
 }
 if(!reduced)raf=requestAnimationFrame(frame);
}
function wake(){if(!raf&&!disposed&&visible&&!document.hidden&&renderer)raf=requestAnimationFrame(frame);}
function pause(){if(raf)cancelAnimationFrame(raf);raf=0;}
root.addEventListener('pointerdown',()=>{touch=now();wake();});
document.addEventListener('visibilitychange',()=>document.hidden?pause():wake());
const io=new IntersectionObserver(es=>{visible=es.some(e=>e.isIntersecting);visible?wake():pause();});
io.observe(root);
const ro=new ResizeObserver(()=>{layout();wake();});ro.observe(root);
const bridge=window.phonebox;
if(bridge){
 bridge.on('work',v=>{
  if(!v||!Array.isArray(v.sessions))return;
  work=v.sessions;known=true;dataAt=now();
  for(const s of work)if((previous.get(s.id)==='busy'||previous.get(s.id)==='shell')&&s.status==='idle')finished=now();
  previous=new Map(work.map(s=>[s.id,s.status]));
  waiting=work.some(s=>s.status==='waiting');wake();
 });
 bridge.on('state',v=>{
  if(v&&v.pc){known=true;dataAt=now();load=Number(v.pc.cpu)||0;}wake();
 });
 bridge.on('quotas',v=>{
  maxQuota=0;for(const p of v?.providers||[])for(const l of p?.limits||[])if(Number.isFinite(l.percent))maxQuota=Math.max(maxQuota,l.percent);wake();
 });
}
window.addEventListener('pagehide',()=>{
 disposed=true;pause();io.disconnect();ro.disconnect();
 if(scene)scene.traverse(n=>{if(n.geometry)n.geometry.dispose();if(n.material){const ms=Array.isArray(n.material)?n.material:[n.material];ms.forEach(m=>m.dispose());}});
 if(renderer)renderer.dispose();
});
try{
 renderer=new THREE.WebGLRenderer({alpha:true,antialias:true,powerPreference:'low-power'});
 renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.5));
 renderer.setClearColor(0,0);renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.25;
 renderer.outputColorSpace=THREE.SRGBColorSpace;
 root.insertBefore(renderer.domElement,status);
 renderer.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();pause();showError('3D context lost');});
 renderer.domElement.addEventListener('webglcontextrestored',()=>{error.style.display='none';layout();wake();});
 scene=new THREE.Scene();camera=new THREE.OrthographicCamera(-1,1,1,-1,.01,100);camera.position.set(0,0,10);
 scene.add(new THREE.HemisphereLight(0xe8efff,0x534875,2.5));
 for(const [color,intensity,position] of [[0xffffff,3,[4,6,7]],[0x90b8ff,1.8,[-5,1,5]],[0xc7aaff,2,[2,4,-5]]]){
  const l=new THREE.DirectionalLight(color,intensity);l.position.set(...position);scene.add(l);
 }
 const raw=Uint8Array.from(atob(CHARLIE_GLB),c=>c.charCodeAt(0));
 new GLTFLoader().parse(raw.buffer,'',gltf=>{
  if(disposed)return;
  const model=gltf.scene, base=model.getObjectByName('CharlieHead');
  if(!base){showError('Charlie head missing');return;}
  const bounds=new THREE.Box3().setFromObject(base),center=bounds.getCenter(new THREE.Vector3()),size=bounds.getSize(new THREE.Vector3());
  pivot=new THREE.Group();pivot.userData={width:size.x,height:size.y};model.position.sub(center);pivot.add(model);scene.add(pivot);
  const names=new Set(Object.values(CHARLIE_FACES).flat());
  model.traverse(n=>{if(names.has(n.name))faceNodes.push(n);});setFace('idle');error.style.display='none';
  layout();wake();root.dataset.ready='true';
 },()=>showError('Unable to load Charlie head'));
}catch(e){showError('3D requires WebGL 2');}
