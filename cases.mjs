export function examples(){
  const base={format:'quote',currency:'USD',lines:[{sku:'mug-blue',quantity:1}],
    context:{market:'US-OR',buyer:'guest',delivery:'ground',promotion:'eligible',window:'slot-1',policy:'shared',taxMode:'exclusive',expectedCurrency:'USD'},
    values:{items:1000,shipping:300,fee:0,discount:0,tax:0,total:1300}};
  const mod=(q,values={},context={})=>({...q,values:{...q.values,...values},context:{...q.context,...context}});
  const jp={...mod(base,{discount:1,total:1299},{market:'JP',expectedCurrency:'JPY'}),currency:'JPY'};
  const vn={...mod(base,{items:110000,shipping:20000,tax:10000,total:130000},
    {market:'VN',expectedCurrency:'VND',taxMode:'inclusive'}),currency:'VND'};
  const br={...mod(base,{items:93166,shipping:0,fee:4516,total:97682},{market:'BR',expectedCurrency:'BRL'}),currency:'BRL'};
  return [
    ['Extra service fee',base,mod(base,{fee:500,total:1800}),'DIFF'],
    ['Hidden by a discount',base,mod(base,{fee:500,discount:500}),'DIFF'],
    ['Different delivery',base,mod(base,{shipping:800,total:1800},{delivery:'express'}),'REVIEW'],
    ['Missing tax',base,mod(base,{tax:null}),'REVIEW'],
    ['One yen missing',jp,mod(jp,{discount:0,total:1300}),'DIFF'],
    ['Identical quotes',base,base,'MATCH'],
    ['Fee omitted',br,mod(br,{fee:0,total:93166}),'DIFF'],
    ['Fee included',br,br,'MATCH'],
    ['Incomplete breakdown',br,mod(br,{fee:null}),'REVIEW'],
    ['Credit retained',jp,jp,'MATCH'],
    ['Credit unknown',jp,mod(jp,{discount:null}),'REVIEW'],
    ['Included tax changed',vn,mod(vn,{tax:9000}),'DIFF'],
    ['Included tax agrees',vn,vn,'MATCH'],
    ['Tax counted twice',vn,mod(vn,{total:140000}),'REVIEW']
  ].map(([label,store,agent,expected])=>({label,store:structuredClone(store),agent:structuredClone(agent),expected}));
}
export function pair(){
  const {store:a,agent:b}=examples()[1];
  return [
    {format:'woo',context:a.context,items:a.lines,totals:{currency_code:'USD',currency_minor_unit:2,
      total_items:'1000',total_shipping:'300',total_fees:'0',total_discount:'0',total_tax:'0',total_price:'1300'}},
    {format:'ucp',context:b.context,version:'2026-08-25',status:'ready_for_complete',currency:'USD',
      line_items:[{item:{id:'mug-blue'},quantity:1}],noDiscount:false,
      totals:[{type:'subtotal',amount:1000},{type:'fulfillment',amount:300},{type:'fee',amount:500},
        {type:'discount',amount:-500},{type:'tax',amount:0},{type:'total',amount:1300}]}
  ];
}
