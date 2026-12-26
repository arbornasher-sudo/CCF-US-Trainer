import {NodeIO} from '@gltf-transform/core';import {ALL_EXTENSIONS} from '@gltf-transform/extensions';import {MeshoptDecoder} from 'meshoptimizer';import fs from 'fs';
await MeshoptDecoder.ready;const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.decoder':MeshoptDecoder});
const d=await io.read('source/public/models/male/skin.glb');const out={};
for(const n of d.getRoot().listNodes()){const m=n.getMesh();if(!m)continue;const M=n.getWorldMatrix();for(const p of m.listPrimitives()){const a=p.getAttribute('POSITION'),v=[],e=[];for(let i=0;i<a.getCount();i++){a.getElement(i,e);v.push(M[0]*e[0]+M[4]*e[1]+M[8]*e[2]+M[12],M[1]*e[0]+M[5]*e[1]+M[9]*e[2]+M[13],M[2]*e[0]+M[6]*e[1]+M[10]*e[2]+M[14])}
out[n.getName()+'|'+m.getName()]={v,i:[...p.getIndices().getArray()]};console.log(n.getName(),m.getName(),a.getCount(),p.getIndices().getCount()/3,p.listSemantics()+'',JSON.stringify(n.getExtras()).slice(0,200))}}
fs.writeFileSync('skin.json',JSON.stringify(out));
