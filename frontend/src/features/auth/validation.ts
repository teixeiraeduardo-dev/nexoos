import type { ApiError } from '../../types/auth';

export type FieldErrors = Record<string, string>;

const emailPattern = /^[a-z0-9_.+-]+@[a-z0-9-]+(\.[a-z0-9-]+)+$/i;

export const isEmail = (value: string) => emailPattern.test(value.trim());

export function passwordErrors(password: string, confirmation: string): FieldErrors {
  const errors: FieldErrors = {};
  if (password.length < 8) errors.password = 'A senha precisa de pelo menos 8 caracteres.';
  if (password !== confirmation) errors.confirmation = 'As senhas não são iguais.';
  return errors;
}

/** Separa o que o servidor recusou entre campos do formulário e uma mensagem geral. */
export function readFailure(failure: unknown, fields: string[], fallback: string): { fields: FieldErrors; general: string | null } {
  const error = failure as Partial<ApiError> | undefined;
  const entries = Object.entries(error?.validationErrors ?? {});
  const known = Object.fromEntries(entries.filter(([name]) => fields.includes(name)));
  if (Object.keys(known).length) return { fields: known, general: null };
  return { fields: {}, general: entries[0]?.[1] ?? error?.message ?? fallback };
}
