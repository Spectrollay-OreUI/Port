import http from 'node:http';
import {createReadStream,statSync,realpathSync,readdirSync,readFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
const root=fileURLToPath(new URL('./public/',import.meta.url));
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json; charset=utf-8','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.gif':'image/gif','.webp':'image/webp','.svg':'image/svg+xml','.ttf':'font/ttf','.otf':'font/otf','.woff':'font/woff','.woff2':'font/woff2','.webm':'video/webm','.mp4':'video/mp4','.ogg':'audio/ogg','.lang':'text/plain; charset=utf-8','.txt':'text/plain; charset=utf-8'};
const port=Number(process.env.PORT||8765);
const localRoot=fileURLToPath(new URL('./.local-bundles/',import.meta.url));
const originalRoot=fileURLToPath(new URL('./original/',import.meta.url));
const bundleName=/^hbui-[a-zA-Z0-9_-]+$/;
function localSources(){
  const result=new Map();
  for(const base of [path.join(originalRoot,'local-bundles'),originalRoot]){
    try{for(const dir of readdirSync(base,{withFileTypes:true})){
      if(!dir.isDirectory()||!bundleName.test(dir.name))continue;
      const folder=path.join(base,dir.name);
      const entries=readdirSync(folder,{withFileTypes:true}).filter(f=>f.isFile()&&f.name.endsWith('.html')).map(f=>f.name);
      if(entries.length)result.set(dir.name,{folder,entries});
    }}catch(e){if(e.code!=='ENOENT')console.warn('Optional resource directory could not be read.');}
  }
  return result;
}
function localCatalog(){
  const sources=localSources();let entries=[];
  try{entries=JSON.parse(readFileSync(path.join(localRoot,'catalog.json'),'utf8'));}catch{}
  if(!Array.isArray(entries))return [];
  return entries.filter(e=>{
    const m=/^\/(hbui-[a-zA-Z0-9_-]+)\/([a-zA-Z0-9_.-]+\.html)$/.exec(e.path||'');
    if(!m||!sources.get(m[1])?.entries.includes(m[2]))return false;
    try{return statSync(path.join(localRoot,m[1],m[2])).isFile();}catch{return false;}
  });
}
// A manually copied optional original bundle is prepared on startup, without
// requiring a special launch mode or exposing the original resource directory.
function prepareLocalIfNeeded(){
  const sources=localSources();if(!sources.size)return;
  const catalog=new Set(localCatalog().map(e=>e.path));
  const needsBuild=[...sources].some(([name,{folder,entries}])=>entries.some(file=>{
    if(!catalog.has('/'+name+'/'+file))return true;
    try{return statSync(path.join(folder,file)).mtimeMs>statSync(path.join(localRoot,name,file)).mtimeMs;}catch{return true;}
  }));
  if(!needsBuild)return;
  const script=fileURLToPath(new URL('./tools/import.py',import.meta.url));
  for(const [exe,args] of (process.platform==='win32'?[['py',['-3']],['python',[]]]:[['python3',[]],['python',[]]])){
    const r=spawnSync(exe,[...args,script,'--refresh-local'],{stdio:'inherit'});
    if(r.error?.code==='ENOENT')continue;
    if(r.status===0)return;
    break;
  }
  console.warn('Optional resources could not be generated. Run the resource import tool and restart.');
}
prepareLocalIfNeeded();
const server=http.createServer((req,res)=>{
  if(!['GET','HEAD'].includes(req.method)){res.writeHead(405,{Allow:'GET, HEAD'});return res.end()}
  try{
    const u=new URL(req.url,'http://localhost');
    if(!['127.0.0.1','localhost','[::1]'].includes(new URL('http://'+(req.headers.host||'invalid')).hostname)){res.writeHead(403);return res.end('Local access only')}
    const pathname=decodeURIComponent(u.pathname);
    const isLocal=pathname==='/local-catalog.json'||/^\/hbui-[a-zA-Z0-9_-]+(?:\/|$)/.test(pathname);
    if(isLocal&&req.headers['sec-fetch-site']==='cross-site'){res.writeHead(404);return res.end('Not found')}
    if(pathname==='/local-catalog.json'){
      res.writeHead(200,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','Cross-Origin-Resource-Policy':'same-origin','X-Content-Type-Options':'nosniff'});
      return res.end(req.method==='HEAD'?undefined:JSON.stringify(localCatalog()));
    }
    if(isLocal&&!localSources().has(pathname.split('/')[1])){res.writeHead(404);return res.end('Not found')}
    const base=isLocal?localRoot:root;
    let relative=pathname==='/'?'/index.html':pathname==='/local-catalog.json'?'/catalog.json':pathname;
    if(isLocal&&relative.endsWith('/'))relative+='index.html';
    const target=path.resolve(base,'.'+relative);
    const rel=path.relative(base,target);
    if(rel.startsWith('..'+path.sep)||rel==='..'||path.isAbsolute(rel)){res.writeHead(403);return res.end('Forbidden')}
    const actual=realpathSync(target), actualRel=path.relative(realpathSync(base),actual);if(actualRel==='..'||actualRel.startsWith('..'+path.sep)||path.isAbsolute(actualRel)){res.writeHead(403);return res.end('Forbidden')}
    const stat=statSync(actual);if(!stat.isFile())throw Error('Not a file');
    const etag=`W/"${stat.size.toString(16)}-${Math.trunc(stat.mtimeMs).toString(16)}"`;
    const hashed=/[-.][0-9a-f]{16,}\.[a-z0-9]+$/i.test(path.basename(target))&&!/\.(?:js|css|html)$/i.test(target);
    const headers={'Content-Type':types[path.extname(target).toLowerCase()]||'application/octet-stream','Cache-Control':hashed?'public, max-age=31536000, immutable':'no-cache','ETag':etag,'X-Content-Type-Options':'nosniff','Accept-Ranges':'bytes','Content-Security-Policy':"connect-src 'self'; form-action 'none'; object-src 'none'; frame-src 'self'; base-uri 'self'"};
    if(isLocal){headers['Cache-Control']='no-store';headers['Referrer-Policy']='no-referrer';headers['Cross-Origin-Resource-Policy']='same-origin';headers['Content-Security-Policy']="default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; media-src 'self' blob:; connect-src 'self'; form-action 'none'; object-src 'none'; frame-ancestors 'none'; base-uri 'self'";}
    if(req.headers['if-none-match']===etag&&!isLocal){res.writeHead(304,headers);return res.end()}
    let start=0,end=stat.size-1,status=200;
    if(req.headers.range && !req.headers['if-range']){
      const m=/^bytes=(\d*)-(\d*)$/.exec(req.headers.range);
      if(!m||(!m[1]&&!m[2])||!stat.size){res.writeHead(416,{...headers,'Content-Range':`bytes */${stat.size}`});return res.end()}
      if(m[1]){start=Number(m[1]);end=m[2]?Math.min(Number(m[2]),end):end}else start=Math.max(0,stat.size-Number(m[2]));
      if(!Number.isSafeInteger(start)||!Number.isSafeInteger(end)||start>end||start>=stat.size){res.writeHead(416,{...headers,'Content-Range':`bytes */${stat.size}`});return res.end()}
      status=206;headers['Content-Range']=`bytes ${start}-${end}/${stat.size}`;
    }
    res.writeHead(status,{...headers,'Content-Length':stat.size?end-start+1:0});
    if(req.method==='HEAD')return res.end();
    if(!stat.size)return res.end();
    const stream=createReadStream(actual,{start,end});stream.on('error',()=>res.destroy());stream.pipe(res);
  }catch{res.writeHead(404);res.end('Not found')}
});
server.on('error',e=>{console.error('Unable to start Ore UI:',e.message);process.exitCode=1});
server.listen(port,'127.0.0.1',()=>console.log(`OreUI Port: http://127.0.0.1:${port}/`));
