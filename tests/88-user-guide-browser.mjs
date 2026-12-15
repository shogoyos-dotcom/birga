import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {readFileSync,readdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {normalizeNumbers} from './localization-quality.mjs';
import {release} from './upgrade-config.mjs';
import {join} from 'node:path';
import {chromium} from './browser.mjs';

const reviews={};
const dir=new URL('../docs/localization/',import.meta.url);
for(const file of readdirSync(dir).filter(name=>/^reviewed-phase06\.1(?:F\.(?:[3-9]|\d{2,})|G)\.json$/.test(name))){
  const {locales}=JSON.parse(readFileSync(new URL(file,dir)));
  for(const [locale,entries] of Object.entries(locales)){
    const row=reviews[locale]??={};
    for(const [key,digest] of Object.entries(entries)){
      assert.ok(!Object.hasOwn(row,key),'Repeated review '+locale+'/'+key);
      row[key]=digest;
    }
  }
}
const eastAsian=['ja','ko','zh-CN'];
const packet9=['fr','bn','vi','de'];
const packet10=['hi','pt-BR','id','tr'];
const focus=['it','th','fil',...eastAsian,...packet9,...packet10];
const complete=['es','ar','ur',...focus];
// Scale fixed-pixel controls too, without overriding the real wrapping rules.
async function largeText(panel,locale,stage){
  const issues=await panel.evaluate(async root=>{
    await document.fonts.ready;
    const nodes=[root,...root.querySelectorAll('*')];
    // Search replaces the result buttons. Restore original sizes before
    // measuring new nodes to avoid compounding the scale on retained nodes.
    for(const el of nodes){
      el.dataset.qaFont??=el.style.fontSize;
      el.style.fontSize=el.dataset.qaFont;
    }
    const sizes=nodes.map(el=>parseFloat(getComputedStyle(el).fontSize));
    nodes.forEach((el,i)=>el.style.fontSize=(1.5*sizes[i])+'px');
    await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
    const bad=[];
    for(const el of nodes){
      if(el.clientWidth && el.scrollWidth>el.clientWidth+2)bad.push([el.tagName,el.textContent.slice(0,32),el.scrollWidth,el.clientWidth]);
      if(el.matches('button,h2,h3') && el.clientHeight && el.scrollHeight>el.clientHeight+2)bad.push(['height',el.textContent.slice(0,32)]);
    }
    const buttons=[...root.querySelectorAll('[data-guide-index]')].map(el=>el.getBoundingClientRect());
    for(const [i,a] of buttons.entries()){
      if(a.left<-.5||a.right>innerWidth+.5)bad.push(['button clipped',i]);
      for(const b of buttons.slice(i+1)){
        if(Math.min(a.right,b.right)>Math.max(a.left,b.left)+1&&Math.min(a.bottom,b.bottom)>Math.max(a.top,b.top)+1)bad.push(['button overlap',i]);
      }
    }
    const title=root.querySelector('h2')?.getBoundingClientRect();
    const close=root.querySelector('.close-x')?.getBoundingClientRect();
    if(title&&close&&Math.min(title.right,close.right)>Math.max(title.left,close.left)+1)bad.push(['overlap']);
    return bad.slice(0,3);
  });
  assert.deepEqual(issues,[],locale+' / '+stage+' at 320 px, 150%');
}
const base=new URL(process.env.BIRGA_URL || 'http://127.0.0.1:8099');
const browser=await chromium.launch();
const screenshots=process.env.ALLWALLET_GUIDE_SCREENSHOTS;
try {
  const context=await browser.newContext({viewport:{width:320,height:720},serviceWorkers:'block'});
  await context.route('**/*', route=>{
    if(new URL(route.request().url()).origin!==base.origin)return route.abort();
    if(new URL(route.request().url()).pathname==='/config.js')return route.fulfill({body:'window.ALLWALLET_QA_LANGUAGES=true;',contentType:'application/javascript'});
    return route.continue();
  });
  const page=await context.newPage();
  // Record the fonts Chromium actually used on the screenshot host. A CSS
  // family declaration alone cannot confirm fallback or CJK glyph coverage.
  const fonts=screenshots?await context.newCDPSession(page):null;
  if(fonts){
    await fonts.send('DOM.enable');
    await fonts.send('CSS.enable');
  }
  async function checkTitleFont(locale){
    const {root}=await fonts.send('DOM.getDocument');
    const {nodeId}=await fonts.send('DOM.querySelector',{nodeId:root.nodeId,selector:'#modal .sheet h2'});
    const {fonts:used}=await fonts.send('CSS.getPlatformFontsForNode',{nodeId});
    assert.ok(used.some(f=>f.glyphCount>0&&!/lastresort/i.test(f.familyName)),locale+' rendered title');
    console.log('Guide title',locale,used.map(f=>f.familyName+' '+f.glyphCount).join(', '));
  }
  await page.route(/app\.[a-f0-9]+\.js/,async route=>{
    const response=await route.fetch();
    const body=(await response.text()).replace('function openUserGuide(localeOverride){',
      'window.guideTestPairs=I18N;window.guideTestOpen=openUserGuide;window.guideTestSettings=(theme)=>{closeModal();if(theme){ENT.paidTier=()=> "premium";ENT.paidRemaining=()=>86400000;setAppearance(theme,false);}go("settings");};function openUserGuide(localeOverride){');
    await route.fulfill({response,body});
  });
  const draftRequests=[];
  page.on('request',request=>{
    if(/\/locale-[a-zA-Z-]+\.[0-9a-f]{10}\.json$/.test(new URL(request.url()).pathname))draftRequests.push(request.url());
  });
  await page.goto(base.href);
  await page.waitForFunction(()=>window.guideTestSettings && window.ALLWALLET_GUIDES?.uz?.length===41);
  assert.equal(await page.evaluate(()=>window.ALLWALLET_GUIDES.en.length),41);
  // Check the bundled guide, including headings previously mistranslated as a boat and ads.
  const guides=await page.evaluate(codes=>Object.fromEntries(codes.map(k=>[k,window.ALLWALLET_GUIDES[k]])),complete);
  for(const [locale,chapters] of Object.entries(guides)){
    assert.equal(chapters.length,41,locale);
    assert.match(chapters[17].join(' '),/FIFO/);
    assert.match(chapters[31].join(' '),/Emerald Glass/);
    assert.match(chapters[36].join(' '),/SHA-256/);
    assert.match(chapters[38].join(' '),/DELETE/);
    const body=chapters.flat().join(' ');
    assert.doesNotMatch(body,/[\uFFFD\u2047]|Wiederherstellen und Wiederherstellen|A qui le business/i);
    if(locale!=='ko')assert.doesNotMatch(body,/\p{Script=Hangul}/u);
  }
  assert.match(guides.bn[3][0],/নেভিগেশন/);
  assert.match(guides.bn[30][0],/বিজ্ঞপ্তি/);
  assert.match(guides.bn[36][0],/ব্যাকআপ.*পুনরুদ্ধার/);
  assert.match(guides.fr[25][0],/AI Business/);
  assert.match(guides.de[35][0],/synchronisieren/i);
  assert.match(guides.de[36][0],/sichern.*wiederherstellen/i);
  const financial=()=>page.evaluate(()=>localStorage.getItem('birga_v1'));
  const before=await financial();
  await context.setOffline(true);
  await page.evaluate(()=>window.guideTestSettings());
  if(screenshots){
    await mkdir(screenshots,{recursive:true});
    await page.screenshot({path:join(screenshots,'settings-uz.png'),fullPage:true});
  }
  await page.locator('[data-act=user-guide]').click();
  assert.equal(await page.locator('[data-guide-content] li').count(),41);
  if(screenshots)await page.screenshot({path:join(screenshots,'guide-uz.png')});
  await page.locator('[data-guide-search]').fill('termoetiketka');
  await page.locator('[data-guide-index="16"]').click();
  assert.match(await page.locator('[data-guide-content]').innerText(),/500 000/);
  await page.getByRole('button',{name:'Keyingi',exact:true}).click();
  assert.match(await page.locator('[data-guide-content] h3').innerText(),/FIFO/);
  if(screenshots)await page.screenshot({path:join(screenshots,'guide-uz-fifo.png')});
  await page.evaluate(()=>window.guideTestSettings());
  await page.locator('[data-act=user-guide]').click();
  assert.match(await page.locator('[data-guide-content] h3').innerText(),/FIFO/);
  await page.getByRole('button',{name:'Mundarija'}).click();
  assert.equal(await page.locator('[data-guide-content] li').count(),41);
  assert.equal(await financial(),before);
  await page.evaluate(()=>window.guideTestSettings());
  await page.locator('[data-act=set-lang][data-l=en]').click();
  assert.equal(await page.locator('[data-act=user-guide]').innerText(),'User guide');
  assert.equal(await page.locator('[data-act=locale-preview]').innerText(),'Translation preview');
  if(screenshots)await page.screenshot({path:join(screenshots,'settings-en.png'),fullPage:true});
  await page.locator('[data-act=user-guide]').click();
  assert.equal(await page.locator('.sheet:has([data-guide-content])').getAttribute('lang'),'en');
  if(screenshots)await page.screenshot({path:join(screenshots,'guide-en.png')});
  await page.locator('[data-guide-search]').fill('thermal labels');
  assert.ok(await page.locator('[data-guide-index="16"]').isVisible());
  await page.evaluate(()=>window.guideTestSettings());
  await page.locator('[data-act=set-lang][data-l=ru]').click();
  assert.equal(await page.locator('[data-act=user-guide]').innerText(),'Руководство пользователя');
  assert.equal(await page.locator('[data-act=locale-preview]').innerText(),'Предпросмотр переводов');
  if(screenshots)await page.screenshot({path:join(screenshots,'settings-ru.png'),fullPage:true});
  await page.locator('[data-act=user-guide]').click();
  assert.equal(await page.locator('.sheet:has([data-guide-content])').getAttribute('lang'),'ru');
  assert.equal(await page.locator('[data-guide-content] li').count(),41);
  if(screenshots)await page.screenshot({path:join(screenshots,'guide-ru.png')});
  assert.equal(draftRequests.length,0);
  await context.setOffline(false);
  await page.evaluate(()=>window.guideTestSettings());
  await page.locator('[data-act=locale-preview]').click();
  const initialSample=page.locator('[data-locale-content]');
  assert.match(await page.locator('#modal .sheet').innerText(),/Тестовый каталог\. Язык приложения не изменится\./);
  assert.equal(await page.locator('[data-locale-preview]').evaluate(select=>select.labels[0].firstChild.textContent.trim()),'Язык');
  await initialSample.getByText('एक दिन के लिए टालें',{exact:true}).waitFor();
  assert.ok(draftRequests.some(url=>url.includes('/locale-hi.')));
  assert.equal(await initialSample.getByText('एक दिन के लिए टालें',{exact:true}).count(),1);
  assert.equal(await initialSample.getByText('स्टॉक में बची मात्रा जाँचें।',{exact:true}).count(),1);
  assert.equal(await initialSample.locator('li').filter({hasText:'एक दिन सोना'}).count(),0);
  const languageBeforePreview=await financial();
  for(const [locale, label, direction] of [
    ['ar','الإعدادات','rtl'],['ur','ترتیبات','rtl'],['es','Ajustes','ltr'],
    ['hi','सेटिंग्स','ltr'],['pt-BR','Configurações','ltr'],['id','Pengaturan','ltr'],['tr','Ayarlar','ltr'],
    ['it','Impostazioni','ltr'],['th','การตั้งค่า','ltr'],['fil','Mga setting','ltr'],
    ['ja','設定','ltr'],['ko','설정','ltr'],['zh-CN','设置','ltr'],
    ['fr','Paramètres','ltr'],['bn','সেটিংস','ltr'],['vi','Cài đặt','ltr'],['de','Einstellungen','ltr'],
  ]){
    await page.locator('[data-locale-preview]').selectOption(locale);
    if(release.guides[locale]){
      assert.equal(await page.locator('[data-locale-preview] option:checked').textContent(),release.guides[locale].name);
    }
    const sample=page.locator('[data-locale-content]');
    const expectedCount=Number((await sample.locator('p.note').innerText()).split('/')[1]);
    assert.equal(await sample.locator('li').count(),expectedCount);
    assert.equal(await sample.getAttribute('lang'),locale);
    assert.equal(await sample.evaluate(el=>getComputedStyle(el).direction),direction);
    const settingsRow=sample.locator('li').filter({has:page.locator('small').getByText('Sozlamalar',{exact:true})});
    assert.equal(await settingsRow.locator('span').innerText(),label);
    assert.ok(complete.includes(locale)&&reviews[locale],locale+' missing review records');
    if(reviews[locale]){
      if(complete.includes(locale))assert.equal(Object.keys(reviews[locale]).length,expectedCount);
      const rendered=await sample.locator('li').evaluateAll(nodes=>Object.fromEntries(nodes.map(node=>{
        const key=node.querySelector('small').textContent;
        return [key,[key,...window.guideTestPairs[key],node.querySelector('span').textContent]];
      })));
      for(const [key,digest] of Object.entries(reviews[locale])){
        assert.equal(createHash('sha256').update(JSON.stringify(rendered[key])).digest('hex'),digest,locale+' '+key);
      }
    }
    const sizes=await sample.evaluate(el=>{
      el.style.fontSize='150%';
      const size=[el.clientWidth,el.scrollWidth];
      el.style.fontSize='';
      return size;
    });
    assert.ok(sizes[1]-sizes[0]<=2,locale+' preview overflow at 150%: '+sizes.join('/'));
    if(focus.includes(locale)){
      await largeText(sample,locale,'catalog');
      if(screenshots){
        const key={hi:'Rasmni kesish',tr:'Saqlamasdan chiqish','pt-BR':'Davom etish'}[locale] ||
          (eastAsian.includes(locale)?'Rasmni kesish':'Yangilash');
        const label=sample.locator('small').getByText(key,{exact:true});
        await label.evaluate(el=>el.scrollIntoView({block:'center'}));
        await page.waitForTimeout(300);
      }
    }
    if(screenshots)await page.screenshot({path:join(screenshots,`locale-preview-${locale}.png`)});
    await page.locator('[data-locale-guide]').click();
    const guide=page.locator('.sheet:has([data-guide-content])');
    assert.equal(await guide.getAttribute('lang'),locale);
    assert.equal(await guide.evaluate(el=>getComputedStyle(el).direction),direction);
    assert.equal(await guide.locator('li').count(),41);
    if(focus.includes(locale)){
      // Capture the list only after the sheet finishes sliding into view.
      await guide.evaluate(el=>Promise.all(el.getAnimations().map(a=>a.finished)));
      await largeText(guide,locale,'contents');
      if(fonts&&(eastAsian.includes(locale)||packet9.includes(locale)||packet10.includes(locale)))await checkTitleFont(locale);
    }
    if(screenshots)await page.screenshot({path:join(screenshots,`guide-${locale}.png`)});
    if(complete.includes(locale)){
      const search=guide.locator('[data-guide-search]');
      await context.setOffline(true);
      const labels={
        hi:['अध्याय खोजें','विषय-सूची'],'pt-BR':['Buscar capítulos','Sumário'],
        id:['Cari bab','Daftar isi'],tr:['Bölüm ara','İçindekiler'],
        fr:['Rechercher un chapitre','Sommaire'],bn:['অধ্যায় খুঁজুন','সূচিপত্র'],
        vi:['Tìm chương','Mục lục'],de:['Kapitel suchen','Inhaltsverzeichnis'],
        ja:['章を検索','目次'],ko:['장 검색','목차'],'zh-CN':['搜索章节','目录']}[locale];
      if(labels)assert.equal((await search.evaluate(el=>el.labels[0].innerText)).trim(),labels[0]);
      const current=release.guides[locale];
      if(current)assert.equal(await guide.locator('h2').innerText(),current.title);
      const query=current?.query||{hi:'लागत','pt-BR':'lucro',id:'laba',tr:'kâr',fr:'bénéfice',bn:'মুনাফা',vi:'lợi nhuận',de:'Gewinn',it:'utile',th:'กำไร',fil:'tubo',ja:'利益',ko:'이익','zh-CN':'利润'}[locale]||'FIFO';
      await search.fill(query);
      assert.ok(await guide.locator('li').count()<41);
      if(focus.includes(locale))await largeText(guide,locale,'search results');
      if(labels){
        const fifoTitle=await guide.locator('[data-guide-index="17"]').textContent();
        assert.ok(fifoTitle.toLocaleLowerCase(locale).includes(query.toLocaleLowerCase(locale)),locale+' native search');
      }
      if(screenshots&&focus.includes(locale)){
        await guide.locator('[data-guide-index="17"]').scrollIntoViewIfNeeded();
        await page.screenshot({path:join(screenshots,'search-'+locale+'.png'),animations:'disabled'});
      }
      await guide.locator('[data-guide-index="17"]').click();
      assert.match(normalizeNumbers(await guide.locator('[data-guide-content]').innerText()),/(?<!\d)160[,.\s]000(?!\d)/u);
      assert.equal(await guide.getByRole('button',{name:'Mundarija',exact:true}).count(),0);
      if(labels){
        assert.equal(await guide.locator('[data-guide-index="-1"]').innerText(),labels[1]);
        assert.ok(await guide.evaluate(el=>el.scrollWidth<=el.clientWidth+1));
      }
      if(packet9.includes(locale)||packet10.includes(locale)){
        const [prev,next]={
          hi:['पिछला','अगला'],'pt-BR':['Anterior','Próximo'],
          id:['Sebelumnya','Berikutnya'],tr:['Önceki','Sonraki'],
          fr:['Précédent','Suivant'],bn:['আগেরটি','পরেরটি'],
          vi:['Trước','Tiếp theo'],de:['Zurück','Weiter']
        }[locale];
        for(const [index,label] of [[16,prev],[18,next]]){
          assert.equal(await guide.locator('[data-guide-index="'+index+'"]').innerText(),label);
        }
        await largeText(guide,locale,'FIFO controls');
      }
      await guide.locator('[data-guide-index="18"]').click();
      if(current||focus.includes(locale)){
        await guide.locator('.close-x').click();
        await page.locator('[data-act=locale-preview]').click();
        await page.locator('[data-locale-preview]').selectOption(locale);
        await page.locator('[data-locale-guide][lang="'+locale+'"]').click();
        await guide.locator('[data-guide-content] h3').waitFor();
      }else await page.evaluate(locale=>window.guideTestOpen(locale),locale);
      assert.ok((await guide.locator('[data-guide-content] h3').innerText()).startsWith('19.'));
      if(current||focus.includes(locale)){
        if(focus.includes(locale))await largeText(guide,locale,'resumed chapter');
        if(screenshots&&focus.includes(locale)){
          await page.screenshot({path:join(screenshots,'resumed-19-'+locale+'.png'),animations:'disabled'});
        }
        await guide.locator('[data-guide-index="17"]').click();
        assert.match(await guide.getAttribute('aria-label'),/18[.].*FIFO/i);
        if(focus.includes(locale))await largeText(guide,locale,'restored navigation');
        else assert.ok(await guide.evaluate(el=>{
          el.style.fontSize='150%';
          return el.scrollWidth<=el.clientWidth+1;
        }),locale+' guide overflow');
        if(screenshots)await page.screenshot({path:join(screenshots,'restored-'+locale+'.png')});
        assert.equal(await financial(),languageBeforePreview);
      }
      await context.setOffline(false);
    }
    await page.evaluate(()=>window.guideTestSettings());
    await page.locator('[data-act=locale-preview]').click();
  }
  assert.equal(await page.locator('[data-act=set-lang][data-l=ru]').getAttribute('aria-pressed'),'true');
  assert.equal(await financial(),languageBeforePreview);
  assert.deepEqual(await page.locator('[data-act=set-lang]').evaluateAll(buttons=>buttons.map(button=>button.dataset.l)),JSON.parse(readFileSync(new URL('../docs/user-guide/locales.json',import.meta.url))));
  for(const theme of ['emerald','mint','gold','royal','amethyst','titanium','pearl','ocean']){
    await page.evaluate(theme=>window.guideTestSettings(theme),theme);
    assert.equal(await page.locator('html').getAttribute('data-glass'),theme);
    for(const width of [320,360,390,412,460]){
      await page.setViewportSize({width,height:720});
      assert.ok(await page.locator('html').evaluate(el=>el.scrollWidth<=el.clientWidth),`${theme}/${width}px settings overflow`);
    }
    if(screenshots)await page.screenshot({path:join(screenshots,`settings-${theme}.png`),fullPage:true});
  }
  assert.deepEqual(new Set(Object.keys(reviews)),new Set(complete));
  console.log('PASS resolved preview digests',Object.values(reviews).reduce((n,values)=>n+Object.keys(values).length,0));
  console.log('PASS — 41 chapters, offline search, chapter navigation, resume and unchanged financial storage');
} finally {
  await browser.close();
}
