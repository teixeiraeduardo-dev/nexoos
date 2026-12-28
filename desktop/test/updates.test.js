const assert = require('node:assert/strict');
const { EventEmitter } = require('node:events');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { afterEach, beforeEach, test } = require('node:test');
const { UpdateManager } = require('../src/updates');

let data, updater, steps, manager, overrides;
const create = () => new UpdateManager({
  updater, store: overrides.store, version: '1.1.0', data, stamp: () => '20261223_120000',
  backup: async file => { steps.push('backup'); if (overrides.backup) throw overrides.backup; fs.writeFileSync(file, 'dados'); },
  close: async () => { steps.push('close'); },
  resume: async () => { steps.push('resume'); },
  quit: () => { steps.push('quit'); },
  ...overrides.open !== null && { open: async file => { steps.push(`open ${file}`); if (overrides.open) throw overrides.open; } },
});
beforeEach(() => {
  data = fs.mkdtempSync(path.join(os.tmpdir(), 'nexoos atualização-'));
  steps = []; overrides = {};
  updater = new EventEmitter();
  updater.checkForUpdates = async () => { steps.push('check'); };
  manager = create();
});
afterEach(() => fs.rmSync(data, { recursive: true, force: true }));
const ready = () => updater.emit('update-downloaded', { version: '1.2.0', downloadedFile: 'novo.exe' });

test('na versão da Store, não procura nem baixa nada', async () => {
  updater = null; overrides.store = true;
  manager = create();
  assert.deepEqual([manager.state.supported, manager.state.store], [false, true]);
  await manager.checkOnOpen();
  await manager.check();
  assert.equal(manager.state.phase, 'idle');
  await assert.rejects(manager.install());
  assert.deepEqual(steps, []);
});

test('nunca instala sozinho nem volta para uma versão antiga', () => {
  assert.equal(updater.autoInstallOnAppQuit, false);
  assert.equal(updater.allowDowngrade, false);
  assert.equal(updater.allowPrerelease, false);
  assert.match(updater.requestHeaders['x-user-staging-id'], /^[0-]+$/);
});

test('com a verificação desligada, abrir não consulta o GitHub, mas o botão consulta', async () => {
  manager.setAutomatic(false);
  manager = create();
  assert.equal(manager.state.automatic, false);
  await manager.checkOnOpen();
  assert.deepEqual(steps, []);
  await manager.check();
  assert.deepEqual(steps, ['check']);
});

test('acompanha o download até ficar pronto', () => {
  updater.emit('update-available', { version: '1.2.0' });
  updater.emit('download-progress', { percent: 41.7 });
  assert.deepEqual([manager.state.phase, manager.state.next, manager.state.percent], ['downloading', '1.2.0', 41]);
  ready();
  assert.equal(manager.state.phase, 'ready');
  updater.emit('error', new Error('net::ERR_INTERNET_DISCONNECTED'));
  assert.equal(manager.state.phase, 'ready');
});

test('sem internet explica o motivo, e sem versão publicada informa que está atual', async () => {
  updater.checkForUpdates = async () => { throw new Error('net::ERR_INTERNET_DISCONNECTED'); };
  assert.match((await manager.check()).message, /Sem conexão/);
  updater.checkForUpdates = async () => { throw Object.assign(new Error('x'), { code: 'ERR_UPDATER_NO_PUBLISHED_VERSIONS' }); };
  assert.equal((await manager.check()).phase, 'current');
  updater.checkForUpdates = async () => { throw Object.assign(new Error('No published versions on GitHub'), { code: 'ERR_XML_MISSED_ELEMENT' }); };
  assert.equal((await manager.check()).phase, 'current');
  updater.checkForUpdates = async () => { throw Object.assign(new Error('x net::ERR_INTERNET_DISCONNECTED'), { code: 'ERR_UPDATER_LATEST_VERSION_NOT_FOUND' }); };
  assert.equal((await manager.check()).phase, 'error');
});

test('salva o backup e fecha o banco antes de instalar', async () => {
  await assert.rejects(manager.install(), /Nenhuma atualização/);
  ready();
  await manager.install();
  assert.deepEqual(steps, ['backup', 'close', 'open novo.exe', 'quit']);
  assert.deepEqual(fs.readdirSync(manager.backups), ['antes-da-1.2.0_20261223_120000.sql']);
});

test('sem backup não atualiza nem fecha o app', async () => {
  ready();
  overrides.backup = new Error('disco cheio');
  await assert.rejects(manager.install(), /nada foi atualizado.*disco cheio/);
  assert.deepEqual(steps, ['backup']);
  assert.equal(manager.state.phase, 'ready');
});

test('se o instalador não abre, o app não fecha e volta a funcionar', async () => {
  ready();
  overrides.open = new Error('sem arquivo');
  await assert.rejects(manager.install(), /continua na versão atual/);
  assert.deepEqual(steps, ['backup', 'close', 'open novo.exe', 'resume']);
  assert.match(manager.state.message, /continua na versão atual/);
});

test('informa quando o Windows bloqueia o instalador', async () => {
  ready();
  overrides.open = Object.assign(new Error('spawn UNKNOWN'), { code: 'UNKNOWN' });
  await assert.rejects(manager.install(), /não deixou o instalador/);
  assert.equal(steps.includes('quit'), false);
});

test('a abertura real percebe um instalador que não começa', async () => {
  overrides.open = null;
  manager = create();
  updater.emit('update-downloaded', { version: '1.2.0', downloadedFile: path.join(data, 'ausente.exe') });
  await assert.rejects(manager.install(), /não pôde ser instalada/);
  assert.deepEqual(steps, ['backup', 'close', 'resume']);
});

test('guarda os três últimos backups de atualização e não toca em outros arquivos', async () => {
  fs.mkdirSync(manager.backups);
  for (const name of ['antes-da-1.9.0_20260101_000000.sql', 'antes-da-1.10.0_20260201_000000.sql', 'antes-da-1.0.1_20260301_000000.sql', 'meu.sql']) fs.writeFileSync(path.join(manager.backups, name), '');
  ready();
  await manager.install();
  assert.deepEqual(fs.readdirSync(manager.backups).sort(), ['antes-da-1.0.1_20260301_000000.sql', 'antes-da-1.10.0_20260201_000000.sql', 'antes-da-1.2.0_20261223_120000.sql', 'meu.sql']);
});
