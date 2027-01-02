/* Chat con nota de voz antes de WhatsApp — Calle Botica / GEM.
   Uso: <script src="chat-audio.js" data-wa="34699652218" data-nombre="Calle Botica" data-foto="img/chat.jpg"
        data-color="#1b34ff" data-saludo="¡Hola! Te escribo desde la web 👋" data-audios="audio/cb-1.m4a|audio/cb-2.m4a"
        data-textos="Texto del audio 1|Texto del audio 2">  (cerrar la etiqueta script) */
(function () {
  const me = document.currentScript || document.getElementById('chat-audio'), d = (me && me.dataset) || {};
  const WA = d.wa, NOMBRE = d.nombre || 'Calle Botica', FOTO = d.foto || '', COLOR = d.color || '#1b34ff';
  const SALUDO = d.saludo || '¡Hola! Te escribo desde la web 👋';
  const HOLA = d.hola || '¡Hola! Gracias por escribirnos 🙌 Seguimos por WhatsApp y nos cuentas tu fecha.';
  const AUD = (d.audios || '').split('|').filter(Boolean), TXT = (d.textos || '').split('|');
  const css = `
  .ca-fab{position:fixed;right:18px;bottom:18px;width:64px;height:64px;border-radius:50%;border:3px solid #fff;box-shadow:0 6px 22px rgba(0,0,0,.35);background:${COLOR} center/cover;cursor:pointer;z-index:9998;padding:0}
  .ca-fab::after{content:"";position:absolute;right:2px;top:2px;width:14px;height:14px;border-radius:50%;background:#25d366;border:2px solid #fff}
  .ca-w{position:fixed;right:18px;bottom:96px;width:min(340px,calc(100vw - 32px));background:#efeae2;border-radius:16px;overflow:hidden;box-shadow:0 12px 40px rgba(0,0,0,.35);z-index:9999;font:15px/1.35 system-ui,sans-serif;transform:translateY(20px);opacity:0;visibility:hidden;pointer-events:none;transition:all .25s,visibility 0s}
  .ca-w.on{transform:none;opacity:1;visibility:visible;pointer-events:auto}
  .ca-h{display:flex;gap:10px;align-items:center;background:#075e54;color:#fff;padding:10px 12px}
  .ca-h img{width:38px;height:38px;border-radius:50%;object-fit:cover;background:${COLOR}}
  .ca-h small{display:block;opacity:.85;font-size:12px}.ca-h button{margin-left:auto;background:none;border:0;color:#fff;font-size:20px;cursor:pointer}
  .ca-b{padding:14px 12px;min-height:110px}
  .ca-m{background:#fff;border-radius:0 10px 10px 10px;padding:8px 10px;max-width:92%;box-shadow:0 1px 1px rgba(0,0,0,.12)}
  .ca-p{display:flex;align-items:center;gap:8px}.ca-p button{width:34px;height:34px;border-radius:50%;border:0;background:${COLOR};color:${COLOR === "#f7ee2b" ? "#0b1557" : "#fff"};cursor:pointer;flex:none}
  .ca-bars{display:flex;align-items:center;gap:2px;height:28px;flex:1}.ca-bars i{flex:1;background:#b8c2c8;border-radius:2px;min-height:3px}.ca-bars i.v{background:${COLOR}}
  .ca-t{font-size:12px;color:#667;margin-left:4px}.ca-txt{font-size:13px;color:#333;margin-top:6px}
  .ca-go{display:block;text-align:center;background:#25d366;color:#06240f;text-decoration:none;font-weight:700;padding:13px;margin:0 12px 12px;border-radius:10px}`;
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
  const fab = document.createElement('button'); fab.className = 'ca-fab'; fab.setAttribute('aria-label', 'Hablar con ' + NOMBRE);
  if (FOTO) fab.style.backgroundImage = `url(${FOTO})`;
  const w = document.createElement('div'); w.className = 'ca-w'; w.setAttribute('role', 'dialog'); w.setAttribute('aria-label', 'Chat con ' + NOMBRE);
  const waUrl = `https://wa.me/${WA}?text=${encodeURIComponent(SALUDO)}`;
  w.innerHTML = `<div class="ca-h">${FOTO ? `<img src="${FOTO}" alt="">` : '<img alt="">'}<div><b>${NOMBRE}</b><small>Te contesta él</small></div><button aria-label="Cerrar">✕</button></div>
    <div class="ca-b"></div><a class="ca-go" href="${waUrl}" target="_blank" rel="noopener">Seguimos por WhatsApp →</a>`;
  document.body.append(fab, w);
  const body = w.querySelector('.ca-b'); let audio = null, pintado = false;
  const mmss = t => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
  function pintar() {
    if (pintado) return; pintado = true;
    if (!AUD.length) { body.innerHTML = `<div class="ca-m">${HOLA}</div>`; return; }
    const i = Math.floor(Math.random() * AUD.length);
    const bars = Array.from({ length: 34 }, () => `<i style="height:${20 + Math.random() * 80}%"></i>`).join('');
    body.innerHTML = `<div class="ca-m"><div class="ca-p"><button type="button" aria-label="Escuchar">▶</button><div class="ca-bars" aria-hidden="true">${bars}</div><span class="ca-t">0:00</span></div>${TXT[i] ? `<div class="ca-txt">${TXT[i]}</div>` : ''}</div>`;
    const b = body.querySelector('button'), t = body.querySelector('.ca-t'), is = [...body.querySelectorAll('.ca-bars i')];
    audio = new Audio(AUD[i]); audio.preload = 'auto';
    const boton = suena => { b.textContent = suena ? '❚❚' : '▶'; b.setAttribute('aria-label', suena ? 'Pausar' : 'Escuchar'); };
    audio.addEventListener('loadedmetadata', () => { if (audio.paused) t.textContent = mmss(audio.duration); });
    audio.addEventListener('timeupdate', () => { const p = audio.currentTime / (audio.duration || 1); is.forEach((x, k) => x.classList.toggle('v', k / is.length < p)); t.textContent = mmss(audio.currentTime); });
    audio.addEventListener('play', () => { boton(true); callarWeb(); });
    audio.addEventListener('pause', () => boton(false));
    audio.addEventListener('ended', () => boton(false));
    // Si el audio no está o no se puede abrir, se quita el reproductor y queda el texto.
    audio.addEventListener('error', () => { const p = body.querySelector('.ca-p'); if (p) p.remove(); if (!TXT[i]) body.querySelector('.ca-m').textContent = HOLA; });
    b.onclick = () => { if (audio.paused) audio.play().catch(() => {}); else audio.pause(); };
    // Se pide en el mismo toque que abre el chat: el iPhone no deja que suene si se espera.
    audio.play().catch(() => {});
  }
  // La música de la portada se para para que se oiga la voz.
  function callarWeb() {
    const m = document.getElementById('spb'), r = document.getElementById('sp');
    if (m && r && !r.hidden && m.textContent.trim() === '❚❚') m.click();
    document.querySelectorAll('video').forEach(v => { v.muted = true; });
  }
  fab.onclick = () => { const on = w.classList.toggle('on'); if (on) { pintar(); w.querySelector('.ca-h button').focus(); } else if (audio) audio.pause(); };
  w.querySelector('.ca-go').addEventListener('click', () => { if (audio) audio.pause(); });
  const cerrar = () => { w.classList.remove('on'); if (audio) audio.pause(); fab.focus(); };
  w.querySelector('.ca-h button').onclick = cerrar;
  w.addEventListener('keydown', e => { if (e.key === 'Escape') cerrar(); });
})();
