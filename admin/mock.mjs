import {daysInRange} from './model.mjs';
const drafts=new Map();
let revision=0;
export const mock={
  mock:true,
  async call(op,args={}){
    if(op==='session')return {role:'owner'};
    if(op==='dashboard'){
      const days=daysInRange(args.from,args.to);
      const metrics=days.flatMap((day,i)=>Object.entries({subscriptions_active:70+i,active_daily:125+i,active_monthly:810+i,devices:177+i,
        sales:85000+i*3800,refunds:3000,commission:14000+i*300,tax:4200,ads_income:9300+i*190,
        server_cost:3100,ai_cost:0,converted:2,trial_eligible:10,ad_requests:930+i*19,
        ad_impressions:700+i*15,ad_fill:75.3,ad_ecpm:13286,db_usage:71,egress_usage:21})
        .map(([key,value])=>({day,key,value})));
      return {registered:1284,income_periods:{sales_month:4250000,sales_year:47885000},growth:days.map((day,i)=>({day,value:10+(i*7)%17})),metrics,
        subscriptions:[{state:'active',tier:'premium',value:8,entitled:86,entitled:86},{state:'grace',tier:'business',value:14,entitled:14},{state:'cancelled',tier:'premium',value:8,entitled:8}],
        plans:[{base_plan_id:'premium-monthly',value:64},{base_plan_id:'premium-yearly',value:22}],
        trials:{active:65,ended:126},rtdn:{processed:126,pending:3}};
    }
    if(op==='history')return drafts.get(args.kind)??[];
    if(op==='audit')return [];
    if(op==='review_notification'){
      const current=drafts.get('notification')?.[0];
      if(!current||current.id!==args.expected)throw new Error('conflict');
      current.reviewed=true;return {id:current.id,status:'reviewed'};
    }
    if(op==='save_draft'||op==='rollback'){
      const history=drafts.get(args.kind)??[];
      const body=op==='rollback'?history.find(x=>String(x.id)===String(args.version))?.body:args.body;
      if(!body||args.expected!==(history[0]?.id??0))throw new Error('conflict');
      const id=++revision;
      drafts.set(args.kind,[{id,body,created_at:new Date().toISOString()},...history]);
      return {id,status:'draft'};
    }
    throw new Error('unknown operation');
  }
};
