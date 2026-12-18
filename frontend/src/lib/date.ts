/** Date-only values use the user's local calendar, never a UTC conversion. */
export function localDate(date = new Date()): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

/** Mostra AAAA-MM-DD como "18 de dez.", com o ano quando não é o atual. */
export function formatDay(value: string, today = new Date()): string {
  const [year, month, day] = value.split('-').map(Number);
  if (!year || !month || !day) return value;
  return new Date(year, month - 1, day).toLocaleDateString('pt-BR', {
    day: 'numeric', month: 'short', year: year === today.getFullYear() ? undefined : 'numeric',
  });
}
