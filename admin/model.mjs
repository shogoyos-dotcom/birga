export const features = ['billing','ads','smart_check','voice','finance','business','maintenance','upgrade_notice'];
export const finance = ['sales','refunds','commission','tax','ads_income','server_cost','ai_cost'];
export const money = new Set([...finance,'net','sales_month','sales_year','ad_ecpm',...['smart_check','voice','finance','business'].flatMap(x=>['cost','budget','free_cost','premium_cost','business_cost'].map(key=>x+'_'+key))]);
export const adMetrics = ['ad_impressions','ad_requests','ad_fill','ad_ecpm','ads_income'];
export const systemMetrics = ['db_bytes','storage_bytes','egress_bytes','api_requests','realtime_connections','api_error_rate','latency_p50','latency_p95','latency_p99','db_usage','storage_usage','egress_usage'];
export const aiMetrics = ['smart_check','voice','finance','business'].map(name => [name, ['requests','success','errors','input','output','cost','free_cost','premium_cost','business_cost',...(name==='voice'?['seconds']:['finance','business'].includes(name)?['local','remote']:[]),'daily_limit','monthly_limit','budget'].map(key=>name+'_'+key)]);
const snapshot = new Set(['active_daily','active_monthly','devices',...systemMetrics,'ad_fill','ad_ecpm',...aiMetrics.flatMap(([,keys])=>keys.slice(-3))]);
export function bucket(rows, key) {
  return rows.filter(row => row.key === key && typeof row.value === 'number' && Number.isFinite(row.value))
    .sort((a,b)=>a.day.localeCompare(b.day));
}
export function aggregate(rows, key) {
  const series = bucket(rows, key);
  if (!series.length) return null;
  if (snapshot.has(key)) return series.at(-1).value;
  return series.reduce((sum,row)=>sum+row.value,0);
}
export function profit(rows, dates) {
  const series = finance.map(key=>new Map(bucket(rows,key).map(row=>[row.day,row.value])));
  if (!dates.length || dates.some(day=>series.some(values=>!values.has(day)))) return null;
  return dates.reduce((total,day)=>total+series.reduce((sum,values,index)=>sum+values.get(day)*([0,4].includes(index)?1:-1),0),0);
}
export function dateRange(preset, now = new Date()) {
  const today = new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Tashkent'}).format(now);
  const end = new Date(today+'T00:00:00Z');
  const start = new Date(end);
  if (preset==='week' || preset==='month30') start.setUTCDate(end.getUTCDate()-(preset==='week'?6:29));
  if (preset==='month' || preset==='year') start.setUTCDate(1);
  if (preset==='year') start.setUTCMonth(0);
  return [start.toISOString().slice(0,10),today];
}
export function daysInRange(from,to) {
  const cursor = new Date(from+'T00:00:00Z'), days=[];
  while (cursor.toISOString().slice(0,10)<=to && days.length<=367) {
    days.push(cursor.toISOString().slice(0,10)); cursor.setUTCDate(cursor.getUTCDate()+1);
  }
  return days;
}
export function csvReport(rows, dates) {
  const lines=['date,metric,currency,amount'];
  for (const day of dates) for (const key of [...finance,'net']) {
    const value=key==='net'?profit(rows,[day]):bucket(rows,key).find(row=>row.day===day)?.value;
    lines.push([day,key,'UZS',value ?? ''].join(','));
  }
  return lines.join('\r\n')+'\r\n';
}
export function threshold(value) {
  return [95,85,70].find(level => value != null && value>=level) ?? null;
}
export function createAdMobAdapter(read) {
  return { async report(from,to) {
    const rows=await read(from,to);
    return rows.filter(row=>adMetrics.includes(row.key));
  }};
}
