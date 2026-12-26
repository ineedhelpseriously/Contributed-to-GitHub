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
function show(login){
  if(!login) return;
  attempt++;
  $('#start').hidden=$('#device').hidden=true;
  $('#account').hidden=false;
  $('h1').textContent='Signed in as @'+login;
  $('#info').textContent='For private contributions, install the app on selected repositories. It requests read-only access to code, metadata, issues and pull requests. Refresh GitHub after changing access.';
  $('#guest').hidden=true;
  $('output').textContent='';
  $('#continue').textContent='Continue to @'+login+'’s contributions →';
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
  $('#copy').textContent=copied?'Copy again':'Copy code';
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
    $('#info').textContent='Approve Contributed to GitHub, then return to this tab and select Continue. Never share your code.';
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
      show(login);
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
