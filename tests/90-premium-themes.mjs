import assert from 'node:assert/strict';
import {mkdir, readFile} from 'node:fs/promises';
import {join} from 'node:path';
import {chromium} from './browser.mjs';

const base=new URL(process.env.BIRGA_URL || 'http://127.0.0.1:8099');
const images=process.env.ALLWALLET_061D_SCREENSHOTS;
const projectFile=path=>readFile(new URL('../'+path,import.meta.url),'utf8');
for(const qualifier of ['values','values-v31']){
  const styles=await projectFile('android/app/src/main/res/'+qualifier+'/styles.xml');
  assert.match(styles,/name="windowSplashScreenBackground">@color\/allwallet_background</);
  assert.match(styles,/name="windowSplashScreenAnimatedIcon">@drawable\/allwallet_splash</);
}
assert.match(await projectFile('android/app/src/main/res/values/allwallet_colors.xml'),/allwallet_background">#03120F</);
const config=JSON.parse(await projectFile('capacitor.config.json'));
assert.equal(config.android.adjustMarginsForEdgeToEdge,'auto');
assert.equal(config.android.backgroundColor,'#03120F');
assert.equal(config.plugins.SplashScreen.androidSplashResourceName,'allwallet_splash');
assert.match(await projectFile('android/app/src/main/AndroidManifest.xml'),/android:icon="@mipmap\/allwallet_icon"/);
const browser=await chromium.launch();
try{
  const context=await browser.newContext({viewport:{width:390,height:884},colorScheme:'light',serviceWorkers:'block'});
  await context.route('**/*',route=>{
    const url=new URL(route.request().url());
    if(url.origin!==base.origin)return route.abort();
    if(url.pathname==='/config.js')return route.fulfill({body:'',contentType:'application/javascript'});
    return route.continue();
  });
  await context.route(/app\.[a-f0-9]+\.js/,async route=>{
    const response=await route.fetch();
    const marker='var CUR   = null;';
    const body=(await response.text()).replace(marker,`${marker}
      window.themeEntitlement=(fixture)=>{
        const now=Date.now();
        if(fixture===null) ENT.load(null);
        else {
          CUR={v:EV,uid:'test-theme',tier:'premium',state:'active',verified:true,paidUntil:now+3600000,
            srvNow:now,at:now,peak:now,age:0,trialEnds:0,clockBlocked:false,...fixture};
          write(CUR.uid,CUR);
          startClock();
        }
        render();
      };`).replace('function appStart(){',`window.themeSettings=()=>go('settings');
      window.tryTheme=theme=>setAppearance(theme,false);
      function appStart(){`);
    await route.fulfill({response,body});
  });
  const p=await context.newPage();
  const active=()=>p.locator('html').getAttribute('data-glass');
  const stored=()=>p.evaluate(()=>localStorage.getItem('birga_appearance_v1'));
  const financial=()=>p.evaluate(()=>localStorage.getItem('birga_v1'));
  const entitlement=fixture=>p.evaluate(f=>window.themeEntitlement(f),fixture);
  const apply=theme=>p.evaluate(t=>window.tryTheme(t),theme);
  const shot=async name=>{if(images)await p.screenshot({path:join(images,name+'.png'),animations:'disabled'});};
  if(images)await mkdir(images,{recursive:true});
  await p.goto(base.href);
  await p.locator('.glass-brand').waitFor();
  assert.equal(await active(),'emerald');
  assert.equal(await p.locator('html').getAttribute('data-theme'),'dark');
  assert.equal(await stored(),null);
  const initial=await financial();
  await shot('emerald-dashboard');
  await p.evaluate(()=>window.themeSettings());
  assert.equal(await p.locator('.glass-gallery .glass-premium:not(.glass-free)').count(),7);
  await shot('free-locked-themes');
  await p.locator('[data-act=glass-preview][data-v=mint]').click();
  assert.equal(await p.locator('#modal .glass-large').count(),1);
  await p.locator('#modal [data-act=glass-apply]').click();
  await p.locator('.ptab').first().waitFor();
  assert.equal(await active(),'emerald');
  assert.equal(await apply('gold'),false);
  assert.equal(await stored(),null);
  await entitlement({tier:'free',verified:false,trialTier:'business',trialEnds:Date.now()+900000});
  assert.equal(await apply('mint'),false);
  await entitlement({});
  assert.equal(await apply('mint'),true);
  await p.evaluate(()=>window.themeSettings());
  assert.equal(await p.locator('.glass-gallery .glass-premium:not(.glass-free)').count(),0);
  await shot('premium-unlocked-themes');
  await context.setOffline(true);
  assert.equal(await apply('gold'),true);
  await entitlement({state:'cancelled'});
  assert.equal(await active(),'gold');
  await entitlement({state:'revoked'});
  assert.equal(await active(),'emerald');
  assert.equal(JSON.parse(await stored()).theme,'gold');
  await p.locator('[data-act=glass-motion]').click();
  assert.equal(JSON.parse(await stored()).theme,'gold');
  await entitlement({tier:'business'});
  assert.equal(await active(),'gold');
  await entitlement({paidUntil:Date.now()-100});
  assert.equal(await active(),'emerald');
  await entitlement({at:Date.now()-8*86400000,paidUntil:Date.now()+3600000});
  assert.equal(await active(),'emerald');
  await entitlement(null);
  assert.equal(await active(),'emerald');
  assert.equal(await financial(),initial);
  await context.setOffline(false);
  await p.reload();
  await p.locator('.glass-brand').waitFor();
  assert.equal(await active(),'emerald');
  await entitlement({tier:'business'});
  assert.equal(await active(),'gold');
  assert.equal(await financial(),initial);
  await p.evaluate(()=>{
    localStorage.removeItem('birga_appearance_v1');
    localStorage.setItem('birga_v1',JSON.stringify({version:1,settings:{theme:'light'},transactions:[]}));
  });
  const legacy=await financial();
  await p.reload();
  await p.locator('#screen h1').waitFor();
  assert.equal(await active(),null);
  assert.equal(await p.locator('html').getAttribute('data-theme'),'light');
  assert.equal(await financial(),legacy);
  console.log('PASS — appearance defaults, preview, Free/trial/Premium/Business, offline, expiry, sign-out, renewal, retained data');
}finally{
  await browser.close();
}
