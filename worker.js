const filters = {
  pulls: ['issues','author:','is:pr'],
  merged: ['issues','author:','is:pr is:merged'],
  issues: ['issues','author:','is:issue'],
  reviews: ['issues','reviewed-by:','is:pr'],
  commits: ['commits','author:','']
};
const cache = new Map();
async function search({login,kind,page}) {
  if (!/^[a-z0-9-]{1,39}$/i.test(login) || !Object.hasOwn(filters,kind) ||
      !Number.isInteger(page) || page<1 || page>10) throw Error('Invalid search');
  const [endpoint,qualifier,type] = filters[kind];
  const query = new URLSearchParams({
    q: qualifier+login+' '+type+' -user:'+login,
    per_page:100, page, sort:endpoint==='issues'?'updated':'committer-date',order:'desc'
  });
  const url = 'https://api.github.com/search/'+endpoint+'?'+query;
  const auth=await session();
  const hit = !auth && cache.get(url);
  if (hit && Date.now()-hit.time<300000) return hit.data;
  const response = await fetch(url,{credentials:'omit',cache:'no-store',redirect:'error',
    headers:auth?{Authorization:'Bearer '+auth.token}:{}});
  if(response.status===401 && auth){
    if((await session())?.token===auth.token) await chrome.storage.session.remove('auth');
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
      date:x.updated_at || x.commit?.committer?.date, merged:!!x.pull_request?.merged_at});
  }
  const data = {items,total:json.total_count,partial:json.incomplete_results};
  if(cache.size>=40) cache.delete(cache.keys().next().value);
  if(!auth) cache.set(url,{data,time:Date.now()});
  return data;
}

async function session(){
  const {auth}=await chrome.storage.session.get('auth');
  if(auth && Date.now()>=auth.expires){
    await chrome.storage.session.remove('auth');
    return null;
  }
  return auth;
}
function account(fragment=''){
  return chrome.tabs.create({url:chrome.runtime.getURL('account.html'+fragment)});
}
chrome.runtime.onInstalled.addListener(({reason})=>{if(reason==='install') account()});
chrome.action.onClicked.addListener(()=>account());
chrome.alarms.onAlarm.addListener(a=>{if(a.name==='expiry') session()});
chrome.storage.onChanged.addListener(async(changes,area)=>{
  if(area!=='session'||!changes.auth) return;
  cache.clear();
  const auth=changes.auth.newValue;
  if(auth) chrome.alarms.create('expiry',{when:auth.expires});
  else chrome.alarms.clear('expiry');
  for(const tab of await chrome.tabs.query({url:'https://github.com/*'})){
    chrome.tabs.sendMessage(tab.id,{action:'changed'}).catch(()=>{});
  }
});
chrome.runtime.onMessage.addListener((msg,sender,reply)=>{
  if(sender.id!==chrome.runtime.id) return;
  if(msg.action==='status'){
    session().then(a=>reply({login:a?.login||null}));
    return true;
  }
  if(sender.origin!=='https://github.com') return;
  if(msg.action==='account'){
    account(msg.signin?'#signin':'').then(()=>reply({}));
    return true;
  }
  (msg.rows ? order(msg.rows,msg.mode) : search(msg)).then(reply,e=>reply({error:e.message}));
  return true;
});
let ranking;
async function order(rows,mode) {
  ranking ??= fetch(chrome.runtime.getURL('rank.wasm')).then(r=>r.arrayBuffer()).then(b=>WebAssembly.instantiate(b));
  const {compare} = (await ranking).instance.exports;
  return rows.sort((a,b)=>compare(a.count,a.time,b.count,b.time,mode==='count'?1:0)).map(x=>x.repo);
}

