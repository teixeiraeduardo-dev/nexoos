// Processos locais do NexoOS: PostgreSQL embutido e o JAR Spring Boot existente.
const { spawn, execFile } = require('node:child_process');
const crypto = require('node:crypto');
const fs = require('node:fs');
const net = require('node:net');
const path = require('node:path');

const HOST = '127.0.0.1';
const DB_USER = 'nexoos';
const PREFERRED_PORT = 48620; // Origem estável preserva as preferências salvas na janela.
const SERVER_EXE = 'nexoos-server.exe';
const INHERITED_CONFIG = /^(SPRING_|POSTGRES_|PG|SERVER_|GOOGLE_|MAIL_|LOGGING_|NEXO_|COOKIE_SECURE$|SESSION_TIMEOUT$|JAVA_TOOL_OPTIONS$|JDK_JAVA_OPTIONS$|_JAVA_OPTIONS$|DEBUG$)/i;

function cleanEnvironment(source = process.env) {
  return Object.fromEntries(Object.entries(source).filter(([key]) => !INHERITED_CONFIG.test(key)));
}

function portIsFree(port) {
  return new Promise(resolve => {
    const probe = net.createServer();
    probe.once('error', () => resolve(false));
    probe.listen({ port, host: HOST, exclusive: true }, () => probe.close(() => resolve(true)));
  });
}

function randomPort() {
  return new Promise((resolve, reject) => {
    const probe = net.createServer();
    probe.once('error', reject);
    probe.listen({ port: 0, host: HOST }, () => {
      const { port } = probe.address();
      probe.close(() => resolve(port));
    });
  });
}

function timestamp(date = new Date()) {
  const pad = value => String(value).padStart(2, '0');
  return `${date.getFullYear()}${pad(date.getMonth() + 1)}${pad(date.getDate())}_${pad(date.getHours())}${pad(date.getMinutes())}${pad(date.getSeconds())}`;
}

class NexoServices {
  /**
   * @param {{resources: string, data: string, secrets: {encrypt(text: string): Buffer, decrypt(data: Buffer): string},
   *   port?: number | null, databaseCopy?: string | null, onStatus?: (text: string) => void, onServerExit?: () => void}} options
   *   `port: null` usa uma porta livre qualquer, sem tentar a preferida.
   *   `databaseCopy: '1.2.3'` executa o PostgreSQL de uma cópia dessa versão na pasta de dados (Microsoft Store).
   */
  constructor({ resources, data, secrets, port = PREFERRED_PORT, databaseCopy = null, onStatus = () => {}, onServerExit = () => {} }) {
    this.resources = resources;
    this.data = data;
    this.secrets = secrets;
    this.preferredPort = port;
    this.onStatus = onStatus;
    this.onServerExit = onServerExit;
    this.cluster = path.join(data, 'pgdata');
    this.bundledPgsql = path.join(resources, 'pgsql');
    this.pgsql = databaseCopy ? path.join(data, `pgsql-${databaseCopy}`) : this.bundledPgsql;
    this.logs = path.join(data, 'logs');
    this.stateFile = path.join(data, 'state.json');
    this.secretFile = path.join(data, 'database.key');
    this.pidFile = path.join(data, 'server.pid');
    this.server = null;
    this.databaseRunning = false;
  }

  pg(name) { return path.join(this.pgsql, 'bin', `${name}.exe`); }
  get jar() { return path.join(this.resources, 'server', 'nexoos.jar'); }
  get serverExecutable() { return path.join(this.resources, 'runtime', 'bin', SERVER_EXE); }

  get database() {
    try {
      const { database } = JSON.parse(fs.readFileSync(this.stateFile, 'utf8'));
      if (!/^nexoos(_\d{8}_\d{6})?$/.test(database)) throw new Error('nome de banco inválido');
      return database;
    } catch (error) {
      if (error.code === 'ENOENT') return 'nexoos';
      throw new Error(`Não foi possível ler ${this.stateFile}: ${error.message}`);
    }
  }

  set database(name) {
    const partial = `${this.stateFile}.partial`;
    fs.writeFileSync(partial, JSON.stringify({ database: name }, null, 2));
    fs.renameSync(partial, this.stateFile);
  }

  run(file, args, { password, detachedServer = false } = {}) {
    const env = { ...cleanEnvironment(), PGCLIENTENCODING: 'UTF8', PGCONNECT_TIMEOUT: '10' };
    if (password) env.PGPASSWORD = password;
    if (detachedServer) {
      // pg_ctl repassa os descritores ao servidor; capturar a saída travaria a espera.
      return new Promise((resolve, reject) => {
        const child = spawn(file, args, { env, stdio: 'ignore', windowsHide: true });
        child.once('error', reject);
        child.once('exit', code => code === 0 ? resolve('')
          : reject(new Error(`${path.basename(file)} falhou (código ${code}). Consulte ${this.logs}.`)));
      });
    }
    return new Promise((resolve, reject) => {
      execFile(file, args, { env, windowsHide: true, maxBuffer: 32 * 1024 * 1024 }, (error, stdout, stderr) => {
        if (error) reject(new Error(`${path.basename(file)} falhou: ${(stderr || error.message).trim().slice(-1200)}`));
        else resolve(stdout);
      });
    });
  }

  connection(database) {
    return ['-w', '-h', HOST, '-p', String(this.databasePort), '-U', DB_USER, '-d', database];
  }

  async sql(database, query) {
    const output = await this.run(this.pg('psql'),
      ['-X', '-At', '-v', 'ON_ERROR_STOP=1', ...this.connection(database), '-c', query], { password: this.password });
    return output.trim();
  }

  async start() {
    for (const file of [path.join(this.bundledPgsql, 'bin', 'postgres.exe'), this.serverExecutable, this.jar]) {
      if (!fs.existsSync(file)) throw new Error(`Instalação incompleta: ${file} não foi encontrado.`);
    }
    fs.mkdirSync(this.logs, { recursive: true });
    await this.copyDatabasePrograms();
    await this.startDatabase();
    await this.startServer();
    return this.url;
  }

  /**
   * O initdb e o pg_ctl abrem o postgres.exe com um token restrito, sem a identidade do pacote. Em WindowsApps, o Windows
   * nega essa execução ("Acesso negado"), então a versão da Store usa uma cópia na pasta de dados, uma por versão.
   */
  async copyDatabasePrograms() {
    if (this.pgsql === this.bundledPgsql) return;
    // Gravado por último: sem ele, a cópia foi interrompida e recomeça.
    const complete = path.join(this.pgsql, 'copia-completa');
    if (fs.existsSync(complete) && fs.existsSync(this.pg('postgres'))) return;
    this.onStatus('Preparando o banco local');
    await fs.promises.rm(this.pgsql, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
    await fs.promises.cp(this.bundledPgsql, this.pgsql, { recursive: true });
    fs.writeFileSync(complete, '');
  }

  /** Só depois de encerrar o que uma queda deixou aberto, que pode estar usando a cópia anterior. */
  async removeOldDatabasePrograms() {
    if (this.pgsql === this.bundledPgsql) return;
    for (const name of fs.readdirSync(this.data)) {
      if (!/^pgsql-\d/.test(name) || name === path.basename(this.pgsql)) continue;
      // Um arquivo em uso não impede a abertura; a limpeza é repetida na próxima.
      await fs.promises.rm(path.join(this.data, name), { recursive: true, force: true }).catch(() => {});
    }
  }

  async startDatabase() {
    if (fs.existsSync(path.join(this.cluster, 'PG_VERSION'))) {
      this.password = this.secrets.decrypt(fs.readFileSync(this.secretFile));
    } else {
      await this.createCluster();
    }
    await this.stopLeftovers();
    await this.removeOldDatabasePrograms();
    this.onStatus('Abrindo seus dados');
    this.databasePort = await randomPort();
    await this.run(this.pg('pg_ctl'), ['start', '-D', this.cluster, '-w', '-t', '60',
      '-l', path.join(this.logs, 'postgres.log'), '-o', `-p ${this.databasePort} -h ${HOST}`], { detachedServer: true });
    this.databaseRunning = true;
    const name = this.database;
    if (await this.sql('postgres', `SELECT 1 FROM pg_database WHERE datname = '${name}'`) !== '1') {
      // Só a primeira execução cria o banco. Depois disso, a ausência indica perda de dados.
      if (fs.existsSync(this.stateFile)) throw new Error(`O banco ${name} não existe mais em ${this.cluster}.`);
      await this.sql('postgres', `CREATE DATABASE "${name}"`);
    }
    if (!fs.existsSync(this.stateFile)) this.database = name;
  }

  async createCluster() {
    this.onStatus('Preparando o primeiro uso');
    // Uma pasta inesperada é movida, nunca apagada.
    if (fs.existsSync(this.cluster)) fs.renameSync(this.cluster, `${this.cluster}-incompleto-${timestamp()}`);
    const temporary = `${this.cluster}-novo`;
    fs.rmSync(temporary, { recursive: true, force: true });
    this.password = crypto.randomBytes(32).toString('hex');
    const passwordFile = path.join(this.data, `init-${crypto.randomUUID()}`);
    fs.writeFileSync(passwordFile, this.password, { mode: 0o600 });
    try {
      await this.withPlainShare(share => this.run(this.pg('initdb'), ['-D', temporary, '-U', DB_USER, '--auth=scram-sha-256',
        '--pwfile', passwordFile, '--encoding=UTF8', '--locale=C', '--locale-provider=builtin', '--builtin-locale=C.UTF-8', ...share]));
    } finally {
      fs.rmSync(passwordFile, { force: true });
    }
    fs.writeFileSync(this.secretFile, this.secrets.encrypt(this.password));
    fs.renameSync(temporary, this.cluster);
  }

  /**
   * O initdb escreve o caminho da pasta share num comando SQL e falha quando ele tem acento, como em C:\Users\João.
   * Nesse caso, recebe um atalho temporário em C:\ProgramData, que tem o mesmo nome em qualquer idioma do Windows.
   */
  async withPlainShare(action) {
    const share = path.join(this.pgsql, 'share');
    if (/^[\x20-\x7e]+$/.test(share)) return action([]);
    const folder = fs.mkdtempSync(path.join(process.env.ProgramData || 'C:\\ProgramData', 'nexoos-'));
    const link = path.join(folder, 'share');
    try {
      fs.symlinkSync(share, link, 'junction');
      return await action(['-L', link]);
    } finally {
      // Remove só o atalho, sem percorrer a pasta do programa. Se sobrar, está vazio e não impede a abertura.
      try { fs.unlinkSync(link); fs.rmdirSync(folder); } catch { /* sem efeito para quem usa */ }
    }
  }

  /** Encerra o que uma queda deixou aberto, identificado pelo diretório de dados ou por PID e nome próprios. */
  async stopLeftovers() {
    if (fs.existsSync(path.join(this.cluster, 'postmaster.pid'))) {
      const running = await this.run(this.pg('pg_ctl'), ['status', '-D', this.cluster]).then(() => true, () => false);
      if (running) await this.run(this.pg('pg_ctl'), ['stop', '-D', this.cluster, '-m', 'fast', '-w'], { detachedServer: true });
    }
    if (!fs.existsSync(this.pidFile)) return;
    const pid = Number(fs.readFileSync(this.pidFile, 'utf8'));
    if (Number.isInteger(pid) && pid > 0) {
      const taskkill = path.join(process.env.SystemRoot || 'C:\\Windows', 'System32', 'taskkill.exe');
      await this.run(taskkill, ['/F', '/FI', `PID eq ${pid}`, '/FI', `IMAGENAME eq ${SERVER_EXE}`]).catch(() => {});
    }
    fs.rmSync(this.pidFile, { force: true });
  }

  /** Arquivo baixado do Google Cloud Console (cliente do tipo "App para computador"). Sem ele, o botão não aparece. */
  googleCredentials() {
    const file = path.join(this.data, 'google-oauth.json');
    if (!fs.existsSync(file)) return {};
    try {
      const { client_id: id, client_secret: secret } = JSON.parse(fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, '')).installed;
      if (!id || !secret) throw new Error('faltam client_id ou client_secret');
      return { GOOGLE_CLIENT_ID: id, GOOGLE_CLIENT_SECRET: secret };
    } catch (error) {
      // O acesso com e-mail continua disponível; o motivo fica junto dos demais registros.
      fs.writeFileSync(path.join(this.logs, 'google-oauth.log'), `google-oauth.json ignorado: ${error.message}\n`);
      return {};
    }
  }

  /**
   * E-mail que envia os códigos de 5 dígitos: email.json na pasta de dados, com
   * { "username": "voce@gmail.com", "appPassword": "senha de app do Google" }. Sem ele, o envio fica desligado.
   */
  mailCredentials() {
    const file = path.join(this.data, 'email.json');
    if (!fs.existsSync(file)) return {};
    try {
      const config = JSON.parse(fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, ''));
      const username = String(config.username || '').trim();
      const password = String(config.appPassword || config.password || '').replace(/\s+/g, '');
      if (!username || !password) throw new Error('faltam username ou appPassword');
      const env = { MAIL_USERNAME: username, MAIL_PASSWORD: password };
      if (config.host) env.MAIL_HOST = String(config.host);
      if (config.port) env.MAIL_PORT = String(config.port);
      return env;
    } catch (error) {
      fs.writeFileSync(path.join(this.logs, 'email.log'), `email.json ignorado: ${error.message}\n`);
      return {};
    }
  }

  async startServer() {
    this.onStatus('Iniciando o NexoOS');
    const port = this.preferredPort && await portIsFree(this.preferredPort) ? this.preferredPort : await randomPort();
    const outputFile = path.join(this.logs, 'server-output.log');
    const output = fs.openSync(outputFile, 'w');
    const child = spawn(this.serverExecutable, ['-Xmx512m', '-XX:+UseSerialGC', '-XX:TieredStopAtLevel=1',
      '-Dfile.encoding=UTF-8', '-jar', this.jar], {
      cwd: this.data,
      windowsHide: true,
      stdio: ['ignore', output, output],
      env: {
        ...cleanEnvironment(),
        SPRING_CONFIG_LOCATION: 'classpath:/application.yml',
        SPRING_DATASOURCE_URL: `jdbc:postgresql://${HOST}:${this.databasePort}/${this.database}`,
        SPRING_DATASOURCE_USERNAME: DB_USER,
        SPRING_DATASOURCE_PASSWORD: this.password,
        LOGGING_FILE_NAME: path.join(this.logs, 'nexoos.log'),
        SERVER_ADDRESS: HOST,
        SERVER_PORT: String(port),
        ...this.googleCredentials(),
        ...this.mailCredentials(),
      },
    });
    fs.closeSync(output);
    this.server = child;
    child.once('error', () => { if (this.server === child) this.server = null; });
    child.once('exit', () => {
      if (this.server !== child) return;
      this.server = null;
      if (this.ready) { this.ready = false; this.onServerExit(); }
    });
    if (child.pid) fs.writeFileSync(this.pidFile, String(child.pid));
    this.url = `http://${HOST}:${port}`;
    const deadline = Date.now() + 120000;
    while (Date.now() < deadline) {
      if (this.server !== child) throw new Error(`O servidor local encerrou durante a inicialização. Consulte ${outputFile}.`);
      try {
        const response = await fetch(`${this.url}/api/auth/status`, { signal: AbortSignal.timeout(2000) });
        if (response.ok && typeof (await response.json()).data?.configured === 'boolean') { this.ready = true; return; }
      } catch { /* Ainda iniciando. */ }
      await new Promise(resolve => setTimeout(resolve, 250));
    }
    await this.stopServer();
    throw new Error('O servidor local demorou mais de dois minutos para responder.');
  }

  async stopServer() {
    const child = this.server;
    this.ready = false;
    this.server = null;
    if (child && child.exitCode === null) {
      const exited = new Promise(resolve => child.once('exit', resolve));
      if (child.kill()) await Promise.race([exited, new Promise(resolve => setTimeout(resolve, 10000))]);
    }
    fs.rmSync(this.pidFile, { force: true });
  }

  async stop() {
    await this.stopServer();
    if (!this.databaseRunning) return;
    this.databaseRunning = false;
    await this.run(this.pg('pg_ctl'), ['stop', '-D', this.cluster, '-m', 'fast', '-w'], { detachedServer: true });
  }

  async exportBackup(file) {
    const partial = `${file}.partial`;
    try {
      await this.run(this.pg('pg_dump'), ['-F', 'p', '-b', '--no-owner', '--no-privileges', '-f', partial,
        ...this.connection(this.database)], { password: this.password });
      fs.renameSync(partial, file);
    } finally {
      fs.rmSync(partial, { force: true });
    }
  }

  /** Restaura em um banco novo. O atual só deixa de ser usado depois que o restaurado abre, e permanece no disco. */
  async restoreBackup(file) {
    const previous = this.database;
    const restored = `nexoos_${timestamp()}`;
    await this.sql('postgres', `CREATE DATABASE "${restored}"`);
    try {
      await this.run(this.pg('psql'), ['-X', '-q', '-v', 'ON_ERROR_STOP=1', '--single-transaction',
        ...this.connection(restored), '-f', file], { password: this.password });
      const valid = await this.sql(restored,
        "SELECT to_regclass('public.app_users') IS NOT NULL AND to_regclass('public.flyway_schema_history') IS NOT NULL");
      if (valid !== 't') throw new Error('O arquivo não é um backup do NexoOS.');
    } catch (error) {
      await this.sql('postgres', `DROP DATABASE "${restored}"`).catch(() => {});
      throw error;
    }
    await this.stopServer();
    this.database = restored;
    try {
      await this.startServer();
    } catch (error) {
      await this.stopServer();
      this.database = previous;
      await this.startServer();
      throw new Error(`O backup não pôde ser aberto e os dados anteriores foram mantidos. ${error.message}`);
    }
    return this.url;
  }
}

module.exports = { NexoServices, cleanEnvironment, timestamp };
