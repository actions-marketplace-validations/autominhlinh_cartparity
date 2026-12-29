import type {Result} from './index.mjs';
type QuoteLocator = {textContent(options?:{timeout?:number}):Promise<string|null>};
export function compareLocators(store:QuoteLocator,agent:QuoteLocator):Promise<Result>;
