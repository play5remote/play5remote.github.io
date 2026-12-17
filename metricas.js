(() => {
  // Configurar únicamente la URL pública de recepción al activar el servicio.
  const destino = '';
  const local = ['localhost','127.0.0.1'].includes(location.hostname);
  const url = local ? 'http://127.0.0.1:8787/eventos' : destino;
  if (!url || (!local && location.origin !== 'https://play5remote.github.io') ||
      navigator.globalPrivacyControl || navigator.doNotTrack === '1' || navigator.webdriver) return;
  const page = document.currentScript.dataset.pagina;
  const items = new Map();
  const pending = {};
  function mark(key, field, amount=1) {
    const row = pending[key] ||= [0,0,0];
    row[field] += amount;
  }
  function register(el, key) {
    if (el) items.set(el,{key,seen:false});
  }
  register(document.body,'pagina');
  document.querySelectorAll('main > section').forEach((el,i)=>register(el,'s'+i));
  document.querySelectorAll('#axis-board li[data-mode], #axis-devices li[data-mode], #axis-money, .choice a.pill').forEach((el,i)=>register(el,'c'+i));
  const active = () => !document.hidden && document.hasFocus() && !document.querySelector('.ajustes:not([hidden])');
  let last=performance.now(), running=active();
  function sample(){
    const now=performance.now(), ms=Math.min(1500,Math.round(now-last));
    last=now;
    if(running){
      for(const [el,item] of items){
        const r=el.getBoundingClientRect();
        const height=Math.min(innerHeight,r.bottom)-Math.max(0,r.top);
        if(!r.height || height<Math.min(innerHeight,r.height)*.5) continue;
        if(!item.seen){mark(item.key,0);item.seen=true}
        if(ms)mark(item.key,2,ms);
      }
    }
    running=active();
  }
  function send(){
    if(!Object.keys(pending).length)return;
    const body=JSON.stringify({page,rows:pending});
    for(const k of Object.keys(pending))delete pending[k];
    fetch(url,{method:'POST',body,keepalive:true,credentials:'omit',referrerPolicy:'no-referrer'}).catch(()=>{});
  }
  document.addEventListener('click',e=>{
    if(!e.isTrusted || !active() || e.target.isContentEditable)return;
    const card=e.target.closest('#axis-board li[data-mode], #axis-devices li[data-mode], #axis-money, .choice a.pill');
    if(items.has(card))mark(items.get(card).key,1);
    else if(e.target.closest('a[href^="https://t.me/"]'))mark('telegram',1);
    else if(e.target.closest('#axis-replies button:not(.gta-nav button)'))mark('axis',1);
    else return;
    sample();send();
  },true);
  for(const event of ['focus','blur','visibilitychange','pagehide','pageshow'])
    window.addEventListener(event,()=>{sample();if(!running || event==='pagehide')send()});
  sample();
  setInterval(sample,500);
  setInterval(send,15000);
})();
