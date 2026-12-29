// Exercita os binários reais de desktop/stage em uma pasta temporária.
// Antes: scripts/build-desktop.ps1 -StageOnly
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { after, before, test } = require('node:test');
const { NexoServices, cleanEnvironment } = require('../src/services');

// Espaço e acento cobrem nomes de usuário comuns no Windows, na pasta de dados e na do programa.
const data = fs.mkdtempSync(path.join(os.tmpdir(), 'nexoos teste ção-'));
const resources = `${data} programa`;
fs.symlinkSync(path.join(__dirname, '..', 'stage'), resources, 'junction');
const secrets = { encrypt: text => Buffer.from(text), decrypt: buffer => buffer.toString() };
// Nunca a porta preferida: o NexoOS de quem roda os testes pode estar nela, e os testes falariam com os dados reais.
const create = () => new NexoServices({ resources, data, secrets, port: null });
const credentials = { username: 'pessoa@exemplo.com', password: 'senha-de-teste-123' };
let services;

async function session() {
  const cookies = new Map();
  const call = async (method, endpoint, body) => {
    const headers = { 'Content-Type': 'application/json', Cookie: [...cookies].map(([k, v]) => `${k}=${v}`).join('; ') };
    if (cookies.has('XSRF-TOKEN')) headers['X-XSRF-TOKEN'] = cookies.get('XSRF-TOKEN');
    const response = await fetch(services.url + endpoint, { method, headers, body: body && JSON.stringify(body) });
    for (const cookie of response.headers.getSetCookie()) {
      const [, key, value] = /^([^=]+)=([^;]*)/.exec(cookie);
      if (value) cookies.set(key, value); else cookies.delete(key);
    }
    const json = await response.json();
    assert.ok(response.ok, `${method} ${endpoint}: ${JSON.stringify(json)}`);
    return json.data;
  };
  await call('GET', '/api/auth/status');
  return call;
}

before(() => { services = create(); });
after(async () => {
  await services.stop();
  fs.unlinkSync(resources); // Só o atalho; os arquivos de stage ficam.
  fs.rmSync(data, { recursive: true, force: true, maxRetries: 10, retryDelay: 300 });
});

test('não repassa configuração externa de banco aos processos locais', () => {
  assert.deepEqual(cleanEnvironment({ PATH: 'x', SPRING_DATASOURCE_URL: 'x', GOOGLE_CLIENT_ID: 'x', PGPASSWORD: 'x', POSTGRES_DB: 'x', JAVA_TOOL_OPTIONS: 'x' }), { PATH: 'x' });
});

test('o banco embutido leva junto o Visual C++ de que precisa', () => {
  const bin = path.join(resources, 'pgsql', 'bin');
  const files = [bin, path.join(resources, 'pgsql', 'lib')].flatMap(folder => fs.readdirSync(folder).map(name => path.join(folder, name)));
  const needed = new Set(files.flatMap(file => fs.readFileSync(file, 'latin1').match(/\b(?:vcruntime|msvcp|concrt|vcomp)\d+\w*\.dll/gi) ?? []).map(name => name.toLowerCase()));
  assert.ok(needed.has('vcruntime140.dll'));
  assert.deepEqual([...needed].filter(name => !fs.existsSync(path.join(bin, name))), []);
});

test('Google só é habilitado por um arquivo de credenciais válido', async () => {
  const file = path.join(data, 'google-oauth.json');
  fs.mkdirSync(services.logs, { recursive: true });
  assert.deepEqual(services.googleCredentials(), {});
  fs.writeFileSync(file, '{"web":{}}');
  assert.deepEqual(services.googleCredentials(), {});
  assert.match(fs.readFileSync(path.join(services.logs, 'google-oauth.log'), 'utf8'), /ignorado/);
  fs.writeFileSync(file, JSON.stringify({ installed: { client_id: 'id', client_secret: 'segredo' } }));
  assert.deepEqual(services.googleCredentials(), { GOOGLE_CLIENT_ID: 'id', GOOGLE_CLIENT_SECRET: 'segredo' });
  fs.rmSync(file);
});

test('primeiro uso cria banco, aceita cadastro e mantém os dados após reiniciar', async () => {
  await services.start();
  let call = await session();
  assert.equal((await call('GET', '/api/auth/status')).configured, false);
  await call('POST', '/api/auth/setup', { ...credentials, displayName: 'Pessoa Teste' });
  await call('POST', '/api/tasks', { title: 'Ação persistida', status: 'PENDING', priority: 'MEDIUM' });
  await services.stop();

  services = create();
  await services.start();
  call = await session();
  assert.equal((await call('GET', '/api/auth/status')).configured, true);
  await call('POST', '/api/auth/login', credentials);
  assert.deepEqual((await call('GET', '/api/tasks')).map(task => task.title), ['Ação persistida']);
});

test('backup e restauração preservam o banco anterior e recusam arquivo inválido', async () => {
  const backup = path.join(data, 'cópia de segurança.sql');
  await services.exportBackup(backup);
  let call = await session();
  await call('POST', '/api/auth/login', credentials);
  await call('POST', '/api/tasks', { title: 'Criada depois', status: 'PENDING', priority: 'LOW' });

  const invalid = path.join(data, 'invalido.sql');
  fs.writeFileSync(invalid, 'CREATE TABLE outra (id int);');
  await assert.rejects(services.restoreBackup(invalid), /não é um backup do NexoOS/);
  assert.equal(services.database, 'nexoos');
  assert.equal((await call('GET', '/api/tasks')).length, 2);

  await services.restoreBackup(backup);
  call = await session();
  await call('POST', '/api/auth/login', credentials);
  assert.deepEqual((await call('GET', '/api/tasks')).map(task => task.title), ['Ação persistida']);
  assert.match(services.database, /^nexoos_\d{8}_\d{6}$/);
  assert.equal(await services.sql('nexoos', 'SELECT count(*) FROM tasks'), '2');
});

test('na versão da Store, o banco roda de uma cópia na pasta de dados', async () => {
  await services.stop();
  const createStore = version => new NexoServices({ resources, data, secrets, port: null, databaseCopy: version });
  const copy = path.join(data, 'pgsql-1.0.0');
  // Uma cópia interrompida, sem o marcador, precisa ser refeita.
  fs.mkdirSync(path.join(copy, 'bin'), { recursive: true });
  fs.writeFileSync(path.join(copy, 'bin', 'postgres.exe'), 'incompleto');
  services = createStore('1.0.0');
  await services.start();
  assert.equal(services.pg('postgres'), path.join(copy, 'bin', 'postgres.exe'));
  const call = await session();
  await call('POST', '/api/auth/login', credentials);
  assert.equal((await call('GET', '/api/tasks')).length, 1);
  await services.stop();

  services = createStore('1.0.1');
  await services.start();
  assert.deepEqual(fs.readdirSync(data).filter(name => name.startsWith('pgsql-')), ['pgsql-1.0.1']);
  await services.stop();
  services = create();
  await services.start();
});

test('recupera o banco após uma queda sem encerramento', async () => {
  const crashed = services;
  crashed.ready = false;
  services = create();
  await services.start();
  assert.equal(crashed.server, null, 'o servidor anterior deve ser encerrado');
  const call = await session();
  await call('POST', '/api/auth/login', credentials);
  assert.equal((await call('GET', '/api/tasks')).length, 1);
});
