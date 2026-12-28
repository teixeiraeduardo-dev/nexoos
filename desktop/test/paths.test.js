const assert = require('node:assert/strict');
const { test } = require('node:test');
const { dataFolder } = require('../src/paths');

const local = 'C:\\Users\\João\\AppData\\Local';
const installed = 'C:\\Program Files\\WindowsApps\\12345Editor.NexoOS_1.1.1.0_x64__8wekyb3d8bbwe\\app\\NexoOS.exe';

test('o instalador mantém a pasta de dados de sempre', () => {
  assert.equal(dataFolder({ store: false, executable: 'C:\\Programs\\NexoOS\\NexoOS.exe', local }), `${local}\\NexoOS`);
});

test('a versão da Store usa a pasta do pacote, igual em todas as versões', () => {
  const expected = `${local}\\Packages\\12345Editor.NexoOS_8wekyb3d8bbwe\\LocalState\\NexoOS`;
  assert.equal(dataFolder({ store: true, executable: installed, local }), expected);
  assert.equal(dataFolder({ store: true, executable: installed.replace('1.1.1.0', '2.0.10.0'), local }), expected);
});

test('sem identificar o pacote, não abre em outra pasta', () => {
  assert.throws(() => dataFolder({ store: true, executable: 'C:\\NexoOS\\NexoOS.exe', local }), /Microsoft Store/);
});

test('a pasta indicada para testes prevalece', () => {
  assert.equal(dataFolder({ store: true, executable: installed, local, override: 'D:\\teste' }), 'D:\\teste');
});
