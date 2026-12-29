import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';
import {examples,pair} from './cases.mjs';
import {compareLocators} from './playwright.mjs';
const browser=await chromium.launch({executablePath:process.env.CHROME_BIN});
const page=await browser.newPage({offline:true});
await page.setContent('<pre id="store"></pre><pre id="agent"></pre>');
const a=page.locator('#store'),b=page.locator('#agent');
const fixture=async (store,agent)=>page.evaluate(([x,y])=>{
  document.querySelector('#store').textContent=JSON.stringify(x);
  document.querySelector('#agent').textContent=JSON.stringify(y);
},[store,agent]);
async function handwritten(){
 const [x,y]=await Promise.all([a,b].map(async el=>JSON.parse(await el.textContent())));
 const keys=['items','shipping','fee','discount','tax','total'];
 for(const q of [x,y]){
   if(keys.some(k=>!Number.isSafeInteger(q.values[k])))return 'REVIEW';
   const v=q.values;
   if(v.items+v.fee+v.shipping-v.discount+(q.context.taxMode==='exclusive'?v.tax:0)!==v.total)return 'REVIEW';
 }
 if(JSON.stringify(x.context)!==JSON.stringify(y.context)||JSON.stringify(x.lines)!==JSON.stringify(y.lines))return 'REVIEW';
 return keys.every(k=>x.values[k]===y.values[k])?'MATCH':'DIFF';
}
const bench={handwritten:0,library:0};
for(const {store,agent,expected} of examples()){
 await fixture(store,agent);
 assert.equal(await handwritten(),expected);bench.handwritten++;
 assert.equal((await compareLocators(a,b)).verdict,expected);bench.library++;
}
await fixture(...pair());
const adapted=await compareLocators(a,b);
assert.equal(adapted.verdict,'DIFF');
await b.evaluate(el=>el.textContent='{');
assert.equal((await compareLocators(a,b)).verdict,'REVIEW');
await browser.close();
console.log(JSON.stringify({...bench,adapter:adapted.verdict,malformed:'REVIEW'}));
