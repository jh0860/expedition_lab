// No Cloudflare account needed for a localhost-only multiplayer smoke test.
// In-memory rooms disappear when the development process restarts.
import http from "node:http";
import {handleRoom,route,cors} from "./rooms.js";
export function createLocalRoomService() {
  const rooms=new Map();
  return request=>route(request,(code,op,req)=>{
    if(!rooms.has(code)) {
      const data=new Map();
      rooms.set(code,{storage:{
        get:async k=>structuredClone(data.get(k)),
        put:async(k,v)=>data.set(k,structuredClone(v)),
        delete:async k=>data.delete(k)
      },queue:Promise.resolve()});
    }
    const room=rooms.get(code);
    const response=room.queue.then(()=>handleRoom(room.storage,req,code,op));
    room.queue=response.catch(()=>{});
    return response;
  }).then(cors);
}
export function createLocalRoomServer() {
  const service=createLocalRoomService();
  return http.createServer(async(req,res)=>{
    try {
      const chunks=[];for await(const chunk of req)chunks.push(chunk);
      const body=Buffer.concat(chunks);
      const request=new Request(`http://localhost${req.url}`,{method:req.method,headers:req.headers,...(body.length?{body}: {})});
      const response=await service(request);
      res.writeHead(response.status,Object.fromEntries(response.headers));
      res.end(Buffer.from(await response.arrayBuffer()));
    } catch(error){console.error(error);res.writeHead(500);res.end("Room service failed");}
  });
}
