const { app, BrowserWindow, Menu, dialog, ipcMain, safeStorage, session, shell } = require('electron');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { dataFolder } = require('./paths');
const { NexoServices, timestamp } = require('./services');
const { UpdateManager } = require('./updates');

const splash = path.join(__dirname, 'splash.html');
const splashUrl = pathToFileURL(splash).href;
const resources = app.isPackaged ? process.resourcesPath : path.join(__dirname, '..', 'stage');

const store = process.windowsStore === true;

// O banco fica em LocalAppData: não acompanha perfis móveis.
app.setPath('userData', dataFolder({
  store,
  executable: process.execPath,
  local: process.env.LOCALAPPDATA || app.getPath('appData'),
  override: process.env.NEXO_DESKTOP_DATA,
}));
// No pacote da Store, a identidade vem do próprio pacote.
if (!store) app.setAppUserModelId('com.nexoos.desktop');

let window = null;
let services = null;
let updates = null;
let lastStatus = { text: 'Iniciando' };
let starting = null;
let quitting = false;

function status(next) {
  lastStatus = next;
  if (window && !window.isDestroyed()) window.webContents.send('nexo:status', next);
}

function sameOrigin(url) {
  return Boolean(services?.url) && URL.canParse(url) && new URL(url).origin === services.url;
}

function openExternal(url) {
  if (URL.canParse(url) && ['https:', 'http:', 'mailto:'].includes(new URL(url).protocol)) void shell.openExternal(url);
}

function createWindow() {
  window = new BrowserWindow({
    width: 1320,
    height: 860,
    minWidth: 420,
    minHeight: 600,
    show: false,
    title: 'NexoOS',
    backgroundColor: '#000000',
    titleBarStyle: 'hidden',
    titleBarOverlay: { color: '#00000000', symbolColor: '#e6f0f2', height: 36 },
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });
  const contents = window.webContents;
  window.once('ready-to-show', () => window.show());
  window.on('closed', () => { window = null; });
  contents.setWindowOpenHandler(({ url }) => { openExternal(url); return { action: 'deny' }; });
  contents.on('will-navigate', (event, url) => {
    if (sameOrigin(url)) return;
    event.preventDefault();
    openExternal(url);
  });
  contents.on('did-finish-load', () => { if (contents.getURL().startsWith(splashUrl)) status(lastStatus); });
  return window.loadFile(splash);
}

async function showFailure(message) {
  if (!window) return;
  if (!window.webContents.getURL().startsWith(splashUrl)) await window.loadFile(splash);
  status({ error: message });
}

function start() {
  starting ??= services.start()
    .then(url => { if (!quitting) return window?.loadURL(url); })
    .catch(async error => {
      console.error(error);
      await services.stop().catch(() => {});
      await showFailure(error.message);
    })
    .finally(() => { starting = null; });
  return starting;
}

function handle(channel, action) {
  ipcMain.handle(channel, (event, ...args) => {
    const url = event.senderFrame?.url ?? '';
    const trusted = event.senderFrame === window?.webContents.mainFrame && (sameOrigin(url) || url.startsWith(splashUrl));
    if (!trusted) throw new Error('Origem não autorizada.');
    return action(...args);
  });
}

async function exportBackup() {
  const choice = await dialog.showSaveDialog(window, {
    title: 'Exportar backup do NexoOS',
    defaultPath: path.join(app.getPath('documents'), `nexoos_backup_${timestamp()}.sql`),
    filters: [{ name: 'Backup SQL', extensions: ['sql'] }],
  });
  if (choice.canceled || !choice.filePath) return { canceled: true };
  await services.exportBackup(choice.filePath);
  return { file: choice.filePath };
}

async function restoreBackup() {
  const choice = await dialog.showOpenDialog(window, {
    title: 'Escolher backup do NexoOS',
    properties: ['openFile'],
    filters: [{ name: 'Backup SQL', extensions: ['sql'] }],
  });
  const file = choice.filePaths[0];
  if (choice.canceled || !file) return { canceled: true };
  const answer = await dialog.showMessageBox(window, {
    type: 'warning',
    buttons: ['Cancelar', 'Restaurar'],
    defaultId: 0,
    cancelId: 0,
    noLink: true,
    title: 'Restaurar backup',
    message: `Usar os dados de ${path.basename(file)}?`,
    detail: 'O NexoOS passará a mostrar somente os dados do backup. Os dados atuais continuam guardados no disco.\n\n'
      + 'Restaure apenas arquivos gerados por você: um arquivo SQL pode executar comandos neste computador.',
  });
  if (answer.response !== 1) return { canceled: true };
  const url = await services.restoreBackup(file);
  // A resposta chega à página antes da troca; o recarregamento abre a nova sessão.
  setImmediate(() => window?.loadURL(url));
  return { file };
}

function createUpdates() {
  // Fora do instalador não há o que atualizar. Na Store, quem atualiza é ela: o instalador do GitHub criaria um segundo NexoOS.
  const { autoUpdater } = app.isPackaged && !store ? require('electron-updater') : { autoUpdater: null };
  let closed = null;
  return new UpdateManager({
    updater: autoUpdater,
    store,
    version: app.getVersion(),
    data: app.getPath('userData'),
    stamp: timestamp,
    backup: file => services.exportBackup(file),
    close: async () => {
      quitting = true;
      closed = services;
      await window?.loadFile(splash).catch(() => {}); // A janela pode ter sido fechada.
      await services.stop();
      services = null; // Com os processos encerrados, a saída não precisa esperar por eles.
    },
    resume: async () => {
      services = closed;
      quitting = false;
      await start();
    },
    quit: () => app.quit(),
    onChange: state => { if (window && !window.isDestroyed()) window.webContents.send('nexo:updates', state); },
  });
}

async function launch() {
  Menu.setApplicationMenu(Menu.buildFromTemplate([
    { role: 'editMenu' },
    {
      label: 'Exibir',
      submenu: [{ role: 'reload' }, { role: 'resetZoom' }, { role: 'zoomIn' }, { role: 'zoomOut' }, { role: 'togglefullscreen' },
        ...(app.isPackaged ? [] : [{ role: 'toggleDevTools' }])],
    },
  ]));
  // A interface só precisa copiar texto. As demais permissões do navegador ficam negadas.
  session.defaultSession.setPermissionRequestHandler((_contents, permission, done) => done(permission === 'clipboard-sanitized-write'));
  services = new NexoServices({
    resources,
    data: app.getPath('userData'),
    databaseCopy: store ? app.getVersion() : null,
    secrets: {
      encrypt: text => {
        if (!safeStorage.isEncryptionAvailable()) throw new Error('A proteção de dados do Windows não está disponível.');
        return safeStorage.encryptString(text);
      },
      decrypt: data => safeStorage.decryptString(data),
    },
    onStatus: text => status({ text }),
    onServerExit: () => {
      if (!quitting) void showFailure('O servidor local foi encerrado inesperadamente. Os dados já salvos continuam no disco.');
    },
  });
  handle('nexo:retry', async () => {
    status({ text: 'Iniciando' });
    await services.stop().catch(() => {});
    await start();
  });
  handle('nexo:open-data', () => shell.openPath(app.getPath('userData')));
  handle('nexo:export-backup', exportBackup);
  handle('nexo:restore-backup', restoreBackup);
  updates = createUpdates();
  handle('nexo:updates', () => updates.state);
  handle('nexo:updates-check', () => updates.check());
  handle('nexo:updates-automatic', on => updates.setAutomatic(on));
  handle('nexo:updates-install', () => updates.install());
  await createWindow();
  await start();
  void updates.checkOnOpen();
}

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (!window) return;
    if (window.isMinimized()) window.restore();
    window.show();
    window.focus();
  });
  app.on('window-all-closed', () => app.quit());
  app.on('before-quit', event => {
    if (!services) return;
    event.preventDefault();
    if (quitting) return;
    quitting = true;
    Promise.resolve(starting)
      .then(() => services.stop())
      .catch(error => console.error(error))
      .finally(() => { services = null; app.quit(); });
  });
  void app.whenReady().then(launch);
}
