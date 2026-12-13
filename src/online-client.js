import {defaultRoomServer} from "./multiplayer-config.js";
import {interfaceVersion,protocol,ruleset} from "./room-version.js";
import {rememberSeat,releaseSeat,savedSeats,tabSeat} from "./room-seats.js";

export function pollDelay(idleMs) {
  return idleMs>=900000?Infinity:idleMs>=300000?30000:idleMs>=120000?10000:3000;
}
export function normalizeServer(value) {
  if(!value.trim())throw Error("Enter the room server URL from your host, or open their full invitation link.");
  let url;try{url=new URL(value.trim());}catch{throw Error("Paste the full room server URL, including https://.");}
  if(url.username || url.password || url.search || url.hash || url.pathname!=="/" ||
    !(url.protocol==="https:" || (url.protocol==="http:" && ["localhost","127.0.0.1","[::1]"].includes(url.hostname))))
    throw Error("Enter the HTTPS Worker URL (or a localhost HTTP URL for testing).");
  return url.origin;
}
export function setupOnline({onGame,onLeave}) {
  const $=id=>document.getElementById(id), dialog=$("online-room");
  const fields=["online-server","online-name","online-code","online-capacity"];
  let session=null,snapshot=null,busy=false,polling=false;
  const url=new URL(location.href);
  $("online-server").value=url.searchParams.get("server")||defaultRoomServer;
  $("online-code").value=url.searchParams.get("room")||"";
  function notice(message,kind="info") {
    for(const id of ["online-message","online-connect-status"]){
      $(id).textContent=message;
      $(id).dataset.kind=kind;
    }
    $("online-indicator").textContent=session?`Room ${session.code} · ${message}`:"Online room";
  }
  let lastChange=Date.now(),lastCheck=0,paused=false,blocked=false,persistent=false;
  const covered=()=>Boolean(snapshot?.roster[snapshot.seat]?.bot);
  const finished=()=>snapshot?.started && snapshot.state.winner!==null;
  const botTurn=()=>snapshot?.started&&!finished()&&snapshot.roster[snapshot.state.active]?.bot;
  const path=op=>"/rooms/"+session.code+(op?"/"+op:"");
  const post=(op,body={})=>request(session.server,path(op),{method:"POST",token:session.token,body});
  const button=(label,fn)=>{
    const b=document.createElement("button");b.type="button";b.textContent=label;b.onclick=fn;return b;
  };
  function showSaved(){
    const list=$("online-saved");
    list.replaceChildren();
    for(const saved of savedSeats()){
      try{if(normalizeServer(saved.server)!==saved.server)continue;}catch{continue;}
      const row=document.createElement("div"),host=document.createElement("small");
      host.textContent=new URL(saved.server).host;
      row.append(button("Resume "+saved.code,()=>resume(saved)),button("Forget",()=>{
        if(!busy&&confirm("Forget this seat on this browser? You may lose access to room "+saved.code+".")){
          releaseSeat(saved,true);showSaved();
        }
      }),host);
      list.append(row);
    }
  }
  function updateControls() {
    $("online-connect").hidden=Boolean(session);
    $("online-message").hidden=!session;
    $("online-lobby").hidden=!session;
    $("online-create").disabled=busy;
    $("online-join").disabled=busy;
    $("online-start").hidden=!snapshot||snapshot.started||snapshot.seat!==0||blocked;
    $("online-start").disabled=busy||!snapshot||snapshot.roster.length!==snapshot.capacity;
    $("online-end").hidden=snapshot?.seat!==0||snapshot.ruleset===undefined;
    $("online-end").disabled=busy;
    $("online-leave").hidden=!snapshot||snapshot.started||snapshot.seat===0;
    $("online-leave").disabled=busy;
    $("online-pause").disabled=busy;
    $("online-reclaim").hidden=!covered()||finished()||blocked;
    $("online-reclaim").disabled=busy;
    $("online-copy").hidden=$("invite-label").hidden=!snapshot||snapshot.started;
    $("online-room-code").textContent=session?.code||"";
    $("online-storage").textContent=persistent?"Saved in this browser. Resume with Online room.":"Browser storage unavailable. Keep this tab open to retain your seat.";
    $("online-version").textContent="Interface "+interfaceVersion+" · Rules "+ruleset+(snapshot&&snapshot.ruleset===undefined?" · Older server. Deploy the updated Worker for room controls.":"");
    for(const id of fields)$(id).disabled=busy;
  }
  let rosterKey="";
  function roster() {
    const {seat,started}=snapshot;
    // Leave focused controls in place during unchanged polls.
    const nextKey=JSON.stringify([seat,started,finished(),snapshot.roster]);
    if(nextKey!==rosterKey)$("online-roster").replaceChildren(...snapshot.roster.map(p=>{
      const li=document.createElement("li");
      const inactive=p.status==="inactive";
      li.dataset.status=inactive?"inactive":"online";
      const label=inactive?"Inactive":"Online";
      li.textContent="P"+(p.seat+1)+" · "+p.name+(p.seat===seat?" (you)":"")+(p.seat===0?" · Host":"")+
        " · "+label+(p.bot?" · Bot":"");
      if(started&&!finished()&&!covered()&&!p.bot&&inactive&&p.seat!==seat&&(seat===0||p.seat===0)){
        li.append(button("Assign bot",()=>{
          if(!confirm("Let a Delver bot play for "+p.name+" until they reclaim their seat? Its actions are permanent."))return;
          return command("substitute",{seat:p.seat,revision:snapshot.revision});
        }));
      }
      return li;
    }));
    rosterKey=nextKey;
    const active=started?snapshot.roster[snapshot.state.active]:null;
    const status=covered()?"Reclaim seat":active?.bot?"Bot playing":active?.status==="inactive"?"Player inactive":"";
    $("phone-room").textContent=started?(status||"Room · P"+(seat+1)):"Online room";
    notice(started?(status||"Player "+(seat+1)):snapshot.roster.length+"/"+snapshot.capacity+" joined");
  }
  async function request(server,path,{method="GET",body,token}={}) {
    // AbortSignal.timeout is not supported in some mobile browsers.
    const controller=new AbortController();
    const timer=setTimeout(()=>controller.abort(),12000);
    let response;
    try {
      response=await fetch(server+path,{method,headers:{
      ...(body!==undefined?{"Content-Type":"application/json"}:{}),
      ...(token?{Authorization:`Bearer ${token}`}:{})},
      ...(body!==undefined?{body:JSON.stringify({...body,protocol,ruleset})}:{}),
      cache:"no-store",redirect:"error",signal:controller.signal});
    }catch(error){
      if(controller.signal.aborted)throw Error("Room server did not respond. Check the URL and try again.");
      throw Error("Could not connect to the room server. Check the host's Worker URL and your internet connection.");
    }finally {clearTimeout(timer);}
    const data=await response.json().catch(()=>({}));
    if(!response.ok) {const e=Error(data.error||`Room server returned ${response.status}.`);e.status=response.status;e.expired=e.status===404&&data.error==="Room not found or expired.";throw e;}
    if(!data.left&&(data.protocol!==protocol||(data.ruleset??1)!==ruleset))throw Object.assign(Error("Incompatible server. Refresh or update the Worker and site together."),{status:426});
    return data;
  }
  async function receive(data,action=null) {
    if(snapshot && data.revision<snapshot.revision)return;
    if(data.unchanged||data.revision===snapshot?.revision){
      if(data.roster)snapshot.roster=data.roster;
      roster();return;
    }
    lastChange=lastCheck=Date.now();
    const firstGame=data.started&&!snapshot?.started;
    snapshot=data;
    const invite=new URL(location.href);
    invite.search="";invite.hash="";
    invite.searchParams.set("room",data.code);invite.searchParams.set("server",session.server);
    $("online-invite").value=invite.href;
    updateControls();
    if(data.started) {
      if(firstGame && dialog.open)dialog.close();
      await onGame(data,action);
      if(covered()&&firstGame&&!dialog.open&&!finished())dialog.showModal();
    }
    roster();
  }
  function disconnect(forget){
    const wasPlaying=snapshot?.started;
    if(session)releaseSeat(session,forget);
    session=null;snapshot=null;paused=false;blocked=false;
    rosterKey="";$("online-roster").replaceChildren();
    $("online-invite").value="";
    updateControls();showSaved();
    if(wasPlaying)onLeave();
    notice("Not connected");
  }
  function failure(e){
    if(session&&(e.status===401||e.expired)){
      disconnect(true);notice("Room closed, expired or seat removed.","error");
      if(!dialog.open)dialog.showModal();
      return;
    }
    if(e.status===426){
      blocked=true;updateControls();
      if(!dialog.open)dialog.showModal();
    }
    notice(e.message||"Unable to connect.","error");
  }
  async function operation(work) {
    if(busy)return;
    busy=true;updateControls();
    try {await work();}catch(e){failure(e);}
    finally {busy=false;updateControls();}
  }
  function attach(saved){
    session=saved;persistent=rememberSeat(saved);
    lastChange=lastCheck=Date.now();paused=blocked=false;updateControls();
  }
  function resume(saved){
    if(session||busy)return;
    attach(saved);notice("Reconnecting…");return poll();
  }
  function connect(join) {
    return operation(async()=>{
      notice(join?"Joining room…":"Creating room…","loading");
      const server=normalizeServer($("online-server").value);
      const code=$("online-code").value.trim().toUpperCase();
      if(join && !/^[A-HJ-NP-Z2-9]{6}$/.test(code))throw Error("Enter a six-character room code.");
      const saved=join&&savedSeats().find(s=>s.server===server&&s.code===code);
      if(saved){
        attach(saved);await receive(await read());return;
      }
      const data=await request(server,join?`/rooms/${code}/join`:"/rooms",{method:"POST",body:{name:$("online-name").value,capacity:Number($("online-capacity").value)}});
      attach({server,code:data.code,token:data.token});await receive(data);
    });
  }
  function read(){
    const query=new URLSearchParams({protocol,ruleset});
    if(snapshot)query.set("since",snapshot.revision);
    return request(session.server,path()+"?"+query,{token:session.token});
  }
  async function poll() {
    if(!session||busy||polling||blocked||document.hidden||finished())return;
    polling=true;lastCheck=Date.now();
    const current=session;
    try {
      let data;
      if(botTurn()&&!covered()){
        try{data=await post("step",{revision:snapshot.revision});}
        catch(e){if(e.status!==409&&e.status!==403)throw e;}
      }
      if(!data&&current===session)data=await read();
      if(session===current&&!busy)await receive(data);
    } catch(e) {
      if(session===current&&!busy)failure(e);
    } finally {polling=false;}
  }
  function command(op,body={},action=null){
    if(!session)return;
    if(blocked){if(!dialog.open)dialog.showModal();return;}
    return operation(async()=>{
      try{await receive(await post(op,body),action);}
      catch(e){
        if(e.status===409||e.status===403)await receive(await read());
        throw e;
      }
    });
  }
  function send(action){
    if(!snapshot?.started||snapshot.state.active!==snapshot.seat||covered())return;
    return command("action",{revision:snapshot.revision,action},action);
  }
  $("online-indicator").onclick=()=>{if(!dialog.open)dialog.showModal();};
  $("online-create").onclick=()=>connect(false);
  $("online-join").onclick=()=>connect(true);
  $("online-code").addEventListener("keydown",event=>{
    if(event.key==="Enter"&&!event.isComposing){event.preventDefault();void connect(true);}
  });
  $("online-start").onclick=()=>command("start");
  $("online-reclaim").onclick=async()=>{
    await command("reclaim");
    if(session&&!covered())dialog.close();
  };
  $("online-copy").onclick=async()=>{
    try {await navigator.clipboard.writeText($("online-invite").value);notice("Invite copied");}
    catch { $("online-invite").select();notice("Copy the selected invitation link.");}
  };
  $("online-end").onclick=()=>operation(async()=>{
    if(snapshot?.seat!==0||!confirm("End room "+session.code+" for everyone? The game and all seats will be permanently deleted."))return;
    await post("end");disconnect(true);notice("Room ended.");
  });
  $("online-leave").onclick=()=>operation(async()=>{
    if(!snapshot||snapshot.started||snapshot.seat===0)return;
    await post("leave");disconnect(true);dialog.close();
  });
  $("online-pause").onclick=()=>operation(async()=>{
    if(!session)return;
    if(!persistent&&!confirm("This browser cannot remember your seat. Stepping away may permanently lose access. Continue?"))return;
    if(snapshot?.ruleset!==undefined&&!blocked){
      try{await post("pause");}catch(e){if(e.status===401||e.expired)throw e;}
    }
    disconnect(false);dialog.close();
  });
  $("online-close").onclick=()=>dialog.close();
  showSaved();updateControls();
  try {
    const saved=tabSeat();
    if(saved&&normalizeServer(saved.server)===saved.server&&
      (!url.searchParams.has("room")||url.searchParams.get("room")===saved.code)&&
      (!url.searchParams.has("server")||normalizeServer(url.searchParams.get("server"))===saved.server)){
      attach(saved);notice("Reconnecting…");queueMicrotask(poll);
    }
  }catch{}
  if(!session && url.searchParams.has("room"))queueMicrotask(()=>{if(!dialog.open)dialog.showModal();});
  function tick(){
    if(!session||busy||polling||paused||blocked||document.hidden||finished())return;
    const now=Date.now(),delay=pollDelay(now-lastChange);
    if(delay===Infinity){
      paused=true;notice("Updates paused. Tap or press a key to resume.");
      $("phone-room").textContent="Paused";return;
    }
    if(now-lastCheck>=(botTurn()&&!covered()?1500:delay))return poll();
  }
  function wake(){
    if(!session||document.hidden||blocked||finished())return;
    paused=false;lastChange=Date.now();return poll();
  }
  // No network requests from hidden tabs, idle rooms or finished games.
  setInterval(tick,500);
  document.addEventListener("visibilitychange",wake);
  for(const type of ["pointerdown","keydown","wheel"])document.addEventListener(type,()=>{if(paused)void wake();},{passive:true});
  return {send,get seat(){return snapshot?.started?snapshot.seat:null;},get covered(){return covered();},
    get actions(){return snapshot?.actions||[];},get busy(){return busy;}};
}
