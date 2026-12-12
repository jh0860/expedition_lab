import {defaultRoomServer} from "./multiplayer-config.js";

const storageKey="expedition-room-v1";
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
  function store() {
    try { if(session)sessionStorage.setItem(storageKey,JSON.stringify(session));else sessionStorage.removeItem(storageKey); }catch{}
  }
  function updateControls() {
    $("online-connect").hidden=Boolean(session);
    $("online-message").hidden=!session;
    $("online-lobby").hidden=!session;
    $("online-create").disabled=busy;
    $("online-join").disabled=busy;
    $("online-start").hidden=!session || snapshot?.started || snapshot?.seat!==0;
    $("online-start").disabled=busy || !snapshot || snapshot.roster.length!==snapshot.capacity;
    $("online-leave").disabled=busy;
    for(const id of fields)$(id).disabled=busy;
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
      ...(body!==undefined?{body:JSON.stringify(body)}:{}),
      cache:"no-store",signal:controller.signal});
    }catch(error){
      if(controller.signal.aborted)throw Error("Room server did not respond. Check the URL and try again.");
      throw Error("Could not connect to the room server. Check the host's Worker URL and your internet connection.");
    }finally {clearTimeout(timer);}
    const data=await response.json().catch(()=>({}));
    if(!response.ok) {const e=Error(data.error||`Room server returned ${response.status}.`);e.status=response.status;throw e;}
    if(data.protocol!==1 && !data.left)throw Error("This room server is incompatible with this version of Expedition Lab.");
    return data;
  }
  async function receive(data,action=null) {
    if(data.unchanged) {notice(snapshot?.started?`Player ${snapshot.seat+1}`:`${snapshot?.roster.length??0}/${snapshot?.capacity??0} joined`);return;}
    if(snapshot && data.revision<=snapshot.revision)return;
    const firstGame=data.started&&!snapshot?.started;
    snapshot=data;
    $("online-roster").replaceChildren(...data.roster.map(p=>{
      const li=document.createElement("li");li.textContent=`Player ${p.seat+1}: ${p.name}${p.seat===data.seat?" (you)":""}${p.seat===0?" · Host":""}`;return li;
    }));
    $("online-room-code").textContent=data.code;
    const invite=new URL(location.href);
    invite.searchParams.set("room",data.code);invite.searchParams.set("server",session.server);
    $("online-invite").value=invite.href;
    notice(data.started?`Player ${data.seat+1}`:`${data.roster.length}/${data.capacity} joined`);
    updateControls();
    if(data.started) {
      if(firstGame && dialog.open)dialog.close();
      await onGame(data,action);
    }
  }
  async function operation(work) {
    if(busy)return;
    busy=true;updateControls();
    try {await work();}
    catch(e) {
      notice(e.message||"Unable to connect.","error");
      if(session && [401,404].includes(e.status)) {leaveLocal();notice("Room expired or seat no longer available.");if(!dialog.open)dialog.showModal();}
    }
    finally {busy=false;updateControls();}
  }
  function leaveLocal() {
    const wasPlaying=snapshot?.started;session=null;snapshot=null;store();updateControls();
    if(wasPlaying)onLeave();
    notice("Not connected");
  }
  function connect(join) {
    return operation(async()=>{
      notice(join?"Joining room…":"Creating room…","loading");
      const server=normalizeServer($("online-server").value);
      const code=$("online-code").value.trim().toUpperCase();
      if(join && !/^[A-HJ-NP-Z2-9]{6}$/.test(code))throw Error("Enter a six-character room code.");
      const data=await request(server,join?`/rooms/${code}/join`:"/rooms",{method:"POST",body:{name:$("online-name").value,capacity:Number($("online-capacity").value)}});
      session={server,code:data.code,token:data.token};store();await receive(data);
    });
  }
  async function poll() {
    if(!session||busy||polling||document.hidden||(snapshot?.started && snapshot.state.winner!==null))return;
    polling=true;
    const current=session;
    try {
      const data=await request(current.server,`/rooms/${current.code}${snapshot?`?since=${snapshot.revision}`:""}`,{token:current.token});
      if(session===current&&!busy)await receive(data);
    } catch(e) {
      if(session===current&&!busy) {
        if([401,404].includes(e.status)){leaveLocal();notice("Room expired or seat no longer available.");if(!dialog.open)dialog.showModal();}
        else notice(e.message||"Reconnecting…");
      }
    } finally {polling=false;}
  }
  async function send(action) {
    if(!session || !snapshot?.started || snapshot.state.active!==snapshot.seat || busy)return;
    await operation(async()=>{
      const current=session;
      const data=await request(current.server,`/rooms/${current.code}/action`,{method:"POST",token:current.token,body:{revision:snapshot.revision,action}});
      if(session===current)await receive(data,action);
    });
    // If a response was lost or stale, a subsequent poll reconciles against the server.
    void poll();
  }
  $("online-indicator").onclick=()=>{if(!dialog.open)dialog.showModal();};
  $("online-create").onclick=()=>connect(false);
  $("online-join").onclick=()=>connect(true);
  $("online-code").addEventListener("keydown",event=>{
    if(event.key==="Enter"&&!event.isComposing){event.preventDefault();void connect(true);}
  });
  $("online-start").onclick=()=>operation(async()=>{
    const data=await request(session.server,`/rooms/${session.code}/start`,{method:"POST",token:session.token,body:{}});await receive(data);
  });
  $("online-copy").onclick=async()=>{
    try {await navigator.clipboard.writeText($("online-invite").value);notice("Invite copied");}
    catch {$("online-invite").select();notice("Copy the selected invitation link.");}
  };
  $("online-leave").onclick=()=>operation(async()=>{
    if(!session)return;
    if(snapshot?.started) {
      if(!confirm("Permanently leave your seat on this device? This removes your reconnect credential; the game cannot replace you yet. Choose Cancel and close the dialog if you intend to return."))return;
    } else await request(session.server,`/rooms/${session.code}/leave`,{method:"POST",token:session.token,body:{}});
    leaveLocal();dialog.close();
  });
  $("online-close").onclick=()=>dialog.close();
  updateControls();
  // A tab refresh restores only that tab's private seat token, never an invite.
  try {
    const saved=JSON.parse(sessionStorage.getItem(storageKey)||"null");
    if(saved?.server&&saved?.code&&saved?.token &&
      (!url.searchParams.has("room")||url.searchParams.get("room")===saved.code) &&
      (!url.searchParams.has("server")||normalizeServer(url.searchParams.get("server"))===saved.server)) {
      session=saved;updateControls();notice("Reconnecting…");queueMicrotask(poll);
    }
  }catch{}
  if(!session && url.searchParams.has("room"))queueMicrotask(()=>{if(!dialog.open)dialog.showModal();});
  setInterval(poll,3000);
  document.addEventListener("visibilitychange",()=>{if(!document.hidden)void poll();});
  return {send,get seat(){return snapshot?.started?snapshot.seat:null;},get actions(){return snapshot?.actions||[];},get busy(){return busy;}};
}
