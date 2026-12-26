(() => {
  const api=globalThis.browser ?? globalThis.chrome;
  let active,queued=false;
  function mount(){
    const home=location.pathname==='/' || location.pathname==='/dashboard';
    const login=document.querySelector('meta[name="user-login"]')?.content;
    if(active){
      if(home && login===active.login && active.valid()) return;
      active.clean();
      active=null;
    }
    if(!home || !login) return;
    const heading=[...document.querySelectorAll('nav h3,aside h3')].find(h=>/^top repositories$/i.test(h.textContent.trim()));
    const group=heading?.closest('li');
    const list=group?.querySelector(':scope > ul');
    const label=heading?.querySelector(':scope > span:first-child');
    if(!list || !label || !/^top repositories$/i.test(label.textContent.trim())) return;
    const host=document.createElement('span'),panel=document.createElement('div');
    const controls=host.attachShadow({mode:'closed'}),results=panel.attachShadow({mode:'closed'});
    const old=label.style.display;
    const display=list.style.display;
    label.style.display='none';
    heading.insertBefore(host,label);
    list.after(panel);
    controls.innerHTML=`<style>
      :host{display:inline-flex;min-width:0;align-items:center}
      select{font:inherit;color:inherit;font-weight:600;background:transparent;border:0;cursor:pointer;max-width:100%;padding:2px 0;line-height:1.5}
      option{background:var(--bgColor-default,Canvas);color:var(--fgColor-default,CanvasText)}
      select:hover{color:var(--fgColor-accent,#0969da)}
    </style><select aria-label="Repository list"><option value="top">Top repositories</option><option value="recent">Latest contributions</option></select>`;
    const select=controls.querySelector('select');
    results.innerHTML=`<style>
      a{padding:6px 8px;display:flex;align-items:center;gap:8px;text-decoration:none;color:var(--fgColor-default,inherit);border-radius:6px;font:14px/20px system-ui}
      a:hover,a:focus-visible{background:var(--bgColor-muted,#8882)}
      span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
      svg{flex:none;color:var(--fgColor-muted,#888)}
      p{padding:4px 8px;font:13px/20px system-ui;color:var(--fgColor-muted,#888)}
    </style><div aria-live="polite"></div>`;
    const out=results.querySelector('div');
    let version=0;
    function reset(){
      version++;select.value='top';panel.hidden=true;list.style.display=display;out.replaceChildren();
    }
    function note(text){
      const p=document.createElement('p');p.textContent=text;out.replaceChildren(p);
    }
    reset();
    select.onchange=async()=>{
      if(select.value==='top') return reset();
      const id=++version;
      list.style.display='none';panel.hidden=false;
      note('Loading contributions…');
      try{
        const response=await api.runtime.sendMessage({action:'recent',login});
        if(id!==version || !host.isConnected) return;
        if(response.error) return note(response.error);
        if(!response.names.length) return note('No recent contributions found.');
        out.replaceChildren();
        for(const name of response.names){
          const a=document.createElement('a');
          a.href='https://github.com/'+name;a.title=name;
          a.innerHTML='<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round"><path d="M3 12V3Q3 1.5 4.5 1.5H13V14H4.5a1.75 1.75 0 0 1 0-3.5H13M6 2v5l1.5-1L9 7V2"/></svg><span></span>';
          a.lastChild.textContent=name;out.append(a);
        }
      }catch{if(id===version) note('Could not load contributions. Try again later.')}
    };
    active={login,reset,valid:()=>host.isConnected&&label.isConnected&&list.isConnected&&panel.isConnected,
      clean(){reset();label.style.display=old;host.remove();panel.remove()}};
  }
  api.runtime.onMessage.addListener(m=>{if(m.action==='changed') active?.reset()});
  document.addEventListener('turbo:before-cache',()=>{active?.clean();active=null});
  window.addEventListener('pageshow',e=>{if(e.persisted) active?.reset()});
  new MutationObserver(()=>{
    if(!queued){queued=true;requestAnimationFrame(()=>{queued=false;mount()})}
  }).observe(document.documentElement,{childList:true,subtree:true});
  mount();
})();
