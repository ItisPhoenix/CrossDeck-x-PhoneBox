// MIT. Extract the owner's original Charlie head locally; never commit the source model or generated bundle.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const [charlieApp, output] = process.argv.slice(2);
if (!charlieApp || !output) throw Error('Usage: node scripts/build-charlie-head.cjs <Charlie app directory> <local output directory>');
const source = path.join(charlieApp, 'public/character/charlie_full_detail.glb');
const buf = fs.readFileSync(source);
if (buf.toString('ascii',0,4)!=='glTF' || buf.readUInt32LE(4)!==2 || buf.readUInt32LE(8)!==buf.length) throw Error('Invalid GLB');
const n = buf.readUInt32LE(12);
if(buf.toString('ascii',16,20)!=='JSON' || buf.toString('ascii',24+n,28+n)!=='BIN\0') throw Error('Unexpected GLB chunks');
const src = JSON.parse(buf.toString('utf8',20,20+n));
const bin = buf.subarray(28+n);
const base = src.nodes.find(x=>x.name==='Charlie_R5_1_BaseMerged');
if (!base || base.skin==null) throw Error('Expected authored base mesh and skin');
const joints = src.skins[base.skin].joints;
const head = joints.findIndex(i=>src.nodes[i].name==='head');
const headJoints = new Set(joints.map((i,k)=>({name:src.nodes[i].name,k})).filter(x=>x.k===head || /^socket\.(antenna|beanie|cap|goggles|headphones|hood)$/.test(x.name)).map(x=>x.k));
if(head<0) throw Error('Missing head bone');
const meta = JSON.parse(fs.readFileSync(path.join(charlieApp,'public/character/metadata/face_presets.json'),'utf8'));
const controls = JSON.parse(fs.readFileSync(path.join(charlieApp,'public/character/metadata/face_controls.json'),'utf8'));
const counts={SCALAR:1,VEC2:2,VEC3:3,VEC4:4};
const sizes={5121:1,5123:2,5125:4,5126:4};
function read(i) {
 const a=src.accessors[i], v=src.bufferViews[a.bufferView], c=counts[a.type], s=sizes[a.componentType];
 if(!c||!s||(v&&v.buffer!==0)) throw Error('Unsupported accessor '+i);
 const scalar=(o,t)=>t===5126?bin.readFloatLE(o):t===5125?bin.readUInt32LE(o):t===5123?bin.readUInt16LE(o):bin.readUInt8(o);
 const offset=(v?.byteOffset||0)+(a.byteOffset||0), stride=v?.byteStride||c*s;
 const out=Array.from({length:a.count},(_,k)=>Array.from({length:c},(_,l)=>v?scalar(offset+k*stride+l*s,a.componentType):0));
 if(a.sparse){
  const sp=a.sparse, iv=src.bufferViews[sp.indices.bufferView], vv=src.bufferViews[sp.values.bufferView];
  const it=sp.indices.componentType, is=sizes[it];
  if(!is||it===5126||iv.buffer!==0||vv.buffer!==0)throw Error('Invalid sparse accessor');
  const io=(iv.byteOffset||0)+(sp.indices.byteOffset||0), vo=(vv.byteOffset||0)+(sp.values.byteOffset||0);
  for(let k=0;k<sp.count;k++){
   const idx=scalar(io+k*is,it);if(idx>=out.length)throw Error('Sparse index out of range');
   out[idx]=Array.from({length:c},(_,l)=>scalar(vo+(k*c+l)*s,a.componentType));
  }
 }
 return out;
}
const chunks=[], views=[], accessors=[], meshes=[], nodes=[];
let offset=0;
function add(data,type,component,target) {
 const c=counts[type], s=sizes[component], bytes=Buffer.alloc(data.length*c*s);
 for(let k=0;k<data.length;k++) for(let l=0;l<c;l++) {
  const v=data[k][l], o=(k*c+l)*s;
  if(!Number.isFinite(v)) throw Error('Nonfinite geometry');
  if(component===5126) bytes.writeFloatLE(v,o);
  else if(component===5123) bytes.writeUInt16LE(v,o);
  else bytes.writeUInt32LE(v,o);
 }
 const pad=(4-bytes.length%4)%4;
 views.push({buffer:0,byteOffset:offset,byteLength:bytes.length,...(target?{target}:{})});
 chunks.push(bytes,Buffer.alloc(pad)); offset+=bytes.length+pad;
 const a={bufferView:views.length-1,componentType:component,count:data.length,type};
 if(type==='VEC3') {
  a.min=[0,1,2].map(i=>data.reduce((x,y)=>Math.min(x,y[i]),Infinity));
  a.max=[0,1,2].map(i=>data.reduce((x,y)=>Math.max(x,y[i]),-Infinity));
 }
 accessors.push(a);return accessors.length-1;
}
function primitive(p, filter) {
 if(p.mode!==undefined&&p.mode!==4)throw Error('Not triangles');
 const a=p.attributes, pos=read(a.POSITION), indices=read(p.indices).map(x=>x[0]);
 let keep=null;
 if(filter){
  const j=read(a.JOINTS_0),w=read(a.WEIGHTS_0);
  keep=j.map((ids,i)=>ids.reduce((sum,id,k)=>sum+(headJoints.has(id)?w[i][k]:0),0)>.5);
 }
 const remap=new Map(), selected=[], idx=[];
 for(let i=0;i<indices.length;i+=3){
  const tri=indices.slice(i,i+3);
  if(keep && !tri.every(k=>keep[k]))continue;
  for(const k of tri){if(!remap.has(k)){remap.set(k,selected.length);selected.push(k);}idx.push([remap.get(k)]);}
 }
 if(!idx.length)return null;
 const copy=(i,t)=>add(selected.map(k=>t[k]),src.accessors[i].type,5126,34962);
 const attributes={};
 for(const key of ['POSITION','NORMAL','TEXCOORD_0'])if(a[key]!==undefined)attributes[key]=copy(a[key],key==='POSITION'?pos:read(a[key]));
 const result={attributes,indices:add(idx,'SCALAR',selected.length<=65535?5123:5125,34963),material:p.material,mode:4};
 if(p.targets)result.targets=p.targets.map(t=>Object.fromEntries(Object.entries(t).map(([k,i])=>[k,copy(i,read(i))])));
 return result;
}
const rootPrimitives=src.meshes[base.mesh].primitives.map(p=>primitive(p,true)).filter(Boolean);
if(rootPrimitives.length<5)throw Error('Head geometry incomplete');
meshes.push({name:'CharlieHeadOriginalGeometry',primitives:rootPrimitives});nodes.push({name:'CharlieHead',mesh:0});
const names=new Set(Object.values(meta).flat());
for(const node of src.nodes.filter(x=>names.has(x.name))){
 const old=src.meshes[node.mesh];
 const m={name:old.name,primitives:old.primitives.map(p=>primitive(p,false)).filter(Boolean)};
 if(old.extras)m.extras=old.extras;if(old.weights)m.weights=old.weights;
 meshes.push(m); nodes.push({name:node.name,mesh:meshes.length-1,...(node.translation?{translation:node.translation}:{}),...(node.rotation?{rotation:node.rotation}:{}),...(node.scale?{scale:node.scale}:{})});
}
if([...names].some(name=>!nodes.some(x=>x.name===name)))throw Error('Missing facial preset meshes');
const doc={asset:{version:'2.0',generator:'CrossDeck X PhoneBox local Charlie head exporter'},scene:0,scenes:[{nodes:nodes.map((_,i)=>i)}],nodes,meshes,materials:src.materials,extensionsUsed:src.extensionsUsed||[],accessors,bufferViews:views,buffers:[{byteLength:offset}]};
let json=Buffer.from(JSON.stringify(doc));json=Buffer.concat([json,Buffer.alloc((4-json.length%4)%4,32)]);
const hdr=Buffer.alloc(20);hdr.write('glTF');hdr.writeUInt32LE(2,4);hdr.writeUInt32LE(20+json.length+8+offset,8);hdr.writeUInt32LE(json.length,12);hdr.write('JSON',16);
const bh=Buffer.alloc(8);bh.writeUInt32LE(offset);bh.write('BIN\0',4);
const glb=Buffer.concat([hdr,json,bh,...chunks]);
fs.mkdirSync(output,{recursive:true});fs.writeFileSync(path.join(output,'charlie-head.glb'),glb);
const esbuild=require(path.join(charlieApp,'node_modules/esbuild'));
const runtime=fs.readFileSync(path.join(__dirname,'charlie-head-runtime.js'),'utf8');
const prefix='const CHARLIE_GLB='+JSON.stringify(glb.toString('base64'))+';const CHARLIE_FACES='+JSON.stringify(meta)+';const CHARLIE_CONTROLS='+JSON.stringify(controls)+';\n';
const bundled=esbuild.buildSync({stdin:{contents:prefix+runtime,resolveDir:charlieApp,sourcefile:'charlie-head-runtime.js'},bundle:true,format:'iife',target:'chrome83',minify:true,write:false,legalComments:'inline'}).outputFiles[0].text.replace(/<\/script/gi,'<\\/script');
const html='<style>html,body{margin:0;width:100%;height:100%;overflow:hidden;background:transparent}#charlie{width:100%;height:100%;display:block;position:relative}#charlie canvas{display:block;width:100%;height:100%}#charlie-status{position:absolute;bottom:4%;left:0;right:0;text-align:center;font:600 clamp(9px,3.8vh,16px) system-ui;color:#b9c8dd;pointer-events:none;letter-spacing:.03em}#charlie-error{position:absolute;inset:0;display:grid;place-items:center;text-align:center;color:#b9c8dd;font:12px system-ui}</style><div id="charlie" role="img" aria-label="Charlie Buddy 3D head"><div id="charlie-status">Charlie</div><div id="charlie-error">Loading Charlie…</div></div><script>'+bundled+'</script>';
fs.writeFileSync(path.join(output,'charlie-head-widget.html'),html,'utf8');
const digest=x=>crypto.createHash('sha256').update(x).digest('hex');
const manifest={sourceSha256:digest(buf),headSha256:digest(glb),headBytes:glb.length,htmlBytes:Buffer.byteLength(html),headPrimitives:rootPrimitives.length,headTriangles:rootPrimitives.reduce((s,p)=>s+accessors[p.indices].count/3,0),faceNodes:nodes.length-1,facePresets:Object.keys(meta),sourceModelNotIncluded:true};
fs.writeFileSync(path.join(output,'manifest.json'),JSON.stringify(manifest,null,2));
console.log(JSON.stringify(manifest,null,2));
