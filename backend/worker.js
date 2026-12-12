import {DurableObject} from "cloudflare:workers";
import {handleRoom, route, cors} from "./rooms.js";
export class ExpeditionRoom extends DurableObject {
  async fetch(request) {
    const url=new URL(request.url);
    const [code,operation]=url.pathname.slice(1).split("/");
    return this.ctx.blockConcurrencyWhile(()=>handleRoom(this.ctx.storage,request,code,operation));
  }
  async alarm() {
    await this.ctx.blockConcurrencyWhile(async()=>{
      const room=await this.ctx.storage.get("room");
      if(!room)return;
      const expires=room.updated+7*24*60*60*1000;
      if(Date.now()>=expires) await this.ctx.storage.deleteAll();
      else await this.ctx.storage.setAlarm(expires);
    });
  }
}
export default {
  async fetch(request,env) {
    try {
      return cors(await route(request,(code,op,original)=>{
        const url=new URL(original.url);
        url.pathname=`/${code}/${op}`;
        return env.ROOMS.get(env.ROOMS.idFromName(code)).fetch(new Request(url,original));
      }));
    } catch(err) {
      console.error(err);
      return cors(Response.json({error:"Room service unavailable. Try again shortly."},{status:503}));
    }
  }
};
