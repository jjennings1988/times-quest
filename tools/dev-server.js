// Local-only static server; no writes to profile files. Family sharing runs here against memory, so nothing leaves this computer.
const http=require('node:http');
const fs=require('node:fs');
const path=require('node:path');
const root=path.resolve(__dirname,'../public');
const types={'.html':'text/html; charset=utf-8','.js':'application/javascript','.css':'text/css','.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml','.json':'application/json','.mp3':'audio/mpeg','.woff2':'font/woff2','.webmanifest':'application/manifest+json'};
const sharing=import('../netlify/lib/family-store.mjs').then(m=>({handle:m.handleFamilySync,store:m.memoryStore()}));
async function share(req,res){
  const {handle,store}=await sharing,chunks=[];for await(const c of req)chunks.push(c);
  const body=['GET','HEAD'].includes(req.method)?undefined:Buffer.concat(chunks);
  const r=await handle(new Request('http://localhost'+req.url,{method:req.method,headers:req.headers,body}),{store,on:process.env.FAMILY_SYNC!=='off'});
  res.writeHead(r.status,Object.fromEntries(r.headers));res.end(Buffer.from(await r.arrayBuffer()));
}
http.createServer((req,res)=>{
  if(req.url.split('?')[0]==='/api/family-sync'){share(req,res).catch(()=>{res.writeHead(500);res.end();});return;}
  let file;try{file=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname).replace(/\/$/,'/index.html'));}catch{res.writeHead(400);res.end();return;}
  if(!file.startsWith(root+path.sep)){res.writeHead(403);res.end();return;}
  fs.readFile(file,(err,data)=>{if(err){res.writeHead(404);res.end('Not found');return;}res.writeHead(200,{'Content-Type':types[path.extname(file)]||'application/octet-stream','Cache-Control':'no-cache'});res.end(data);});
}).listen(Number(process.env.PORT)||4177,'127.0.0.1',()=>console.log(`Times Quest: http://127.0.0.1:${Number(process.env.PORT)||4177}`));
