import {verify} from './analyze.js';
import {baseline} from './files.js';
verify(process.argv[2]||baseline);
