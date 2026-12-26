const {chromium}=require('playwright'),assert=require('node:assert/strict');

const {resolve}=require('node:path');
async function run(name){
const path=resolve(__dirname,'../builds/chromium');
const exe=process.env[name.toUpperCase()+'_EXE'];
if(name!=='chrome'&&!exe) throw Error('Set '+name.toUpperCase()+'_EXE');
const args=['--disable-extensions-except='+path,'--load-extension='+path,'--no-first-run'];
if(name==='vivaldi' && process.env.VIVALDI_BASIC) args.push('--disable-vivaldi');
const ctx=await chromium.launchPersistentContext('',{channel:exe?undefined:'chromium',executablePath:exe,headless:true,args});
console.log(name,ctx.browser().version());
try{
ctx.setDefaultTimeout(14000);
const w=ctx.serviceWorkers()[0]||await ctx.waitForEvent('serviceworker');
const account=async()=>ctx.pages().find(p=>p.url().includes('account.html'))||await ctx.waitForEvent('page',p=>p.url().includes('account.html'));
const a=await account();
await a.locator('#guest').waitFor();
await a.route('https://github.com/login/device/code',r=>r.fulfill({json:{device_code:'test',user_code:'TEST-CODE',expires_in:600,interval:5}}));
await a.route('https://github.com/login/oauth/access_token',r=>r.fulfill({json:{access_token:'mock',expires_in:3600}}));
await a.route('https://api.github.com/user',r=>r.fulfill({json:{login:'sindresorhus'}}));
await w.evaluate(()=>{const orig=fetch;self.fetch=(u,o)=>String(u).startsWith('https://api.github.com/')?Promise.resolve(Response.json({total_count:0,items:[]})):orig(u,o)});
await a.evaluate(()=>{navigator.clipboard.writeText=async value=>{window.copied=value}});
await a.click('#start');
await a.getByText('Copied!').waitFor();
assert.equal(await a.evaluate(()=>window.copied),'TEST-CODE');
await a.waitForTimeout(450);
await ctx.route('https://github.com/**',r=>r.fulfill({contentType:'text/html',body:'<div id="user-profile-frame"><div id="user-repositories-list">test</div></div>'}));
const created=ctx.waitForEvent('page');
await a.click('#verify');
const d=await created;
await d.waitForURL(/github.com\/login/);
await d.goto(process.env.TEST_NAVIGATED?'https://github.com/explore':'https://github.com/login/device/success');console.log(d.url());
await a.getByText('You’re all set!').waitFor();
await a.waitForTimeout(550);
assert.equal(d.isClosed(),!process.env.TEST_NAVIGATED);if(process.env.TEST_NAVIGATED){console.log("unrelated tab preserved");return}
assert(await a.evaluate(async()=>(await chrome.tabs.getCurrent()).active));
console.log('closed, returned and confirmed');
await a.click('#continue');
await a.waitForURL('https://github.com/sindresorhus?tab=repositories#contributed');
await a.locator('[data-better-active]').waitFor({state:'attached'});
console.log('contributed open');
}finally{await ctx.close()}

}
const names=process.argv.slice(2);
Promise.all((names.length?names:['chrome']).map(name=>run(name).catch(e=>{
 console.error(name,e.message.slice(0,500));process.exitCode=1;
})));
