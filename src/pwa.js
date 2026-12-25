// Registers the offline worker and offers new versions. Only used in the installable build.
if ('serviceWorker' in navigator) {
  const offer = w => {
    if (document.getElementById('upd')) return;
    const d = document.createElement('div'); d.id = 'upd'; d.setAttribute('role', 'status');
    d.innerHTML = '<span>A new version of Kscroll is ready.</span><button>Update now</button>';
    d.querySelector('button').onclick = () => { navigator.serviceWorker.addEventListener('controllerchange', () => location.reload(), { once: true }); w.postMessage('SKIP_WAITING'); };
    document.body.append(d);
  };
  navigator.serviceWorker.register('./sw.js').then(r => {
    const had = !!navigator.serviceWorker.controller;
    if (r.waiting && had) offer(r.waiting);
    r.addEventListener('updatefound', () => { const w = r.installing; w && w.addEventListener('statechange', () => { if (w.state === 'installed' && navigator.serviceWorker.controller) offer(w); }); });
    document.addEventListener('visibilitychange', () => { if (!document.hidden) r.update().catch(() => {}); });
  }).catch(() => {});
}
if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
