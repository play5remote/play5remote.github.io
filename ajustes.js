(async () => {
  const raiz = document.documentElement;
  const hoja = document.querySelector('#estilos-landing');
  const panel = document.querySelector('#ajustes-luces');
  const editar = document.querySelector('#editar-textos');
  const estado = document.querySelector('#estado-ajustes');
  const respaldo = document.querySelector('#texto-ajustes');
  const controles = [...panel.querySelectorAll('input[data-variable]')];
  // Lee el CSS original para exportar los comentarios y los valores tal como fueron escritos.
  let fuente = hoja.textContent;
  if (hoja instanceof HTMLLinkElement) {
    const respuesta = await fetch(hoja.href);
    if (!respuesta.ok) throw new Error('No se pudo leer la hoja de estilos del editor.');
    fuente = await respuesta.text();
  }
  const bloqueFuente = fuente.match(/^\s*(:root\s*\{[^}]*\})/)[1];
  const patronVariable = /^([ \t]*(--[\w-]+):[ \t]*)([^\r\n]+)(;)[ \t]*$/gm;
  const predeterminados = new Map([...bloqueFuente.matchAll(patronVariable)].map(([, , clave, valor]) => [clave, valor.trim()]));
  const valores = new Map();
  const controlesExtra = document.querySelector('#controles-adicionales');
  const destinos = document.querySelector('#destinos');
  const auxiliares = document.querySelector('#textos-auxiliares');
  const hojaDiseno = document.querySelector('#estilos-portada') ?? hoja;
  const consultaMovil = [...hojaDiseno.sheet.cssRules].find(regla => regla.media?.mediaText.startsWith('(max-width:'));
  const vinculados = [...document.querySelectorAll('[data-edit]')];
  const enlaces = vinculados.filter(elemento => elemento.dataset.editAttr === 'href');
  const imagenesEditables = [...document.querySelectorAll('img[data-edit-src]')];
  const directos = vinculados.filter(elemento => !elemento.dataset.editAttr && !elemento.hasAttribute('data-edit-aux') && elemento.closest('body') && !panel.contains(elemento));
  const contenidoInicial = { ...SITE_CONTENT };
  const camposContenido = new Map();
  const esquemaFaq = document.querySelector('#faq-schema');
  const datosFaq = esquemaFaq && JSON.parse(esquemaFaq.textContent);
  const filtroContorno = document.querySelector('#contorno-ya');
  const imagenContorno = filtroContorno?.querySelector('feImage');
  const paletaContorno = imagenContorno && new DOMParser().parseFromString(
    decodeURIComponent(imagenContorno.getAttribute('href').split(',')[1]), 'image/svg+xml');
  const fuentePalmera = predeterminados.get('--ya-arte')?.match(/^url\("data:image\/svg\+xml,([^"]+)"\)$/)?.[1];
  const palmera = fuentePalmera && new DOMParser().parseFromString(decodeURIComponent(fuentePalmera), 'image/svg+xml');
  const hojas = palmera && palmera.getElementById('hojas');
  const colorInicialHojas = hojas?.getAttribute('fill');
  let editando = false;
  let focoPrevio;

  // El ángulo inicial registrado es un respaldo; los fotogramas leen los tokens.
  if (predeterminados.has('--rgb-angulo-inicial') && typeof CSS.registerProperty === 'function') {
    CSS.registerProperty({
      name: '--giro-rgb', syntax: '<angle>', inherits: false, initialValue: '0deg'
    });
  }

  function valorVisual(clave) {
    return valores.get(clave) ?? predeterminados.get(clave);
  }

  function sincronizarEspeciales() {
    const ancho = valorVisual('--ancho-movil');
    // Si el valor pegado en el archivo es inválido, conserva el respaldo literal.
    if (consultaMovil && esAnchoMovil(ancho)) consultaMovil.media.mediaText = '(max-width: ' + ancho + ')';
    document.querySelector('meta[name="theme-color"]').content = valorVisual('--bg');
    if (hojas && !valores.has('--ya-arte')) {
      const colorHojas = valorVisual('--palmera-hojas-color');
      if (colorHojas === colorInicialHojas) {
        raiz.style.removeProperty('--ya-arte');
      } else {
        hojas.setAttribute('fill', colorHojas);
        raiz.style.setProperty('--ya-arte', 'url("data:image/svg+xml,' +
          encodeURIComponent(new XMLSerializer().serializeToString(palmera)) + '")');
      }
    }
    if (paletaContorno) {
      filtroContorno.querySelector('feMorphology').setAttribute('radius', valorVisual('--ya-contorno-grosor'));
      const luces = ['secundaria', 'primaria', 'violeta', 'magenta'];
      const paradas = ['cian', 'azul', 'violeta', 'magenta'];
      paletaContorno.querySelectorAll('stop').forEach((parada, indice) => {
        parada.setAttribute('stop-color', valorVisual('--luz-' + luces[indice]));
        parada.setAttribute('offset', valorVisual('--ya-contorno-parada-' + paradas[indice]));
      });
      imagenContorno.setAttribute('href', 'data:image/svg+xml,' +
        encodeURIComponent(new XMLSerializer().serializeToString(paletaContorno)));
    }
    const gradiente = document.querySelector('#host-rgb');
    if (!gradiente) return;
    for (const coordenada of ['x1', 'y1', 'x2', 'y2']) {
      gradiente.setAttribute(coordenada, valorVisual('--indicador-' + coordenada));
    }
    gradiente.querySelectorAll('stop').forEach((parada, indice) => {
      const nombre = ['inicial', 'central', 'final'][indice];
      parada.setAttribute('offset', valorVisual('--indicador-parada-' + nombre));
    });
  }

  const tiposCSS = {
    "object-position": "arte-posicion",
    "object-fit": "arte-ajuste",
    "aspect-ratio": "arte-proporcion",
    "width": "imagen-width contacto-width entrada-width portapapeles-width icono-ancho indicador-ancho redes-boton redes-icono cta-movil-ancho",
    "mask-image": "hero-arte-mascara hero-arte-movil-mascara",
    "breakpoint": "ancho-movil",
    "gradient-direction": "malla-direccion-horizontal malla-direccion-vertical vidrio-direccion",
    "background-position": "vidrio-linea-posicion ya-arte-posicion gta-palmera-posicion",
    "background-size": "ya-arte-tamano gta-palmera-tamano",
    "background-repeat": "vidrio-linea-repeticion",
    "background-clip": "vidrio-recorte",
    "border-width": "borde-seccion-ancho panel-borde-ancho foco-ancho vidrio-linea rgb-grosor",
    "inset": "textura-margen halo-margen vidrio-reflejo-margen panel-inset aurora-margen",
    "mask-composite": "rgb-composicion-mascara",
    "outline-style": "foco-estilo edicion-estilo",
    "border-style": "borde-estilo",
    "margin": "cuerpo-margin titulares-margin titulo-tarjeta-margin intro-margin aviso-margin tarjetas-margin parrafo-margin contacto-margin entrada-margin grupo-margin fieldset-margin estado-margin contenedor-margen",
    "font": "cuerpo-font cta-font boton-font portapapeles-font",
    "min-height": "cuerpo-min-height hero-min-height cta-min-height entrada-min-height boton-min-height portapapeles-min-height modo-min-height",
    "display": "navegacion-display hero-display cta-display imagen-display tarjetas-display contacto-display acciones-display fila-display fieldset-display etiqueta-display",
    "justify-content": "navegacion-justify-content cta-justify-content acciones-justify-content",
    "align-items": "navegacion-align-items hero-align-items cta-align-items acciones-align-items fila-align-items",
    "gap": "navegacion-gap pie-gap hero-gap tarjetas-gap contacto-gap acciones-gap fila-gap fieldset-gap hero-movil-gap redes-separacion modo-gap hero-copy-gap paso-gap",
    "padding": "navegacion-padding pie-padding hero-padding cta-padding pasos-padding tarjetas-padding tarjeta-padding panel-padding grupo-padding resumen-padding fieldset-padding boton-padding hero-movil-padding pasos-movil-padding modo-padding marca-padding paso-icono-padding",
    "font-weight": "titulo-panel-font-weight marca-font-weight sobrelinea-font-weight cta-font-weight contacto-font-weight leyenda-font-weight",
    "letter-spacing": "marca-letter-spacing sobrelinea-letter-spacing titulares-letter-spacing",
    "text-decoration": "marca-text-decoration cta-text-decoration",
    "text-align": "cta-movil-alineacion",
    "font-size": "marca-font-size pie-font-size navegacion-font-size sobrelinea-font-size titulo-font-size titulo-seccion-font-size titulo-tarjeta-font-size intro-font-size aviso-font-size panel-font-size titulo-panel-font-size",
    "grid-template-columns": "hero-grid-template-columns tarjetas-grid-template-columns fila-grid-template-columns fieldset-grid-template-columns hero-movil-grid-template-columns tarjetas-movil-grid-template-columns",
    "text-transform": "sobrelinea-text-transform",
    "font-family": "titulares-font-family",
    "line-height": "titulares-line-height",
    "max-width": "titulo-max-width intro-max-width contacto-max-width imagen-movil-max-width cta-movil-ancho-maximo",
    "border-radius": "cta-border-radius tarjeta-border-radius panel-border-radius grupo-border-radius boton-border-radius redes-radio modo-border-radius arte-radio",
    "border": "cta-border fieldset-border cta-movil-borde",
    "box-shadow": "cta-movil-resplandor arte-sombra",
    "height": "imagen-height icono-alto indicador-alto",
    "list-style": "tarjetas-list-style",
    "justify-items": "contacto-justify-items",
    "position": "panel-position aurora-posicion textura-posicion halo-posicion vidrio-reflejo-posicion rgb-posicion",
    "overflow": "panel-overflow",
    "grid-column": "entrada-grid-column",
    "font-variant-numeric": "lectura-font-variant-numeric",
    "cursor": "resumen-cursor boton-cursor edicion-cursor",
    "min-width": "fieldset-min-width",
    "fill": "icono-relleno",
    "stroke-width": "icono-trazo indicador-trazo",
    "stroke-linecap": "icono-remate",
    "stroke-linejoin": "icono-union",
    "svg-coordinate": "indicador-x1 indicador-y1 indicador-x2 indicador-y2",
    "outline-width": "edicion-borde",
    "color": "intro-movil-color hero-movil-sobrelinea-color hero-movil-aviso-color edicion-color bg surface border text muted accent texto-accion foco transparente luz-primaria luz-secundaria luz-violeta luz-magenta fondo-inicio fondo-centro fondo-fin fondo-luz-uno fondo-luz-dos fondo-luz-tres luz-cian-fondo luz-azul-fondo luz-violeta-fondo malla-color vidrio-color vidrio-reflejo-color rgb-nucleo redes-color redes-fondo redes-borde redes-hover redes-seleccion-fondo redes-seleccion-borde redes-presion-fondo cta-movil-cian cta-movil-azul cta-movil-texto modo-color modo-activo escenario-luz escenario-fondo paso-icono-fondo accion-hover",
    "outline-offset": "edicion-distancia foco-distancia",
    "max-height": "panel-altura panel-altura-edicion",
    "flex-wrap": "acciones-wrap",
    "color-scheme": "esquema-color",
    "length": "hover-glow-radio rgb-margen redes-elevacion redes-presion hero-arte-desplazamiento",
    "opacidad": "opacidad-inactivo aurora-opacidad halo-intensidad halo-respiracion malla-opacidad grano-opacidad vidrio-brillo rgb-opacidad hover-glow-opacidad pulso-opacidad-inicial pulso-opacidad-final redes-inactivo",
    "angulo": "fondo-angulo rgb-angulo-inicial rgb-giro cta-movil-angulo",
    "offset": "indicador-parada-inicial indicador-parada-central indicador-parada-final ya-contorno-parada-cian ya-contorno-parada-azul ya-contorno-parada-violeta ya-contorno-parada-magenta",
    "proporcion": "vidrio-fondo vidrio-luz-cian-intensidad vidrio-luz-violeta-intensidad",
    "length-percentage": "fondo-parada fondo-parada-uno fondo-parada-dos fondo-parada-tres aurora-parada halo-parada malla-inicio malla-fin vidrio-reflejo-parada vidrio-luz-cian-x vidrio-luz-cian-y vidrio-luz-cian-radio-x vidrio-luz-cian-radio-y vidrio-luz-violeta-x vidrio-luz-violeta-y vidrio-luz-violeta-radio-x vidrio-luz-violeta-radio-y vidrio-luz-parada contenedor-maximo contenedor-margen-total panel-ancho-maximo panel-margen-total vidrio-linea-ancho malla-trazo malla-paso fondo-parada-inicio fondo-parada-fin fondo-parada-luces-inicio aurora-parada-inicio halo-parada-inicio vidrio-halos-parada-inicio vidrio-reflejo-parada-inicio vidrio-linea-parada-inicio vidrio-linea-parada-centro vidrio-linea-parada-fin cta-movil-parada-cian cta-movil-parada-azul escenario-parada-inicio escenario-parada-fin",
    "angle-percentage": "rgb-parada-primaria rgb-parada-secundaria rgb-parada-reposo rgb-parada-cian rgb-parada-cierre",
    "radial": "fondo-sombra-uno fondo-sombra-dos fondo-sombra-tres aurora-centro-uno aurora-centro-dos aurora-centro-tres halo-centro-cian halo-centro-azul malla-centro vidrio-reflejo-centro escenario-centro",
    "sombra-imagen": "imagen-sombra",
    "blur": "aurora-blur halo-blur vidrio-blur",
    "radio-contorno": "ya-contorno-grosor",
    "duracion": "aurora-velocidad halo-velocidad rgb-velocidad hover-glow-velocidad pulso-velocidad redes-duracion redes-presion-duracion cta-movil-duracion",
    "escala": "aurora-escala pulso-escala-inicial pulso-escala-final",
    "traslacion": "aurora-desplazamiento-inicial aurora-desplazamiento-final",
    "textura": "grano-textura ya-arte ya-grano",
    "rgb": "vidrio-luz-cian vidrio-luz-violeta",
    "alfa": "vidrio-luz-cian-alfa vidrio-luz-violeta-alfa",
    "sombra-posicion": "hover-glow-desplazamiento",
    "animation-timing-function": "ritmo-suave ritmo-uniforme",
    "transition-timing-function": "redes-ritmo cta-movil-ritmo",
    "animation-iteration-count": "repeticion",
    "animation-direction": "direccion-alterna",
    "movimiento": "movimiento-reducido",
    "z-index": "capa-aurora capa-borde capa-halo capa-textura capa-panel"
  };
  tiposCSS.color += ' ya-coral ya-rosa ya-violeta palmera-hojas-color';
  tiposCSS.color += ' accion-fondo';
  tiposCSS.color += ' globo-fondo globo-linea';
  tiposCSS['px-positivos'] = 'globo-grosor globo-cola globo-radio';
  tiposCSS.padding += ' globo-padding';
  tiposCSS.margin += ' portada-titulo-margin';
  tiposCSS.gap += ' portada-accion-gap';
  tiposCSS.padding += ' portada-padding portada-movil-padding';
  tiposCSS['font-weight'] += ' portada-titulo-peso';
  tiposCSS['text-align'] += ' portada-titulo-alineacion';
  tiposCSS['margin-block-start'] = 'portada-accion-margin';
  tiposCSS.angulo += ' ya-angulo';
  tiposCSS['length-percentage'] += ' ya-parada-coral ya-parada-rosa ya-parada-violeta';
  tiposCSS['length-percentage'] += ' hero-arte-sangrado-maximo';
  tiposCSS.proporcion += ' hero-arte-fundido-derecho';
  tiposCSS.duracion += ' entrada-portada-duracion entrada-portada-desfase';
  tiposCSS['animation-timing-function'] += ' entrada-portada-ritmo entrada-portada-pulso-ritmo entrada-portada-barrido-ritmo entrada-portada-barrido-trayecto entrada-portada-borde-ritmo';
  tiposCSS.inset += ' entrada-portada-pulso-area entrada-portada-barrido-origen';
  tiposCSS['length-percentage'] += ' entrada-portada-pulso-parada entrada-portada-barrido-parada';
  tiposCSS.height += ' entrada-portada-barrido-alto entrada-portada-barrido-alto-movil';
  tiposCSS.width += ' entrada-portada-barrido-ancho';
  tiposCSS.opacidad += ' entrada-portada-pulso-opacidad entrada-portada-barrido-opacidad entrada-portada-borde-opacidad';
  tiposCSS.escala += ' entrada-portada-pulso-escala-inicial entrada-portada-pulso-escala-final';
  tiposCSS.traslacion += ' entrada-portada-barrido-inicio entrada-portada-barrido-izquierda entrada-portada-barrido-derecha entrada-portada-barrido-movil-primero entrada-portada-barrido-movil-segundo';

  tiposCSS.color += ' marca-cian orbe-reposo orbe-jugar';

  // Controles de la guía compartida por Hosts y Jugar.
  Object.assign(tiposCSS, {
    'width': (tiposCSS['width'] || '') + ' axis-tamano axis-ancho axis-cierre',
    'padding': (tiposCSS['padding'] || '') + ' axis-margen axis-relleno',
    'z-index': (tiposCSS['z-index'] || '') + ' axis-capa',
    'border-radius': (tiposCSS['border-radius'] || '') + ' axis-radio',
    'border': (tiposCSS['border'] || '') + ' axis-borde',
    'box-shadow': (tiposCSS['box-shadow'] || '') + ' axis-sombra',
  });

  const tipoPorVariable = new Map(Object.entries(tiposCSS).flatMap(([tipo, claves]) =>
    claves.split(' ').map(clave => ['--' + clave, tipo])));

  function esAnchoMovil(valor) {
    return /^\d+(?:\.\d+)?px$/.test(valor) && Number.isFinite(Number.parseFloat(valor)) && Number.parseFloat(valor) > 0;
  }

  function validoCSS(clave, valor) {
    if (valor === predeterminados.get(clave)) return true;
    const tipo = tipoPorVariable.get(clave);
    if (tipo === 'textura' && /^url\("data:image\/(?:png|jpeg|webp|gif);base64,[A-Za-z0-9+/]+={0,2}"\)$/.test(valor)) return true;
    // El bloque exportado también se puede pegar dentro de <style>.
    // Excluye escapes, comentarios, delimitadores y funciones de referencia o carga.
    if (!valor || /[;{}<>\\@\r\n\p{Cc}]|\/\*|\b(?:url|src|image|image-set|var|env|attr)\s*\(/iu.test(valor)) return false;
    if (/^(inherit|initial|unset|revert|revert-layer)$/i.test(valor)) return false;
    switch (tipo) {
      case 'length':
        return CSS.supports('outline-offset', valor);
      case 'length-percentage':
        return CSS.supports('padding-top', valor);
      case 'angle-percentage':
        return CSS.supports('background-image', 'conic-gradient(red ' + valor + ', blue)');
      case 'breakpoint': return esAnchoMovil(valor);
      case 'px-positivos': return esAnchoMovil(valor);
      case 'curva-recorrido':
        try {
          new KeyframeEffect(null, [], { easing: valor });
          return true;
        } catch {
          return false;
        }
      case 'svg-coordinate': return /^-?(?:\d+(?:\.\d+)?|\.\d+)%?$/.test(valor);
      case 'offset': return /^(?:\d+(?:\.\d+)?|\.\d+)%?$/.test(valor) && +valor.replace('%', '') <= (valor.endsWith('%') ? 100 : 1);
      case 'radio-contorno': return /^(?:\d+(?:\.\d+)?|\.\d+)$/.test(valor) && +valor <= 4;
      case 'alfa': return /^\d+(?:\.\d+)?$/.test(valor) && +valor <= 255;
      case 'opacidad': return /^(?:\d+(?:\.\d+)?|\.\d+)$/.test(valor) && +valor <= 1;
      case 'proporcion': return /^(?:\d+(?:\.\d+)?|\.\d+)%$/.test(valor) && Number.parseFloat(valor) <= 100;
      case 'rgb': return /^\d+ \d+ \d+$/.test(valor) && valor.split(' ').every(canal => +canal <= 255);
      case 'angulo': return /^-?(?:\d+(?:\.\d+)?|\.\d+)(?:deg|grad|rad|turn)$/.test(valor);
      case 'radial': return CSS.supports('background-image', 'radial-gradient(' + valor + ',red,transparent)');
      case 'gradient-direction': return CSS.supports('background-image', 'linear-gradient(' + valor + ',red,transparent)');
      case 'traslacion': return CSS.supports('transform', 'translate(' + valor + ')');
      case 'escala': return /^(?:\d+(?:\.\d+)?|\.\d+)$/.test(valor);
      case 'blur': return CSS.supports('filter', 'blur(' + valor + ')');
      case 'sombra-imagen': return CSS.supports('filter', 'drop-shadow(' + valor + ')');
      case 'sombra-posicion': return /^-?(?:0|(?:\d+(?:\.\d+)?|\.\d+)(?:px|em|rem|vw|vh))\s+-?(?:0|(?:\d+(?:\.\d+)?|\.\d+)(?:px|em|rem|vw|vh))$/.test(valor);
      case 'duracion': return /^(?:\d+(?:\.\d+)?|\.\d+)(?:ms|s)$/.test(valor);
      case 'movimiento': return valor === 'none';
      case 'textura': return CSS.supports('background-image', valor);
      default: return tipo && CSS.supports(tipo, valor);
    }
  }

  function limpiarCopia() {
    estado.textContent = '';
    respaldo.hidden = true;
  }

  function actualizarValor(control, valor) {
    const variable = control.dataset.variable;
    const inicial = predeterminados.get(variable);
    if (valor === inicial) {
      valores.delete(variable);
      raiz.style.removeProperty(variable);
    } else {
      valores.set(variable, valor);
      raiz.style.setProperty(variable, valor);
    }
    sincronizarEspeciales();
  }

  function mostrarRango(control, valor) {
    control.parentElement.querySelector('output').value = valor;
    control.setAttribute('aria-valuetext', valor);
  }

  const variablesConControl = new Set(controles.map(control => control.dataset.variable));
  let grupo;
  for (const linea of bloqueFuente.split('\n')) {
    const comentario = linea.match(/^\s*\/\* (.+) \*\/$/);
    if (comentario) {
      grupo = document.createElement('details');
      grupo.className = 'ajustes-halos ajustes-entradas';
      const resumen = document.createElement('summary');
      resumen.dataset.edit = 'grupo:' + comentario[1];
      grupo.append(resumen);
      continue;
    }
    const variable = linea.match(/^\s*(--[\w-]+):/)?.[1];
    if (!variable || variablesConControl.has(variable)) continue;
    if (!grupo.isConnected) controlesExtra.append(grupo);
    const etiqueta = document.createElement('label');
    const nombre = document.createElement('span');
    nombre.dataset.edit = 'css:' + variable;
    const control = document.createElement('input');
    control.type = 'text';
    control.spellcheck = false;
    control.dataset.variable = variable;
    etiqueta.append(nombre, control);
    grupo.append(etiqueta);
    controles.push(control);
  }

  for (const control of controles) {
    control.addEventListener('input', () => {
      limpiarCopia();
      const variable = control.dataset.variable;
      const rango = control.type === 'range';
      const valor = control.value.trim() + (control.dataset.unidad || '');
      const valido = validoCSS(variable, valor);
      if (valido) {
        control.removeAttribute('aria-invalid');
        actualizarValor(control, valor);
        if (rango) mostrarRango(control, valor);
      } else {
        control.setAttribute('aria-invalid', 'true');
        estado.textContent = SITE_CONTENT.cssInvalido;
      }
    });
  }

  function restablecer() {
    for (const control of controles) {
      const variable = control.dataset.variable;
      const valor = predeterminados.get(variable);
      raiz.style.removeProperty(variable);
      control.removeAttribute('aria-invalid');
      control.value = control.type === 'range' ? Number.parseFloat(valor) : valor;
      if (control.type === 'range') mostrarRango(control, valor);
    }
    valores.clear();
    sincronizarEspeciales();
    limpiarCopia();
  }

  const destinosOpcionales = new Set(['enlaceWhatsApp', 'enlaceInstagram', 'enlaceX', 'enlaceFacebook']);

  const rutasEntrePaginas = {
    enlaceInicio: '../',
    enlaceHostPortada: './hosts/',
    enlaceJugar: ['./jugar-gta-6/', '../jugar-gta-6/'],
    enlaceHost: '../hosts/',
    enlaceJugarRelativo: '../jugar/',
    enlaceGta6: '../jugar-gta-6/'
  };
  const destinosRelativos = new Map(enlaces.map(enlace => [enlace.dataset.edit, enlace.getAttribute('href')]));

  function validarDestino(valor, clave) {
    if (!valor) return destinosOpcionales.has(clave);
    if (valor === destinosRelativos.get(clave) && [rutasEntrePaginas[clave]].flat().includes(valor)) return true;
    if (!destinosOpcionales.has(clave) && /^#[\w-]+$/.test(valor)) return !!document.getElementById(valor.slice(1));
    if (!/^https?:\/\/[^/\s]/i.test(valor) || /[\s\\\p{Cc}]/u.test(valor)) return false;
    try {
      const url = new URL(valor);
      return !!url.hostname && !url.username && !url.password;
    } catch {
      return false;
    }
  }

  function aplicarDestinos() {
    for (const enlace of enlaces) {
      const clave = enlace.dataset.edit;
      const valor = SITE_CONTENT[clave];
      const disponible = valor && validarDestino(valor, clave);
      if (disponible && !editando) enlace.setAttribute('href', valor);
      else enlace.removeAttribute('href');
      enlace.toggleAttribute('data-activado', !!disponible);
      if (disponible && !editando) enlace.removeAttribute('aria-disabled');
      else enlace.setAttribute('aria-disabled', 'true');
    }
    for (const aviso of document.querySelectorAll('.hint')) {
      aviso.hidden = !editando && !!SITE_CONTENT.enlaceWhatsApp && validarDestino(SITE_CONTENT.enlaceWhatsApp, 'enlaceWhatsApp');
    }
  }

  // Las etiquetas auxiliares y de botones tienen campos propios para que
  // sus controles sigan funcionando mientras se editan los textos.
  for (const clave of Object.keys(SITE_CONTENT)) {
    const esDestino = enlaces.some(enlace => enlace.dataset.edit === clave);
    const esImagen = imagenesEditables.some(imagen => imagen.dataset.editSrc === clave);
    if (!esDestino && directos.some(elemento => elemento.dataset.edit === clave)) continue;
    const etiqueta = document.createElement('label');
    const nombre = document.createElement('span');
    if (esDestino) nombre.dataset.edit = clave + 'Etiqueta';
    else nombre.textContent = clave;
    const entrada = document.createElement('input');
    entrada.type = 'text';
    if (esDestino) entrada.inputMode = 'url';
    entrada.value = SITE_CONTENT[clave];
    camposContenido.set(clave, entrada);
    entrada.addEventListener('input', () => {
      limpiarCopia();
      const valor = esDestino || esImagen ? entrada.value.trim() : entrada.value;
      const archivoLocal = /^\.\.\/assets\/[\w-]+\.(?:webp|avif|png|jpe?g)$/i;
      if ((esDestino && !validarDestino(valor, clave)) || (esImagen && !archivoLocal.test(valor))) {
        entrada.setAttribute('aria-invalid', 'true');
        estado.textContent = SITE_CONTENT.urlInvalida;
        return;
      }
      entrada.removeAttribute('aria-invalid');
      SITE_CONTENT[clave] = valor;
      if (esDestino) aplicarDestinos();
      else reflejarTexto(clave);
    });
    etiqueta.append(nombre, entrada);
    (esDestino ? destinos : auxiliares).append(etiqueta);
  }

  const textosVinculados = [...document.querySelectorAll('[data-edit]:not([data-edit-attr="href"])')];
  function pintarTexto(elemento, texto) {
    const resaltados = elemento.dataset.editHighlight;
    elemento.textContent = texto;
    if (!resaltados || editando) return;

    const alternativas = resaltados.split('|').map(frase =>
      frase.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|');
    const palabras = '[\\p{L}\\p{M}\\p{N}_]';
    const patron = new RegExp('(?<!' + palabras + ')(?:' + alternativas + ')(?!' + palabras + ')', 'giu');
    const partes = document.createDocumentFragment();
    let cursor = 0;
    for (const coincidencia of texto.matchAll(patron)) {
      const destacado = document.createElement('span');
      destacado.className = 'titulo-destacado';
      destacado.dataset.highlighted = coincidencia[0].toUpperCase();
      destacado.textContent = coincidencia[0];
      partes.append(texto.slice(cursor, coincidencia.index), destacado);
      cursor = coincidencia.index + coincidencia[0].length;
    }
    if (cursor) elemento.replaceChildren(partes, texto.slice(cursor));
  }

  function reflejarTexto(clave, origen) {
    for (const imagen of imagenesEditables) {
      if (imagen.dataset.editSrc === clave) imagen.setAttribute('src', SITE_CONTENT[clave]);
    }
    for (const elemento of textosVinculados) {
      if (elemento === origen || elemento.dataset.edit !== clave) continue;
      const atributo = elemento.dataset.editAttr;
      if (atributo) elemento.setAttribute(atributo, SITE_CONTENT[clave]);
      else pintarTexto(elemento, SITE_CONTENT[clave]);
    }

    const faq = datosFaq && /^faq([1-6])(Pregunta|Respuesta)$/.exec(clave);
    if (faq) {
      const entidad = datosFaq.mainEntity[Number(faq[1]) - 1];
      if (faq[2] === 'Pregunta') entidad.name = SITE_CONTENT[clave];
      else entidad.acceptedAnswer.text = SITE_CONTENT[clave];
      esquemaFaq.textContent = JSON.stringify(datosFaq);
    }
  }

  function cambiarEdicion(activa) {
    editando = activa;
    editar.setAttribute('aria-pressed', activa);
    auxiliares.hidden = !activa;
    for (const elemento of directos) {
      if (activa) elemento.setAttribute('contenteditable', 'true');
      else elemento.removeAttribute('contenteditable');
      if (elemento.dataset.editHighlight) pintarTexto(elemento, SITE_CONTENT[elemento.dataset.edit]);
    }
    aplicarDestinos();
  }

  editar.addEventListener('click', () => cambiarEdicion(!editando));
  for (const elemento of directos) {
    elemento.addEventListener('beforeinput', evento => {
      if (['insertParagraph', 'insertLineBreak', 'insertFromDrop'].includes(evento.inputType) ||
          evento.inputType.startsWith('format')) evento.preventDefault();
    });
    elemento.addEventListener('paste', evento => {
      evento.preventDefault();
      const plano = evento.clipboardData.getData('text/plain').replace(/\r\n?|\n/g, ' ');
      const seleccion = getSelection();
      if (!seleccion.rangeCount) return;
      const rango = seleccion.getRangeAt(0);
      if (!elemento.contains(rango.commonAncestorContainer)) return;
      rango.deleteContents();
      const nodo = document.createTextNode(plano);
      rango.insertNode(nodo);
      seleccion.collapse(nodo, nodo.length);
      elemento.dispatchEvent(new Event('input'));
    });
    elemento.addEventListener('drop', evento => evento.preventDefault());
    elemento.addEventListener('input', () => {
      const plano = elemento.textContent;
      if (elemento.childElementCount) elemento.textContent = plano;
      SITE_CONTENT[elemento.dataset.edit] = plano;
      reflejarTexto(elemento.dataset.edit, elemento);
      limpiarCopia();
    });
  }

  for (const tipo of ['click', 'auxclick', 'submit']) {
    document.addEventListener(tipo, evento => {
      const accion = evento.target.closest('a, button, form, input[type=submit]');
      if (!editando || !accion || panel.contains(accion)) return;
      // Los enlaces ya carecen de href en este modo. Deja que el clic
      // en un texto editable sitúe el cursor, sin ejecutar manejadores.
      if (!evento.target.closest('[contenteditable="true"]') || tipo !== 'click') evento.preventDefault();
      evento.stopImmediatePropagation();
    }, true);
  }

  function alternarPanel() {
    if (panel.hidden) {
      focoPrevio = document.activeElement;
      panel.hidden = false;
      (controles.find(control => control.getClientRects().length) ?? editar).focus();
    } else {
      cambiarEdicion(false);
      panel.hidden = true;
      focoPrevio?.focus();
    }
  }

  async function copiar(bloque, etiqueta) {
    try {
      await navigator.clipboard.writeText(bloque);
      respaldo.hidden = true;
      estado.textContent = SITE_CONTENT.bloqueCopiado;
    } catch {
      respaldo.setAttribute('aria-label', SITE_CONTENT[etiqueta]);
      respaldo.value = bloque;
      respaldo.hidden = false;
      respaldo.focus();
      respaldo.select();
      estado.textContent = SITE_CONTENT.copiaManual;
    }
  }

  document.querySelector('#copiar-ajustes').addEventListener('click', () => {
    const bloque = bloqueFuente.replace(patronVariable, (linea, prefijo, variable, original, fin) =>
      valores.has(variable) ? prefijo + valores.get(variable) + fin : linea);
    copiar(bloque, 'accesibilidadCopia');
  });
  document.querySelector('#copiar-contenido').addEventListener('click', () => {
    const seguro = JSON.stringify(SITE_CONTENT, null, 2).replace(/[<>&\u2028\u2029]/g,
      caracter => '\\u' + caracter.charCodeAt(0).toString(16).padStart(4, '0'));
    copiar('const SITE_CONTENT = ' + seguro + ';', 'accesibilidadCopiaContenido');
  });
  document.querySelector('#reset-ajustes').addEventListener('click', restablecer);
  document.querySelector('#reset-contenido')?.addEventListener('click', () => {
    Object.assign(SITE_CONTENT, contenidoInicial);
    Object.keys(SITE_CONTENT).forEach(clave => reflejarTexto(clave));
    for (const [clave, campo] of camposContenido) {
      campo.value = SITE_CONTENT[clave];
      campo.removeAttribute('aria-invalid');
    }
    aplicarDestinos();
    limpiarCopia();
  });
  document.querySelector('#cerrar-ajustes').addEventListener('click', alternarPanel);
  document.addEventListener('keydown', evento => {
    const teclaDeAjustes = evento.key === 'F8' || evento.code === 'KeyL' || evento.key.toLowerCase() === 'l';
    if (evento.ctrlKey && evento.shiftKey && !evento.altKey && !evento.metaKey && teclaDeAjustes) {
      evento.preventDefault();
      if (!evento.repeat) alternarPanel();
    }
    if (evento.key === 'Escape' && !panel.hidden && (editando || panel.contains(document.activeElement))) alternarPanel();
  });

  Object.keys(SITE_CONTENT).forEach(clave => reflejarTexto(clave));
  aplicarDestinos();
  restablecer();
  function abrirDesdeFragmento() {
    if (location.hash === '#ajustar=1' && panel.hidden) alternarPanel();
  }

  window.addEventListener('hashchange', abrirDesdeFragmento);
  if (new URLSearchParams(location.search).get('ajustar') === '1') alternarPanel();
  abrirDesdeFragmento();
})();
