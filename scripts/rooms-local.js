import {createLocalRoomServer} from "../backend/local.js";
const port=Number(process.env.ROOM_PORT||8787);
createLocalRoomServer().listen(port,"127.0.0.1",()=>console.log(`Local rooms: http://127.0.0.1:${port}`));
