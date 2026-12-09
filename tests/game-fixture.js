export * from "../src/game.js";
import {createGame as createEngineGame} from "../src/game.js";
export const createGame=(options={})=>createEngineGame({...options,fog:false});
