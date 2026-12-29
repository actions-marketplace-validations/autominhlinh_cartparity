import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {pair} from './cases.mjs';
const read=f=>readFileSync(new URL(f,import.meta.url),'utf8');
const code=['core.mjs','cases.mjs','app.js'].map(f=>read(f).replace(/^export /gm,'')).join('\n');
const html=read('page.html').replace('/*STYLE*/',()=>read('style.css')).replace('/*CODE*/',()=>code);
const dir=new URL('./docs/',import.meta.url);
mkdirSync(dir,{recursive:true});
writeFileSync(new URL('index.html',dir),html);
pair().forEach((q,i)=>writeFileSync(new URL(i?'agent.json':'store.json',dir),JSON.stringify(q,null,2)+'\n'));
