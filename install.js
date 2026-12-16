/* Botón "Instalar app": instala la web en la pantalla de inicio del móvil. */
{
const box = document.getElementById('installBox');
const btn = document.getElementById('installBtn');
const help = document.getElementById('installHelp');
const close = document.getElementById('installClose');
const KEY = 'gasolina-medias-instalar-oculto';
const ua = navigator.userAgent;
const isIOS = /iphone|ipad|ipod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const isMobile = isIOS || /android/i.test(ua);
const installed = window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const inApp = !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform());
let hidden = false;
try { hidden = localStorage.getItem(KEY) === '1'; } catch (e) {}
let deferred = null;

function show(text, withButton) {
  help.textContent = text;
  btn.hidden = !withButton;
  box.hidden = false;
}

if (!installed && !inApp && !hidden && box) {
  // Chrome, Edge y Samsung Internet en Android: instalación con un toque
  window.addEventListener('beforeinstallprompt', e => {
    e.preventDefault();
    deferred = e;
    show('Tenla en tu pantalla de inicio y ábrela como una app, también sin conexión.', true);
  });

  if (isIOS) {
    show('En iPhone: toca el botón Compartir (el cuadrado con la flecha hacia arriba) y elige "Añadir a pantalla de inicio".', false);
  } else if (isMobile) {
    // Si el navegador no ofrece la instalación automática, explicamos cómo hacerlo
    setTimeout(() => {
      if (!deferred) show('Abre el menú del navegador (⋮) y elige "Añadir a pantalla de inicio" o "Instalar aplicación".', false);
    }, 2500);
  }

  btn.addEventListener('click', async () => {
    if (!deferred) return;
    deferred.prompt();
    const choice = await deferred.userChoice;
    deferred = null;
    if (choice && choice.outcome === 'accepted') box.hidden = true;
  });

  close.addEventListener('click', () => {
    box.hidden = true;
    try { localStorage.setItem(KEY, '1'); } catch (e) {}
  });

  window.addEventListener('appinstalled', () => { box.hidden = true; });
}
}
