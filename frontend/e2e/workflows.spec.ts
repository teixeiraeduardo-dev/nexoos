import { test, expect, type Page } from '@playwright/test';
import { randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';

// Uma conta local por banco. A sequência compartilha somente a página desta execução.
test.describe.configure({ mode: 'serial' });
let page: Page;
const password = randomUUID() + 'Aa1!';
const username = 'pessoa.e2e@exemplo.com';
const errors: string[] = [];
const names = {
  task: 'E2E tarefa persistida', project: 'E2E projeto pessoal', goal: 'E2E objetivo',
  habit: 'E2E leitura diária', note: 'E2E conhecimento café', dev: 'E2E software',
  session: 'E2E diário persistido', snippet: 'E2E snippet', error: 'E2E erro resolvido', track: 'E2E trilha',
};

async function navigate(name: string) {
  await page.getByRole('navigation', { name: 'Módulos e telas' }).hover();
  await page.getByRole('button', { name, exact: true }).click();
}

async function read(endpoint: string) {
  const response = await page.request.get(endpoint);
  expect(response.ok(), endpoint).toBeTruthy();
  return (await response.json()).data;
}

async function writeFromUI(endpoint: string, action: () => Promise<unknown>, method = 'POST') {
  const pending = page.waitForResponse(r => new URL(r.url()).pathname === endpoint && r.request().method() === method, { timeout: 15000 });
  await action();
  const response = await pending;
  expect(response.ok(), `${method} ${endpoint}: ${await response.text()}`).toBeTruthy();
  return (await response.json()).data;
}

async function create(button: string, endpoint: string, fields: [string | RegExp, string][]) {
  await page.getByRole('button', { name: button, exact: true }).click();
  const dialog = page.getByRole('dialog');
  for (const [placeholder, value] of fields) await dialog.getByPlaceholder(placeholder).fill(value);
  expect(await dialog.locator('form').evaluate(form => (form as HTMLFormElement).checkValidity())).toBe(true);
  const saved = await writeFromUI(endpoint, () => dialog.locator('button[type=submit]').click());
  await expect(dialog).toBeHidden();
  const recordPath = endpoint.endsWith('/steps') ? endpoint.slice(0, -6) : `${endpoint}/${saved.id}`;
  // PostgreSQL arredonda timestamps para microssegundos; compara os dados de negócio.
  const persistedFields = JSON.parse(JSON.stringify(saved, (key, value) =>
    ['createdAt', 'updatedAt'].includes(key) ? undefined : value));
  expect(await read(recordPath)).toMatchObject(persistedFields);
  return saved;
}

test.beforeAll(async ({ browser }) => {
  page = await browser.newPage();
  page.on('pageerror', error => errors.push(error.message));
  page.on('response', response => {
    if (response.status() >= 500) errors.push(`${response.status()} ${response.url()}`);
  });
});
test.afterEach(() => expect(errors).toEqual([]));
test.afterAll(async () => { await page?.context().close(); });

test('setup inicial, bloqueio de segundo usuário, logout e login', async () => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Continuar com a Apple' }).click();
  await expect(page.getByText(/a Apple não está configurado nesta instalação/)).toBeVisible();
  await page.getByRole('button', { name: 'Continuar com e-mail' }).click();
  await page.getByLabel('Nome', { exact: true }).fill('Pessoa E2E');
  await page.getByLabel('E-mail', { exact: true }).fill(username);
  await page.getByLabel('Senha', { exact: true }).fill(password);
  await page.getByLabel('Confirmar senha', { exact: true }).fill(password);
  await writeFromUI('/api/auth/setup', () => page.getByRole('button', { name: 'Criar conta' }).click());
  await expect(page.getByRole('button', { name: 'Encerrar sessão' })).toBeVisible();
  expect(await read('/api/auth/status')).toMatchObject({ configured: true, authenticated: true });
  await page.getByRole('navigation', { name: 'Módulos e telas' }).hover();
  await writeFromUI('/api/auth/logout', () => page.getByRole('button', { name: 'Encerrar sessão' }).click());
  await expect(page.getByRole('button', { name: 'Continuar com e-mail' })).toHaveAccessibleDescription('Último acesso');
  expect(await read('/api/auth/status')).toMatchObject({ configured: true, authenticated: false });
  expect((await page.request.get('/api/tasks')).status()).toBe(401);
  // A tela de setup desaparece; também verifica a rejeição no HTTP real com CSRF válido.
  await page.getByRole('button', { name: 'Continuar com e-mail' }).click();
  await expect(page.getByRole('button', { name: 'Criar conta' })).toHaveCount(0);
  const csrf = (await page.context().cookies()).find(cookie => cookie.name === 'XSRF-TOKEN');
  expect(csrf).toBeTruthy();
  const blocked = await page.request.post('/api/auth/setup', {
    headers: { 'X-XSRF-TOKEN': decodeURIComponent(csrf!.value) },
    data: { username: 'second_user', displayName: 'Segundo', password: randomUUID() },
  });
  expect(blocked.status()).toBe(400);
  expect((await blocked.json()).message).toContain('já foi configurado');
  await page.getByLabel('E-mail ou usuário', { exact: true }).fill(username);
  await page.getByLabel('Senha', { exact: true }).fill(password);
  await writeFromUI('/api/auth/login', () => page.getByRole('button', { name: 'Entrar', exact: true }).click());
  await expect(page.getByRole('button', { name: 'Encerrar sessão' })).toBeVisible();
  await page.reload();
  await expect(page.getByRole('button', { name: 'Encerrar sessão' })).toBeVisible();
});

test('LifeOS: tarefa, projeto com marco, objetivo, check-in e revisão semanal', async () => {
  await navigate('Tarefas');
  await create('Nova Tarefa', '/api/tasks', [[/Ex: Refatorar/, names.task]]);
  await expect(page.getByText(names.task, { exact: true })).toBeVisible();
  await navigate('Projetos');
  const project = await create('Novo Projeto', '/api/projects', [[/Ex: NexoOS/, names.project]]);
  await page.getByTitle('Expandir Marcos').click();
  await page.getByPlaceholder('Título do novo marco...').fill('E2E entrega');
  await writeFromUI(`/api/projects/${project.id}/milestones`, () => page.getByRole('button', { name: 'Adicionar Marco' }).click());
  await expect(page.getByText('E2E entrega', { exact: true })).toBeVisible();
  expect((await read(`/api/projects/${project.id}`)).milestones).toEqual(expect.arrayContaining([expect.objectContaining({ title: 'E2E entrega' })]));
  await navigate('Objetivos');
  await create('Novo Objetivo', '/api/goals', [[/Ex: Obter/, names.goal]]);
  await expect(page.getByText(names.goal, { exact: true })).toBeVisible();
  await navigate('Hábitos');
  const habit = await create('Novo Hábito', '/api/habits', [[/Ex: Ler documentação/, names.habit]]);
  const today = await page.evaluate(() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  });
  await writeFromUI(`/api/habits/${habit.id}/toggle/${today}`, () => page.getByTitle(`Marcar/Desmarcar em ${today}`, { exact: true }).click());
  expect(await read(`/api/habits/${habit.id}/logs?startDate=${today}&endDate=${today}`)).toEqual([expect.objectContaining({ completed: true })]);
  await navigate('Revisão Semanal');
  await page.getByPlaceholder(/Ex: Entregas alinhadas/).fill('E2E semana produtiva');
  await page.getByPlaceholder(/Ex: Domínio de migrações/).fill('E2E aprendizado');
  await writeFromUI('/api/weekly-reviews', () => page.getByRole('button', { name: 'Registrar Revisão' }).click());
  await navigate('Dashboard');
  await navigate('Revisão Semanal');
  await expect(page.getByPlaceholder(/Ex: Entregas alinhadas/)).toHaveValue('E2E semana produtiva');
});

test('Second Brain: nota, tag, vínculo, favorito, Markdown e tarefa derivada', async () => {
  await navigate('Notas & Conhecimento');
  await page.getByRole('button', { name: 'Nova Nota', exact: true }).click();
  await page.getByPlaceholder('Título da Nota...').fill(names.note);
  await page.getByPlaceholder(/Escreva em Markdown/).fill('# Conhecimento\n\nAção com café e **Markdown**.');
  await page.getByPlaceholder('Adicionar tag (Enter)...').fill('e2e-tag');
  await page.getByPlaceholder('Adicionar tag (Enter)...').press('Enter');
  await page.getByLabel('Tipo de vínculo').selectOption('PROJECT');
  await page.getByLabel('Item para vincular').selectOption({ label: names.project });
  await page.getByRole('button', { name: 'Vincular', exact: true }).click();
  const note = await writeFromUI('/api/notes', () => page.getByRole('button', { name: 'Salvar Nota' }).click());
  await writeFromUI(`/api/notes/${note.id}/favorite`, () => page.getByTitle('Alternar Favorito').click(), 'PATCH');
  const saved = await read(`/api/notes/${note.id}`);
  expect(saved.isFavorite).toBe(true);
  expect(saved.tags).toContain('e2e-tag');
  expect(saved.relations).toEqual(expect.arrayContaining([expect.objectContaining({ targetType: 'PROJECT' })]));
  await page.getByRole('button', { name: 'Favoritas', exact: true }).click();
  await expect(page.getByRole('heading', { name: names.note, exact: true })).toBeVisible();
  const downloadPromise = page.waitForEvent('download');
  await page.getByTitle('Exportar Markdown (.md)', { exact: true }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toMatch(/\.md$/);
  const markdown = await readFile((await download.path())!, 'utf8');
  expect(markdown).toContain(names.note);
  expect(markdown).toContain('Ação com café e **Markdown**.');
  await writeFromUI(`/api/notes/${note.id}/create-task`, () => page.getByTitle('Criar Tarefa no LifeOS a partir desta Nota').click());
  // Outra nota fica selecionada por padrão: a pesquisa deverá abrir a original por ID.
  await page.getByRole('button', { name: 'Nova Nota', exact: true }).click();
  await page.getByPlaceholder('Título da Nota...').fill('E2E nota alternativa');
  await writeFromUI('/api/notes', () => page.getByRole('button', { name: 'Salvar Nota' }).click());
  await navigate('Tarefas');
  await expect(page.getByText(`Ação: ${names.note}`, { exact: true })).toBeVisible();
});

test('DevPilot: projeto, diário, snippet, erro/solução e trilha com etapas', async () => {
  await navigate('Projetos de Código');
  await create('Novo Projeto Dev', '/api/dev/projects', [[/ex: NexoOS, AuthMicroservice/, names.dev]]);
  await navigate('Diário Dev');
  await create('Registrar Sessão Dev', '/api/dev/sessions', [[/O que você desenvolveu/, names.session]]);
  await expect(page.getByText(names.session, { exact: true })).toBeVisible();
  await navigate('Snippets');
  await create('Novo Snippet', '/api/dev/snippets', [
    [/ex: Configuração CORS/, names.snippet], [/typescript, java, sql/, 'typescript'],
    [/Cole o código-fonte/, 'const answer = 42;'],
  ]);
  await expect(page.getByText('const answer = 42;', { exact: true })).toBeVisible();
  await navigate('Erros & Soluções');
  const error = await create('Novo Erro & Solução', '/api/dev/errors', [
    [/ex: PSQLException/, names.error], [/Por que esse erro aconteceu/, 'E2E causa identificada'],
    [/Passos precisos/, 'E2E solução verificada'],
  ]);
  expect((await read(`/api/dev/errors/${error.id}`)).solution).toBe('E2E solução verificada');
  await navigate('Trilhas de Estudo');
  const track = await create('Nova Trilha de Estudo', '/api/dev/study-tracks', [[/ex: Rust para CLI/, names.track]]);
  await expect(page.getByRole('button', { name: 'Adicionar Etapa', exact: true })).toBeVisible();
  for (const title of ['E2E leitura', 'E2E prática']) {
    await create('Adicionar Etapa', `/api/dev/study-tracks/${track.id}/steps`, [[/ex: Ler documentação oficial/, title]]);
    await expect(page.getByText(new RegExp(`^\\d+\\. ${title}$`))).toBeVisible();
  }
  const saved = await read(`/api/dev/study-tracks/${track.id}`);
  expect(saved.steps.map((step: { title: string }) => step.title)).toEqual(['E2E leitura', 'E2E prática']);
  await writeFromUI(`/api/dev/study-tracks/${track.id}/steps/${saved.steps[0].id}/toggle`, () => page.getByTitle('Alternar conclusão da etapa').first().click(), 'PATCH');
  expect((await read(`/api/dev/study-tracks/${track.id}`)).completedSteps).toBe(1);
});

test('pesquisa global com Ctrl+K abre o registro escolhido', async () => {
  for (const [name, placeholder] of [
    [names.task, /Ex: Refatorar/], [names.note, 'Título da Nota...'],
    [names.snippet, /ex: Configuração CORS/], [names.session, /O que você desenvolveu/],
  ] as const) {
    await page.keyboard.press('Control+k');
    const search = page.getByRole('dialog', { name: 'Pesquisa global' });
    await search.getByRole('combobox', { name: 'Pesquisar', exact: true }).fill(name);
    await search.getByRole('option').filter({ has: page.getByText(name, { exact: true }) }).click();
    await expect(search).toBeHidden();
    if (name === names.note) await expect(page.getByRole('heading', { name, exact: true })).toBeVisible();
    else await expect(page.getByPlaceholder(placeholder)).toHaveValue(name);
    const dialog = page.getByRole('dialog');
    if (await dialog.count()) await page.keyboard.press('Escape');
  }
});
