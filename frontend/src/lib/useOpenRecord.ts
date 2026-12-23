import { useEffect, useRef } from 'react';

/** Opens a search result after the view's initial lists have loaded. */
export function useOpenRecord<T>(id: number | undefined, loading: boolean, load: (id: number) => Promise<T>, open: (record: T) => void) {
  const opened = useRef<number | undefined>(undefined);
  const callback = useRef(open);
  callback.current = open;
  useEffect(() => {
    if (!id || loading || opened.current === id) return;
    let cancelled = false;
    load(id).then(record => {
      if (!cancelled) {
        opened.current = id;
        callback.current(record);
      }
    }).catch(() => {
      if (!cancelled) window.dispatchEvent(new CustomEvent('nexoos:error', {
        detail: 'Não foi possível abrir o resultado. Ele pode ter sido excluído. Tente pesquisar novamente.',
      }));
    });
    return () => { cancelled = true; };
  }, [id, loading, load]);
}
