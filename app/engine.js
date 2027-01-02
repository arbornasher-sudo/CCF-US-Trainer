/* WebGL2 engine: runs the passes in shaders.js and mirrors vessel geometry on the CPU for needle logic. */
const V3={add:(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k],sub:(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],dot:(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],
 cross:(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],mul:(a,k)=>[a[0]*k,a[1]*k,a[2]*k],len:a=>Math.hypot(...a),norm:a=>{const l=Math.hypot(...a)||1;return[a[0]/l,a[1]/l,a[2]/l]}};
const RAD=Math.PI/180, clamp=(x,a,b)=>Math.min(b,Math.max(a,x));

/* The nerves and ligament of scenes.js as shader code, so that the image and the Cutaway cannot drift apart. */
const tubesGLSL=k=>{ const f=x=>Number(x).toFixed(4),at=v=>`tube(p,vec3(${v.a.map(f)}),vec3(${v.d.map(f)}),vec2(${v.b.map(f)}))`; return (NERVES[k]?'#define NERVES '+NERVES[k].map(v=>`{ vec3 q=${at(v)}; nerve(q.xy,vec2(${f(v.rx)},${f(v.rz)}),p,q.z); }`).join(' ')+'\n':'')+(k==='femoral'?`#define LIG ${at(LIGAMENT)}\n#define LIGR vec3(${f(LIGAMENT.rx)},${f(LIGAMENT.rz)},${f(LIGAMENT.t[1])})\n`:'')+(k==='ij'?`#define THYC vec3(${THYROID.c.map(f)})\n#define THYR vec3(${THYROID.r.map(f)})\n#define APEXIN(p) (p.y>${f(APEX.y)}&&p.x>${f(APEX.lo)}&&p.z>${f(APEX.z)}+${f(APEX.k)}*(p.x-${f(APEX.x)})*(p.x-${f(APEX.x)}))\n`:'')
 +(k==='heart'?`#define CAVAAT(y) vec2(${f(CAVA.x)}+${f(CAVA.dx)}*(1.-smoothstep(${f(CAVA.y[1])},${f(CAVA.y[0])},y)),${f(CAVA.z)}+${f(CAVA.drop)}*RESP)\n#define CAVARISE ${f(CAVA.rise)}\n#define CAVATOP ${f(CAVA.top)}\n#define HVO vec3(${CAVA.hv.o.map(f)})\n#define HVD vec3(${CAVA.hv.d.map(x=>x.toFixed(6))})\n#define HVR vec4(${[CAVA.hv.r,CAVA.hv.k,CAVA.hv.taper,CAVA.hv.len].map(f)})\n`:'')
 +(k==='pelvis'?Object.entries(WOMB).map(([n,r])=>`#define W_${n.toUpperCase()} vec3(${r.map(f)})\n`).join('')+`#define SEMINAL ${100+ANAT.pelvis.names.findIndex(n=>n[0]==='Seminal vesicle')}.\n#define RECTUM ${100+ANAT.pelvis.names.findIndex(n=>n[0]==='Rectum')}.\n`:''); };
class Engine{
  constructor(canvas){
    this.cv=canvas; const gl=this.gl=canvas.getContext('webgl2',{antialias:false,alpha:false,preserveDrawingBuffer:true});
    if(!gl) throw Error('This browser has no WebGL 2, which the simulated image needs.');
    if(!gl.getExtension('EXT_color_buffer_float')&&!gl.getExtension('EXT_color_buffer_half_float')) throw Error('This graphics chip cannot draw to the texture format the simulated image needs.');
    this.par=gl.getExtension('KHR_parallel_shader_compile'); this.progs={}; this.scenes={};
    const b=gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER,b); gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
    for(const k of['atten','axial','lateral','mcol','show']) this.progs[k]=this.start(GLSL[k]);
    this.size(288,576); this.f=0; this.fresh=true;
  }
  start(fs){ const gl=this.gl,p=gl.createProgram(),mk=(t,s)=>{const h=gl.createShader(t);gl.shaderSource(h,s);gl.compileShader(h);gl.attachShader(p,h);return h};
    const v=mk(gl.VERTEX_SHADER,GLSL.quad),f=mk(gl.FRAGMENT_SHADER,fs); gl.bindAttribLocation(p,0,'a'); gl.linkProgram(p); return{p,v,f,u:null}; }
  ready(o){ const gl=this.gl; if(o.u) return true; if(this.par&&!gl.getProgramParameter(o.p,this.par.COMPLETION_STATUS_KHR)) return false;
    if(!gl.getProgramParameter(o.p,gl.LINK_STATUS)) throw Error('Shader: '+(gl.getShaderInfoLog(o.f)||gl.getProgramInfoLog(o.p)));
    o.u={}; const n=gl.getProgramParameter(o.p,gl.ACTIVE_UNIFORMS); for(let i=0;i<n;i++){const a=gl.getActiveUniform(o.p,i),k=a.name.replace('[0]','');o.u[k]=[gl.getUniformLocation(o.p,a.name),a.type,a.size]} return true; }
  prepare(k){ if(typeof ANAT!=='undefined'&&ANAT[k]&&!this.anatomy(k)) return false; if(!this.scenes[k]){ const d=k==='lung'?'\n#define LUNG\n#define ANATOMY\n':ANAT[k]?.free?'\n#define LUNG\n#define ANATOMY\n'+(k==='pelvis'?'':'#define MIRROR\n'):k in ANAT?'\n#define ANATOMY\n':'\n',T=TISSUE[k],fl=x=>Number(x).toFixed(4),c=GLSL.common.replace('es\n','es'+d+`#define WARP ${fl(T.warp)}\n#define WLEN ${fl(T.wl)}\n#define SQC ${fl(T.c)}\n#define SQL ${fl(T.L)}\n#define THICK ${fl(T.thick??1)}\n`+tubesGLSL(k)); this.scenes[k]={hit:this.start(c+GLSL.scene[k]+GLSL.warp+GLSL.hit),shade:this.start(c+GLSL.scene[k]+GLSL.warp+GLSL.shade)}; }
    const s=this.scenes[k]; return this.ready(s.hit)&&this.ready(s.shade)&&['atten','axial','lateral','mcol','show'].every(n=>this.ready(this.progs[n])); }
  /* Labelled anatomy for a needle site: unpack, measure the distance to the nearest edge, upload. Returns true once it is on the graphics card. */
  anatomy(k){ const A=ANAT[k]; if(A.err) throw A.err; if(!A.busy){ A.busy=true; this.unpack(k).catch(e=>A.err=e); } return !!A.u; }
  async unpack(k){ const A=ANAT[k],[nx,ny,nz]=A.n,N=nx*ny*nz,g=A.g,rest=()=>new Promise(r=>setTimeout(r));
    const L=A.L=new Uint8Array(await new Response(new Blob([Uint8Array.from(atob(A.b),c=>c.charCodeAt(0))]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()); A.b=null; if(L.length!==N) throw Error('The anatomy data is incomplete.');
    const kind=Uint8Array.from(A.names,n=>n[1]),D=new Uint8Array(N).fill(85),sx=1,sy=nx,sz=nx*ny; // chamfer distance in thirds of a cube
    for(let i=0,z=0;z<nz;z++) for(let y=0;y<ny;y++) for(let x=0;x<nx;x++,i++){ const l=L[i]; if(x<nx-1&&L[i+1]!==l) D[i]=D[i+1]=1.5; if(y<ny-1&&L[i+sy]!==l) D[i]=D[i+sy]=1.5; if(z<nz-1&&L[i+sz]!==l) D[i]=D[i+sz]=1.5; }
    const nb=[]; for(let c=-1;c<=0;c++) for(let b=-1;b<=1;b++) for(let a=-1;a<=1;a++) if(c<0||b<0||(b===0&&a<0)) nb.push([a*sx+b*sy+c*sz,2+Math.abs(a)+Math.abs(b)+Math.abs(c)]); const nO=nb.map(q=>q[0]),nW=nb.map(q=>q[1]),m=nb.length;
    for(const s of[1,-1]) for(let c=1;c<nz-1;c++){ const z=s>0?c:nz-1-c; for(let b=1;b<ny-1;b++){ const y=s>0?b:ny-1-b; for(let a=1;a<nx-1;a++){ const i=(s>0?a:nx-1-a)+y*sy+z*sz; let d=D[i]; if(d<2) continue; for(let q=0;q<m;q++){ const t=D[i+s*nO[q]]+nW[q]; if(t<d) d=t; } D[i]=d; } } if(c%12===0) await rest(); }
    const soft=want=>{ let a=new Uint8Array(N); for(let i=0;i<N;i++) a[i]=want(kind[L[i]],D[i])?255:0; for(const s of[sx,sy,sz]){ const o=new Uint8Array(N); for(let i=0;i<N;i++) o[i]=((i>=s?a[i-s]:a[i])+a[i]*2+(i<N-s?a[i+s]:a[i]))>>2; a=o; } return a; };
    const wall=.14/g*3,B=soft(q=>q===4); await rest(); const G=soft((q,d)=>q===9||q===5&&d>wall); await rest();
    const T=new Uint8Array(N*4),u=g/3/.002; for(let i=0;i<N;i++){ T[i*4]=Math.min(255,D[i]*u+(D[i]===1?u*.5:0)); T[i*4+1]=B[i]; T[i*4+2]=G[i]; }
    if(A.skin){ const s=[]; for(let y=0;y<ny;y++) for(let x=0;x<nx;x++) s.push(skinAt(A.skin,A.o[0]+(x+.5)*g,A.o[1]+(y+.5)*g)); for(let i=0,z=0;z<nz;z++) for(let j=0;j<nx*ny;j++,i++) T[i*4+3]=clamp((A.o[2]+(z+.5)*g-s[j]+1)/6*255,0,255); } // depth below the skin
    const gl=this.gl,mk=(f,int,fmt,d)=>{ const t=gl.createTexture(); gl.bindTexture(gl.TEXTURE_3D,t); gl.pixelStorei(gl.UNPACK_ALIGNMENT,1); gl.texImage3D(gl.TEXTURE_3D,0,int,nx,ny,nz,0,fmt,gl.UNSIGNED_BYTE,d); gl.texParameteri(gl.TEXTURE_3D,gl.TEXTURE_MIN_FILTER,f); gl.texParameteri(gl.TEXTURE_3D,gl.TEXTURE_MAG_FILTER,f); for(const w of[gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T,gl.TEXTURE_WRAP_R]) gl.texParameteri(gl.TEXTURE_3D,w,gl.CLAMP_TO_EDGE); return t; };
    A.tL=mk(gl.NEAREST,gl.R8UI,gl.RED_INTEGER,L); A.tD=mk(gl.LINEAR,gl.RGBA8,gl.RGBA,T); const K=new Float32Array(512); let F=null; if(A.field){ const f=A.field,[a,b,c]=f.n,M=a*b*c,raw=new Uint8Array(await new Response(new Blob([Uint8Array.from(atob(f.b),c=>c.charCodeAt(0))]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()); f.b=null; // eight smooth distance fields, stored as differences along x
      for(let i=0;i<raw.length;i++) if(i%a) raw[i]=raw[i]+raw[i-1]&255; A.fd=raw; const pack=o=>{ const r=new Uint8Array(M*4); for(let q=0;q<4;q++) for(let i=0;i<M;i++) r[i*4+q]=raw[(o+q)*M+i]; return r; };
      const up=d=>{ const t=gl.createTexture(); gl.bindTexture(gl.TEXTURE_3D,t); gl.texImage3D(gl.TEXTURE_3D,0,gl.RGBA8,a,b,c,0,gl.RGBA,gl.UNSIGNED_BYTE,d); for(const w of[gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_3D,w,gl.LINEAR); for(const w of[gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T,gl.TEXTURE_WRAP_R]) gl.texParameteri(gl.TEXTURE_3D,w,gl.CLAMP_TO_EDGE); return t; }; A.hA=up(pack(0)); A.hB=up(pack(4)); F={hO:f.o,hS:[a*f.g,b*f.g,c*f.g]}; }
    if(A.wall){ const w=A.wall,t=gl.createTexture(),big=256,d=new Float32Array(big*big*4); // surfaces for the lung lesson, resampled on a finer grid
      for(let j=0,o=0;j<big;j++) for(let i=0;i<big;i++,o+=4){ const u=(i+.5)/big,v=(j+.5)/big; d[o]=skinAt(A.skin,A.o[0]+u*nx*g,A.o[1]+v*ny*g); if(w.pl){ d[o+1]=wallAt(w,w.pl,w.ny,u,v); d[o+2]=wallAt(w,w.dome,w.nz,u,v); } }
      gl.bindTexture(gl.TEXTURE_2D,t); gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA16F,big,big,0,gl.RGBA,gl.FLOAT,d); for(const w of[gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D,w,gl.LINEAR); for(const w of[gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D,w,gl.CLAMP_TO_EDGE); A.aP=t; }
    if(A.free){ const f=A.free,raw=new Uint8Array(await new Response(new Blob([Uint8Array.from(atob(f.b),c=>c.charCodeAt(0))]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()),t=gl.createTexture(); f.b=null; f.v=raw; gl.bindTexture(gl.TEXTURE_3D,t); gl.pixelStorei(gl.UNPACK_ALIGNMENT,1); gl.texImage3D(gl.TEXTURE_3D,0,gl.R8,...f.n,0,gl.RED,gl.UNSIGNED_BYTE,raw); for(const w of[gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_3D,w,gl.LINEAR); for(const w of[gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T,gl.TEXTURE_WRAP_R]) gl.texParameteri(gl.TEXTURE_3D,w,gl.CLAMP_TO_EDGE); A.aF=t; }
    A.names.forEach((n,i)=>K.set([...n[2],n[1]],i*4)); A.u={aO:A.o,aS:[nx*g,ny*g,nz*g],aK:K,tendY:k==='radial'?3.2:-99,...F}; }
  tex(w,h,lin){ const gl=this.gl,t=gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D,t); gl.texStorage2D(gl.TEXTURE_2D,1,gl.RGBA16F,w,h);
    const f=lin?gl.LINEAR:gl.NEAREST; gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,f); gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,f); gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE); return t; }
  fb(...ts){ const gl=this.gl,f=gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER,f); ts.forEach((t,i)=>gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0+i,gl.TEXTURE_2D,t,0)); gl.drawBuffers(ts.map((_,i)=>gl.COLOR_ATTACHMENT0+i)); return f; }
  size(w,h){ const gl=this.gl; if(this.T) for(const t of Object.values(this.T)) gl.deleteTexture(t); if(this.F) for(const f of Object.values(this.F)) gl.deleteFramebuffer(f);
    this.W=w; this.H=h; this._ids=new Float32Array(w*h*4); this._px=new Float32Array(4); const T=this.T={hit:this.tex(w,1),a:this.tex(w,h),b:this.tex(w,h),at:this.tex(w,h),ax:this.tex(w,h),i0:this.tex(w,h,1),i1:this.tex(w,h,1),m:this.tex(700,h,1)};
    this.F={hit:this.fb(T.hit),ab:this.fb(T.a,T.b),at:this.fb(T.at),ax:this.fb(T.ax),i0:this.fb(T.i0),i1:this.fb(T.i1),m:this.fb(T.m)}; this.fresh=true; }
  run(o,fb,vp,U,tex={},vol={}){ const gl=this.gl; gl.useProgram(o.p); gl.bindFramebuffer(gl.FRAMEBUFFER,fb); gl.viewport(...vp); let n=0;
    for(const k in tex) if(o.u[k]){ gl.activeTexture(gl.TEXTURE0+n); gl.bindTexture(gl.TEXTURE_2D,tex[k]); gl.uniform1i(o.u[k][0],n++); }
    for(const k in vol) if(o.u[k]){ gl.activeTexture(gl.TEXTURE0+n); gl.bindTexture(gl.TEXTURE_3D,vol[k]); gl.uniform1i(o.u[k][0],n++); }
    for(const k in U){ const u=o.u[k]; if(!u) continue; const v=U[k],l=u[0]; switch(u[1]){ case gl.FLOAT: u[2]>1?gl.uniform1fv(l,v):gl.uniform1f(l,v);break; case gl.INT:gl.uniform1i(l,v);break; case gl.FLOAT_VEC2:gl.uniform2fv(l,v);break; case gl.FLOAT_VEC3:gl.uniform3fv(l,v);break; case gl.FLOAT_VEC4:gl.uniform4fv(l,v);break; } }
    gl.drawArrays(gl.TRIANGLES,0,3); }
  /* S: full description of the frame, see app.js */
  frame(S){ const gl=this.gl,T=this.T,F=this.F,P=this.progs,{W,H}=this,sc=this.scenes[S.scene],b=S.basis,vs=S.vessels; gl.disable(gl.BLEND);
    if(!S.frozen){ this.f++;
      const flat=(fn)=>{const a=new Float32Array(36);vs.forEach((v,i)=>a.set(fn(v),i*4));return a};
      const U={pPos:b.o,pLat:b.l,pAx:b.a,pEl:b.e,pGeo:S.geo,depth:S.depth,time:S.time,press:S.press,freq:S.freq,res:[W,H],P:S.P,nV:vs.length,vA:flat(v=>[...v.a,v.t[0]]),vD:flat(v=>[...v.d,v.t[1]]),vB:flat(v=>[...v.b,v.rx,v.rz]),vK:flat(v=>[v.art?1:0,v.clot?1:0,v.v,v.id]),vG:flat(v=>v.g?[...v.g,1]:[0,1,0,0]),vH:flat(v=>v.h||[0,0,0,0]),
        tent:S.tent||[0,0,0,0],tentDir:S.tentDir||[0,0,1],nA:S.needle?S.needle.a:[0,0,-50],nB:S.needle?S.needle.b:[0,0,-50],nOn:S.needle?1:0,jA:S.needle?S.needle.a:[0,0,-50],jB:S.needle?S.needle.b:[0,0,-50],jD:S.tug||[0,0,0],puls:S.puls||0,fatL:S.fatL||[0,0,1],wP:S.wire||new Float32Array(18),nW:S.wire?6:0,slice:S.slice,
        focus:S.focus,gain:S.gain,seed:this.f%100000,lat:S.lat,pers:this.fresh?0:S.pers,dr:S.dr,tgc:S.tgc,sig:S.ax,contact:S.contact||[0,0]};
      const A=ANAT[S.scene],vol=A?{aL:A.tL,aD:A.tD,...(A.hA?{hA:A.hA,hB:A.hB}:{}),...(A.aF?{aF:A.aF}:{})}:{}; if(A) Object.assign(U,A.u); const flatT=A?.aP?{aP:A.aP}:{}; this.run(sc.hit,F.hit,[0,0,W,1],U,flatT,vol); this.run(sc.shade,F.ab,[0,0,W,H],U,{tHit:T.hit,...flatT},vol);
      this.run(P.atten,F.at,[0,0,W,H],U,{t0:T.a}); this.run(P.axial,F.ax,[0,0,W,H],U,{t0:T.at});
      const i=this.f&1; this.cur=i?T.i1:T.i0; this.run(P.lateral,i?F.i1:F.i0,[0,0,W,H],U,{t0:T.ax,tp:i?T.i0:T.i1}); this.fresh=false;
      if(S.mode==='m'){ const x=Math.floor(S.sweep*700); let from=this.mx??x; if(from>x) from=0; this.mx=x; this.run(P.mcol,F.m,[from,0,Math.max(1,x-from+1),H],{line:S.mline,h:H},{t0:this.cur}); } else this.mx=null;
    }
    const c=this.cv,show=(vp,m)=>this.run(P.show,null,vp,{vp,pGeo:S.geo,depth:S.depth,ppc:S.ppc,color:S.color?1:0,power:S.power?1:0,cmap:S.cmap||0,vmax:S.vmax,dopBase:S.dopBase||0,tint:S.tint?1:0,mode:m,sweep:S.sweep,box:S.box,res:[W,H]},{t0:this.cur,t1:T.b,tm:T.m});
    gl.bindFramebuffer(gl.FRAMEBUFFER,null); gl.viewport(0,0,c.width,c.height); gl.clearColor(0,0,0,1); gl.clear(gl.COLOR_BUFFER_BIT);
    show(S.vp,0); if(S.mode==='m') show(S.vm,1);
  }
  clearM(){ const gl=this.gl; gl.bindFramebuffer(gl.FRAMEBUFFER,this.F.m); gl.viewport(0,0,700,this.H); gl.clearColor(0,0,0,1); gl.clear(gl.COLOR_BUFFER_BIT); this.mx=null; }
  ids(){ const gl=this.gl,o=this._ids||(this._ids=new Float32Array(this.W*this.H*4)); gl.bindFramebuffer(gl.FRAMEBUFFER,this.F.ab); gl.readBuffer(gl.COLOR_ATTACHMENT1); gl.readPixels(0,0,this.W,this.H,gl.RGBA,gl.FLOAT,o); return o; }
  probe(u,v){ // tissue id and flow under a beam-space point
    const gl=this.gl,o=this._px||(this._px=new Float32Array(4)); gl.bindFramebuffer(gl.FRAMEBUFFER,this.F.ab); gl.readBuffer(gl.COLOR_ATTACHMENT1); gl.readPixels(clamp(Math.floor(u*this.W),0,this.W-1),clamp(Math.floor(v*this.H),0,this.H-1),1,1,gl.RGBA,gl.FLOAT,o); return{v:o[0],id:Math.round(o[1]),reflector:Math.round(o[2])}; }
}

/* Probe pose <-> axes. rot turns about the skin normal, tilt fans the plane, rock heels along the footprint. Degrees. */
function basisOf(pose,skin){ const z=skin(pose.x,pose.y),h=.05,zx=(skin(pose.x+h,pose.y)-skin(pose.x-h,pose.y))/(2*h),zy=(skin(pose.x,pose.y+h)-skin(pose.x,pose.y-h))/(2*h);
  const n=V3.norm([-zx,-zy,1]),tx=V3.norm(V3.sub([1,0,0],V3.mul(n,n[0]))),ty=V3.cross(n,tx),c=Math.cos,s=Math.sin,r=pose.rot*RAD,t=pose.tilt*RAD,k=pose.rock*RAD;
  const l0=V3.add(V3.mul(tx,c(r)),ty,s(r)),e0=V3.cross(n,l0),a0=V3.add(V3.mul(n,c(t)),e0,s(t)),a=V3.add(V3.mul(a0,c(k)),l0,s(k)),l=V3.add(V3.mul(l0,c(k)),a0,-s(k));
  return{o:[pose.x,pose.y,z],a,l,e:V3.cross(a,l),n,l0,e0}; }
function poseOf(x,y,target,right,skin){ // aim at target with image right as close as possible to `right`
  const b=basisOf({x,y,rot:0,tilt:0,rock:0},skin),a=V3.norm(V3.sub(target,b.o)),l=V3.norm(V3.sub(right,V3.mul(a,V3.dot(a,right)))),e=V3.cross(a,l);
  let l0=V3.norm(V3.cross(e,b.n)); if(V3.dot(l0,l)<0) l0=V3.mul(l0,-1); const rock=Math.atan2(V3.dot(a,l0),V3.dot(l,l0)),a0=V3.sub(V3.mul(a,Math.cos(rock)),V3.mul(l,Math.sin(rock))),e0=V3.cross(b.n,l0);
  return{x,y,rot:Math.atan2(V3.dot(l0,b.e0),V3.dot(l0,b.l0))/RAD,tilt:Math.atan2(V3.dot(a0,e0),V3.dot(a0,b.n))/RAD,rock:rock/RAD}; }

/* Smooth chest surface from a coarse grid (quadratic B-spline, so the slope never jumps). */
/* one of the lung surfaces, a (w.pl: depth of the pleura over x,y; w.dome: top of the diaphragm over x,z), at u,v from 0 to 1 */
function wallAt(w,a,rows,u,v){ const W=w.nx; u=clamp(u*W-.25,0,W-1.001); v=clamp(v*rows-.25,0,rows-1.001); const i=u|0,j=v|0,f=u-i,h=v-j,q=j*W+i; return ((a[q]*(1-f)+a[q+1]*f)*(1-h)+(a[q+W]*(1-f)+a[q+W+1]*f)*h)/200; }
function skinAt(s,x,y){ const u=(x-s.x0)/s.h,v=(y-s.y0)/s.h,i=clamp(Math.round(u),1,s.nx-2),j=clamp(Math.round(v),1,s.ny-2),w=t=>[.5*(.5-t)**2,.75-t*t,.5*(.5+t)**2],a=w(clamp(u-i,-.5,.5)),b=w(clamp(v-j,-.5,.5)); let r=0; for(let q=0;q<3;q++) for(let p=0;p<3;p++) r+=a[p]*b[q]*s.z[i+p-1+s.nx*(j+q-1)]; return r/100; }
/* The mapped structure at a scene point: [name, kind], or null outside the mapped block. */
function structureAt(key,p){ const A=typeof ANAT!=='undefined'&&ANAT[key]; if(!A||!A.L) return null; const c=[0,1,2].map(i=>Math.floor((p[i]-A.o[i])/A.g)); if(c.some((q,i)=>q<0||q>=A.n[i])) return null; return A.names[A.L[c[0]+A.n[0]*(c[1]+A.n[1]*c[2])]]; }
/* A local bulge: what it adds at t to the half-width, half-depth, side and depth of a vessel. See aortaTubes in scenes.js. */
const swell=(v,t)=>{ if(!v.g) return [0,0,0,0]; const e=Math.exp(-((Math.abs(v.a[1]+v.d[1]*t-v.g[0])/v.g[1])**3)); return v.h.map(q=>q*e); };
/* Same ellipse test as vessels() in GLSL. Returns signed distance to the lumen edge. */
function vesselDist(v,p){ let q=V3.sub(p,v.a); const t=V3.dot(q,v.d),S=V3.norm(V3.cross(v.d,[0,0,1])),h=swell(v,t),rx=v.rx+h[0],rz=v.rz+h[1]; q=V3.add(q,v.d,-t); const s=V3.dot(q,S)-v.b[0]*t*t-h[2],z=q[2]-v.b[1]*t*t-h[3]+(v.art?0:.15*rx*(Math.min(s*s/(rx*rx),2)-.35)),a=Math.hypot(s/rx,z/rz),b=Math.hypot(s/rx**2,z/rz**2);
  return Math.max(a<1e-4?-Math.min(rx,rz):a*(a-1)/b,v.t[0]-t,t-v.t[1]); }
function vesselPoint(v,t){ const S=V3.norm(V3.cross(v.d,[0,0,1])),h=swell(v,t); let p=V3.add(v.a,v.d,t); p=V3.add(p,S,v.b[0]*t*t+h[2]); p[2]+=v.b[1]*t*t+h[3]; return p; }

// Invert the cross-section in vesselDist, keeping each ring perpendicular to the vessel axis.
function vesselSurface(v,t,angle){
  const side=V3.norm(V3.cross(v.d,[0,0,1])),down=V3.cross(side,v.d),x=Math.cos(angle),h=swell(v,t),rx=v.rx+h[0];
  const z=v.b[1]*t*t+h[3]+(v.rz+h[1])*Math.sin(angle)-(v.art?0:.15*rx*(x*x-.35));
  const p=V3.add(v.a,v.d,t);
  return V3.add(V3.add(p,side,v.b[0]*t*t+h[2]+rx*x),down,z/down[2]);
}
