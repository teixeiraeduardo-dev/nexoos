// Procura, baixa e instala versões novas publicadas no GitHub. Só instala quando a pessoa pede.
const fs = require('node:fs');
const path = require('node:path');
const { spawn } = require('node:child_process');

const NOT_PUBLISHED = new Set(['ERR_UPDATER_NO_PUBLISHED_VERSIONS', 'ERR_UPDATER_LATEST_VERSION_NOT_FOUND']);
const OFFLINE = /ENOTFOUND|ECONNREFUSED|ECONNRESET|ETIMEDOUT|EAI_AGAIN|ERR_INTERNET_DISCONNECTED|ERR_NAME_NOT_RESOLVED|ERR_CONNECTION|ERR_NETWORK|ERR_ADDRESS_UNREACHABLE|ERR_PROXY/;
const KEPT_BACKUPS = 3;

/** Abre o instalador em modo silencioso, reabrindo o app no fim. Só termina bem depois que o Windows deixou o programa começar. */
function openInstaller(file) {
  return new Promise((resolve, reject) => {
    const child = spawn(file, ['--updated', '/S', '--force-run'], { detached: true, stdio: 'ignore' });
    child.once('error', reject);
    child.once('spawn', () => { child.unref(); resolve(); });
  });
}

class UpdateManager {
  /**
   * @param {{updater: import('electron-updater').AppUpdater | null, store?: boolean, version: string, data: string, stamp: () => string,
   *   backup: (file: string) => Promise<void>, close: () => Promise<void>, resume: () => Promise<void>,
   *   quit: () => void, open?: (installer: string) => Promise<void>, onChange?: (state: object) => void}} options
   *   `updater: null` indica um ambiente sem atualização, como a execução a partir do código. `store: true` indica que a Microsoft Store cuida das versões.
   */
  constructor({ updater, store = false, version, data, stamp, backup, close, resume, quit, open = openInstaller, onChange = () => {} }) {
    Object.assign(this, { updater, stamp, backup, close, resume, quit, open, onChange });
    this.settingsFile = path.join(data, 'updates.json');
    this.backups = path.join(data, 'backups');
    this.log = path.join(data, 'logs', 'updates.log');
    this.checking = null;
    this.installer = null;
    this.state = { supported: Boolean(updater), store, version, automatic: this.readAutomatic(), phase: 'idle' };
    if (!updater) return;
    updater.autoDownload = true;
    updater.autoInstallOnAppQuit = false;
    updater.allowPrerelease = false;
    updater.allowDowngrade = false;
    updater.logger = null;
    // A biblioteca enviaria um código único desta instalação; um valor fixo impede reconhecer o computador.
    updater.requestHeaders = { 'x-user-staging-id': '00000000-0000-0000-0000-000000000000' };
    updater.on('update-available', ({ version: next }) => this.set({ phase: 'downloading', next, percent: 0 }));
    updater.on('download-progress', ({ percent }) => {
      const rounded = Math.floor(percent);
      if (this.state.phase === 'downloading' && rounded !== this.state.percent) this.set({ percent: rounded });
    });
    updater.on('update-not-available', () => this.set({ phase: 'current', next: undefined, percent: undefined }));
    updater.on('update-downloaded', ({ version: next, downloadedFile }) => {
      this.installer = downloadedFile;
      this.set({ phase: 'ready', next, percent: undefined });
    });
    updater.on('error', error => this.fail(error));
  }

  set(change) {
    this.state = { ...this.state, message: undefined, ...change };
    this.onChange(this.state);
  }

  readAutomatic() {
    try { return JSON.parse(fs.readFileSync(this.settingsFile, 'utf8')).automatic !== false; } catch { return true; }
  }

  setAutomatic(automatic) {
    fs.writeFileSync(this.settingsFile, JSON.stringify({ automatic: automatic === true }));
    this.set({ automatic: automatic === true });
    return this.state;
  }

  fail(error) {
    // Uma versão já baixada continua pronta, mesmo que uma nova consulta falhe.
    if (this.state.phase === 'ready') return;
    const detail = String(error?.message ?? error);
    const offline = OFFLINE.test(`${error?.code} ${detail}`);
    // Num repositório sem nenhuma versão, só a mensagem identifica o caso.
    if (!offline && (NOT_PUBLISHED.has(error?.code) || detail.startsWith('No published versions'))) {
      this.set({ phase: 'current', next: undefined, percent: undefined });
      return;
    }
    this.record(detail);
    const downloading = this.state.phase === 'downloading';
    this.set({
      phase: 'error', percent: undefined,
      message: offline ? 'Sem conexão com o GitHub. Tente de novo quando a internet voltar.'
        : downloading ? 'A versão nova não pôde ser baixada. Tente de novo mais tarde.'
          : 'Não foi possível procurar atualizações. Tente de novo mais tarde.',
    });
  }

  record(text) {
    try {
      fs.mkdirSync(path.dirname(this.log), { recursive: true });
      fs.appendFileSync(this.log, `${new Date().toISOString()} ${text.slice(0, 2000)}\n`);
    } catch { /* O registro não pode impedir o uso. */ }
  }

  /** Consulta ao abrir. Quem desligou a verificação automática não gera nenhum acesso ao GitHub. */
  async checkOnOpen() {
    if (this.state.automatic) await this.check();
  }

  async check() {
    if (!this.updater || ['downloading', 'ready', 'installing'].includes(this.state.phase)) return this.state;
    this.checking ??= (async () => {
      this.set({ phase: 'checking' });
      try {
        const result = await this.updater.checkForUpdates();
        // O download segue em segundo plano; a falha dele chega pelo evento "error".
        result?.downloadPromise?.catch(() => {});
      } catch (error) {
        if (this.state.phase !== 'error') this.fail(error);
      }
    })().finally(() => { this.checking = null; });
    await this.checking;
    return this.state;
  }

  /** Salva um backup, fecha banco e servidor e abre o instalador, que encerra à força o que ainda estiver aberto. */
  async install() {
    if (this.state.phase !== 'ready') throw new Error('Nenhuma atualização está pronta.');
    this.set({ phase: 'installing' });
    const file = path.join(this.backups, `antes-da-${this.state.next}_${this.stamp()}.sql`);
    try {
      fs.mkdirSync(this.backups, { recursive: true });
      await this.backup(file);
    } catch (error) {
      this.record(`backup: ${error.message}`);
      this.set({ phase: 'ready' });
      throw new Error(`O backup não foi salvo, então nada foi atualizado. ${error.message}`);
    }
    this.prune();
    try {
      await this.close();
      // O quitAndInstall da biblioteca fecha o app sem saber se o instalador começou; um bloqueio do Windows deixaria tudo fechado.
      await this.open(this.installer);
    } catch (error) {
      this.record(`instalação: ${error.code} ${error.message}`);
      // A página que pediu já foi trocada; o motivo fica no estado, para a próxima mostrar.
      const message = error.code === 'UNKNOWN' // Bloqueio por política de segurança ou arquivo inválido.
        ? 'O Windows não deixou o instalador da versão nova abrir. O NexoOS continua na versão atual, com seus dados. Tente de novo em alguns minutos.'
        : 'A atualização não pôde ser instalada. O NexoOS continua na versão atual, com seus dados.';
      this.set({ phase: 'ready', message });
      await this.resume();
      throw new Error(message);
    }
    this.quit();
  }

  /** Mantém só os backups mais recentes feitos por atualizações. Outros arquivos da pasta não são tocados. */
  prune() {
    const own = fs.readdirSync(this.backups).filter(name => /^antes-da-.+_\d{8}_\d{6}\.sql$/.test(name))
      .map(name => ({ name, time: name.slice(-19) })).sort((a, b) => b.time.localeCompare(a.time));
    for (const { name } of own.slice(KEPT_BACKUPS)) fs.rmSync(path.join(this.backups, name), { force: true });
  }
}

module.exports = { UpdateManager };
