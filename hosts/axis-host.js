(() => {
  const guide = document.getElementById('axis-guia');
  if (!guide) return;
  const orb = guide.querySelector('play-orbe');
  const toggle = document.getElementById('axis-abrir');
  const close = document.getElementById('axis-cerrar');
  const panel = document.getElementById('axis-pista');
  const host = guide.dataset.role === 'host';
  let config = null;
  try {
    const configEl = document.getElementById('axis-config');
    if (configEl) config = JSON.parse(configEl.textContent);
  } catch {}
  const storageKey = 'axis.guia.v1.' + (config?.storage || guide.dataset.role);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const sections = [...document.querySelectorAll('main > section')];
  const tips = [...panel.querySelectorAll('[data-edit-aux]')];
  const steps = sections.length > 3 ? [0,2,3] : sections.map((_,i) => i);
  const line = document.createElement('div');
  line.id = 'axis-line';
  line.setAttribute('aria-hidden','true');
  const status = panel.querySelector('[role="status"]');
  const actions = document.createElement('div');
  actions.id = 'axis-actions';
  panel.append(line, actions);
  let frame, timer, positionFrame, current = -1;
  const obstacles = [...document.querySelectorAll('nav a, main a, main summary, footer a, main button')];
  const board=document.getElementById('axis-board');
  const slot=document.getElementById('axis-slot');
  const detail=document.getElementById('axis-detail');
  const money=document.getElementById('axis-money');
  const cards=[...document.querySelectorAll('#axis-board li, #axis-money')];
  const strip=slot?.parentElement;
  const home=strip?.nextElementSibling;
  const replies=document.createElement('div');
  replies.id='axis-replies';
  detail?.lastElementChild.before(replies);
  const contact=document.getElementById('host-start');
  const positionKey='axis.position.1';
  let pinned=null,drag=null,selected=null,docked=false,motion=null,previous='',point=null;
  try{pinned=JSON.parse(sessionStorage.getItem(positionKey))}catch{}
  const clamp=(x,min,max)=>Math.max(min,Math.min(x,max));
  const mobile=()=>innerWidth<=760;
  const mode=name=>{if(orb?.mode!==name)orb?.setMode?.(name)};
  let journey=null, hint=false;
  function drawAt(x,y,size,kind){
    x=clamp(x,10,innerWidth-size-10);y=clamp(y,12,innerHeight-size-12);
    const transform='translate3d('+x+'px,'+y+'px,0)';
    const animate=previous && previous!==kind && !drag && !reduced.matches;
    const start=animate?getComputedStyle(guide).transform:null;
    guide.style.setProperty('--size',size+'px');
    guide.style.transform=transform;
    if(animate){
      motion?.cancel();
      if(journey?.landing){
        const from=journey.from;
        const dx=from.left+from.width/2-x-size/2,dy=from.top+from.height/2-y-size/2;
        const arc=Math.min(54,Math.hypot(dx,dy)*.16);
        const path=Array.from({length:21},(_,i)=>{
          const t=i/20, bend=4*t*(1-t)*arc;
          return {transform:`translate3d(${x+dx*(1-t)-bend}px,${y+dy*(1-t)+bend}px,0) scale(${1+(from.width/size-1)*(1-t)})`};
        });
        motion=guide.animate(path,{duration:430,easing:'cubic-bezier(.35,0,.2,1)'});
      }else motion=guide.animate([{transform:start},{transform}],{duration:310,easing:'cubic-bezier(.2,.75,.25,1)'});
    }
    previous=kind;point={x,y,size};
    if(!guide.hasAttribute('data-ready'))guide.dataset.ready='';
    if(panel.hidden)return;
    const w=panel.offsetWidth,h=panel.offsetHeight;
    let left=x-w-14,top=y+(size-h)/2;
    if(left<8){
      if(x+size+w+22<=innerWidth)left=x+size+14;
      else {left=x+(size-w)/2;top=y>h+18?y-h-12:y+size+12}
    }
    panel.style.transform='translate('+ (clamp(left,9,innerWidth-w-9)-x)+'px,'+(clamp(top,9,innerHeight-h-9)-y)+'px)';
  }
  function position(){
    positionFrame=0;
    if(journey&&!journey.landing)return;
    if(drag?.moving){drawAt(drag.x,drag.y,drag.size,'drag');return}
    const view=guide.dataset.view||'idle';
    const intro=view==='intro',peek=view==='peek',small=mobile();
    if(peek && scrollY>45){hide();return}
    const size=peek?56:(intro?(small?84:116):70);
    const cx=innerWidth-size-(small?10:Math.max(20,innerWidth*.025));
    const cy=innerHeight*.55-size/2;
    if(board){
      const r=slot.getBoundingClientRect(),bounds=board.getBoundingClientRect();
      const expanded=!detail.hidden;
      const dockOnExpand=board.dataset.dock==='expanded';
      const diameter=small?(expanded?(innerWidth<=420?54:66):94):(expanded?112:Math.min(160,innerWidth*.15));
      const mid=r.top+r.height/2;
      const inside=mid>diameter/2+60&&mid<innerHeight-diameter/2-12;
      if(!inside && (bounds.bottom<60||bounds.top>innerHeight) && (selected||hint))clearCard();
      if(!dockOnExpand && inside && intro && autoOffer && scrollY>180){hide();return}
      if(inside && !pinned && panel.hidden && (!dockOnExpand || expanded)){
        docked=true;drawAt(r.left+r.width/2-diameter/2,mid-diameter/2,diameter,selected===money?'earn':'dock');return
      }
      docked=false;
    }
    if(pinned&&(panel.hidden||view==='quip')){drawAt(pinned.x*(innerWidth-size),pinned.y*(innerHeight-size),size,'pin');return}
    let y=cy;
    if(panel.hidden){
      const hits=obstacles.map(el=>el.getBoundingClientRect()).filter(r=>r.width&&r.right>cx-6&&r.bottom>0&&r.top<innerHeight);
      const free=[cy,...hits.flatMap(r=>[r.top-size-12,r.bottom+12])].filter(v=>v>=10&&v<=innerHeight-size-10&&hits.every(r=>v+size+8<r.top||v>r.bottom+8));
      if(free.length)y=free.sort((a,b)=>Math.abs(a-cy)-Math.abs(b-cy))[0]
    }
    if(peek){drawAt(innerWidth-size-10,innerHeight-size-14,size,'peek');return}
    const introY=small && config?.greeting ? innerHeight-size-18 : innerHeight*(small?.7:.57)-size/2;
    drawAt(intro?innerWidth-size-(small?10:innerWidth*.06):cx,intro?introY:y,size,view);
  }
  function layout(){if(!point){position();return}if(!positionFrame)positionFrame=requestAnimationFrame(position)}
  function speak(text) {
    cancelAnimationFrame(frame);
    clearTimeout(timer);
    panel.hidden=false;
    toggle.setAttribute('aria-expanded','true');
    status.setAttribute('aria-label',text);
    line.style.minHeight="";line.textContent=text;
    const height=line.offsetHeight;
    line.style.minHeight=height+'px';
    layout();
    if(reduced.matches) {orb?.setState?.('Reposo');return}
    line.textContent='';
    orb?.setState?.('Hablando');
    const chars=[...text];
    const start=performance.now();
    let n=0;
    function write(now){
      const count=Math.min(chars.length,1+Math.floor((now-start)/26));
      if(count>n){
        const end=Math.min(count,chars.length);
        line.textContent=chars.slice(0,end-1).join('');
        const tail=document.createElement('i');
        tail.textContent=chars[end-1];
        line.append(tail);
        n=end;
      }
      if(n<chars.length)frame=requestAnimationFrame(write);
      else {line.textContent=text;orb?.setState?.('Reposo')}
    }
    frame=requestAnimationFrame(write);
  }
  function remember() {try{sessionStorage.setItem(storageKey,'seen')}catch{}}
  function hide(){
    if(guide.dataset.view!=='quip')remember();clearTimeout(timer);cancelAnimationFrame(frame);
    orb?.setState?.('Reposo');
    guide.dataset.view='idle';panel.hidden=true;current=-1;
    toggle.setAttribute('aria-expanded','false');
    if(panel.contains(document.activeElement))toggle.focus({preventScroll:true});
    layout();
  }
  function button(label,fn){
    const b=document.createElement('button');
    b.type='button';b.textContent=label;b.onclick=fn;actions.append(b);
  }
  function interrupt(){
    if(!journey)return;
    journey=null;
    window.scrollTo({top:scrollY,behavior:'instant'});
    motion?.cancel();
    if(hint)clearCard();
    layout();
  }
  async function travel(target,arrive,prepare){
    if(journey)return;
    const trip=journey={from:guide.getBoundingClientRect()};
    motion?.cancel();
    guide.style.transform=`translate3d(${trip.from.left}px,${trip.from.top}px,0)`;
    cancelAnimationFrame(frame);
    if(!reduced.matches&&!panel.hidden){
      motion=panel.animate([{opacity:1},{opacity:0,scale:'.88'}],{duration:130,easing:'ease-in'});
      await motion.finished.catch(()=>{});
      if(journey!==trip)return;
    }
    hide();
    prepare?.();
    target.scrollIntoView({behavior:reduced.matches?'instant':'smooth',block:'center'});
    if(!reduced.matches){
      let last=scrollY,stable=0;
      const begin=performance.now();
      while(stable<4 && performance.now()-begin<2000){
        await new Promise(requestAnimationFrame);
        if(journey!==trip)return;
        stable=last===scrollY && performance.now()-begin>100?stable+1:0;
        last=scrollY;
      }
    }
    cancelAnimationFrame(positionFrame);
    trip.landing=true;
    previous='depart';
    position();
    trip.landing=false;
    if(motion&&!reduced.matches)await motion.finished.catch(()=>{});
    if(journey!==trip)return;
    journey=null;
    arrive();
    layout();
  }
  function showBoard(){
    const text=tips[1].textContent.trim();
    travel(strip,()=>{
      detail.style.visibility='';
      answer(text);
      detail.lastElementChild.focus({preventScroll:true});
    },()=>{
      resetPin();
      hint=true;
      detail.style.visibility='hidden';
      detail.style.removeProperty('--tone');
      const body=detail.firstElementChild;
      body.style.minHeight='';
      body.removeAttribute('aria-label');
      body.textContent=text;
      detail.hidden=false;
    });
  }
  function step(i){
    if(host)return travel(sections[steps[i]],()=>showStep(i));
    sections[steps[i]].scrollIntoView({behavior:reduced.matches?'instant':'smooth',block:'center'});
    showStep(i);
  }
  function showStep(i){
    remember();current=i;
    guide.dataset.view='tour';
    const idx=steps[i];
    actions.replaceChildren();
    const last=i===steps.length-1;
    button(last?'Terminar':'Siguiente',last?hide:()=>step(i+1));
    if(i)button('Atrás',()=>step(i-1));
    speak(tips[idx].textContent.trim());
    actions.firstChild.focus({preventScroll:true});
  }
  function decline(){
    remember();actions.replaceChildren();
    speak('¡Perfecto! Si me necesitas, estaré por aquí.');
    toggle.focus({preventScroll:true});
    timer=setTimeout(hide,reduced.matches?2000:2250);
  }
  let autoOffer=false;
  function offer(initial=false){
    autoOffer=initial;
    actions.replaceChildren();
    if(config?.greeting){
      if(initial && mobile() && config.mobilePeek){
        guide.dataset.view='peek';
        speak(config.mobilePeek);
        return;
      }
      guide.dataset.view='intro';
      if(config.ctaLabel && board){
        button(config.ctaLabel,()=>{
          if(host&&slot&&detail&&tips[1])return showBoard();
          hide();
          board.scrollIntoView({behavior:reduced.matches?'instant':'smooth',block:'center'});
        });
      }
      speak(config.greeting);
      return;
    }
    guide.dataset.view='intro';
    button('Sí, guíame',()=>step(0));
    button('Prefiero explorar',decline);
    speak(host?'¿Quieres que te explique cómo ganar dinero con tu PS5?':'¿Quieres que te enseñe cómo jugar desde tu dispositivo?');
  }
  const explanations={
    Base:'Te acompañamos a configurar el Uso a distancia desde los ajustes de tu PS5. Esta función ya viene integrada en tu consola y nuestro equipo de soporte te ayudará durante todo el proceso.',
    Asistencia:'Tú eliges los días y horarios en que tu PS5 estará disponible. Te notificaremos cada reserva para que solo tengas que asegurarte de que la consola esté lista para la sesión.',
    Seguridad:'Tu PS5 se queda contigo. Para que el jugador termine su partida, mantenla conectada a la corriente y evita usarla durante las horas reservadas.',
    Evento:'Una conexión estable ayuda a evitar retrasos y cortes durante la partida. Por eso recomendamos conectar tu PS5 mediante cable Ethernet y evitar cargas pesadas mientras juegan.'
  };
  function light(card){
    cards.forEach(c=>c.classList.toggle('lit',c===card));
    mode(card?.dataset.mode||'Base')
  }
  function clearCard(){
    if(!detail)return;
    hint=false;detail.style.visibility='';
    cancelAnimationFrame(frame);selected=null;detail.hidden=true;replies.replaceChildren();
    if(money && strip.previousElementSibling===money)home.before(strip);
    cards.forEach(c=>c.querySelector('button').setAttribute('aria-expanded','false'));
    light(null);orb?.setState?.('Reposo');layout()
  }
  function resetPin(){
    pinned=null;
    try{sessionStorage.removeItem(positionKey)}catch{}
  }
  function openCard(card){
    hint=false;
    if(selected===card){clearCard();return}
    if(!panel.hidden)hide();
    resetPin();selected=card;light(card);
    cards.forEach(c=>c.querySelector('button').setAttribute('aria-expanded',String(c===card)));
    detail.style.setProperty('--tone',getComputedStyle(card).getPropertyValue('--tone'));
    detail.hidden=false;
    if(money && card===money)money.after(strip);
    else if(money && strip.previousElementSibling===money)home.before(strip);
    if(config?.cards){
      const item=config.cards[card.dataset.card||card.dataset.mode];
      if(item){
        if(item.followup){
          answer(item.text,item.followup.label,()=>answer(item.followup.text,null,null,item.followup.link||false),item.link||false);
        }else{
          answer(item.text,null,null,item.link||false);
        }
        return;
      }
    }
    if(card===money){
      answer('Actualmente recibes el 70 % de cada alquiler. Con reservas frecuentes y sesiones largas, podrías generar más de $100 al mes con tu PS5.', '¿Puedes darme un ejemplo?', example);
    }else if(card.dataset.mode==='Evento'){
      answer(explanations.Evento,'¿Cargas pesadas?',()=>answer('Me refiero a subir videos, hacer copias de seguridad en la nube o transmitir en vivo. Estas actividades pueden ocupar gran parte de tu conexión de subida y provocar cortes. Si puedes, déjalas para después de la sesión.'));
    }else answer(explanations[card.dataset.mode])
  }
  function example(){
    answer('¡Claro! Si reservan tu PS5 5 horas al día con el paquete de $5, recibes $3,50 diarios. En 30 días serían $105. Tus ganancias dependen de las reservas y las tarifas vigentes.', '¿Cómo puedo saber más?',support)
  }
  function support(){
    answer('Nuestro equipo de soporte te compartirá las tarifas vigentes, una proyección de tus ganancias y todos los detalles para comenzar. Escríbenos por WhatsApp.',null,null,true)
  }
  function answer(text,label,next,showLinks=false){
    const body=detail.firstElementChild;
    const followup=replies.contains(document.activeElement);
    replies.replaceChildren();
    if(label){
      const btn=document.createElement('button');
      btn.type='button';btn.textContent=label;btn.onclick=next;replies.append(btn)
    }
    if(showLinks){
      const link=document.createElement('a');
      if(typeof showLinks==='object' && showLinks.href){
        link.href=showLinks.href;
        link.textContent=showLinks.label||'Abrir enlace';
        if(showLinks.className)link.className=showLinks.className;
      }else if(contact){
        link.href=contact.href;
        link.textContent='WhatsApp';
      }
      if(link.href){
        link.target='_blank';link.rel='noopener noreferrer';
        replies.append(link)
      }
    }
    if(followup)(replies.firstElementChild||detail.lastElementChild).focus({preventScroll:true});
    cancelAnimationFrame(frame);
    body.textContent=text;body.style.minHeight='';body.style.minHeight=body.offsetHeight+'px';
    body.setAttribute('aria-label',text);
    const rect=detail.getBoundingClientRect();
    if(rect.bottom>innerHeight-25||rect.top<80)detail.scrollIntoView({behavior:'instant',block:'center'});
    layout();
    if(reduced.matches)return;
    orb?.setState?.('Hablando');
    const chars=[...text];
    const start=performance.now();
    body.textContent='';
    function type(now){
      const n=Math.max(1,Math.ceil((now-start)/17));
      body.textContent=chars.slice(0,n).join('');
      if(n<chars.length)frame=requestAnimationFrame(type);else orb?.setState?.('Reposo')
    }
    frame=requestAnimationFrame(type)
  }
  for(const card of cards){
    const btn=card.querySelector('button');
    card.onpointerenter=e=>{if(e.pointerType==='mouse')light(card)};
    card.onpointerleave=()=>light(selected);
    btn.onfocus=()=>light(card);btn.onblur=()=>light(selected);
    card.onclick=e=>{if(!e.target.isContentEditable)openCard(card)}
  }
  if(detail){
    detail.lastElementChild.onclick=()=>{const origin=selected;clearCard();(origin?.querySelector('button')||toggle).focus({preventScroll:true})};
    document.addEventListener('keydown',e=>{if(e.key==='Escape'&&(selected||hint))clearCard()});
  }
  const reactions={
   grab:['¿Ah? ¿A dónde me llevas?','¡Ey! ¿Nos mudamos?'],
   fast:['¡Ey, no tan rápido!','¡Suave, que me mareo!'],
   shake:['¡Tengo componentes delicados!','¡Se me van a soltar los anillos!'],
   edge:['¡No me vayas a tirar!','¡Cuidado con el borde!'],
   slow:['Bueno, aquí también se ve bien.','¿Vamos de paseo?'],
   drop:['¿Aquí estoy bien?','Listo, ya me acomodé.'],
   repeat:['¿Te estorbo mucho o qué?','¿Otra mudanza?']
  };
  let lastQuip=-Infinity,lastDrop=0,count=0,ignoreUntil=0;
  function quip(type){
    const now=performance.now();
    if(now-lastQuip<1450){
      if(drag && ['shake','fast','edge'].includes(type) && !drag.next)drag.next=type;
      return
    }
    if(drag)drag.next=null;
    lastQuip=now;
    const list=reactions[type];
    guide.dataset.view='quip';actions.replaceChildren();
    speak(list[Math.floor(Math.random()*list.length)]);
    timer=setTimeout(hide,1850)
  }
  toggle.addEventListener('pointerdown',e=>{
    if(!e.isPrimary||e.button!==0)return;
    const r=toggle.getBoundingClientRect();
    drag={id:e.pointerId,x0:e.clientX,y0:e.clientY,dx:e.clientX-r.left,dy:e.clientY-r.top,
      px:e.clientX,py:e.clientY,time:performance.now(),start:performance.now(),direction:0,turns:0,size:r.width};
    toggle.setPointerCapture(e.pointerId)
  });
  toggle.addEventListener('pointermove',e=>{
    const d=drag;if(!d||d.id!==e.pointerId)return;
    const now=performance.now();
    if(!d.moving){
      if(Math.hypot(e.clientX-d.x0,e.clientY-d.y0)<7)return;
      d.moving=true;motion?.cancel();guide.dataset.drag='';
      if(selected||hint)clearCard();
      if(!panel.hidden)hide();
      count=now-lastDrop<8000?count+1:1;
      quip(count>=3?'repeat':'grab')
    }
    d.x=e.clientX-d.dx;d.y=e.clientY-d.dy;
    const vx=e.clientX-d.px,vy=e.clientY-d.py;
    const speed=Math.hypot(vx,vy)/Math.max(8,now-d.time);
    const axis=Math.abs(vx)>Math.abs(vy)?vx:vy;
    if(Math.abs(axis)>4){
      if(d.direction&&d.direction!==Math.sign(axis))d.turns++;
      d.direction=Math.sign(axis)
    }
    if(!reduced.matches)orb.style.rotate=Math.max(-17,Math.min(17,vx*.65))+'deg';
    if(d.turns>=4)quip('shake');
    else if(d.x<8||d.y<8||d.x+d.size>innerWidth-8||d.y+d.size>innerHeight-8)quip('edge');
    else if(speed>1.15)quip('fast');
    else if(now-d.start>2200)quip('slow');
    d.px=e.clientX;d.py=e.clientY;d.time=now;layout()
  });
  function release(e){
    if(!drag||e.pointerId!==drag.id)return;
    const d=drag;drag=null;
    if(!d.moving)return;
    delete guide.dataset.drag;ignoreUntil=performance.now()+450;lastDrop=performance.now();
    pinned={x:clamp((d.x+d.size/2-35)/(innerWidth-70),0,1),y:clamp((d.y+d.size/2-35)/(innerHeight-70),0,1)};
    try{sessionStorage.setItem(positionKey,JSON.stringify(pinned))}catch{}
    if(!reduced.matches)orb.animate([{rotate:orb.style.rotate||'0deg'},{rotate:'0deg'}],{duration:300});
    orb.style.rotate='';quip('drop');layout()
    if(d.next){
      const stamp=lastQuip;
      setTimeout(()=>{
        if(!drag && stamp===lastQuip && guide.dataset.view==='quip')quip(d.next)
      },Math.max(0,1460-(performance.now()-stamp)))
    }
  }
  for(const event of ['pointerup','pointercancel','lostpointercapture'])toggle.addEventListener(event,release);
  toggle.onclick=e=>{
    if(e.detail&&performance.now()<ignoreUntil)return;
    if(selected||hint)clearCard();
    if(guide.dataset.view==='peek'){offer(false);return}
    if(guide.dataset.view==='quip')hide();
    if(panel.hidden)offer();else hide()
  };
  panel.addEventListener('click',e=>{
    if(guide.dataset.view==='peek' && !e.target.closest('#axis-cerrar'))offer(false);
  });
  toggle.ondblclick=()=>{resetPin();hide()};

  for(const event of ['pointerdown','wheel','keydown']){
    window.addEventListener(event,interrupt,{capture:true,passive:true});
  }
  close.onclick=hide;
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!panel.hidden)hide()});
  window.addEventListener('resize',layout);
  window.addEventListener('scroll',layout,{passive:true});
  guide.addEventListener('transitionend',layout);
  new ResizeObserver(layout).observe(panel);
  window.addEventListener('pageshow',layout);
  let seen=false;
  try{seen=!!sessionStorage.getItem(storageKey)}catch{}
  if(!seen)offer(true);else layout();
})();
if(location.protocol==='file:') document.addEventListener('click',event=>{
 const link=event.target.closest('a[href]');
 if(!link||event.defaultPrevented||link.protocol!=='file:'||!link.pathname.endsWith('/'))return;
 const target=new URL(link.href);
 target.pathname+='index.html';
 event.preventDefault();
 location.assign(target.href);
});
