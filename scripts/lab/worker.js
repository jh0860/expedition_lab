import {parentPort,workerData} from 'node:worker_threads';
import {recordGame} from './record.js';
parentPort.on('message',game=>parentPort.postMessage(recordGame(workerData,game)));
