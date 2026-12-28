// Run behind an HTTPS reverse proxy. The game directory is NOT a data directory.
import {createServer} from 'node:http';
import {randomBytes,createHash} from 'node:crypto';
import {DatabaseSync} from 'node:sqlite';
import {pathToFileURL} from 'node:url';
import {roster} from '../src/characters.js';

export function accounts(database,origin){
 const db=new DatabaseSync(database);
 db.exec('CREATE TABLE IF NOT EXISTS saves (id TEXT PRIMARY KEY, rev INTEGER NOT NULL, data TEXT NOT NULL)');
 const read=db.prepare('SELECT rev,data FROM saves WHERE id=?');
 const hash=key=>createHash('sha256').update(key).digest('hex');
 const rates=new Map();
 const server=createServer(async(req,res)=>{
  const reply=(status,data={})=>{
   res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});
   res.end(JSON.stringify(data));
  };
  if(req.url!=='/api/saves')return reply(404);
  if(req.headers.origin&&req.headers.origin!==origin)return reply(403);
  if(req.method==='GET'&&!req.headers.authorization)return reply(200,{service:'ashenwatch-1'});
  const bucket=Math.floor(Date.now()/60000),ip=req.socket.remoteAddress;
  const rate=rates.get(ip);
  if(!rate||rate.bucket!==bucket)rates.set(ip,{bucket,count:0,creates:0});
  const current=rates.get(ip);
  if(++current.count>120)return reply(429);
  try{
   if(req.method==='POST'){
    if(req.headers.origin!==origin||req.headers['content-type']!=='application/json')return reply(403);
    if(++current.creates>6)return reply(429);
    const key=randomBytes(32).toString('base64url');
    db.prepare("INSERT INTO saves VALUES (?,0,'null')").run(hash(key));
    return reply(201,{key,rev:0});
   }
   const key=/^Bearer ([\w-]{43})$/.exec(req.headers.authorization||'')?.[1];
   if(!key)return reply(401);
   const id=hash(key),row=read.get(id);
   if(!row)return reply(401);
   if(req.method==='GET')return reply(200,{rev:row.rev,save:JSON.parse(row.data)});
   if(req.headers['if-match']!==String(row.rev))return reply(409);
   if(req.method==='DELETE'){
    db.prepare('DELETE FROM saves WHERE id=?').run(id);
    return reply(200);
   }
   if(req.method!=='PUT'||req.headers['content-type']!=='application/json')return reply(400);
   const chunks=[];let size=0;
   for await(const chunk of req){
    if((size+=chunk.length)>2000000)return reply(413);
    chunks.push(chunk);
   }
   const raw=Buffer.concat(chunks).toString('utf8');
   const save=roster({getItem:()=>raw}).state;
   const update=db.prepare('UPDATE saves SET rev=rev+1,data=? WHERE id=? AND rev=?').run(JSON.stringify(save),id,row.rev);
   if(!update.changes)return reply(409);
   reply(200,{rev:row.rev+1});
  }catch{reply(400)}
 });
 server.on('close',()=>db.close());
 return server;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const {SAVE_DB,GAME_ORIGIN}=process.env;
 if(!SAVE_DB||!GAME_ORIGIN||new URL(GAME_ORIGIN).protocol!=='https:')throw Error('SAVE_DB und GAME_ORIGIN (HTTPS) fehlen');
 process.umask(0o077);
 accounts(SAVE_DB,GAME_ORIGIN).listen(8787,'127.0.0.1');
}
