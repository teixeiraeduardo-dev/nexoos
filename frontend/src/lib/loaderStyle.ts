import { preloaderStyles, type PreloaderStyle } from '../components/effects/Preloader';
import { readPreference, savePreference } from './preferences';

/** Chave nova desde que a palavra que gira virou o padrão: a escolha feita entre os estilos antigos não a esconde. */
const key = 'nexoos:loading-screen';

/** Estilo da tela de carregamento deste computador. */
export function readLoaderStyle(): PreloaderStyle {
  const saved = readPreference(key) as PreloaderStyle | null;
  return saved && preloaderStyles.includes(saved) ? saved : 'words';
}

export function saveLoaderStyle(style: PreloaderStyle) {
  savePreference(key, style);
}
