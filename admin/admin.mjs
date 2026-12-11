import {features,finance,money,systemMetrics,aiMetrics,bucket,aggregate,profit,dateRange,daysInRange,csvReport,threshold,createAdMobAdapter} from './model.mjs';

const copy = {
 login:['Admin kirishi','Вход администратора','Admin sign-in'], loginHelp:['Alohida admin hisobi va autentifikator kodi kerak.','Нужны отдельная учётная запись и код приложения.','Use your separate admin account and authenticator code.'],
 email:['Email','Почта','Email'], password:['Parol','Пароль','Password'], continue:['Davom etish','Продолжить','Continue'], verify:['Tasdiqlash','Подтвердить','Verify'], totp:['Autentifikator kodi','Код аутентификатора','Authenticator code'], signout:['Chiqish','Выйти','Sign out'],
 overview:['Umumiy holat','Обзор','Overview'], billing:['Obunalar','Подписки','Subscriptions'], income:['Moliyaviy hisobot','Финансовый отчёт','Financial report'], ads:['Reklama','Реклама','Advertising'], system:['Supabase monitoring','Мониторинг Supabase','Supabase monitoring'], ai:['AI xarajatlari','Расходы ИИ','AI costs'], drafts:['Qoralamalar','Черновики','Drafts'], audit:['Audit jurnali','Журнал аудита','Audit log'],
 period:['Davr','Период','Period'], from:['Boshlanish','Начало','From'], to:['Tugash','Конец','To'], apply:['Ko‘rsatish','Показать','Apply'], export:['CSV yuklash','Скачать CSV','Download CSV'],
 today:['Bugun','Сегодня','Today'], week:['7 kun','7 дней','7 days'], month30:['30 kun','30 дней','30 days'], month:['Joriy oy','Текущий месяц','This month'], year:['Joriy yil','Текущий год','This year'], custom:['Sana oralig‘i','Диапазон дат','Custom dates'],
 missing:['Ma’lumot mavjud emas','Нет данных','No data available'], authError:['Kirish imkoni bo‘lmadi.','Вход не выполнен.','Unable to sign in.'], config:['Admin xizmati sozlanmagan.','Сервис администратора не настроен.','Admin service is unconfigured.'], mfaNeeded:['Tasdiqlangan TOTP faktorini administrator sozlashi kerak.','Администратор должен настроить подтверждённый TOTP.','An administrator must provision a verified TOTP factor.'],
 fail:['So‘rov bajarilmadi.','Запрос не выполнен.','Request failed.'], demo:['Izolyatsiyalangan sinov ma’lumotlari','Изолированные тестовые данные','Isolated test data'], business:['Biznes tahlili','Бизнес-аналитика','Business analytics'],
 registered:['Ro‘yxatdan o‘tganlar','Зарегистрировано','Registered users'], new_users:['Yangi foydalanuvchilar','Новые пользователи','New users'], active_daily:['Kunlik faol','Активны за день','Daily active'], active_monthly:['Oylik faol','Активны за месяц','Monthly active'], devices:['Faol qurilmalar','Активные устройства','Active devices'],
 conversion:['Pullik tarifga o‘tish','Конверсия в оплату','Trial conversion'], trials:['Faol sinovlar','Активные пробные подписки','Active trials'], ended:['Tugagan sinovlar','Завершённые пробные подписки','Ended trials'], growth:['Foydalanuvchilar o‘sishi','Рост пользователей','User growth'],
 sales:['Obuna daromadi','Доход от подписок','Subscription revenue'], refunds:['Qaytarimlar','Возвраты','Refunds'], commission:['Play komissiyasi','Комиссия Play','Play commission'], tax:['Soliqlar','Налоги','Taxes'], ads_income:['Reklama daromadi','Доход от рекламы','Ad revenue'], server_cost:['Server xarajati','Расходы сервера','Server costs'], ai_cost:['AI xarajati','Расходы ИИ','AI costs'], net:['Taxminiy sof foyda','Оценка чистой прибыли','Estimated net profit'],
 ad_impressions:['Ko‘rishlar','Показы','Impressions'], ad_requests:['So‘rovlar','Запросы','Requests'], ad_fill:['To‘ldirish darajasi','Заполняемость','Fill rate'], ad_ecpm:['eCPM','eCPM','eCPM'],
 db_bytes:['Baza hajmi','Размер БД','Database size'],storage_bytes:['Storage hajmi','Размер хранилища','Storage size'],egress_bytes:['Oylik egress','Месячный трафик','Monthly egress'],api_requests:['API so‘rovlari','Запросы API','API requests'],realtime_connections:['Realtime ulanishlar','Подключения Realtime','Realtime connections'],api_error_rate:['Xatolar foizi','Доля ошибок','Error rate'],latency_p50:['p50, ms','p50, мс','p50, ms'],latency_p95:['p95, ms','p95, мс','p95, ms'],latency_p99:['p99, ms','p99, мс','p99, ms'],db_usage:['Baza limiti','Лимит БД','Database quota'],storage_usage:['Storage limiti','Лимит хранилища','Storage quota'],egress_usage:['Egress limiti','Лимит трафика','Egress quota'],
 tiers:['Tarif sozlamalari','Настройки тарифов','Tier settings'], flags:['Funksiya bayroqlari','Флаги функций','Feature flags'], notification:['Bildirishnoma','Уведомление','Notification'], preview:['Oldindan ko‘rish','Предпросмотр','Preview'], save:['Qoralamani saqlash','Сохранить черновик','Save draft'], rollback:['Qoralamani tiklash','Восстановить черновик','Restore draft'], current:['Oldingi qiymat','Предыдущее значение','Previous value'], proposed:['Yangi qoralama','Новый черновик','New draft'], saved:['Qoralama saqlandi.','Черновик сохранён.','Draft saved.'], invalid:['Qoralama yaroqsiz yoki eskirgan.','Черновик недействителен или устарел.','Draft is invalid or outdated.'], readOnly:['Faqat o‘qish','Только чтение','Read only'],
 sales_month:['Oylik daromad','Доход за месяц','Revenue this month'], sales_year:['Yillik daromad','Доход за год','Revenue this year'], cancelled:['Bekor qilingan','Отменённые','Cancelled'], rtdn_errors:['RTDN xatolari','Ошибки RTDN','RTDN errors'], rtdn_retries:['RTDN qayta urinishlari','Повторы RTDN','RTDN retries'],
 subscriptions_active:['Faol obunalar','Активные подписки','Active subscriptions'], review:['Qoralamani tasdiqlash','Согласовать черновик','Approve draft'], reviewed:['Qoralama tasdiqlangan','Черновик согласован','Draft approved'],
 pending:['Navbatda','В очереди','Pending'], processed:['Ishlangan','Обработано','Processed'], status:['Holat','Статус','Status'], rtdn:['RTDN','RTDN','RTDN'],
};
let lang=0, tab='overview', role='', api, factor, dashboard, appliedRange=[], requestId=0, selectedKind='tiers';
const $ = id => document.getElementById(id);
const t = key => copy[key]?.[lang] ?? key;
const names=['uz-UZ','ru-RU','en-GB'];
const text = (tag,value,cls) => Object.assign(document.createElement(tag),{textContent:String(value),...(cls?{className:cls}:{})});
const format = (value,key) => value == null ? t('missing') : new Intl.NumberFormat(names[lang],money.has(key)?{style:'currency',currency:'UZS',minimumFractionDigits:0,maximumFractionDigits:2}:{maximumFractionDigits:2}).format(value)+(key.endsWith('_usage')||['conversion','api_error_rate','ad_fill'].includes(key)?'%':'');
const tabs=['overview','billing','income','ads','system','ai','drafts','audit'];
const paths=['M3 3h8v8H3zm10 0h8v8h-8zM3 13h8v8H3zm10 0h8v8h-8z','M4 6h16v12H4zm0 4h16','M3 18h18M5 15l5-5 4 2 5-7','M5 10h6l7-4v12l-7-4H5z','M4 5h16v5H4zm0 9h16v5H4z','M12 3l2 7 7 2-7 2-2 7-2-7-7-2 7-2z','M4 5h16v14H4zM8 9h8m-8 5h5','M7 3h10v18H7zm3 5h4m-4 4h4m-4 4h4'];
function icon(index){const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('class','icon');svg.setAttribute('aria-hidden','true');const path=document.createElementNS(svg.namespaceURI,'path');path.setAttribute('d',paths[index]);svg.append(path);return svg;}
function button(label,handler){const el=text('button',label);el.type='button';el.onclick=handler;return el;}
function cards(entries){const el=text('div','','cards');for(const [key,val] of entries){const item=text('div','','card glass');item.append(text('span',t(key)),text('strong',format(val,key)));const level=key.endsWith('_usage')?threshold(val):null;if(level)item.append(text('span',level+'%','warning'));el.append(item);}return el;}
function panel(title,...children){const el=text('section','','glass panel');el.append(text('h2',t(title)),...children);return el;}
function grid(rows){const wrapper=text('div','','table');const table=document.createElement('table');for(const cells of rows){const row=table.insertRow();for(const cell of cells)row.insertCell().textContent=String(cell);}wrapper.append(table);return wrapper;}
function chart(series,key){
  const wrapper=text('div','','chart');if(!series.length){wrapper.append(text('p',t('missing'),'muted'));return wrapper;}
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('viewBox','0 0 600 150');svg.setAttribute('role','group');svg.setAttribute('aria-label',t(key));
  const low=Math.min(0,...series.map(x=>x.value)),high=Math.max(1,...series.map(x=>x.value));
  const pts=series.map((x,i)=>[12+(series.length===1?288:i*576/(series.length-1)),139-(x.value-low)*125/(high-low)]);
  const line=document.createElementNS(svg.namespaceURI,'polyline');line.setAttribute('points',pts.map(p=>p.join(',')).join(' '));line.setAttribute('fill','none');line.setAttribute('stroke','currentColor');line.setAttribute('stroke-width','3');svg.append(line);
  const details=text('output',series.at(-1).day+' · '+format(series.at(-1).value,key),'muted');
  for(const [i,p] of pts.entries()){const dot=document.createElementNS(svg.namespaceURI,'circle');dot.setAttribute('cx',p[0]);dot.setAttribute('cy',p[1]);dot.setAttribute('r','5');dot.setAttribute('fill','currentColor');dot.setAttribute('tabindex','0');const value=series[i].day+' · '+format(series[i].value,key);dot.setAttribute('aria-label',value);dot.onfocus=dot.onpointerenter=()=>{details.textContent=value;};svg.append(dot);}
  wrapper.append(svg);const block=text('div','');block.append(wrapper,details);return block;
}
const form=$('period');
function setPeriod(){[form.elements.from.value,form.elements.to.value]=dateRange(form.elements.preset.value);}
function setText(){
  document.documentElement.lang=['uz','ru','en'][lang];
  document.querySelectorAll('[data-t]').forEach(el=>{el.textContent=t(el.dataset.t);});
  const preset=form.elements.preset, prior=preset.value||'month30';
  preset.replaceChildren(...['today','week','month30','month','year','custom'].map(x=>new Option(t(x),x)));preset.value=prior;
}
function render(){
  $('heading').textContent=t(tab); $('kicker').textContent=api?.mock?t('demo'):t('business'); $('role').textContent=role;
  $('nav').replaceChildren(...tabs.filter(x=>x!=='audit'||role==='owner').map(x=>{const el=button(t(x),()=>{tab=x;render();});el.prepend(icon(tabs.indexOf(x)));if(x===tab)el.setAttribute('aria-current','page');return el;}));
  form.hidden=['drafts','audit'].includes(tab);$('export').hidden=tab!=='income'||!dashboard;$('notice').textContent='';const page=$('page');page.replaceChildren();
  if(tab==='drafts'){loadDrafts();return;}if(tab==='audit'){loadAudit();return;}if(!dashboard)return;
  const rows=dashboard.metrics;
  const val=key=>aggregate(rows,key);
  const range=appliedRange, net=profit(rows,range);
  const subscriptionStates=['active','pending','grace','hold','paused','cancelled','expired','refunded','revoked'];
  const tierTotals=tier=>dashboard.subscriptions.filter(x=>x.tier===tier&&['active','grace','cancelled'].includes(x.state)).reduce((n,x)=>n+x.entitled,0);
  if(tab==='overview'){
    const eligible=val('trial_eligible'),converted=val('converted');
    page.append(cards([['registered',dashboard.registered],['new_users',dashboard.growth.reduce((v,x)=>v+x.value,0)],...['active_daily','active_monthly','devices'].map(k=>[k,val(k)]),['trials',dashboard.trials.active],['conversion',eligible>0&&converted!=null?Math.round(converted/eligible*1000)/10:null],['cancelled',dashboard.subscriptions.filter(row=>row.state==='cancelled').reduce((total,row)=>total+row.value,0)],
       ['sales_month',dashboard.income_periods?.sales_month],['sales_year',dashboard.income_periods?.sales_year],
       ...['ads_income','server_cost','ai_cost','commission'].map(k=>[k,val(k)]),['net',net]]),panel('growth',chart(dashboard.growth,'new_users')));
  } else if(tab==='billing'){
    page.append(cards([['Free',Math.max(0,dashboard.registered-tierTotals('premium')-tierTotals('business'))],['Premium',tierTotals('premium')],['Business',tierTotals('business')],['trials',dashboard.trials.active],['ended',dashboard.trials.ended]]),
      panel('status',grid(subscriptionStates.map(k=>[k,dashboard.subscriptions.filter(x=>x.state===k).reduce((n,x)=>n+x.value,0)]))),
      panel('billing',grid(dashboard.plans.map(x=>[x.base_plan_id,x.value])),chart(bucket(rows,'subscriptions_active'),'subscriptions_active')),
      panel('rtdn',cards([...Object.entries(dashboard.rtdn),...['rtdn_errors','rtdn_retries'].map(k=>[k,val(k)])])),panel('conversion',chart(bucket(rows,'converted'),'converted')));
  } else if(tab==='income'){
    page.append(cards([...finance.map(k=>[k,val(k)]),['net',net]]),...finance.map(k=>panel(k,chart(bucket(rows,k),k))),panel('net',chart(range.flatMap(day=>{const amount=profit(rows,[day]);return amount==null?[]:[{day,value:amount}];}),'net')));
  } else if(tab==='ads'){
    const adapter=createAdMobAdapter(async()=>rows);
    adapter.report(range[0],range.at(-1)).then(items=>{if(tab!=='ads'||!page.isConnected)return;
      page.append(cards(['ad_impressions','ad_requests','ad_fill','ad_ecpm','ads_income'].map(k=>[k,aggregate(items,k)])),panel('ads_income',chart(bucket(items,'ads_income'),'ads_income')));});
  } else if(tab==='system') page.append(cards(systemMetrics.map(k=>[k,val(k)])));
  else for(const [name,keys] of aiMetrics)page.append(panel(name,cards(keys.map(k=>[k,val(k)]))));
}
async function loadDashboard(){
  const values=Object.fromEntries(new FormData(form));
  const id=++requestId;
  try{
    const result=await api.call('dashboard',{from:values.from,to:values.to});
    if(id!==requestId)return;
    dashboard=result;appliedRange=daysInRange(values.from,values.to);render();
  }catch{
    if(id!==requestId)return;
    dashboard=null;appliedRange=[];render();$('notice').textContent=t('fail');
  }
}
async function loadAudit(){
  try{const rows=await api.call('audit');if(tab==='audit')$('page').replaceChildren(panel('audit',grid(rows.map(row=>[row.occurred_at,row.operation]))));}
  catch{if(tab==='audit')$('notice').textContent=t('fail');}
}
function emptyDraft(kind){
  if(kind==='flags')return Object.fromEntries(features.map(x=>[x,false]));
  if(kind==='notification')return {title:'',message:''};
  return Object.fromEntries(['free','premium','business'].map(x=>[x,{groups:0,items:0,ai:0,receipts:0,ads:false,features:[]}]));
}
async function loadDrafts(){
  try{
    const kind=selectedKind, history=await api.call('history',{kind});
    if(tab!=='drafts'||kind!==selectedKind)return;
    const current=history[0], latest=current?.id??0;
    const category=document.createElement('select');category.setAttribute('aria-label',t('drafts'));category.replaceChildren(...['tiers','flags','notification'].map(k=>new Option(t(k),k)));category.value=kind;category.onchange=()=>{selectedKind=category.value;loadDrafts();};
    const input=document.createElement('textarea');input.setAttribute('aria-label',t('proposed'));input.value=JSON.stringify(current?.body??emptyDraft(kind),null,2);input.readOnly=role==='analyst';
    const detail=text('pre',current?JSON.stringify(current.body,null,2):t('missing'));
    const outcome=text('p','','muted');outcome.setAttribute('role','status');
    const actions=text('div','','actions');const previous=document.createElement('select');previous.setAttribute('aria-label',t('rollback'));previous.replaceChildren(...history.map(x=>new Option('#'+x.id+' · '+x.created_at,x.id)));
    const execute=async(op,args)=>{try{await api.call(op,{kind,expected:latest,...args});await loadDrafts();$('notice').textContent=t('saved');}catch{outcome.textContent=t('invalid');}};
    actions.append(button(t('preview'),()=>{try{const value=JSON.parse(input.value);outcome.textContent=kind==='notification'?String(value.title??'')+'\n'+String(value.message??''):JSON.stringify(value,null,2);}catch{outcome.textContent=t('invalid');}}));
    if(role!=='analyst')actions.append(button(t('save'),()=>{try{execute('save_draft',{body:JSON.parse(input.value)});}catch{outcome.textContent=t('invalid');}}));
    if(role==='owner'&&kind==='notification'&&current&&!current.reviewed)actions.append(button(t('review'),()=>execute('review_notification',{})));
    if(current?.reviewed)outcome.textContent=t('reviewed');
    if(role==='owner'&&history.length)actions.append(previous,button(t('rollback'),()=>execute('rollback',{version:previous.value})));
    $('page').replaceChildren(panel('drafts',category,text('h3',t('current')),detail,input,actions,outcome));
  }catch{if(tab==='drafts')$('notice').textContent=t('fail');}
}
async function show(){
  role=(await api.call('session')).role;$('login').hidden=true;$('workspace').hidden=false;$('signout').hidden=false;setPeriod();await loadDashboard();
}
async function connect(){
  const config=await fetch('./config.json',{cache:'no-store'}).then(r=>r.ok?r.json():null).catch(()=>null);
  if(!config?.url||!config.anonKey||!/^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(config.url)||!window.supabase)throw new Error('config');
  if (!config.anonKey.startsWith('sb_publishable_')) {
    let publicKey=false;
    try {
      const part=config.anonKey.split('.')[1].replace(/-/g,'+').replace(/_/g,'/');
      publicKey=JSON.parse(atob(part)).role==='anon';
    } catch {}
    if(!publicKey)throw new Error('config');
  }
  const client=window.supabase.createClient(config.url,config.anonKey,{auth:{persistSession:false,detectSessionInUrl:false,autoRefreshToken:false}});
  api={auth:client.auth,async call(op,args={}){const {data,error}=await client.rpc('birga_admin_rpc',{op,args});if(error||data?.error)throw new Error('rpc');return data;}};
}
function start(){
  setText();setPeriod();
  $('language').onchange=e=>{lang=['uz','ru','en'].indexOf(e.target.value);setText();if(role)render();};
  $('theme').onclick=()=>{document.documentElement.dataset.theme=document.documentElement.dataset.theme==='light'?'dark':'light';};
  form.elements.preset.onchange=()=>{if(form.elements.preset.value!=='custom')setPeriod();};
  for(const field of [form.elements.from,form.elements.to])field.oninput=()=>{form.elements.preset.value='custom';};
  form.onsubmit=e=>{e.preventDefault();loadDashboard();};
  $('export').onclick=()=>{const url=URL.createObjectURL(new Blob([csvReport(dashboard.metrics,appliedRange)],{type:'text/csv;charset=utf-8'}));const a=text('a','');a.href=url;a.download='allwallet-business.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};
  $('credentials').onsubmit=async e=>{
    e.preventDefault();const values=Object.fromEntries(new FormData(e.target));e.target.reset();
    try{if(!api)await connect();const {error}=await api.auth.signInWithPassword(values);if(error)throw error;
      const result=await api.auth.mfa.listFactors();factor=result.data?.totp?.find(x=>x.status==='verified');
      if(!factor){await api.auth.signOut({scope:'local'});$('login-status').textContent=t('mfaNeeded');return;}
      $('credentials').hidden=true;$('mfa').hidden=false;$('login-status').textContent='';
    }catch(err){$('login-status').textContent=t(err.message==='config'?'config':'authError');}
  };
  $('mfa').onsubmit=async e=>{e.preventDefault();const code=e.target.elements.code.value;e.target.reset();
    try{const {error}=await api.auth.mfa.challengeAndVerify({factorId:factor.id,code});if(error)throw error;await show();}
    catch{$('login-status').textContent=t('authError');}
  };
  $('signout').onclick=async()=>{await api?.auth?.signOut({scope:'local'});location.reload();};
  if(['127.0.0.1','localhost'].includes(location.hostname) && new URLSearchParams(location.search).get('demo')==='1'){
    import('./mock.mjs').then(module=>{api=module.mock;show();});
  }
}
start();
