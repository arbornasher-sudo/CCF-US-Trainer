import {NodeIO} from '@gltf-transform/core';import {ALL_EXTENSIONS} from '@gltf-transform/extensions';import {MeshoptDecoder} from 'meshoptimizer';import fs from 'fs';
await MeshoptDecoder.ready;const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.decoder':MeshoptDecoder});
fs.mkdirSync('parts',{recursive:true});const idx={};
for(const L of ['skeleton','muscles','arteries','veins','nerves','organs']){const d=await io.read(`source/public/models/male/${L}.glb`);
for(const n of d.getRoot().listNodes()){const m=n.getMesh();if(!m)continue;const M=n.getWorldMatrix(),v=[],ix=[];let b=0;for(const p of m.listPrimitives()){const a=p.getAttribute('POSITION'),e=[];for(let i=0;i<a.getCount();i++){a.getElement(i,e);v.push(M[0]*e[0]+M[4]*e[1]+M[8]*e[2]+M[12],M[1]*e[0]+M[5]*e[1]+M[9]*e[2]+M[13],M[2]*e[0]+M[6]*e[1]+M[10]*e[2]+M[14])}for(const q of p.getIndices().getArray())ix.push(q+b);b+=a.getCount()}
fs.writeFileSync(`parts/${n.getName()}.v`,Buffer.from(new Float32Array(v).buffer));fs.writeFileSync(`parts/${n.getName()}.i`,Buffer.from(new Uint32Array(ix).buffer));idx[n.getName()]=L}}
fs.writeFileSync('parts/idx.json',JSON.stringify(idx));console.log(Object.keys(idx).length)
