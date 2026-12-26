(() => {
const ext=globalThis.browser ?? globalThis.chrome;

let current;
function mount() {
  const list=document.querySelector('#user-repositories-list');
  const login=location.pathname.match(/^\/([\w-]+)\/?$/)?.[1];
  if(current && (list!==current.list || login!==current.login || !current.host.isConnected)){
    current.clean();
    current=null;
  }
  if(current || !login || !list || new URLSearchParams(location.search).get('tab')!=='repositories') return;
  const frame=list.closest('#user-profile-frame') || list.parentElement;
  const host=document.createElement('div');
  const root=host.attachShadow({mode:'closed'});
  frame.prepend(host);
  const style=document.createElement('style');
  style.textContent='[data-better-active] > :not([data-better-host]){display:none!important}';
  host.dataset.betterHost='';
  host.append(style);
  current={host,list,login,clean(){frame.removeAttribute('data-better-active');host.remove()}};
  root.innerHTML=`
  <style>
    :host{display:block;--line:var(--borderColor-default,#8886);--soft:var(--bgColor-muted,#8881);--blue:var(--fgColor-accent,#0969da);font:14px/1.5 -apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;color:inherit}
    *{box-sizing:border-box} [hidden]{display:none!important}
    nav,.tools,header{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
    nav{padding:16px 0 0;gap:0}
    button,select,input{border:1px solid var(--line);border-radius:6px;padding:5px 12px;background:var(--bgColor-default,Canvas);color:inherit;font:inherit;min-height:32px}
    button,select,summary{cursor:pointer}button:hover,select:hover{background:var(--soft)}
    button{font-weight:500}nav button:first-child{border-radius:6px 0 0 6px}
    nav button:last-child{border-radius:0 6px 6px 0;margin-left:-1px}
    button[aria-pressed=true]{background:#0969da;border-color:#0969da;color:white;z-index:1}
    .tools{margin:16px 0 10px}input{flex:1;min-width:140px}
    small,p{color:var(--fgColor-muted,#777);font-size:13px}p{margin:8px 0 14px}
    article{padding:19px 0;border-top:1px solid var(--line)}
    a{color:var(--blue);text-decoration:none;overflow-wrap:anywhere}a:hover{text-decoration:underline}
    header a{font-size:19px;font-weight:600}header small{margin-left:auto}
    summary{margin-top:6px;width:fit-content}details a{display:block;padding:5px 0}
    b{color:var(--fgColor-success,#238636);font-size:12px;margin-right:6px}
    .notice{display:flex;align-items:center;gap:12px;flex-wrap:wrap;border:1px solid #388bfd75;border-radius:7px;background:#388bfd14;padding:13px 16px;margin:16px 0;line-height:1.6}
    .notice span{flex:1;min-width:180px}
    .notice strong{display:block}
    .notice i{font:600 13px/16px system-ui;border:2px solid var(--blue);color:var(--blue);border-radius:50%;width:20px;text-align:center;align-self:flex-start;margin-top:2px}
    #more{width:100%;margin:8px 0 20px;color:var(--blue)}
    @media(max-width:540px){.tools input{flex-basis:100%}.tools select{flex:1;min-width:0}.notice{gap:8px}}
  </style>
  <nav><button id="owned" aria-pressed="true">Owned</button><button id="other" aria-pressed="false">Contributed</button></nav>
  <section hidden>
    <div class="notice" id="session" hidden><i aria-hidden="true">i</i><span><strong></strong><div id="hint"></div></span><button id="connect"></button><button id="dismiss" aria-label="Dismiss reminder">×</button></div>
    <div class="tools">
      <input type="search" aria-label="Filter loaded repositories" placeholder="Find a loaded repository…">
      <select id="kind" aria-label="Activity type"><option value="all">All</option><option value="pulls">Pull requests</option><option value="merged">Merged PRs</option><option value="reviews">PRs reviewed</option><option value="issues">Issues</option><option value="commits">Commits</option></select>
      <select id="sort" aria-label="Sort repositories"><option value="date">Most recent</option><option value="count">Most activity</option></select>
    </div>
    <p role="status"></p><div id="results"></div><button id="more" hidden>Load more</button>
    <p id="feedback">Found a bug? <a target="_blank" rel="noreferrer">Report it on GitHub</a></p>
  </section>`;
  const $=s=>root.querySelector(s);
  let epoch=0,revision=0,busy=false,partial=false,warning='';
  let pending=[];
  const reportUrl='https://github.com/ineedhelpseriously/Contributed-to-GitHub/issues/new?template=bug.yml';
  $('#feedback a').href=reportUrl;
  const records=new Map();
  function toggle(active){
    frame.toggleAttribute('data-better-active',active);
    $('section').hidden=!active;
    $('#owned').setAttribute('aria-pressed',String(!active));
    $('#other').setAttribute('aria-pressed',String(active));
    if(active && $('section').dataset.open!=='yes'){
      refreshAccount();
      $('#kind').value='all';
      $('#sort').value='date';
      $('input').value='';
    }
    $('section').dataset.open=active?'yes':'no';
  }
  let viewer=null,check=0,dismissed=false;
  async function refreshAccount(){
    const id=++check;
    epoch++; revision++;
    records.clear();$('#results').replaceChildren();$('p').textContent='';
    $('#session').hidden=true;
    if($('section').hidden) return;
    const state=await ext.runtime.sendMessage({action:'status'});
    if(id!==check || !host.isConnected) return;
    if(viewer!==state.login) dismissed=false; viewer=state.login;
    $('#session strong').textContent=viewer?'Signed in as @'+viewer:'You’re browsing as a guest';
    $('#hint').textContent=viewer?'Only activity you and the app can access is shown.':'Sign in to include contributions from private repositories you and the app can access.';
    $('#connect').textContent=viewer?'Manage account':'Sign in with GitHub';
    $('#session').hidden=dismissed;
    reset();
  }
  current.refresh=refreshAccount;
  $('#dismiss').onclick=()=>{dismissed=true;$('#session').hidden=true};
  $('#connect').onclick=e=>{if(e.isTrusted) ext.runtime.sendMessage({action:'account',signin:!viewer})};
  $('#owned').onclick=()=>toggle(false);
  $('#other').onclick=()=>toggle(true);
  const add=(parent,tag,text)=>{
    const node=document.createElement(tag);
    node.textContent=text;
    parent.append(node);
    return node;
  };
  async function render(){
    const rev=++revision;
    const groups=new Map();
    const term=$('input').value.toLowerCase().trim();
    for(const item of records.values()){
      if(!item.repo.toLowerCase().includes(term)) continue;
      if(!groups.has(item.repo)) groups.set(item.repo,[]);
      groups.get(item.repo).push(item);
    }
    for(const items of groups.values()) items.sort((a,b)=>Date.parse(b.date)-Date.parse(a.date));
    const rows=Array.from(groups,([repo,items])=>({repo,count:items.length,time:Math.floor(Date.parse(items[0].date)/1000)}));
    const order=await ext.runtime.sendMessage({rows,mode:$('#sort').value});
    if(rev!==revision) return;
    if(order.error) throw Error(order.error);
    const out=$('#results');
    out.replaceChildren();
    for(const repo of order){
      const items=groups.get(repo);
      const article=add(out,'article','');
      const header=add(article,'header','');
      add(header,'a',repo).href='https://github.com/'+repo;
      add(header,'small',new Date(items[0].date).toLocaleDateString());
      const details=add(article,'details','');
      add(details,'summary',items.length+' '+(items.length===1?'result':'results'));
      for(const item of items){
        const link=add(details,'a',item.title);
        link.href=item.url;
        if(item.merged) link.prepend(add(document.createDocumentFragment(),'b','Merged'));
      }
    }
    $('#feedback').hidden=!order.length && !busy && !records.size && !warning && !partial && !pending.length;
    if(!order.length && !busy){
      if(term && records.size) add(out,'p','No loaded repositories match.');
      else if(!warning && !partial && !pending.length){
        const note=add(out,'div','');
        note.className='notice';
        const body=add(note,'span','');
        add(body,'strong','No matching contributions found');
        body.append('This profile may be private, or there may be no visible contributions for the selected filter. Think we missed something? ');
        const report=add(body,'a','Report a bug on GitHub'); report.href=reportUrl; report.target='_blank'; report.rel='noopener noreferrer';
        body.append('.');
      }
    }
    if(!busy) $('p').textContent=[
      order.length+(order.length===1?' repository shown':' repositories shown'),records.size+(viewer?'':' public')+(records.size===1?' result loaded':' results loaded'),
      partial?'GitHub returned incomplete results':'',warning
    ].filter(Boolean).join(' · ');
  }
  async function load(){
    const id=++epoch;
    busy=true;
    $('#more').hidden=true;
    $('p').textContent='Searching public activity for @'+login+'…';
    const replies=await Promise.all(pending.map(async request=>{
      try { return await ext.runtime.sendMessage({login,...request}); }
      catch(e){ return {error:e.message}; }
    }));
    if(id!==epoch) return;
    const next=[],failed=[];
    warning='';
    replies.forEach((result,i)=>{
      const {kind,page}=pending[i];
      if(result.error){
        failed.push(pending[i]);
        warning='Some activity could not be loaded. '+result.error;
        return;
      }
      partial ||= result.partial;
      for(const item of result.items) records.set(item.url,item);
      if(page*100<Math.min(result.total,1000)) next.push({kind,page:page+1});
    });
    pending=[...failed,...next];
    busy=false;
    await render();
    if(id!==epoch) return;
    $('#more').hidden=!pending.length;
    $('#more').textContent=failed.length?'Retry':'Load more';
  }
  function reset(){
    const kind=$('#kind').value;
    const kinds=kind==='all'?['pulls','issues','reviews','commits']:[kind];
    pending=kinds.map(kind=>({kind,page:1}));
    partial=false;records.clear();revision++;
    $('#results').replaceChildren();load();
  }
  $('#kind').onchange=reset;
  $('input').oninput=$('#sort').onchange=render;
  $('#more').onclick=load;
  if(location.hash==='#contributed') toggle(true);
}
ext.runtime.onMessage.addListener(msg=>{if(msg.action==='changed') current?.refresh()});
window.addEventListener('pageshow',e=>{if(e.persisted) current?.refresh()});
let queued=false;
new MutationObserver(()=>{
  if(!queued){queued=true;requestAnimationFrame(()=>{queued=false;mount()})}
}).observe(document.documentElement,{childList:true,subtree:true});
document.addEventListener('turbo:before-cache',()=>{current?.clean();current=null});
document.addEventListener('turbo:load',mount);
mount();
})();
