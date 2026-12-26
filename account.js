const ext=globalThis.browser ?? globalThis.chrome;
const client_id='Iv23liAWb67zMs2zgrWt';
const $=selector=>document.querySelector(selector);
const statusLine=$('[role=status]');
let attempt=0;
async function post(path,params={}){
  const r=await fetch('https://github.com/login/'+path,{
    method:'POST',credentials:'omit',redirect:'error',headers:{Accept:'application/json'},
    body:new URLSearchParams({client_id,...params}),signal:AbortSignal.timeout(20000)
  });
  const data=await r.json();
  if(!r.ok && !data.error) throw Error();
  return data;
}
let verificationTab,copyTimer;
const deviceUrl='https://github.com/login/device';
async function deviceTab(includeLogin=false){
  if(verificationTab==null) return;
  try{
    const tab=await ext.tabs.get(verificationTab);
    const url=new URL(tab.pendingUrl || tab.url);
    if(includeLogin && url.origin==='https://github.com' && url.pathname==='/login' &&
       [deviceUrl,'/login/device'].includes(url.searchParams.get('return_to'))) return tab;
    if(url.origin==='https://github.com' && /^\/login\/device(?:\/|$)/.test(url.pathname)) return tab;
  }catch{} // Closed or navigated outside the permitted site.
}
$('#verify').onclick=async()=>{
  const button=$('#verify');
  button.disabled=true;
  try{
    const previous=await deviceTab(true);
    if(previous) await ext.tabs.update(previous.id,{active:true});
    else verificationTab=(await ext.tabs.create({url:deviceUrl})).id;
  }catch{statusLine.textContent='Could not open GitHub. Please try again.'}
  finally{button.disabled=false}
};
async function finishVerification(){
  const original=await ext.tabs.getCurrent();
  const device=await deviceTab();
  if(!original || !device) return;
  if(device.active && device.windowId===original.windowId) await ext.tabs.update(original.id,{active:true});
  if(await deviceTab()) await ext.tabs.remove(device.id);
}
function show(login,fresh=false){
  if(!login) return;
  attempt++;
  $('#start').hidden=$('#device').hidden=true;
  $('#account').hidden=false;
  $('#success').hidden=!fresh;
  $('h1').textContent=fresh?'You’re all set!':'Signed in as @'+login;
  $('#info').textContent=fresh?'Signed in as @'+login+'. Continue to see the repositories you’ve contributed to.':'View your contributions or manage repository access below.';
  $('details').open=!fresh;
  $('#guest').hidden=true;
  $('output').textContent='';
  $('#continue').textContent=fresh?'Continue →':'View my contributions →';
  statusLine.textContent='';
}
async function copyCode(){
  const code=$('output').textContent;
  if(!code || $('#device').hidden) return;
  let copied=false;
  try{
    await navigator.clipboard.writeText(code);
    copied=true;
  }catch{}
  if($('#device').hidden || $('output').textContent!==code) return;
  const button=$('#copy');
  clearTimeout(copyTimer);
  button.classList.remove('copied');
  $('#copy span').textContent=copied?'Copied!':'Copy code';
  if(copied){
    void button.offsetWidth;
    button.classList.add('copied');
    copyTimer=setTimeout(()=>{
      button.classList.remove('copied');
      $('#copy span').textContent='Copy again';
    },1900);
  }
  statusLine.textContent=copied?'Code copied. Paste it on GitHub with Ctrl+V (⌘V on Mac).':'Automatic copying was blocked. Click Copy code or select the code and copy it manually.';
}
$('#copy').onclick=copyCode;
$('#continue').onclick=async()=>{
  const {login}=await ext.runtime.sendMessage({action:'status'});
  if(!login){location.replace('account.html');return}
  const url='https://github.com/'+encodeURIComponent(login)+'?tab=repositories#contributed';
  const tab=await ext.tabs.getCurrent();
  if(tab) await ext.tabs.update(tab.id,{url});
  else location.replace(url);
};
async function connect(){
  verificationTab=undefined;
  const id=++attempt;
  $('#start').disabled=true;
  statusLine.textContent='Requesting a code from GitHub…';
  let message='Could not connect to GitHub. Please try again.';
  try{
    const d=await post('device/code');
    if(id!==attempt) return;
    if(!d.device_code || !d.user_code) throw Error();
    $('#start').hidden=true;
    $('h1').textContent='Finish signing in on GitHub';
    $('#info').textContent='Approve Contributed to GitHub. We’ll bring you back here when you’re signed in. Never share your code.';
    $('#guest').textContent='Cancel and continue as guest';
    $('#device').hidden=false;
    $('output').textContent=d.user_code;
    statusLine.textContent='Copying code…';
    void copyCode();
    let delay=Math.max(d.interval||5,5)*1000+500;
    const end=Date.now()+d.expires_in*1000;
    while(Date.now()+delay<end){
      await new Promise(resolve=>setTimeout(resolve,delay));
      if(id!==attempt) return;
      const t=await post('oauth/access_token',{device_code:d.device_code,grant_type:'urn:ietf:params:oauth:grant-type:device_code'});
      if(id!==attempt) return;
      if(t.error==='authorization_pending') continue;
      if(t.error==='slow_down'){ delay+=5000; continue; }
      if(!t.access_token){
        if(t.error==='access_denied') message='Sign-in declined. You can continue as a guest.';
        if(t.error==='expired_token') message='Code expired. Request a new code.';
        throw Error();
      }
      const r=await fetch('https://api.github.com/user',{credentials:'omit',redirect:'error',headers:{Authorization:'Bearer '+t.access_token}});
      if(!r.ok) throw Error();
      const {login}=await r.json();
      if(id!==attempt || !login) return;
      await ext.storage.session.set({auth:{login,token:t.access_token,expires:Date.now()+1000*(t.expires_in||28800)}});
      await finishVerification().catch(()=>{});
      show(login,true);
      $('#continue').focus();
      return;
    }
    message='Code expired. Request a new code.';
  }catch{}
  if(id!==attempt) return;
  $('h1').textContent='Would you like to try again?';
  $('#info').textContent='You can still browse public contributions.';
  statusLine.textContent=message;
  $('#device').hidden=true;
  $('#start').disabled=$('#start').hidden=false;
}
$('#start').onclick=connect;
$('#guest').onclick=()=>{attempt++;window.close()};
$('#logout').onclick=async()=>{await ext.storage.session.remove('auth');location.replace('account.html')};
ext.runtime.sendMessage({action:'status'}).then(({login})=>{
  if(login) show(login);
  else if(location.hash==='#signin' && !attempt) connect();
});
