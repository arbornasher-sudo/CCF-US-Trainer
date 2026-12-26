// Serves app/ at http://localhost:8123 with no dependencies. Usage: node serve.js [port]
const http=require('http'),fs=require('fs'),path=require('path');
const root=path.join(__dirname,'app'),port=+(process.argv[2]||process.env.PORT||8123);
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8'};
const server=http.createServer((q,r)=>{
  let p; try{ p=decodeURIComponent(q.url.split('?')[0]); }catch{ r.writeHead(400).end(); return; }
  const f=path.join(root,p==='/'?'index.html':p);
  if(!f.startsWith(root+path.sep)){ r.writeHead(403).end(); return; }
  fs.readFile(f,(e,d)=>{ if(e){ r.writeHead(404).end('Not found'); return; } r.writeHead(200,{'content-type':types[path.extname(f)]||'application/octet-stream','cache-control':'no-store'}); r.end(d); });
});
if(require.main===module) server.listen(port,'127.0.0.1',()=>console.log(`http://localhost:${port}/`));
module.exports=server;
