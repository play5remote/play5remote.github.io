// Conector compartido para play5remote.github.io/app/ (Host y Jugador — Etapas A y B).
// Seguridad:
// - El endpoint se lee EXCLUSIVAMENTE de window.PLAY5_APP_CONFIG (config-lectura.js del mismo origen)
//   o de <meta name="play5-endpoint">. JAMÁS se acepta ?endpoint= en la URL para evitar envío de initData
//   firmado a servidores de terceros.
// - Envía Telegram.WebApp.initData al Web App GAS (?panel=<role>&detalle=1) sin cookies ni referrer.
// - NUNCA sustituye errores de lectura por saldos cero ni cae a datos simulados.
// - Soporta lecturas progresivas (Etapa A) y escrituras de incorporación sobre la copia (Etapa B).
(function () {
  'use strict';

  var ENDPOINT_PLACEHOLDER = 'PENDIENTE_COPIA_GAS';
  var ENDPOINT_RX = /^[A-Za-z0-9_-]{20,120}$/;

  var ERROR_TEXTS = {
    ACCESO_DENEGADO: 'No pudimos verificar tu acceso en Telegram. Abre la Mini App directamente desde el bot oficial @PlayRemote_bot (piloto privado).',
    REVISION_NECESARIA: 'Los datos de tu cuenta requieren revisión antes de mostrarse. Contacta a soporte.',
    REVISAR_LIBRO: 'El libro contable está en revisión y bloqueamos temporalmente la lectura para evitar mostrar saldos incorrectos.',
    REVISAR_PAGOS: 'Detectamos una revisión pendiente en el historial de pagos. Contacta a soporte.',
    ESQUEMA_INCOMPATIBLE: 'La copia de Google Sheets conectada no coincide con el esquema v2.4 esperado.',
    SISTEMA_OCUPADO: 'El servidor está ocupado procesando otra operación. Intenta actualizar en unos segundos.',
    SIN_INITDATA: 'Esta Mini App solo funciona abierta desde Telegram con sesión verificada.',
    SIN_ENDPOINT: 'Falta configurar el ID del despliegue de prueba en /app/config-lectura.js.',
    RED: 'No pudimos conectar con el servidor de Play5Remote. Verifica tu conexión e intenta de nuevo.',
    ERROR_LECTURA: 'No pudimos leer tus datos reales en este momento. No mostramos saldos aproximados por seguridad.',
    ERROR_ESCRITURA: 'No pudimos guardar los cambios en la copia de pruebas. Intenta de nuevo.',
    DATOS_INVALIDOS: 'Revisa los campos obligatorios antes de continuar.',
    USUARIO_SUSPENDIDO: 'Tu cuenta se encuentra pausada o suspendida. Contacta a soporte.',
    CONSOLA_NO_DISPONIBLE: 'La PS5 seleccionada no está disponible en este momento.',
    JUEGO_INVALIDO: 'El juego elegido no figura en el catálogo de esa PS5.',
    YA_VINCULADA: 'Ya tienes una cuenta vinculada en esta PS5.',
    PRUEBA_YA_ACTIVA: 'Ya tienes una solicitud de prueba en curso para esta PS5.',
    HORARIO_INVALIDO: 'Revisa el formato de las franjas horarias.',
    METODO_INVALIDO: 'Solo se admiten Binance Pay y Pago Móvil.',
    LIMITE_POSTULACIONES: 'Alcanzaste el límite de postulaciones pendientes simultáneas.',
    POSTULACION_NO_ENCONTRADA: 'No encontramos esa postulación en tu cuenta.',
    POSTULACION_BLOQUEADA: 'Esta postulación ya no admite edición porque fue resuelta.',
    ACCION_INVALIDA: 'Esta operación no está habilitada en esta etapa.',
    ONBOARDING_DESHABILITADO: 'El registro y envío de formularios aún no está activado en esta copia (requiere PANEL_ONBOARDING_V24 = 1).'
  };

  var sessionState = {
    role: '',
    endpoint: '',
    initData: '',
    tg: null,
    onData: null
  };

  function isDesignPreview() {
    var tg = window.Telegram && window.Telegram.WebApp;
    if (tg && tg.initData) return false;
    try {
      return new URLSearchParams(window.location.search).get('preview') === 'design';
    } catch (_) {
      return false;
    }
  }

  function resolveEndpoint(defaultEndpoint) {
    // Únicamente fuentes confiables controladas por el propio despliegue (NUNCA query string de URL).
    var cfg = window.PLAY5_APP_CONFIG;
    if (cfg && typeof cfg.endpoint === 'string' && ENDPOINT_RX.test(cfg.endpoint.trim())) {
      return cfg.endpoint.trim();
    }
    var meta = document.querySelector('meta[name="play5-endpoint"]');
    var fromMeta = meta ? String(meta.getAttribute('content') || '').trim() : '';
    if (ENDPOINT_RX.test(fromMeta)) return fromMeta;
    if (typeof defaultEndpoint === 'string' && ENDPOINT_RX.test(defaultEndpoint.trim())) {
      return defaultEndpoint.trim();
    }
    return ENDPOINT_PLACEHOLDER;
  }

  function ensureOverlayStyles() {
    if (document.getElementById('p5-ro-style')) return;
    var st = document.createElement('style');
    st.id = 'p5-ro-style';
    st.textContent =
      '#p5-ro-gate{position:fixed;inset:0;z-index:9999;display:flex;align-items:center;justify-content:center;padding:20px;background:rgba(4,15,34,.94);backdrop-filter:blur(8px);color:#eef8ff;font:15px/1.5 system-ui,-apple-system,sans-serif}' +
      '#p5-ro-gate .p5-card{max-width:410px;width:100%;background:linear-gradient(155deg,#0c2b52,#071830);border:1px solid #2b8bc2;border-radius:20px;padding:22px;box-shadow:0 20px 50px rgba(0,0,0,.55)}' +
      '#p5-ro-gate h2{margin:0 0 8px;font-size:19px;color:#73f1ff}' +
      '#p5-ro-gate p{margin:0 0 12px;color:#d2eafc;font-size:14px}' +
      '#p5-ro-gate .p5-code{display:inline-block;padding:3px 9px;border-radius:999px;background:rgba(255,95,95,.16);border:1px solid rgba(255,120,120,.45);color:#ffb3b3;font:700 11px ui-monospace,monospace;margin-bottom:10px}' +
      '#p5-ro-gate .p5-actions{display:flex;gap:8px;flex-wrap:wrap;margin-top:14px}' +
      '#p5-ro-gate button,#p5-ro-gate a{flex:1;min-height:42px;border-radius:12px;border:0;font:700 14px system-ui,sans-serif;cursor:pointer;text-decoration:none;display:inline-flex;align-items:center;justify-content:center;padding:0 14px}' +
      '#p5-ro-gate .p5-retry{background:linear-gradient(#12b8ff,#006fd6);color:#fff}' +
      '#p5-ro-gate .p5-support{background:rgba(255,255,255,.1);color:#bfe8ff;border:1px solid rgba(115,241,255,.35)}' +
      '#p5-ro-banner{position:sticky;top:0;z-index:500;padding:7px 12px;text-align:center;font:700 12px/1.3 system-ui,sans-serif;letter-spacing:.2px;background:#0a2e52;color:#8cf4ff;border-bottom:1px solid rgba(115,241,255,.35)}' +
      '#p5-ro-banner.preview{background:#473108;color:#ffe296;border-bottom-color:rgba(255,205,75,.45)}' +
      '#p5-ro-banner.pending{background:#3a2806;color:#ffd87a;border-bottom-color:rgba(255,198,66,.5)}';
    document.head.appendChild(st);
  }

  function showGate(opts) {
    ensureOverlayStyles();
    var existing = document.getElementById('p5-ro-gate');
    if (existing) existing.remove();
    var wrap = document.createElement('div');
    wrap.id = 'p5-ro-gate';
    wrap.setAttribute('role', 'alertdialog');
    wrap.setAttribute('aria-modal', 'true');
    var card = document.createElement('div');
    card.className = 'p5-card';
    if (opts.code) {
      var badge = document.createElement('span');
      badge.className = 'p5-code';
      badge.textContent = opts.code;
      card.appendChild(badge);
    }
    var h = document.createElement('h2');
    h.textContent = opts.title || 'Acceso protegido';
    card.appendChild(h);
    var p = document.createElement('p');
    p.textContent = opts.message || ERROR_TEXTS.ERROR_LECTURA;
    card.appendChild(p);
    var actions = document.createElement('div');
    actions.className = 'p5-actions';
    if (typeof opts.onRetry === 'function') {
      var retry = document.createElement('button');
      retry.type = 'button';
      retry.className = 'p5-retry';
      retry.textContent = 'Reintentar';
      retry.onclick = opts.onRetry;
      actions.appendChild(retry);
    }
    var sup = document.createElement('a');
    sup.className = 'p5-support';
    sup.href = 'https://t.me/PlayRemote_bot';
    sup.target = '_blank';
    sup.rel = 'noopener noreferrer';
    sup.textContent = 'Abrir @PlayRemote_bot';
    actions.appendChild(sup);
    card.appendChild(actions);
    wrap.appendChild(card);
    document.body.appendChild(wrap);
  }

  function hideGate() {
    var existing = document.getElementById('p5-ro-gate');
    if (existing) existing.remove();
  }

  function showBanner(text, variant) {
    ensureOverlayStyles();
    var el = document.getElementById('p5-ro-banner');
    if (!el) {
      el = document.createElement('div');
      el.id = 'p5-ro-banner';
      document.body.prepend(el);
    }
    el.className = variant || '';
    el.textContent = text;
  }

  function updateBannerFromData(data) {
    var st = data && data.accountingStatus;
    if (st === 'PENDING_RECONCILIATION') {
      showBanner('Piloto privado · Datos operativos reales · Saldos: Pendiente de conciliación', 'pending');
    } else if (st === 'NO_LINKED_CONSOLE' || st === 'NO_CONSOLES') {
      showBanner('Piloto privado · Acceso progresivo activo · Sin cobros ni envíos reales', '');
    } else {
      showBanner('Piloto privado · Datos reales verificados v2.4', '');
    }
  }

  function loadTelegramSdk() {
    return new Promise(function (resolve) {
      if (window.Telegram && window.Telegram.WebApp) return resolve(window.Telegram.WebApp);
      if (isDesignPreview()) return resolve(null);
      var existing = document.querySelector('script[src*="telegram-web-app.js"]');
      if (existing) {
        existing.addEventListener('load', function () { resolve((window.Telegram && window.Telegram.WebApp) || null); });
        existing.addEventListener('error', function () { resolve(null); });
        setTimeout(function () { resolve((window.Telegram && window.Telegram.WebApp) || null); }, 1500);
        return;
      }
      var s = document.createElement('script');
      s.src = 'https://telegram.org/js/telegram-web-app.js?65';
      s.onload = function () { resolve((window.Telegram && window.Telegram.WebApp) || null); };
      s.onerror = function () { resolve(null); };
      document.head.appendChild(s);
    });
  }

  function fetchPanelData(role, endpoint, initData) {
    var url = 'https://script.google.com/macros/s/' + encodeURIComponent(endpoint) +
      '/exec?panel=' + encodeURIComponent(role) + '&detalle=1';
    return fetch(url, {
      method: 'POST',
      body: initData,
      headers: { 'Content-Type': 'text/plain;charset=UTF-8' },
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
      cache: 'no-store'
    }).then(function (resp) {
      if (!resp.ok) return { ok: false, code: 'RED' };
      return resp.json().catch(function () { return { ok: false, code: 'ERROR_LECTURA' }; });
    }).catch(function () {
      return { ok: false, code: 'RED' };
    });
  }

  function sendAction(action, payload) {
    if (!sessionState.endpoint || !sessionState.initData || !sessionState.role) {
      return Promise.resolve({ ok: false, code: 'SIN_INITDATA', message: ERROR_TEXTS.SIN_INITDATA });
    }
    var url = 'https://script.google.com/macros/s/' + encodeURIComponent(sessionState.endpoint) +
      '/exec?panel=' + encodeURIComponent(sessionState.role) + '&detalle=1&accion=' + encodeURIComponent(action);
    return fetch(url, {
      method: 'POST',
      body: JSON.stringify({ initData: sessionState.initData, payload: payload || {} }),
      headers: { 'Content-Type': 'text/plain;charset=UTF-8' },
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
      cache: 'no-store'
    }).then(function (resp) {
      if (!resp.ok) return { ok: false, code: 'RED', message: ERROR_TEXTS.RED };
      return resp.json().catch(function () { return { ok: false, code: 'ERROR_ESCRITURA', message: ERROR_TEXTS.ERROR_ESCRITURA }; });
    }).then(function (res) {
      if (!res || res.ok !== true) {
        var code = (res && res.code) || 'ERROR_ESCRITURA';
        return { ok: false, code: code, message: ERROR_TEXTS[code] || ERROR_TEXTS.ERROR_ESCRITURA };
      }
      if (res.data) {
        updateBannerFromData(res.data);
        if (typeof sessionState.onData === 'function') {
          sessionState.onData(res.data, { tg: sessionState.tg, readOnly: false, afterAction: action });
        }
      }
      return res;
    }).catch(function () {
      return { ok: false, code: 'RED', message: ERROR_TEXTS.RED };
    });
  }

  function initMiniAppReadOnly(opts) {
    var role = opts.role;
    var endpoint = resolveEndpoint(opts.endpoint);
    sessionState.role = role;
    sessionState.endpoint = endpoint;
    sessionState.onData = opts.onData || null;

    if (isDesignPreview()) {
      showBanner('Vista previa local de diseño · Datos ilustrativos (sin conexión al backend)', 'preview');
      if (typeof opts.onPreview === 'function') opts.onPreview();
      return;
    }

    function connect() {
      showGate({
        title: 'Verificando acceso en Telegram…',
        message: 'Consultando tus datos reales en modo seguro.'
      });
      loadTelegramSdk().then(function (tg) {
        var initData = (tg && tg.initData) || '';
        sessionState.tg = tg;
        sessionState.initData = initData;
        if (tg) {
          try { tg.ready(); tg.expand(); } catch (_) {}
        }
        if (!initData) {
          return showGate({
            code: 'SIN_INITDATA',
            title: 'Abre desde Telegram',
            message: ERROR_TEXTS.SIN_INITDATA,
            onRetry: connect
          });
        }
        if (!endpoint || endpoint === ENDPOINT_PLACEHOLDER) {
          return showGate({
            code: 'SIN_ENDPOINT',
            title: 'Despliegue de prueba sin configurar',
            message: ERROR_TEXTS.SIN_ENDPOINT,
            onRetry: connect
          });
        }
        fetchPanelData(role, endpoint, initData).then(function (res) {
          if (!res || res.ok !== true || !res.data) {
            var code = (res && res.code) || 'ERROR_LECTURA';
            return showGate({
              code: code,
              title: 'No pudimos cargar tus datos',
              message: ERROR_TEXTS[code] || ERROR_TEXTS.ERROR_LECTURA,
              onRetry: connect
            });
          }
          hideGate();
          updateBannerFromData(res.data);
          if (typeof opts.onData === 'function') {
            try {
              opts.onData(res.data, { tg: tg, readOnly: false });
            } catch (_) {
              showGate({
                code: 'ERROR_LECTURA',
                title: 'Error al mostrar datos',
                message: ERROR_TEXTS.ERROR_LECTURA,
                onRetry: connect
              });
            }
          }
        });
      });
    }

    connect();
  }

  window.Play5MiniApp = {
    ENDPOINT_PLACEHOLDER: ENDPOINT_PLACEHOLDER,
    ERROR_TEXTS: ERROR_TEXTS,
    isDesignPreview: isDesignPreview,
    resolveEndpoint: resolveEndpoint,
    initReadOnly: initMiniAppReadOnly,
    sendAction: sendAction,
    readOnlyMessage: function (action) {
      return 'Piloto privado: «' + (action || 'esta operación') + '» se habilitará tras la aprobación de la fase financiera.';
    }
  };
})();
