import { test, expect, type Page } from '@playwright/test';
import { randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';

// Uma conta local por banco. A sequência compartilha somente a página desta execução.
test.describe.configure({ mode: 'serial' });
let page: Page;
const password = randomUUID() + 'Aa1!';
const username = 'pessoa.e2e@exemplo.com';
const errors: string[] = [];
let recoveryCode = '';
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

async function writeFromUI(endpoint: string | RegExp, action: () => Promise<unknown>, method = 'POST') {
  const matches = (path: string) => typeof endpoint === 'string' ? path === endpoint : endpoint.test(path);
  const pending = page.waitForResponse(r => matches(new URL(r.url()).pathname) && r.request().method() === method, { timeout: 15000 });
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

const field = (name: string) => page.getByRole('textbox', { name, exact: true });
const account = (name = 'Pessoa E2E') => page.getByRole('button', { name: `Conta de ${name}` });

async function choose(label: string, option: string) {
  await page.getByRole('combobox', { name: label, exact: true }).click();
  await page.getByRole('option', { name: option, exact: true }).click();
}

async function openAccountMenu(name?: string) {
  await page.getByRole('navigation', { name: 'Módulos e telas' }).hover();
  await account(name).click();
}

async function logout(name?: string) {
  await openAccountMenu(name);
  await writeFromUI('/api/auth/logout', () => page.getByRole('menuitem', { name: 'Encerrar sessão' }).click());
}

/** Da escolha de contas salvas (se aparecer) para o formulário de login. */
async function toLogin() {
  const other = page.getByRole('button', { name: 'Entrar com outra conta' });
  await expect(page.getByRole('heading', { name: /Escolha uma conta|Entrar no NexoOS/ })).toBeVisible();
  if (await other.count()) await other.click();
  await expect(page.getByRole('heading', { name: 'Entrar no NexoOS' })).toBeVisible();
}

/** Lê o código mostrado, confirma que foi guardado e entra no app. */
async function keepRecoveryCode(name?: string) {
  const code = await page.locator('output').textContent();
  expect(code).toMatch(/^([A-Z0-9]{5}-){3}[A-Z0-9]{5}$/);
  await expect(page.getByRole('button', { name: 'Abrir o NexoOS' })).toBeDisabled();
  await page.getByRole('checkbox', { name: /Guardei este código/ }).click();
  await page.getByRole('button', { name: 'Abrir o NexoOS' }).click();
  await expect(account(name)).toBeVisible();
  return code!;
}

async function postWithCsrf(endpoint: string, data: object) {
  const csrf = (await page.context().cookies()).find(cookie => cookie.name === 'XSRF-TOKEN');
  expect(csrf).toBeTruthy();
  return page.request.post(endpoint, { headers: { 'X-XSRF-TOKEN': decodeURIComponent(csrf!.value) }, data });
}

test('cadastro, código de recuperação, conta salva, e-mail repetido, logout e login', async () => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Criar sua conta' })).toBeVisible();
  await expect(page.getByText(/apple/i)).toHaveCount(0);
  // Sem credenciais nesta instalação, o Google não pode aparecer como opção morta.
  await expect(page.getByRole('button', { name: /google/i })).toHaveCount(0);
  await page.getByRole('button', { name: 'Criar conta' }).click();
  await expect(field('E-mail')).toHaveAccessibleDescription(/e-mail válido/);
  await field('Nome da conta').fill('Pessoa E2E');
  await field('E-mail').fill(username);
  await field('Senha').fill(password);
  await field('Confirmar senha').fill(password);
  await writeFromUI('/api/auth/register', () => page.getByRole('button', { name: 'Criar conta' }).click());
  recoveryCode = await keepRecoveryCode();
  const status = await read('/api/auth/status');
  expect(status).toMatchObject({ configured: true, authenticated: true });
  await logout();
  // Lembrada por padrão: volta como conta salva, que entra sem senha.
  await expect(page.getByRole('heading', { name: 'Escolha uma conta' })).toBeVisible();
  expect(await read('/api/auth/status')).toMatchObject({ configured: true, authenticated: false });
  expect((await page.request.get('/api/tasks')).status()).toBe(401);
  // Outro cadastro com o mesmo e-mail é recusado no HTTP real, com CSRF válido.
  const repeated = await postWithCsrf('/api/auth/register', { username, displayName: 'Repetida', password: randomUUID() });
  expect(repeated.status()).toBe(400);
  expect((await repeated.json()).message).toContain('Já existe uma conta');
  await writeFromUI(`/api/auth/saved-accounts/${status.user.id}/login`,
    () => page.getByRole('button', { name: 'Entrar como Pessoa E2E' }).click());
  await expect(account()).toBeVisible();
  await logout();
  await toLogin();
  await field('E-mail ou usuário').fill(username);
  await field('Senha').fill(randomUUID());
  await page.getByRole('button', { name: 'Entrar', exact: true }).click();
  await expect(page.getByRole('main').getByRole('alert')).toBeVisible();
  await field('Senha').fill(password);
  await writeFromUI('/api/auth/login', () => page.getByRole('button', { name: 'Entrar', exact: true }).click());
  await expect(account()).toBeVisible();
  await page.reload();
  await expect(account()).toBeVisible();
});

test('recuperação de senha troca a senha e invalida o código usado', async () => {
  await logout();
  const next = randomUUID() + 'Bb2!';
  const recover = async (code: string) => {
    await toLogin();
    await page.getByRole('button', { name: 'Esqueci minha senha' }).click();
    await field('E-mail ou usuário').fill(username);
    await field('Código de recuperação').fill(code);
    await field('Senha').fill(next);
    await field('Confirmar senha').fill(next);
  };
  await recover(recoveryCode);
  await writeFromUI('/api/auth/recover', () => page.getByRole('button', { name: 'Trocar senha' }).click());
  const renewed = await keepRecoveryCode();
  expect(renewed).not.toBe(recoveryCode);
  await logout();
  await recover(recoveryCode);
  await page.getByRole('button', { name: 'Trocar senha' }).click();
  await expect(page.getByRole('main').getByRole('alert')).toBeVisible();
  await page.getByRole('button', { name: 'Voltar', exact: true }).click();
  await toLogin();
  await field('E-mail ou usuário').fill(username);
  await field('Senha').fill(next);
  await writeFromUI('/api/auth/login', () => page.getByRole('button', { name: 'Entrar', exact: true }).click());
  await expect(account()).toBeVisible();
});

test('formulário com vidro: teclado preso no diálogo, seleção, data e exclusão', async () => {
  await navigate('Tarefas');
  await page.getByRole('button', { name: 'Nova Tarefa', exact: true }).click();
  const dialog = page.getByRole('dialog');
  for (let i = 0; i < 14; i++) {
    await page.keyboard.press('Tab');
    expect(await dialog.evaluate(node => node.contains(document.activeElement))).toBe(true);
  }
  await dialog.getByPlaceholder(/Ex: Refatorar/).fill('E2E com prazo');
  await choose('Prioridade', 'Urgente');
  await dialog.getByRole('switch', { name: 'Data de vencimento' }).click();
  const saved = await writeFromUI('/api/tasks', () => dialog.locator('button[type=submit]').click());
  expect(saved).toMatchObject({ priority: 'URGENT', dueDate: expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/) });
  await expect(dialog).toBeHidden();
  const deleted = page.waitForResponse(r => r.url().endsWith(`/api/tasks/${saved.id}`) && r.request().method() === 'DELETE');
  await page.getByRole('button', { name: /Excluir/ }).first().click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Confirmar' }).click();
  expect((await deleted).ok()).toBe(true);
  // A confirmação ainda recebe os cliques enquanto fecha.
  await expect(page.getByRole('alertdialog')).toBeHidden();

  await navigate('Hábitos');
  const habit = await create('Novo Hábito', '/api/habits', [[/Ex: Ler documentação/, 'E2E hábito descartado']]);
  await page.getByRole('button', { name: /Excluir/ }).first().click();
  const gone = page.waitForResponse(r => r.url().endsWith(`/api/habits/${habit.id}`) && r.request().method() === 'DELETE');
  const thumb = (await page.getByRole('alertdialog').getByRole('slider').boundingBox())!;
  await page.mouse.move(thumb.x + 20, thumb.y + thumb.height / 2);
  await page.mouse.down();
  await page.mouse.move(thumb.x + 600, thumb.y + thumb.height / 2, { steps: 25 });
  await page.mouse.up();
  expect((await gone).ok()).toBe(true);
  await expect(page.getByRole('alertdialog')).toBeHidden();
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
  await choose('Tipo de vínculo', 'Projeto');
  await choose('Item para vincular', names.project);
  await page.getByRole('button', { name: 'Vincular', exact: true }).click();
  const note = await writeFromUI('/api/notes', () => page.getByRole('button', { name: 'Salvar Nota' }).click());
  await writeFromUI(`/api/notes/${note.id}/favorite`, () => page.getByRole('button', { name: 'Favoritar', exact: true }).click(), 'PATCH');
  const saved = await read(`/api/notes/${note.id}`);
  expect(saved.isFavorite).toBe(true);
  expect(saved.tags).toContain('e2e-tag');
  expect(saved.relations).toEqual(expect.arrayContaining([expect.objectContaining({ targetType: 'PROJECT' })]));
  await page.getByRole('button', { name: 'Favoritas', exact: true }).click();
  await expect(page.getByRole('heading', { name: names.note, exact: true })).toBeVisible();
  const downloadPromise = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Mais ações da nota' }).click();
  await page.getByRole('menuitem', { name: 'Exportar Markdown' }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toMatch(/\.md$/);
  const markdown = await readFile((await download.path())!, 'utf8');
  expect(markdown).toContain(names.note);
  expect(markdown).toContain('Ação com café e **Markdown**.');
  await page.getByRole('button', { name: 'Mais ações da nota' }).click();
  await writeFromUI(`/api/notes/${note.id}/create-task`, () => page.getByRole('menuitem', { name: 'Criar tarefa' }).click());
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
  await expect(page.getByRole('button', { name: 'Adicionar etapa', exact: true })).toBeVisible();
  for (const title of ['E2E leitura', 'E2E prática']) {
    await create('Adicionar etapa', `/api/dev/study-tracks/${track.id}/steps`, [[/ex: Ler documentação oficial/, title]]);
    await expect(page.getByRole('checkbox', { name: title })).toBeVisible();
  }
  const saved = await read(`/api/dev/study-tracks/${track.id}`);
  expect(saved.steps.map((step: { title: string }) => step.title)).toEqual(['E2E leitura', 'E2E prática']);
  await writeFromUI(`/api/dev/study-tracks/${track.id}/steps/${saved.steps[0].id}/toggle`, () => page.getByRole('checkbox', { name: 'E2E leitura' }).click(), 'PATCH');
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
    if (await dialog.count()) { await page.keyboard.press('Escape'); await expect(dialog).toHaveCount(0); }
  }
});

test('segunda conta: dados separados, configurações e troca sem senha', async () => {
  const second = 'segunda.e2e@exemplo.com';
  await openAccountMenu();
  await page.getByRole('menuitem', { name: 'Trocar de conta' }).click();
  await expect(page.getByRole('tab', { name: 'Contas', selected: true })).toBeVisible();
  await writeFromUI('/api/auth/logout', () => page.getByRole('button', { name: 'Criar outra conta' }).click());
  await expect(page.getByRole('heading', { name: 'Nova conta' })).toBeVisible();
  await field('Nome da conta').fill('Segunda E2E');
  await field('E-mail').fill(second);
  await field('Senha').fill(password);
  await field('Confirmar senha').fill(password);
  await writeFromUI('/api/auth/register', () => page.getByRole('button', { name: 'Criar conta' }).click());
  await keepRecoveryCode('Segunda E2E');
  // Nada da primeira conta aparece na segunda.
  expect(await read('/api/tasks')).toEqual([]);
  expect(await read('/api/notes')).toEqual([]);
  await navigate('Tarefas');
  await expect(page.getByText(names.task, { exact: true })).toHaveCount(0);

  await openAccountMenu('Segunda E2E');
  await page.getByRole('menuitem', { name: 'Configurações' }).click();
  await expect(page.getByRole('heading', { name: 'Configurações', level: 1 })).toBeVisible();
  for (const tab of ['Senha e segurança', 'Preferências', 'Notificações', 'Contas', 'Perfil']) {
    await page.getByRole('tab', { name: tab }).click();
    await expect(page.getByRole('tab', { name: tab, selected: true })).toBeVisible();
  }

  await page.getByRole('tab', { name: 'Contas' }).click();
  await writeFromUI(/\/api\/auth\/saved-accounts\/\d+\/login/, () => page.getByRole('button', { name: 'Trocar para Pessoa E2E' }).click());
  await expect(account()).toBeVisible();
  expect((await read('/api/tasks')).length).toBeGreaterThan(0);
});
