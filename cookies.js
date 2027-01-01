/* Aviso de cookies y contenido de terceros (01/01/2027).
   - Metricool (estadísticas) solo se carga si la persona acepta.
   - YouTube, TikTok y Spotify se cargan uno a uno, cuando se pulsa su botón.
   Uso: <script src="/cookies.js" data-metricool="CLAVE" data-color="#d7262f" data-info="/#privacidad"></script>
   Cualquier botón con data-cookies vuelve a abrir el aviso para cambiar de idea. */
(function () {
  const d = document.currentScript.dataset, GUARDADO = 'cookies-eleccion', DIAS = 365;
  const css = `
  .ck{position:fixed;left:12px;right:12px;bottom:12px;z-index:9999;max-width:560px;margin:0 auto;background:#fff;color:#222;border-radius:16px;padding:16px 18px;box-shadow:0 12px 40px rgba(0,0,0,.45);font:15px/1.45 system-ui,sans-serif}
  .ck p{margin:0 0 12px;max-width:none;color:#222}.ck a{color:#222;text-decoration:underline}
  .ck div{display:grid;grid-template-columns:1fr 1fr;gap:10px}
  .ck button{min-height:46px;border:2px solid #222;border-radius:10px;background:#fff;color:#222;font:700 15px system-ui,sans-serif;cursor:pointer}
  .ck button:focus-visible,.emb:focus-visible{outline:3px solid ${d.color || '#f2a93b'};outline-offset:2px}
  [data-cookies]{background:none;border:0;padding:0;font:inherit;color:inherit;text-decoration:underline;cursor:pointer}
  .emb{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;width:100%;min-height:150px;padding:20px;border:0;border-radius:inherit;background:#1b1715;color:#fff;font:700 17px system-ui,sans-serif;text-align:center;cursor:pointer}
  .emb small{font-weight:400;font-size:13px;line-height:1.4;color:#d5cdc6;max-width:34ch}
  .tt:has(.emb){background:#1b1715}.tt blockquote:has(+.emb){display:none!important}`;
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  let eleccionTemporal = null, sinGuardar = false;
  const leer = () => {
    if (sinGuardar) return eleccionTemporal;
    try { const v = JSON.parse(localStorage.getItem(GUARDADO)); return v && Date.now() - v.fecha < DIAS * 864e5 ? v.acepta : null; } catch (e) { return null; }
  };
  const guardar = acepta => {
    eleccionTemporal = acepta;
    try { localStorage.setItem(GUARDADO, JSON.stringify({ acepta, fecha: Date.now() })); sinGuardar = false; } catch (e) { sinGuardar = true; }
  };

  let medido = false, scriptMetricool = null;
  function medir() {
    if (medido || !d.metricool) return; medido = true;
    scriptMetricool = document.createElement('script'); scriptMetricool.src = 'https://tracker.metricool.com/resources/be.js';
    scriptMetricool.onload = () => { if (leer() === true && window.beTracker) window.beTracker.t({ hash: d.metricool }); };
    document.head.appendChild(scriptMetricool);
  }
  // Al retirar el permiso se borran las cookies de esta web y se recarga sin estadísticas.
  function borrar() {
    const dominio = location.hostname.replace(/^www\./, '');
    document.cookie.split(';').forEach(c => {
      const n = c.split('=')[0].trim(); if (!n) return;
      ['', ';domain=' + location.hostname, ';domain=.' + dominio].forEach(x => { document.cookie = n + '=;path=/;max-age=0' + x; });
    });
  }
  function retirar() {
    if (!medido) return;
    if (scriptMetricool) { scriptMetricool.onload = null; scriptMetricool.remove(); }
    borrar(); location.reload();
  }
  window.addEventListener('storage', e => {
    if (e.key !== GUARDADO && e.key !== null) return;
    sinGuardar = false;
    if (leer() !== true) retirar();
  });

  let caja = null;
  const leyendo = () => document.getElementById(location.hash.slice(1))?.classList.contains('legal');
  function preguntar(enfocar) {
    if (caja) { caja.hidden = false; if (enfocar) caja.querySelector('button').focus(); return; }
    caja = document.createElement('section'); caja.className = 'ck'; caja.setAttribute('aria-label', 'Cookies');
    caja.innerHTML = `<p>Si te parece bien, usamos Metricool para saber cuánta gente visita la web. Si no, la web funciona igual. <a href="${d.info || '/#cookies'}">Más información</a></p>
      <div><button type="button" data-no>Rechazar</button><button type="button" data-si>Aceptar</button></div>`;
    const cerrar = () => { caja.remove(); caja = null; };
    caja.querySelector('a').onclick = () => { caja.hidden = true; };
    caja.querySelector('[data-no]').onclick = () => { guardar(false); cerrar(); retirar(); };
    caja.querySelector('[data-si]').onclick = () => { guardar(true); cerrar(); medir(); };
    document.body.appendChild(caja);
    caja.hidden = !enfocar && !!leyendo();
    if (enfocar) caja.querySelector('button').focus();
  }
  window.addEventListener('hashchange', () => {
    if (caja && caja.hidden && !leyendo()) {
      if (leer() === null) caja.hidden = false;
      else { caja.remove(); caja = null; }
    }
  });
  // No se tapa la bienvenida: el aviso sale al entrar en la web. Hasta entonces no se mide nada.
  function esperar() {
    const portada = document.querySelector('#intro,#cd');
    if (!portada) return preguntar();
    const o = new MutationObserver(() => { if (!document.contains(portada)) { o.disconnect(); if (leer() === null) preguntar(); } });
    o.observe(document.body, { childList: true, subtree: true });
  }

  document.addEventListener('click', e => {
    if (e.target.closest('[data-cookies]')) { e.preventDefault(); return preguntar(true); }
    const b = e.target.closest('.emb'); if (!b) return;
    if (b.dataset.tiktok !== undefined) {
      const s = document.createElement('script'); s.async = true; s.src = 'https://www.tiktok.com/embed.js';
      document.body.appendChild(s); b.remove(); return;
    }
    const f = document.createElement('iframe');
    f.src = b.dataset.embed; f.title = b.dataset.titulo || ''; f.allow = b.dataset.allow || ''; f.allowFullscreen = true;
    if (b.dataset.clase) f.className = b.dataset.clase;
    f.style.cssText = b.dataset.alto ? 'width:100%;border:0;height:' + b.dataset.alto + 'px' : 'position:absolute;inset:0;width:100%;height:100%;border:0';
    b.replaceWith(f);
  });

  const empezar = () => { const eleccion = leer(); if (eleccion === true) medir(); else if (eleccion === null) esperar(); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', empezar); else empezar();
})();
