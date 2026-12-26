const pw=require('playwright'),assert=require('node:assert/strict'),path=require('node:path');
async function test(name){
  const engine=pw[name]||pw.chromium;
  const build=name==='webkit'?'safari':name==='firefox'?'firefox':'chromium';
  const exe=process.env[name.toUpperCase()+'_EXE'];
  if(!exe&&!['chrome','firefox','webkit'].includes(name)) throw Error('Missing browser path for '+name);
  const b=await engine.launch({executablePath:exe,args:name==='vivaldi'&&process.env.VIVALDI_BASIC?['--disable-vivaldi']:[]});
  try{
    const page=await b.newPage({viewport:{width:820,height:690},colorScheme:'dark'});
    page.setDefaultTimeout(6000);
    await page.route('https://github.com/**',r=>r.fulfill({contentType:'text/html',body:'<style>body{color-scheme:dark;background:#0d1117;color:#f0f6fc;margin:24px;--bgColor-default:#0d1117;--fgColor-accent:#4493f8;--fgColor-muted:#9198a1;--borderColor-default:#3d444d}</style><main id="user-profile-frame"><div id="user-repositories-list">Repos</div></main>'}));
    await page.goto('https://github.com/example?tab=repositories#contributed');
    await page.evaluate(()=>{
      const attach=Element.prototype.attachShadow;
      Element.prototype.attachShadow=function(){return attach.call(this,{mode:'open'})};
      const titles=['Fix keyboard navigation in the search field','Add repository filters','Use the selected theme on startup','Show a useful message when results are empty','Cache repository metadata','Update the settings panel'];
      const matches={pulls:[1,2,5],merged:[2],reviews:[4],issues:[3],commits:[0]};
      window.browser={runtime:{onMessage:{addListener(){}},sendMessage:async m=>{
        if(m.action)return {login:'example'};
        if(m.rows)return m.rows.map(r=>r.repo);
        const items=matches[m.kind].map(i=>({url:'https://github.com/example/project/'+i,title:titles[i],repo:'octolab/workspace',merged:i===2||i===4,closed:i===5,date:'2026-10-2'+(8-i)}));
        return {items,total:items.length};
      }}};
    });
    await page.addScriptTag({path:path.resolve(__dirname,'../builds',build,'profile.js')});
    const expected={all:['Commit','PR','Merged PR','Issue','PR review','Closed PR'],pulls:['PR','Merged PR','Closed PR'],merged:['Merged PR'],issues:['Issue'],reviews:['PR review'],commits:['Commit']};
    for(const [kind,labels] of Object.entries(expected)){
      if(kind!=='all') await page.locator('#kind').selectOption(kind);
      await page.locator('summary').click();
      assert.deepEqual(await page.locator('.tag').allTextContents(),labels);
      if(kind==='all'){
        const colors=await page.locator('.tag').evaluateAll(nodes=>nodes.map(n=>getComputedStyle(n).color));
        assert.equal(new Set(colors).size,6);
        if(process.env.PREVIEW && name==='chrome') await page.locator('main').screenshot({path:process.env.PREVIEW});
        await page.evaluate(()=>{document.body.style.cssText='color-scheme:light;background:white;color:#1f2328;--fgColor-accent:#0969da;--fgColor-muted:#59636e'});
        const light=await page.locator('.tag').evaluateAll(nodes=>nodes.map(n=>getComputedStyle(n).color));
        assert.equal(new Set(light).size,6);
        assert.notDeepEqual(light,colors);
        await page.setViewportSize({width:375,height:812});
        await page.waitForFunction(()=>innerWidth===375 && document.documentElement.scrollWidth<=innerWidth);
        await page.setViewportSize({width:820,height:690});
      }
    }
    console.log(name,b.version(),'all filters passed');
  } finally{await b.close()}
}
const names=process.argv.slice(2);
Promise.all((names.length?names:['chrome','firefox','webkit']).map(name=>test(name).catch(e=>{console.error(name,e.message.slice(0,340));process.exitCode=1})));
