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
    summary{margin-top:6px;width:fit-content}
    .activity{display:flex;align-items:baseline;gap:10px;padding:5px 0;line-height:1.5}
    summary+.activity{margin-top:7px}
    .activity a{min-width:0}
    .tags{display:flex;flex-wrap:wrap;gap:4px;flex:none;width:100px}
    .tag{display:inline-flex;align-items:center;gap:5px;padding:1px 8px;border-radius:20px;white-space:nowrap;font-size:12px;line-height:18px;font-weight:600;border:1px solid color-mix(in srgb,currentColor 30%,transparent);background:color-mix(in srgb,currentColor 9%,transparent)}
    .tag svg{align-self:center}
    .commits{color:var(--fgColor-muted,light-dark(#59636e,#9198a1))}
    .pulls{color:var(--fgColor-open,var(--fgColor-success,light-dark(#1a7f37,#3fb950)))}
    .closed{color:var(--fgColor-closed,var(--fgColor-danger,light-dark(#d1242f,#f85149)))}
    .merged{color:var(--fgColor-done,light-dark(#8250df,#ab7df8))}
    .issues{color:var(--fgColor-accent,light-dark(#0969da,#4493f8))}
    .reviews{color:var(--fgColor-attention,light-dark(#9a6700,#d29922))}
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
  // Use the search that matched the person, not just the linked object's type.
  const badges={
    commits:['Commit','M1 8h3m8 0h3M4 8a4 4 0 1 0 8 0 4 4 0 1 0-8 0'],
    issues:['Issue','M1.5 8a6.5 6.5 0 1 0 13 0 6.5 6.5 0 1 0-13 0M7 8a1 1 0 1 0 2 0 1 1 0 1 0-2 0'],
    reviews:['PR review','M3 2h10q1 0 1 1v7q0 1-1 1H8l-4 3v-3H3q-1 0-1-1V3q0-1 1-1M5 6.5l2 2 4-4'],
    pulls:['PR','M3 5v6M9 3h2q2 0 2 2v6M11 1 9 3l2 2M1 3a2 2 0 1 0 4 0 2 2 0 1 0-4 0M1 13a2 2 0 1 0 4 0 2 2 0 1 0-4 0M11 13a2 2 0 1 0 4 0 2 2 0 1 0-4 0'],
    merged:['Merged PR','M3 5v6M3 5q2 6 8 6M1 3a2 2 0 1 0 4 0 2 2 0 1 0-4 0M1 13a2 2 0 1 0 4 0 2 2 0 1 0-4 0M11 11a2 2 0 1 0 4 0 2 2 0 1 0-4 0'],
    closed:['Closed PR','M3 5v6M1 3a2 2 0 1 0 4 0 2 2 0 1 0-4 0M1 13a2 2 0 1 0 4 0 2 2 0 1 0-4 0M9 5l5 5m0-5-5 5']
  };
  function badge(parent,type){
    const [label,d]=badges[type];
    const tag=add(parent,'span',label);
    tag.className='tag '+type;
    const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
    for(const [key,value] of Object.entries({width:14,height:14,viewBox:'0 0 16 16',fill:'none',stroke:'currentColor','stroke-width':1.5,'stroke-linecap':'round','stroke-linejoin':'round','aria-hidden':true})) svg.setAttribute(key,value);
    const path=document.createElementNS(svg.namespaceURI,'path');
    path.setAttribute('d',d);
    svg.append(path);
    tag.prepend(svg);
  }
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
        const row=add(details,'div','');
        row.className='activity';
        const tags=add(row,'span','');
        tags.className='tags';
        for(const type of item.types) badge(tags,type);
        add(row,'a',item.title).href=item.url;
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
      for(const item of result.items){
        const type=kind==='pulls' ? (item.merged?'merged':item.closed?'closed':'pulls') : kind;
        const types=records.get(item.url)?.types || new Set();
        types.add(type);
        records.set(item.url,{...item,types});
      }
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
