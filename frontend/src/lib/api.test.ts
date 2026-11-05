import { afterEach, describe, expect, it, vi } from 'vitest';
import { apiFetch } from './api';

afterEach(() => { vi.unstubAllGlobals(); document.cookie = 'XSRF-TOKEN=; Max-Age=0'; });

describe('HTTP client', () => {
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
