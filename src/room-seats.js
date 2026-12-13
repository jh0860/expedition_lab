// Keep each credential scoped to exactly one room on one server. Never put a
// credential in a URL. Independent tabs can still join different rooms.
const tabKey="expedition-room-v1";
const prefix="expedition-seat-v1:";
const key=s=>prefix+s.server+"/"+s.code;
const valid=s=>typeof s?.server==="string"&&/^[A-HJ-NP-Z2-9]{6}$/.test(s.code)&&/^[a-f0-9]{64}$/.test(s.token);
export function tabSeat(){
  try {const seat=JSON.parse(sessionStorage.getItem(tabKey));if(valid(seat))return seat;}catch{}
  return null;
}
export function rememberSeat(seat){
  const record=JSON.stringify(seat);
  try {sessionStorage.setItem(tabKey,record);}catch{}
  try {localStorage.setItem(key(seat),record);return true;}catch{return false;}
}
export function savedSeats(){
  const seats=[];
  try{
    for(let i=0;i<localStorage.length;i++){
      const id=localStorage.key(i);
      if(!id?.startsWith(prefix))continue;
      try{
        const s=JSON.parse(localStorage.getItem(id));
        if(valid(s)&&key(s)===id)seats.push(s);
      }catch{}
    }
  }catch{}
  return seats;
}
export function releaseSeat(seat,forget=false){
  if(tabSeat()?.token===seat.token)try{sessionStorage.removeItem(tabKey);}catch{}
  if(forget)try{
    if(JSON.parse(localStorage.getItem(key(seat)))?.token===seat.token)localStorage.removeItem(key(seat));
  }catch{}
}
