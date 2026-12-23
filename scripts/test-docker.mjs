// Ensaio de containers com projeto/volume exclusivos; não lê o .env pessoal.
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const project = `nexo-check-${randomUUID().replaceAll('-', '')}`;
const env = Object.fromEntries(Object.entries(process.env).filter(([name]) =>
  !/^(COMPOSE_|POSTGRES_|SPRING_|NEXO_HTTP_PORT)/i.test(name)));
Object.assign(env, { POSTGRES_DB: 'nexo_check', POSTGRES_USER: 'nexo_check',
  POSTGRES_PASSWORD: randomUUID() + randomUUID(), NEXO_HTTP_PORT: '0' });

function docker(args, inherit = false) {
  const result = spawnSync('docker', args, { cwd: root, env, encoding: 'utf8',
    stdio: inherit ? 'inherit' : 'pipe', timeout: 1_200_000 });
  if (result.error || result.status !== 0) {
    throw new Error(`Docker indisponível ou comando falhou: ${args.slice(0, 2).join(' ')} (código ${result.status ?? 'indisponível'}).`);
  }
  return result.stdout?.trim() ?? '';
}

docker(['version']);
docker(['compose', 'version']);
mkdirSync(join(root, 'tmp'), { recursive: true });
const evidence = mkdtempSync(join(root, 'tmp', 'docker-check-'));
const envFile = join(evidence, 'empty-compose-config');
writeFileSync(envFile, '# Configuração vazia exclusiva do ensaio.\n');
const args = ['compose', '--project-name', project, '--env-file', envFile,
  '-f', join(root, 'docker-compose.yml')];
const compose = (...command) => docker([...args, ...command], true);
const volume = `${project}_postgres_data`;
assert.equal(docker(['volume', 'ls', '-q', '--filter', `name=^${volume}$`]), '', 'O volume precisa ser novo.');
const cookies = new Map();
let baseURL;

async function request(path, method = 'GET', data) {
  const headers = { Cookie: [...cookies].map(([k, v]) => `${k}=${v}`).join('; ') };
  if (data !== undefined) headers['Content-Type'] = 'application/json';
  if (method !== 'GET' && cookies.has('XSRF-TOKEN')) {
    headers['X-XSRF-TOKEN'] = decodeURIComponent(cookies.get('XSRF-TOKEN'));
  }
  const response = await fetch(baseURL + path, { method, headers,
    body: data === undefined ? undefined : JSON.stringify(data), signal: AbortSignal.timeout(5000) });
  for (const cookie of response.headers.getSetCookie()) {
    const pair = cookie.split(';')[0];
    const split = pair.indexOf('=');
    const key = pair.slice(0, split), value = pair.slice(split + 1);
    if (!value || /max-age=0(?:;|$)/i.test(cookie)) cookies.delete(key);
    else cookies.set(key, value);
  }
  assert.equal(response.ok, true, `${method} ${path}: HTTP ${response.status}`);
  return response;
}
async function json(path, method, data) { return (await (await request(path, method, data)).json()).data; }
async function waitForApp() {
  const address = docker([...args, 'port', 'app', '8080']);
  assert.match(address, /^127\.0\.0\.1:\d+$/, 'A publicação deve ficar no loopback.');
  baseURL = `http://${address}`;
  const deadline = Date.now() + 120_000;
  while (Date.now() < deadline) {
    try { return await json('/api/auth/status'); } catch { /* aguarda inicialização */ }
    await new Promise(resolve => setTimeout(resolve, 1000));
  }
  throw new Error('JAR não ficou pronto em 120 segundos.');
}

try {
  compose('up', '-d', '--build');
  assert.equal((await waitForApp()).configured, false);
  assert.match(await (await request('/')).text(), /<html/i);
  const account = { username: 'docker_check', displayName: 'Docker Check', password: randomUUID() + 'Aa1!' };
  await json('/api/auth/setup', 'POST', account);
  await json('/api/auth/logout', 'POST');
  await json('/api/auth/status');
  await json('/api/auth/login', 'POST', account);
  assert.equal((await json('/api/auth/status')).authenticated, true);
  const task = await json('/api/tasks', 'POST', { title: `Persistência ${project}` });
  assert.equal((await json(`/api/tasks/${task.id}`)).title, task.title);
  compose('down');
  assert.equal(docker(['volume', 'inspect', volume, '--format', '{{.Name}}']), volume);
  cookies.clear();
  compose('up', '-d');
  assert.equal((await waitForApp()).configured, true);
  await json('/api/auth/login', 'POST', account);
  assert.equal((await json('/api/auth/status')).authenticated, true);
  assert.equal((await json(`/api/tasks/${task.id}`)).title, task.title);
  const result = { project, volume, baseURL, taskId: task.id,
    checks: ['setup', 'login', 'create-task', 'down-up', 'account-persisted', 'task-persisted'] };
  writeFileSync(join(evidence, 'result.json'), JSON.stringify(result, null, 2));
  console.log(`PASS: setup, login e dados persistidos após down/up. Evidência: ${evidence}`);
} finally {
  compose('down');
  console.log(`Volume exclusivo de testes preservado: ${volume}. Nenhum volume pessoal foi acessado.`);
}
