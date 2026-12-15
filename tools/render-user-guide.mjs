import {mkdir, readFile} from 'node:fs/promises';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {chromium} from '../tests/browser.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const locale = process.argv[2] || 'uz';
if (!/^[a-z]{2,3}(?:-[A-Z]{2})?$/.test(locale)) throw new Error('Invalid guide locale');
const source = await readFile(join(root, 'docs/user-guide', locale + '.md'), 'utf8');
const logo = await readFile(join(root, 'docs/branding/allwallet/final-logo.webp'));
const capture = await readFile(join(process.env.ALLWALLET_GUIDE_CAPTURE_DIR || join(root, 'screenshots/phase06.1F.1'), `guide-${locale}.png`))
  .catch(error => { if(error.code !== 'ENOENT') throw error; return null; });
const output = process.argv[3] || join(root, 'docs/user-guide/pdf');
const escape = text => text.replace(/[&<>"']/g, c => ({
  '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;',
}[c]));
const title = source.match(/^# (.+)$/m)?.[1];
const androidBuild = await readFile(join(root, 'android/app/build.gradle'), 'utf8');
const appVersion = androidBuild.match(/^\s*versionName "([^"]+)"\s*$/m)?.[1];
const chapters = [...source.matchAll(/^## (\d\d)\. (.+)\r?\n([\s\S]*?)(?=^## |$\s*(?![\s\S]))/gm)];
if (!title || chapters.length !== 41 || chapters.some(([, n], index) => Number(n) !== index + 1)) {
  throw new Error('A title and 41 numbered chapters are required');
}
const direction = ['ar','ur'].includes(locale) ? 'rtl' : 'ltr';
const contents={uz:'Mundarija',ru:'Содержание',en:'Contents',es:'Índice',ar:'المحتويات',ur:'فہرست',
  hi:'विषय-सूची','pt-BR':'Sumário',id:'Daftar isi',tr:'İçindekiler',
  it:'Indice',th:'สารบัญ',fil:'Talaan ng nilalaman',
  ja:'目次',ko:'목차','zh-CN':'目录',fr:'Sommaire',bn:'সূচিপত্র',vi:'Mục lục',de:'Inhaltsverzeichnis'}[locale] || 'Contents';
function formatted(text) {
  if(direction !== 'rtl')return escape(text);
  return text.split(/([+\u2212-]?\d+(?:[.,:/-]\d+|[ \u00a0\u202f]\d{3})*(?:[ \u00a0\u202f](?:UZS|USD|EUR|RUB|KZT))?%?|[A-Za-z]+(?:[.-][A-Za-z0-9]+)*(?: [A-Za-z]+(?:[.-][A-Za-z0-9]+)*)*)/g)
    .map((part,i)=>i%2?'<bdi dir="ltr">'+escape(part)+'</bdi>':escape(part)).join('');
}
const html = `<!doctype html><html lang="${locale}" dir="${direction}"><meta charset="utf-8">
<style>
  * {box-sizing:border-box}
  body {margin:0;color:#132c28;font:11pt/1.6 system-ui,sans-serif}
  html[dir=rtl] body {font-family:Tahoma,'Noto Sans Arabic',Arial,sans-serif;line-height:1.8}
  html[dir=rtl] h1 {line-height:1.6}
  html[dir=rtl] bdi {white-space:nowrap}
  :lang(th) {font-family:'Leelawadee UI','Noto Sans Thai',Tahoma,sans-serif;line-height:1.7;word-break:normal}
  :lang(hi) {font-family:"Noto Sans Devanagari","Nirmala UI",system-ui,sans-serif}
  :lang(bn) {font-family:"Noto Sans Bengali","Nirmala UI",system-ui,sans-serif}
  :lang(ja) {font-family:"Noto Sans CJK JP","Yu Gothic","MS Gothic",sans-serif;line-break:strict}
  :lang(ko) {font-family:"Noto Sans CJK KR","Malgun Gothic",sans-serif;word-break:keep-all}
  :lang(zh-CN) {font-family:"Noto Sans CJK SC","Microsoft YaHei",sans-serif;line-break:strict}
  p, nav a, h2 {overflow-wrap:anywhere}
  .cover {min-height:245mm;display:grid;align-content:center;justify-items:center;text-align:center;
    padding:20mm;background:radial-gradient(ellipse at 65% 25%,#187454,#042720 68%);color:#f5fff9;break-after:page}
  .cover img {inline-size:46mm;border-radius:12mm;box-shadow:0 3mm 12mm #061915}
  h1 {font-size:29pt;line-height:1.2;margin-block:12mm 4mm}
  h2 {font-size:16pt;color:#12624c;margin-block:6mm 2mm;break-after:avoid}
  nav {columns:2;column-gap:8mm;break-after:page}
  nav a {display:block;break-inside:avoid;color:#145e4c;text-decoration:none;padding-block:1mm}
  p {margin-block:0 3mm;orphans:3;widows:3}
  html:is(:lang(it),:lang(th),:lang(fil),:lang(ar),:lang(ur),:lang(es)) nav {font-size:10pt;line-height:1.4}
  html:is(:lang(it),:lang(th),:lang(fil),:lang(ar),:lang(ur),:lang(es)) nav a {padding-block:.7mm}
  .capture {display:block;max-inline-size:70mm;max-block-size:100mm;margin:6mm auto;object-fit:contain}
</style><title>${escape(title)}</title>
<header class="cover">
  <img alt="AllWallet" src="data:image/webp;base64,${logo.toString('base64')}">
  <h1>${escape(title)}</h1><p dir="ltr">AllWallet ${escape(appVersion || '')} · ${locale.toUpperCase()}</p>
</header>
<h2>${escape(contents)}</h2>
<nav aria-label="${escape(contents)}">${chapters.map(([, n, heading]) => `<a href="#chapter-${n}">${n}. ${formatted(heading)}</a>`).join('')}</nav>
${chapters.map(([, n, heading, body]) => `<section id="chapter-${n}"><h2>${n}. ${formatted(heading)}</h2>${
  body.trim().split(/\r?\n\s*\r?\n/).map(paragraph => `<p>${formatted(paragraph.replace(/\*\*/g,''))}</p>`).join('')
}</section>`).join('')}
${capture ? `<img class="capture" alt="${escape(title)}" src="data:image/png;base64,${capture.toString('base64')}">` : ''}`;

await mkdir(output, {recursive:true});
const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  await page.route('**/*', route => route.abort());
  await page.setContent(html);
  await page.evaluate(() => document.fonts.ready);
  await page.pdf({
    path:join(output, `AllWallet-User-Guide-${locale.toUpperCase()}.pdf`),
    format:'A4', printBackground:true, displayHeaderFooter:true, tagged:true,
    headerTemplate:'<div></div>',
    footerTemplate:'<div style="width:100%;text-align:center;font-size:9px;color:#355850"><span class="pageNumber"></span> / <span class="totalPages"></span></div>',
    margin:{top:'13mm',bottom:'13mm',left:'15mm',right:'15mm'},
  });
} finally {
  await browser.close();
}
