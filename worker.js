const ext=globalThis.browser ?? globalThis.chrome;
const filters = {
  pulls: ['issues','author:','is:pr'],
  merged: ['issues','author:','is:pr is:merged'],
  issues: ['issues','author:','is:issue'],
  reviews: ['issues','reviewed-by:','is:pr'],
  commits: ['commits','author:','']
};
const cache = new Map();
async function search({login,kind,page,recentOnly=false}) {
  if (!/^[a-z0-9-]{1,39}$/i.test(login) || !Object.hasOwn(filters,kind) ||
      !Number.isInteger(page) || page<1 || page>10) throw Error('Invalid search');
  const [endpoint,qualifier,type] = filters[kind];
  const created=recentOnly && (kind==="issues" || kind==="pulls");
  const query = new URLSearchParams({
    q: qualifier+login+' '+type+' -user:'+login,
    per_page:100, page, sort:created?'created':endpoint==='issues'?'updated':'committer-date',order:'desc'
  });
  const url = 'https://api.github.com/search/'+endpoint+'?'+query;
  const auth=await session();
  const hit = !auth && cache.get(url);
  if (hit && Date.now()-hit.time<300000) return hit.data;
  const response = await fetch(url,{credentials:'omit',cache:'no-store',redirect:'error',
    headers:auth?{Authorization:'Bearer '+auth.token}:{}});
  if(response.status===401 && auth){
    if((await session())?.token===auth.token) await ext.storage.session.remove('auth');
    throw Error('Sign-in expired. Please sign in again.');
  }
  if ([403,429].includes(response.status)) throw Error('GitHub limited searches. Wait a minute and retry.');
  if (!response.ok) throw Error('GitHub search returned '+response.status+'. Try again later.');
  const json = await response.json();
  const items = [];
  for (const x of json.items) {
    const repo = x.repository?.full_name || x.repository_url?.split('/repos/')[1];
    if (!repo || repo.split('/')[0].toLowerCase()===login.toLowerCase() ||
        !x.html_url.startsWith('https://github.com/')) continue;
    items.push({repo,url:x.html_url,title:x.title || x.commit?.message.split('\n')[0] || x.sha,
      date:created?x.created_at:x.updated_at || x.commit?.committer?.date, closed:x.state==='closed', merged:!!x.pull_request?.merged_at});
  }
  const data = {items,total:json.total_count,partial:json.incomplete_results};
  if(cache.size>=40) cache.delete(cache.keys().next().value);
  if(!auth) cache.set(url,{data,time:Date.now()});
  return data;
}

async function session(){
  const {auth}=await ext.storage.session.get('auth');
  if(auth && Date.now()>=auth.expires){
    await ext.storage.session.remove('auth');
    return null;
  }
  return auth;
}
function account(fragment=''){
  return ext.tabs.create({url:ext.runtime.getURL('account.html'+fragment)});
}
ext.runtime.onInstalled.addListener(({reason})=>{if(reason==='install') account()});
ext.action.onClicked.addListener(()=>account());
ext.alarms.onAlarm.addListener(a=>{if(a.name==='expiry') session()});
ext.storage.onChanged.addListener(async(changes,area)=>{
  if(area!=='session'||!changes.auth) return;
  cache.clear();
  const auth=changes.auth.newValue;
  if(auth) ext.alarms.create('expiry',{when:auth.expires});
  else ext.alarms.clear('expiry');
  for(const tab of await ext.tabs.query({url:'https://github.com/*'})){
    ext.tabs.sendMessage(tab.id,{action:'changed'}).catch(()=>{});
  }
});
ext.runtime.onMessage.addListener((msg,sender,reply)=>{
  if(sender.id!==ext.runtime.id) return;
  if(msg.action==='status'){
    session().then(a=>reply({login:a?.login||null}));
    return true;
  }
  if(!sender.url?.startsWith('https://github.com/')) return;
  if(msg.action==='recent'){
    recent(msg.login).then(reply,e=>reply({error:e.message}));
    return true;
  }
  if(msg.action==='account'){
    account(msg.signin?'#signin':'').then(()=>reply({}));
    return true;
  }
  (msg.rows ? order(msg.rows,msg.mode) : search(msg)).then(reply,e=>reply({error:e.message}));
  return true;
});
let ranking;
async function order(rows,mode) {
  ranking ??= fetch(ext.runtime.getURL('rank.wasm')).then(r=>r.arrayBuffer()).then(b=>WebAssembly.instantiate(b));
  // Keep the list usable if a browser disallows WebAssembly in extension pages.
  let compare;
  try { compare=(await ranking).instance.exports.compare; }
  catch { compare=(a,t,b,u,count)=>count && a!==b ? b-a : u-t; }
  return rows.sort((a,b)=>compare(a.count,a.time,b.count,b.time,mode==='count'?1:0)).map(x=>x.repo);
}


async function recent(login){
  if(!/^[a-z0-9-]{1,39}$/i.test(login)) throw Error('Invalid account.');
  const auth=await session();
  if(auth && auth.login.toLowerCase()!==login.toLowerCase()) throw Error('Sign in to the extension with your dashboard account.');
  const groups=await Promise.allSettled(['pulls','reviews','issues','commits'].map(kind=>search({login,kind,page:1,recentOnly:true})));
  const dates=new Map();
  for(const group of groups){
    if(group.status!=='fulfilled') continue;
    for(const item of group.value.items){
      if(!/^[a-z0-9_.-]+\/[a-z0-9_.-]+$/i.test(item.repo)) continue;
      dates.set(item.repo,Math.max(dates.get(item.repo)||0,Date.parse(item.date)||0));
    }
  }
  if(!dates.size && groups.some(g=>g.status==='rejected')){
    if(groups.some(g=>g.reason?.message.includes('422'))) throw Error('GitHub limited profile visibility. Try signing in from the extension icon.');
    throw Error('Could not load contributions. Try again later.');
  }
  return {names:[...dates].sort((a,b)=>b[1]-a[1]).slice(0,10).map(([name])=>name)};
}
