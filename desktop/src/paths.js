// Onde ficam os dados, conforme a forma de instalação.
const path = require('node:path');

/** Família do pacote (nome_editor), lida da pasta de instalação: nome_versão_arquitetura_recurso_editor. */
function packageFamily(executable) {
  for (const folder of path.win32.normalize(executable).split('\\')) {
    const match = /^([\w.-]+?)_\d+(?:\.\d+){3}_\w+?_[^_]*_([a-z0-9]{13})$/i.exec(folder);
    if (match) return `${match[1]}_${match[2]}`;
  }
  return null;
}

/**
 * Instalador: %LOCALAPPDATA%\NexoOS, que sobrevive à desinstalação.
 * Microsoft Store: a pasta própria do pacote. Em %LOCALAPPDATA%\NexoOS, o Windows desviaria só os arquivos novos e
 * alteraria no lugar os que já existissem, o que dividiria em dois o banco de quem também usa o instalador.
 */
function dataFolder({ store, executable, local, override }) {
  if (override) return override;
  if (!store) return path.join(local, 'NexoOS');
  const family = packageFamily(executable);
  // Sem a família não há pasta segura: escolher outra mostraria um NexoOS vazio, como se os dados tivessem sumido.
  if (!family) throw new Error(`Não foi possível identificar o pacote da Microsoft Store em ${executable}.`);
  return path.join(local, 'Packages', family, 'LocalState', 'NexoOS');
}

module.exports = { dataFolder, packageFamily };
