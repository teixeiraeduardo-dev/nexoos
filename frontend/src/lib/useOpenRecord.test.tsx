import { renderHook, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { useOpenRecord } from './useOpenRecord';

describe('search result navigation', () => {
  it('loads the selected record after the list and does not reopen a dismissed editor', async () => {
    const load = vi.fn().mockResolvedValue({ id: 42, title: 'Selected' });
    const open = vi.fn();
    const { rerender } = renderHook(({ loading }) => useOpenRecord(42, loading, load, open), { initialProps: { loading: true } });
    expect(load).not.toHaveBeenCalled();
    rerender({ loading: false });
    await waitFor(() => expect(open).toHaveBeenCalledWith({ id: 42, title: 'Selected' }));
    rerender({ loading: true });
    rerender({ loading: false });
    expect(load).toHaveBeenCalledTimes(1);
  });
});
