const key = 'nexoos:auth-step';
export type AuthStep = 'login' | 'signup';

/** Pede que a próxima tela de entrada abra direto no login ou no cadastro (trocar ou criar conta). */
export function openAuthAt(step: AuthStep) {
  try { sessionStorage.setItem(key, step); } catch { /* Armazenamento indisponível. */ }
}

/** Lê o pedido sem apagá-lo (o React pode chamar o inicializador duas vezes). */
export function peekAuthStep(): AuthStep | null {
  try {
    const step = sessionStorage.getItem(key);
    return step === 'login' || step === 'signup' ? step : null;
  } catch {
    return null;
  }
}

export function clearAuthStep() {
  try { sessionStorage.removeItem(key); } catch { /* Armazenamento indisponível. */ }
}
