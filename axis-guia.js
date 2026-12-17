(() => {
  const guide = document.getElementById('axis-guia');
  if (!guide) return;
  const orb = guide.querySelector('play-orbe');
  const toggle = document.getElementById('axis-abrir');
  const close = document.getElementById('axis-cerrar');
  const panel = document.getElementById('axis-pista');
  const host = guide.dataset.role === 'host';
  const storageKey = 'axis.guia.v1.' + guide.dataset.role;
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
  const benefits=document.getElementById('axis-board');
  const devices=document.getElementById('axis-devices');
  let board=benefits, finished=false;
  const slot=document.getElementById('axis-slot');
  const detail=document.getElementById('axis-detail');
  const money=document.getElementById('axis-money');
  const cards=[...document.querySelectorAll('#axis-board li, #axis-devices li, #axis-money')];
  const gta=guide.dataset.role==='gta';
  let guiding=false, flight=0, hintTimer, historyStack=[];
  function stopHints(){
    guiding=false;
    cancelAnimationFrame(flight);
    flight=0;
    clearTimeout(hintTimer);
    board.classList.remove('guiding','signaling','travel');
    guide.classList.remove('signaling');
  }
  function useBoard(target){
    finished=false;
    if(board===target)return;
    board=target;
    board.append(strip);
  }
  function startGta(target=benefits){
    const origin=toggle.getBoundingClientRect();
    clearCard();
    useBoard(target);
    const last=target===devices;
    hide();
    resetPin();
    guiding=true;
    board.classList.add('guiding','travel');
    detail.style.removeProperty('--tone');
    detail.hidden=false;
    const greeting=last?'Ahora dime… ¿desde dónde piensas conquistar Vice City? 😏':'¿Quién dijo que necesitas comprar una PS5 para jugar GTA VI? 😏';
    const next=last?finishTour:()=>startGta(devices);
    const buttonText=last?'Finalizar recorrido':'Siguiente';
    detail.firstElementChild.textContent=greeting;
    replies.replaceChildren();
    choice(buttonText,next);
    if(!reduced.matches)orb.animate([{opacity:1},{opacity:.78},{opacity:1}],{duration:280});
    const bounds=board.getBoundingClientRect();
    const startY=scrollY;
    const margin=bounds.height>innerHeight-100?innerHeight-bounds.height-24:(innerHeight-bounds.height)/2;
    const distance=clamp(startY+bounds.top-margin,0,document.documentElement.scrollHeight-innerHeight)-startY;
    const start=performance.now();
    const destination=slot.getBoundingClientRect();
    const endX=destination.left+destination.width/2;
    const endY=destination.top+destination.height/2-distance;
    function arrive(){
      cancelAnimationFrame(flight);
      flight=0;
      board.classList.remove('travel');
      previous='dock';
      answer(greeting,buttonText,next);
      replies.firstElementChild.focus({preventScroll:true});
      hintTimer=setTimeout(()=>{
        if(!guiding || reduced.matches)return;
        board.classList.add('signaling');
        guide.classList.add('signaling');
      },greeting.length*17+180);
      layout();
    }
    function glide(now){
      const t=reduced.matches?1:clamp((now-start-260)/1500,0,1);
      const f=t*t*(3-2*t);
      window.scrollTo({top:startY+distance*f,behavior:'instant'});
      const size=origin.width+((mobile()?66:112)-origin.width)*f;
      drawAt(origin.left+(endX-size/2-origin.left)*f,
        origin.top+(endY-size/2-origin.top)*f,size,'glide');
      if(t<1)flight=requestAnimationFrame(glide);
      else arrive();
    }
    motion?.cancel();
    previous='glide';
    flight=requestAnimationFrame(glide);
    toggle.focus({preventScroll:true});
  }
  if(gta){
    const interrupt=()=>{if(flight)clearCard()};
    for(const event of ['wheel','touchstart','pointerdown','keydown'])
      window.addEventListener(event,interrupt,{passive:true});
  }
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
  function drawAt(x,y,size,kind){
    const anchored=gta && kind==='dock';
    const offset=anchored?scrollY:0;
    x=clamp(x,10,innerWidth-size-10);
    if(!anchored)y=clamp(y,12,innerHeight-size-12);
    const transform='translate3d('+x+'px,'+(y+offset)+'px,0)';
    const animate=previous && previous!==kind && !drag && !reduced.matches;
    const rect=animate && gta?guide.getBoundingClientRect():null;
    const start=animate && !gta?getComputedStyle(guide).transform:null;
    if(gta)guide.style.position=anchored?'absolute':'fixed';
    guide.style.setProperty('--size',size+'px');
    guide.style.transform=transform;
    if(animate){
      motion?.cancel();
      if(rect){
        const left=clamp(rect.left,0,innerWidth-rect.width);
        const top=clamp(rect.top,0,innerHeight-rect.height);
        const from='translate3d('+left+'px,'+(top+offset)+'px,0)';
        motion=guide.animate([{transform:from,width:rect.width+'px',height:rect.height+'px'},
          {transform,width:size+'px',height:size+'px'}],{duration:650,easing:'cubic-bezier(.37,0,.22,1)'});
      }else motion=guide.animate([{transform:start},{transform}],{duration:310,easing:'cubic-bezier(.2,.75,.25,1)'});
    }
    previous=kind;point={x,y,size};
    if(panel.hidden)return;
    const w=panel.offsetWidth,h=panel.offsetHeight;
    let left=x-w-14,top=y+(size-h)/2;
    if(left<8){
      if(x+size+w+22<=innerWidth)left=x+size+14;
      else {left=x+(size-w)/2;top=y>h+18?y-h-12:y+size+12}
    }
    panel.style.transform='translate('+ (clamp(left,9,innerWidth-w-9)-x)+'px,'+(clamp(top,9,innerHeight-h-9)-y)+'px)';
  }
  let helpShown=false;
  function cornerHelp(){
    if(helpShown)return;
    helpShown=true;
    guide.dataset.view='quip';
    actions.replaceChildren();
    speak('Aquí sigo si necesitas alguna ayuda');
    timer=setTimeout(hide,4200);
  }
  function position(){
    positionFrame=0;
    if(flight)return;
    if(drag?.moving){drawAt(drag.x,drag.y,drag.size,'drag');return}
    const view=guide.dataset.view||'idle';
    const intro=view==='intro',small=mobile();
    const size=intro?(small?84:116):70;
    const cx=innerWidth-size-(small?10:Math.max(20,innerWidth*.025));
    const cy=innerHeight*.55-size/2;
    if(board){
      const r=slot.getBoundingClientRect(),bounds=board.getBoundingClientRect();
      const expanded=!detail.hidden;
      const diameter=small?(expanded?66:94):(expanded?112:Math.min(160,innerWidth*.15));
      const mid=r.top+r.height/2;
      // Leave at the edge, but require room before docking again.
      const inset=diameter/2+(docked?0:Math.min(100,innerHeight*.12));
      const inside=gta?mid>inset && mid<innerHeight-inset:mid>diameter/2+60&&mid<innerHeight-diameter/2-12;
      if(!inside && (bounds.bottom<60||bounds.top>innerHeight) && selected)clearCard();
      if(inside && intro && autoOffer && scrollY>180){hide();return}
      if(inside && !finished && !pinned && panel.hidden){
        docked=true;drawAt(r.left+r.width/2-diameter/2,mid-diameter/2,diameter,money && selected===money?'earn':'dock');return
      }
      if(gta && docked && !inside && panel.hidden && !pinned){
        finished=true;
        clearTimeout(hintTimer);
        guide.classList.remove('signaling');
        cornerHelp();
      }
      docked=false;
    }
    if(pinned&&(panel.hidden||view==='quip')){drawAt(pinned.x*(innerWidth-size),pinned.y*(innerHeight-size),size,'pin');return}
    if(gta && (panel.hidden || guide.dataset.view==='quip')){
      drawAt(cx,innerHeight-size-(small?18:26),size,'corner');
      return;
    }
    let y=cy;
    if(panel.hidden){
      const hits=obstacles.map(el=>el.getBoundingClientRect()).filter(r=>r.width&&r.right>cx-6&&r.bottom>0&&r.top<innerHeight);
      const free=[cy,...hits.flatMap(r=>[r.top-size-12,r.bottom+12])].filter(v=>v>=10&&v<=innerHeight-size-10&&hits.every(r=>v+size+8<r.top||v>r.bottom+8));
      if(free.length)y=free.sort((a,b)=>Math.abs(a-cy)-Math.abs(b-cy))[0]
    }
    drawAt(intro?innerWidth-size-(small?10:innerWidth*.06):cx,intro?innerHeight*(small?.7:.57)-size/2:y,size,view);
  }
  function layout(){if(!positionFrame)positionFrame=requestAnimationFrame(position)}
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
    const start=performance.now();
    let n=0;
    function write(now){
      const count=Math.min(text.length,1+Math.floor((now-start)/26));
      if(count>n){
        const end=Math.min(count,text.length);
        line.textContent=text.slice(0,end-1);
        const tail=document.createElement('i');
        tail.textContent=text[end-1];
        line.append(tail);
        n=end;
      }
      if(n<text.length)frame=requestAnimationFrame(write);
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
  function step(i){
    if(gta && i===0){startGta();return}
    remember();current=i;
    guide.dataset.view='tour';
    const idx=steps[i];
    const section=sections[idx];
    section.scrollIntoView({behavior:reduced.matches?'instant':'smooth',block:'center'});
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
    guide.dataset.view='intro';
    actions.replaceChildren();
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
    if(gta)guide.classList.toggle('violet',!!card && devices?.contains(card) && card.dataset.mode==='Evento');
    cards.forEach(c=>c.classList.toggle('lit',c===card));
    mode(guide.classList.contains('greedy') && card===selected?'Seguridad':card?.dataset.mode||'Base')
  }
  function clearCard(){
    if(!detail)return;
    if(guiding)stopHints();
    if(gta){historyStack=[];guide.classList.remove("greedy")}
    cancelAnimationFrame(frame);selected=null;detail.hidden=true;replies.replaceChildren();
    if(strip.previousElementSibling===money)home.before(strip);
    cards.forEach(c=>c.querySelector('button').setAttribute('aria-expanded','false'));
    light(null);orb?.setState?.('Reposo');layout()
  }
  function resetPin(){
    pinned=null;
    try{sessionStorage.removeItem(positionKey)}catch{}
  }
  function openCard(card){
    if(selected===card){clearCard();return}
    if(!panel.hidden)hide();
    if(guiding)stopHints();
    if(gta){historyStack=[];guide.classList.remove("greedy")}
    if(gta)useBoard(card.closest('.gta'));
    resetPin();selected=card;light(card);
    cards.forEach(c=>c.querySelector('button').setAttribute('aria-expanded',String(c===card)));
    detail.style.setProperty('--tone',getComputedStyle(card).getPropertyValue('--tone'));
    detail.hidden=false;
    if(card===money)money.after(strip);
    else if(strip.previousElementSibling===money)home.before(strip);
    if(gta){
      showTopic(['play','devices','test','pc','mobile','ps4'][cards.indexOf(card)]);
      return;
    }
    if(card===money){
      answer('Actualmente recibes el 70 % de cada alquiler. Con reservas frecuentes y sesiones largas, podrías generar más de $100 al mes con tu PS5.', '¿Puedes darme un ejemplo?', example);
    }else if(card.dataset.mode==='Evento'){
      answer(explanations.Evento,'¿Cargas pesadas?',()=>answer('Me refiero a subir videos, hacer copias de seguridad en la nube o transmitir en vivo. Estas actividades pueden ocupar gran parte de tu conexión de subida y provocar cortes. Si puedes, déjalas para después de la sesión.'));
    }else answer(explanations[card.dataset.mode])
  }
  const topics={
    pc:['¿Tu computadora no es gamer? ¡No pasa nada! 😎 Nuestra PS5 ejecuta el juego. Tu computadora recibe la imagen y envía tus controles.','specs','pad','app'],
    specs:['Para PS Remote Play en Windows necesitas Windows 10 de 64 bits o Windows 11, al menos 2 GB de RAM y un procesador compatible. Recomendamos 15 a 20 Mbps estables por cable de red o Wi-Fi de 5 GHz. Si tienes dudas, probamos tu equipo contigo.'],
    pad:['¡Sí! Puedes usar un control de PS4 o PS5. Si tienes un mando genérico, te ayudamos a comprobar si funciona con Chiaki. 🎮'],
    app:['Puedes usar PS Remote Play, la aplicación oficial de PlayStation, o Chiaki, una alternativa gratuita de código abierto. Te ayudamos a elegir e instalar la que mejor funcione en tu equipo.'],
    mobile:['¿Te imaginas llevar Vice City en el bolsillo? 👀 Tu celular o tablet puede ser tu pantalla de juego.','compat','touch','shop'],
    compat:['Busca PS Remote Play en la tienda de aplicaciones de tu dispositivo. Si puedes instalarla, el siguiente paso es probar tu conexión por Wi-Fi de 5 GHz.'],
    touch:['¡Claro! Puedes usar los controles táctiles de la pantalla. Aunque, entre nosotros… para recorrer Vice City te recomiendo un mando. 😏'],
    shop:['En Play5Remote vendemos mandos. Cuéntanos qué celular o tablet tienes y te ayudamos a elegir un modelo compatible entre los disponibles.','telegram'],
    ps4:['¿Quién dijo que tu PS4 ya estaba obsoleta? 😏 Con Uso a distancia puedes conectarte a nuestra PS5 y jugar desde tu consola.','modify','plus','dual'],
    modify:['¡Para nada! Tu PS4 ya cuenta con PS5 Remote Play. Mantén la consola actualizada y te ayudamos a conectarte.'],
    plus:['Puedes usar el Uso a distancia sin PlayStation Plus. Algunos modos multijugador online sí lo requieren. Consulta la disponibilidad con nuestro equipo.'],
    dual:['¡Por supuesto! Puedes usar tu DualShock 4 para jugar a distancia en nuestra PS5. Todavía le queda mucha vida a esa PS4. 😏'],

    play:['Imagina recorrer Vice City desde tu sofá. 🌴 Juegas en una PS5 real con tu propio perfil y retomas tu partida donde la dejaste. ¿Y si invitas a tus amigos? También ganas recompensas.', 'rewards','invite'],
    rewards:['Tú ganas 1 hora gratis con el primer alquiler de cada amigo. Tu amigo gana otra al completar 5 horas de alquiler. Y durante sus primeros 90 días también puedes ganar dinero.','cash','invite'],
    cash:['¡Ahhh, veo que hablamos el mismo idioma! 🤑 Ganas el 7 % del ingreso neto de las sesiones de pago válidas de cada invitado durante los 90 días desde su registro.','withdraw','bonus','invite'],
    withdraw:['Cada comisión queda disponible tras 7 días. Cuando tengas $50 disponibles, puedes solicitar el retiro en Telegram.','telegram'],
    bonus:['Si conviertes $10 de comisiones disponibles en saldo de juego, recibes $12 para jugar. ¡Ese 20 % extra va por nuestra cuenta! 🎮','telegram'],
    invite:['En Telegram, abre «💸 Gana Dinero (Referidos)» y elige «🎮 Referir un Jugador». Comparte tu enlace personal para que tus amigos se registren contigo.','telegram','rewards'],
    devices:['El juego corre en la PS5. Tu dispositivo recibe la imagen y envía los controles mediante Uso a distancia.'],
    test:['Primero prueba tu internet en Telegram. Después puedes hacer una prueba de $0,50 con ayuda de nuestro equipo.','telegram']
  };
  const labels={
    specs:'¿Qué requisitos debe tener mi PC?',pad:'¿Necesito un mando?',app:'¿Qué programa debo instalar?',
    compat:'¿Mi celular es compatible?',touch:'¿Puedo jugar sin mando?',shop:'¿Dónde consigo un mando?',
    modify:'¿Necesito modificar mi PS4?',plus:'¿Necesito PlayStation Plus?',dual:'¿Puedo utilizar mi control de PS4?',
    rewards:'🎁 ¿Qué recompensas puedo ganar?',invite:'🔗 ¿Cómo invito a mis amigos?',cash:'💸 ¿Cómo puedo ganar dinero?',withdraw:'💵 ¿Cómo retiro mis ganancias?',bonus:'🎮 ¿Cómo funciona el 20 % adicional?'};
  function choice(label,fn){
    const btn=document.createElement('button');
    btn.type='button';btn.textContent=label;btn.onclick=fn;replies.append(btn);
    return btn;
  }
  function telegramLink(label){
    const link=document.createElement('a');
    link.href=document.querySelector('[data-edit="enlaceTelegram"]').href;
    link.target='_blank';link.rel='noopener noreferrer';link.textContent=label;
    replies.append(link);
    return link;
  }
  function finishTour(){
    clearCard();
    guiding=true;
    board.classList.add('guiding');
    detail.hidden=false;
    detail.style.removeProperty('--tone');
    answer('¡Ya conoces lo esencial! 🎮 Ahora solo queda comprobar tu conexión y preparar todo para tu primera partida. ¿Nos vemos en Vice City? 😏');
    const link=telegramLink('🚀 Probar mi internet en Telegram');
    choice('Prefiero seguir explorando',()=>{
      clearCard();
      finished=true;
      docked=false;
      helpShown=false;
      cornerHelp();
    });
    if(!reduced.matches)orb.animate([{translate:'0'},{translate:'0 -8px'},{translate:'0'}],{duration:650});
    link.focus({preventScroll:true});
    strip.scrollIntoView({block:'nearest',behavior:reduced.matches?'instant':'smooth'});
  }
  function showTopic(key){
    const [text,...options]=topics[key];
    const cash=key==='cash';
    guide.classList.toggle('greedy',cash);
    mode(cash?'Seguridad':selected.dataset.mode);
    orb?.setState?.('Reposo');
    detail.style.setProperty('--tone',cash?'#ffd575':getComputedStyle(selected).getPropertyValue('--tone'));
    const fromReply=replies.contains(document.activeElement);
    answer(text);
    for(const id of options){
      if(id==='telegram'){
        telegramLink(key==='shop'?'🛒 Consultar mandos en Telegram':'🚀 Abrir Telegram');
      }else choice(labels[id],()=>{historyStack.push(key);showTopic(id)});
    }
    const last=board===devices;
    choice(last?'Finalizar recorrido':'Ver dispositivos →',last?finishTour:()=>startGta(devices));
    const row=document.createElement('div');
    row.className='gta-nav';
    row.append(choice('↩ Volver',()=>historyStack.length?showTopic(historyStack.pop()):detail.lastElementChild.click()),
      choice('Siguiente tarjeta →',()=>openCard(cards[(last?3:0)+(cards.indexOf(selected)+1)%3])),
      choice('✕ Cerrar',()=>detail.lastElementChild.click()));
    replies.append(row);
    if(fromReply)replies.firstElementChild.focus({preventScroll:true});
    const rect=detail.getBoundingClientRect();
    if(rect.bottom>innerHeight-16 || rect.top<12)
      strip.scrollIntoView({behavior:fromReply || reduced.matches?'instant':'smooth',block:'nearest'});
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
      link.href=contact.href;link.target='_blank';link.rel='noopener noreferrer';
      link.textContent='WhatsApp';replies.append(link)
    }
    if(followup && !gta)(replies.firstElementChild||detail.lastElementChild).focus({preventScroll:true});
    cancelAnimationFrame(frame);
    body.textContent=text;body.style.minHeight='';body.style.minHeight=body.offsetHeight+'px';
    body.setAttribute('aria-label',text);
    const rect=detail.getBoundingClientRect();
    if(!gta && (rect.bottom>innerHeight-25||rect.top<80))detail.scrollIntoView({behavior:'instant',block:'center'});
    layout();
    if(reduced.matches || (gta && !guiding))return;
    orb?.setState?.('Hablando');
    const start=performance.now();
    body.textContent='';
    function type(now){
      const n=Math.max(1,Math.ceil((now-start)/17));
      body.textContent=text.slice(0,n);
      if(n<text.length)frame=requestAnimationFrame(type);else orb?.setState?.('Reposo')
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
    detail.lastElementChild.onclick=()=>{const origin=selected;clearCard();origin?.querySelector('button').focus({preventScroll:true})};
    document.addEventListener('keydown',e=>{if(e.key==='Escape'&&(selected||guiding))clearCard()});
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
      if(selected||guiding)clearCard();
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
    if(selected||guiding)clearCard();
    if(guide.dataset.view==='quip')hide();
    if(panel.hidden)offer();else hide()
  };
  toggle.ondblclick=()=>{resetPin();hide()};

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