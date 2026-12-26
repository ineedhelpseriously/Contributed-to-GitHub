const {Builder}=require('selenium-webdriver');
const ff=require('selenium-webdriver/firefox');
const assert=require('node:assert/strict');
const path=require('node:path'),fs=require('node:fs'),os=require('node:os');
const Zip=require('adm-zip');
(async()=>{
  const opts=new ff.Options().setBinary(process.env.FIREFOX_EXE||require('playwright').firefox.executablePath()).addArguments('-headless');
  const driver=await new Builder().forBrowser('firefox').setFirefoxOptions(opts)
    .setFirefoxService(new ff.ServiceBuilder(process.env.GECKODRIVER)).build();
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'ctg-test-'));
  const file=path.join(dir,'fixture.zip');
  try{
    const zip=new Zip(path.resolve(__dirname,'../builds/Contributed-to-GitHub-firefox.zip'));
    // Only instrument a disposable copy. Firefox blocks webdriver injection into add-on pages.
    const fixture=async function(){
      window.fetch=async url=>Response.json(url.endsWith('/device/code')?
        {user_code:'TEST-CODE',device_code:'test',expires_in:300,interval:5}:
        url.endsWith('/access_token')?{access_token:'mock',expires_in:60}:{login:'example'});
      Object.defineProperty(navigator,'clipboard',{value:{writeText:async v=>window.copied=v}});
      const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
      const account=await browser.tabs.getCurrent();
      document.querySelector('#start').click();
      await wait(450);
      if(window.copied!=='TEST-CODE'||!document.querySelector('.copied'))return;
      document.querySelector('#verify').click();
      await wait(1200);
      const tab=await browser.tabs.get(verificationTab);
      await browser.tabs.update(tab.id,{url:'https://github.com/login/device/test-fixture'});
      for(let i=0;i<80;i++){
        await wait(160);
        if(document.querySelector('h1').textContent==='You’re all set!' &&
          (await browser.tabs.get(account.id)).active &&
          !(await browser.tabs.query({})).some(t=>t.id===tab.id)){
          location.hash='passed';return;
        }
      }
    };
    zip.updateFile('account.js',Buffer.from(zip.readAsText('account.js')+'\n('+fixture.toString()+')();'));
    zip.writeZip(file);
    const original=await driver.getAllWindowHandles();
    await driver.installAddon(file,true);
    const account=await driver.wait(async()=> (await driver.getAllWindowHandles()).find(h=>!original.includes(h)),10000);
    await driver.switchTo().window(account);
    await driver.wait(async()=> (await driver.getCurrentUrl()).endsWith('#passed'),18000);
    assert.equal((await driver.getAllWindowHandles()).length,original.length+1);
    console.log('Firefox simulated sign-in and device tab closure passed');
  }finally{await driver.quit();if(fs.existsSync(file))fs.unlinkSync(file);fs.rmdirSync(dir)}
})();
