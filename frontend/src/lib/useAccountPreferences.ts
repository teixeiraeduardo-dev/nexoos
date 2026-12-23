import { useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import { applyAccountPreferences, readAccountPreferences, type AccountPreferences } from './accountPreferences';
import { accountApi } from './api';

/** Lê e grava as preferências da conta conectada. A tela muda na hora; o servidor confirma em seguida. */
export function useAccountPreferences() {
  const { user, updateUser } = useAuth();
  const preferences = readAccountPreferences(user);
  const update = useCallback(async (change: Partial<AccountPreferences>) => {
    if (!user) return;
    const next = { ...readAccountPreferences(user), ...change };
    const optimistic = { ...user, preferences: JSON.stringify(next) };
    updateUser(optimistic);
    applyAccountPreferences(optimistic);
    try {
      updateUser(await accountApi.savePreferences(next));
    } catch (error) {
      updateUser(user);
      applyAccountPreferences(user);
      throw error;
    }
  }, [user, updateUser]);
  return [preferences, update] as const;
}
