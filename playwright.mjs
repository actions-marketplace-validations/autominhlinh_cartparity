import {compare,parseQuote} from './core.mjs';
// Pass two Playwright locators containing only the stripped quote JSON.
export async function compareLocators(store,agent){
  try{
    const strings=await Promise.all([store,agent].map(el=>el.textContent({timeout:3000})));
    return compare(...strings.map(parseQuote));
  }catch{
    return {verdict:'REVIEW',exitCode:2,reason:'input',action:'check_quote_locators'};
  }
}
