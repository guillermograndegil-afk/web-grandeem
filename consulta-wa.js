/* Antes de abrir WhatsApp, pide nombre y teléfono y guarda la consulta (21/12/2026).
   Así cada contacto que entra por cualquier botón de WhatsApp de la web queda registrado
   en la base de datos «contactos-web» y llega solo a la app CB + GEM como ficha «Por revisar».
   Desde el 22/12/2026 espera a que la consulta quede guardada: si falla, lo dice, no borra
   lo escrito y deja reintentar o seguir por WhatsApp. Los formularios de contacto de las dos
   webs usan lo mismo a través de window.consultaWeb.tramitar.
   Uso: <script src="consulta-wa.js" data-api="/api/consulta" data-marca="Calle Botica" data-color="#1b34ff"></script>
   Vale para todos los enlaces a wa.me de la página, también los que se crean después (packs, chat). */
(function () {
  const me = document.currentScript, d = (me && me.dataset) || {};
  const API = d.api || '/api/consulta', MARCA = d.marca || 'Calle Botica', COLOR = d.color || '#1b34ff';
  const GUARDADO = 'consulta-wa', ESPERA = 8000;
  let borrador = {}; // lo escrito en la ventana, solo en memoria, por si se cierra sin querer
  const css = `
  .cw-fondo{position:fixed;inset:0;background:rgba(0,0,0,.55);z-index:10000;display:flex;align-items:center;justify-content:center;padding:16px}
  .cw-caja{position:relative;box-sizing:border-box;background:#fff;color:#0b1557;border-radius:16px;max-width:380px;width:100%;max-height:calc(100vh - 32px);overflow:auto;padding:20px;text-align:left;font:15px/1.4 system-ui,sans-serif;box-shadow:0 12px 40px rgba(0,0,0,.4)}
  .cw-caja h3{margin:0 28px 6px 0;font-size:19px;color:#0b1557}.cw-caja p{margin:0 0 12px;color:#555;font-size:14px}
  .cw-caja label{display:block;font-size:13px;font-weight:600;margin:10px 0 4px}
  .cw-caja input[type=text],.cw-caja input[type=tel],.cw-caja input[type=date]{width:100%;box-sizing:border-box;padding:11px;border:1px solid #bbb;border-radius:10px;font:15px system-ui,sans-serif;background:#fff;color:#0b1557;margin:0;color-scheme:light}
  .cw-caja input[type=checkbox]{appearance:auto;-webkit-appearance:checkbox;width:18px;height:18px;min-width:0;flex:none;margin:1px 0 0;padding:0;background:none;border:0}
  .cw-caja .cw-ok{display:flex;gap:8px;align-items:flex-start;font-weight:400;font-size:12px;color:#555;margin-top:12px}
  .cw-caja .cw-ok a{color:#0b1557;text-decoration:underline}
  .cw-caja .cw-err{color:#b00020;font-size:13px;min-height:18px;margin-top:8px}
  .cw-caja button[type=submit]{width:100%;margin-top:6px;padding:13px;border:0;border-radius:10px;background:#25d366;color:#06240f;font:700 16px system-ui,sans-serif;cursor:pointer}
  .cw-caja .cw-sin,.cw-caja .cw-x{background:none;border:0;color:#555;font-size:13px;text-decoration:underline;cursor:pointer;padding:8px 0 0;display:block;margin:0 auto}
  .cw-caja .cw-x{position:absolute;top:10px;right:12px;text-decoration:none;font-size:20px;padding:4px;margin:0;width:auto}`;

  const leer = () => { try { return JSON.parse(sessionStorage.getItem(GUARDADO) || 'null'); } catch (e) { return null; } };
  const recordar = v => { try { sessionStorage.setItem(GUARDADO, JSON.stringify(v)); } catch (e) {} };

  // Qué pedía la persona: el texto del enlace de WhatsApp y el botón que ha pulsado.
  function contexto(a) {
    let texto = '';
    try { texto = new URL(a.href).searchParams.get('text') || ''; } catch (e) {}
    const boton = (a.textContent || a.getAttribute('aria-label') || '').replace(/\s+/g, ' ').trim().slice(0, 80);
    const t = texto.toLowerCase();
    const evento = /casamos|boda/.test(t) ? 'Boda'
      : /caseta|fiestas|feria/.test(t) ? 'Fiestas / feria'
      : /presupuesto/.test(t) ? 'Comparar presupuesto'
      : /profesional|colaborar/.test(t) ? 'Colaboración'
      : (t.match(/pack ([^.]+)/) || [])[1] ? 'Pack ' + t.match(/pack ([^.]+)/)[1] : '';
    return { texto, boton, evento };
  }

  // Abre WhatsApp en otra pestaña; si el navegador lo bloquea, en la misma.
  function abrir(url) {
    const w = window.open(url, '_blank');
    if (w) { try { w.opener = null; } catch (e) {} } else location.href = url;
  }

  // Envía y espera la respuesta como mucho 8 segundos. null = sin respuesta válida.
  async function mandar(url, datos) {
    const corte = new AbortController(), reloj = setTimeout(() => corte.abort(), ESPERA);
    try {
      const r = await fetch(url, { method: 'POST', keepalive: true, signal: corte.signal,
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(datos) });
      return r.ok ? await r.json() : null;
    } catch (e) { return null; } finally { clearTimeout(reloj); }
  }
  // Solo vale como guardada si la base de datos lo confirma.
  const guardar = async datos => { const r = await mandar(API, datos); return !!r && r.ok === true; };

  // Formularios de contacto. Guarda la consulta, manda la copia por correo y, solo cuando
  // está guardada, sigue hacia WhatsApp o el correo. Si falla, avisa y no toca los campos.
  let enCurso = false, guardada = '', copiada = '';
  async function tramitar({ botones, aviso, datos, correo, salidas, seguir }) {
    if (enCurso) return false;
    const clave = JSON.stringify(Object.assign({}, datos, { via: '' }));
    if (aviso.dataset.color === undefined) aviso.dataset.color = aviso.style.color;
    const decir = (texto, error) => { aviso.style.color = error ? aviso.dataset.color : 'inherit'; aviso.textContent = texto; aviso.hidden = false; };
    if (guardada !== clave) {
      enCurso = true;
      botones.forEach(b => { b.disabled = true; b.setAttribute('aria-disabled', 'true'); });
      decir('Guardando tu consulta…');
      // La copia por correo es un aviso extra: no se repite al reintentar si ya salió.
      if (correo && copiada !== clave) {
        copiada = clave;
        mandar(correo.url, correo.datos).then(r => { if (!(r && String(r.success) === 'true') && copiada === clave) copiada = ''; });
      }
      const bien = await guardar(datos);
      enCurso = false;
      botones.forEach(b => { b.disabled = false; b.removeAttribute('aria-disabled'); });
      if (!bien) {
        decir('No hemos podido guardar tu consulta. Vuelve a intentarlo o contáctanos directamente: ', true);
        salidas.concat([['llamar al 657 096 764', 'tel:+34657096764']]).forEach(([texto, href], i) => {
          if (i) aviso.append(' · ');
          const a = document.createElement('a');
          a.href = href; a.textContent = texto; a.dataset.directo = '1'; a.style.textDecoration = 'underline';
          aviso.append(a);
        });
        return false;
      }
      guardada = clave;
      recordar({ nombre: datos.nombre });
    }
    decir('Hemos recibido tu consulta. Te responderemos al teléfono que nos has dejado.');
    seguir();
    return true;
  }

  function conNombre(href, nombre) {
    try {
      const u = new URL(href), t = u.searchParams.get('text') || '';
      u.searchParams.set('text', (t ? t.replace(/\s+$/, '') + ' ' : '') + '(Soy ' + nombre + ')');
      return u.toString();
    } catch (e) { return href; }
  }

  function pedir(a) {
    const c = contexto(a);
    if (!document.getElementById('cw-estilo')) { const s = document.createElement('style'); s.id = 'cw-estilo'; s.textContent = css; document.head.appendChild(s); }
    const fondo = document.createElement('div'); fondo.className = 'cw-fondo';
    fondo.innerHTML = `<form class="cw-caja" role="dialog" aria-modal="true" aria-labelledby="cw-t" novalidate>
      <button type="button" class="cw-x" aria-label="Cerrar">✕</button>
      <h3 id="cw-t">Antes de abrir WhatsApp</h3>
      <p>Déjanos tu nombre y tu teléfono. Si el mensaje no llega, te llamamos nosotros.</p>
      <label for="cw-nom">Nombre</label><input type="text" id="cw-nom" autocomplete="name" required>
      <label for="cw-tel">Teléfono</label><input type="tel" id="cw-tel" autocomplete="tel" inputmode="tel" required>
      <label for="cw-fecha">Fecha del evento (si la sabes)</label><input type="date" id="cw-fecha">
      <input type="text" id="cw-hp" tabindex="-1" autocomplete="off" style="position:absolute;left:-9999px" aria-hidden="true">
      <label class="cw-ok"><input type="checkbox" id="cw-acepto"> <span>Acepto que ${MARCA} guarde mi nombre y teléfono (en Cloudflare) solo para responder a mi consulta. <a href="#privacidad" target="_self">Privacidad</a></span></label>
      <div class="cw-err" aria-live="polite"></div>
      <button type="submit">Abrir WhatsApp</button>
      <button type="button" class="cw-sin">Prefiero escribir sin dejar mis datos</button>
    </form>`;
    document.body.appendChild(fondo);
    const f = fondo.querySelector('form'), $ = id => f.querySelector('#' + id), err = f.querySelector('.cw-err');
    let cerrado = false;
    const apuntar = () => { borrador = { nombre: $('cw-nom').value, telefono: $('cw-tel').value, fecha: $('cw-fecha').value }; };
    const cerrar = () => { apuntar(); cerrado = true; fondo.remove(); a.focus({ preventScroll: true }); };
    $('cw-nom').value = borrador.nombre || ''; $('cw-tel').value = borrador.telefono || ''; $('cw-fecha').value = borrador.fecha || '';
    $('cw-nom').focus();
    fondo.addEventListener('click', e => { if (e.target === fondo) cerrar(); });
    // Con el teclado: Escape cierra y el tabulador no se sale de la ventana.
    fondo.addEventListener('keydown', e => {
      if (e.key === 'Escape') return cerrar();
      if (e.key !== 'Tab') return;
      const t = [...f.querySelectorAll('button,input,a')].filter(x => !x.disabled && x.tabIndex >= 0);
      const fin = e.shiftKey ? t[0] : t[t.length - 1];
      if (document.activeElement === fin) { e.preventDefault(); (e.shiftKey ? t[t.length - 1] : t[0]).focus(); }
    });
    f.querySelector('.cw-x').onclick = cerrar;
    f.querySelector('.cw-sin').onclick = () => { cerrar(); abrir(a.href); };
    // Al leer la privacidad se aparta la ventana y, al salir de ella, vuelve con lo escrito.
    // En las páginas que no llevan el texto de privacidad, se abre el de la portada en otra pestaña.
    const priv = f.querySelector('a[href="#privacidad"]');
    if (location.pathname !== '/' && !document.getElementById('privacidad') && !document.querySelector('[data-page="privacidad"]')) { priv.href = '/#privacidad'; priv.target = '_blank'; }
    else priv.onclick = () => {
      if (enviar.disabled) return false;
      cerrar();
      const volver = () => {
        if (location.hash === '#privacidad') return;
        removeEventListener('hashchange', volver);
        if (!document.querySelector('.cw-fondo')) pedir(a);
      };
      addEventListener('hashchange', volver);
    };
    const enviar = f.querySelector('button[type=submit]'), sin = f.querySelector('.cw-sin');
    f.onsubmit = async e => {
      e.preventDefault();
      if (cerrado || enviar.disabled) return;
      const nombre = $('cw-nom').value.trim(), telefono = $('cw-tel').value.trim();
      if (!nombre || telefono.replace(/\D/g, '').length < 9) { err.textContent = 'Pon tu nombre y un teléfono (al menos 9 cifras).'; return; }
      if (!$('cw-acepto').checked) { err.textContent = 'Marca la casilla para poder guardar tu consulta.'; return; }
      if (!$('cw-hp').value) {
        err.textContent = '';
        enviar.disabled = true; enviar.textContent = 'Guardando…'; sin.textContent = 'Ir a WhatsApp sin esperar';
        const bien = await guardar({ via: 'Botón WhatsApp' + (c.boton ? ' · ' + c.boton : ''), nombre, telefono, evento: c.evento, fecha: $('cw-fecha').value, idea: c.texto });
        if (cerrado) return;
        if (!bien) {
          err.textContent = 'No hemos podido guardar tus datos. Vuelve a intentarlo o escríbenos directamente por WhatsApp.';
          enviar.disabled = false; enviar.textContent = 'Reintentar'; sin.textContent = 'Abrir WhatsApp sin guardar mis datos';
          return;
        }
      }
      recordar({ nombre });
      cerrar();
      abrir(conNombre(a.href, nombre));
    };
  }

  window.consultaWeb = { tramitar, abrir };

  document.addEventListener('click', e => {
    const a = e.target.closest && e.target.closest('a[href*="wa.me/"]');
    if (!a || a.dataset.directo || e.defaultPrevented || e.button > 0 || e.metaKey || e.ctrlKey) return;
    e.preventDefault();
    const ya = leer();
    if (ya && ya.nombre) abrir(conNombre(a.href, ya.nombre));
    else pedir(a);
  }, true);
})();
