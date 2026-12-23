import { afterEach, describe, expect, it, vi } from 'vitest';
import { apiFetch } from './api';

afterEach(() => { vi.unstubAllGlobals(); document.cookie = 'XSRF-TOKEN=; Max-Age=0'; });

describe('HTTP client', () => {
  it('reports network failures and session expiration', async () => {
    const error = vi.fn(), expired = vi.fn();
    window.addEventListener('nexoos:error', error);
    window.addEventListener('nexoos:session-expired', expired);
    vi.stubGlobal('fetch', vi.fn().mockRejectedValueOnce(new TypeError('Offline'))
      .mockResolvedValueOnce(new Response('{}', { status: 401, headers: { 'Content-Type': 'application/json' } })));
    await expect(apiFetch('/api/tasks')).rejects.toMatchObject({ status: 0 });
    expect(error).toHaveBeenCalledTimes(1);
    await expect(apiFetch('/api/tasks')).rejects.toBeDefined();
    expect(expired).toHaveBeenCalledTimes(1);
    window.removeEventListener('nexoos:error', error);
    window.removeEventListener('nexoos:session-expired', expired);
  });
  it('obtains CSRF before the first write and sends the cookie token in its header', async () => {
    const token = crypto.randomUUID();
    const fetch = vi.fn().mockImplementationOnce(async () => {
      document.cookie = `XSRF-TOKEN=${token}`;
      return new Response('{}', { headers: { 'Content-Type': 'application/json' } });
    }).mockResolvedValueOnce(new Response('{}', { headers: { 'Content-Type': 'application/json' } }));
    vi.stubGlobal('fetch', fetch);
    await apiFetch('/api/auth/login', { method: 'POST', body: '{}' });
    expect(fetch.mock.calls[0][0]).toBe('/api/auth/status');
    expect(fetch.mock.calls[1][1].headers.get('X-XSRF-TOKEN')).toBe(token);
    expect(fetch.mock.calls[1][1].credentials).toBe('include');
  });
});
