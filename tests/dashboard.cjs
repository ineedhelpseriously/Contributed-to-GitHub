const pw=require('playwright'),assert=require('node:assert/strict'),path=require('node:path');
async function test(name){
  const engine=pw[name]||pw.chromium;
  const build=name==='webkit'?'safari':name==='firefox'?'firefox':'chromium';
  const exe=process.env[name.toUpperCase()+'_EXE'];
  if(!exe&&!['chrome','firefox','webkit'].includes(name)) throw Error('Missing browser path for '+name);
  const b=await engine.launch({executablePath:exe,args:name==='vivaldi'&&process.env.VIVALDI_BASIC?['--disable-vivaldi']:[]});
  try{
    const page=await b.newPage({viewport:{width:340,height:420},colorScheme:'dark'});
    page.setDefaultTimeout(5000);
    await page.route('https://github.com/',r=>r.fulfill({contentType:'text/html',body:'<meta name="user-login" content="example"><style>body{background:#0d1117;color:#f0f6fc;color-scheme:dark;font:14px system-ui}ul{list-style:none;padding:0}</style><nav><ul><li><div><h3><span>Top repositories</span><span></span></h3></div><ul id="original"><li>Owned</li><li>Show more</li></ul></li></ul></nav>'}));
    await page.goto('https://github.com/');
    await page.evaluate(()=>{
      const attach=Element.prototype.attachShadow;
      Element.prototype.attachShadow=function(){return attach.call(this,{mode:'open'})};
      window.calls=0;
      window.browser={runtime:{onMessage:{addListener(fn){window.changed=fn}},sendMessage:async m=>{
        window.calls++;
        if(m.action!=='recent'||m.login!=='example')throw Error();
        return {names:['octolab/workspace','demo/tools']};
      }}};
    });
    await page.addScriptTag({path:path.resolve(__dirname,'../builds',build,'dashboard.js')});
    const select=page.locator('select');
    assert.equal(await page.locator('option').count(),2);
    assert.equal(await page.evaluate(()=>window.calls),0);
    await select.selectOption('recent');
    await page.locator('a').first().waitFor();
    assert.equal(await page.locator('a').first().getAttribute('href'),'https://github.com/octolab/workspace');
    assert.equal(await page.locator('#original').isVisible(),false);
    await select.selectOption('top');
    assert(await page.locator('#original').isVisible());
    await select.selectOption('recent');
    await page.evaluate(()=>window.changed({action:'changed'}));
    assert.equal(await select.inputValue(),'top');
    assert.equal(await page.locator('a').count(),0);
    console.log(name,'dashboard passed');
  }finally{await b.close()}
}
const names=process.argv.slice(2);
Promise.all((names.length?names:['chrome','firefox','webkit']).map(name=>test(name).catch(e=>{console.error(name,e.message.slice(0,340));process.exitCode=1})));
