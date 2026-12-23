const status = document.getElementById('status');

window.nexoDesktop.onStatus(({ text, error }) => {
  document.body.toggleAttribute('data-error', Boolean(error));
  status.textContent = error || text;
});
document.getElementById('retry').addEventListener('click', () => window.nexoDesktop.retry());
document.getElementById('folder').addEventListener('click', () => window.nexoDesktop.openDataFolder());
