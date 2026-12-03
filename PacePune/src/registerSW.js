export function registerServiceWorker(onStatusChange) {
  if (!('serviceWorker' in navigator)) {
    onStatusChange?.('unsupported');
    return;
  }

  if (!import.meta.env.PROD) {
    navigator.serviceWorker.getRegistrations().then((regs) => {
      regs.forEach((reg) => reg.unregister());
    }).catch(() => {});
    return;
  }

  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register('/sw.js', { scope: '/' })
      .then((registration) => {
        onStatusChange?.(registration.active ? 'active' : 'registered');
        registration.addEventListener('updatefound', () => {
          onStatusChange?.('updating');
        });
      })
      .catch(() => {
        onStatusChange?.('error');
      });
  });
}
