import { describe, it, expect, vi, beforeEach } from 'vitest';
import { sharedRequest, clearSharedRequests } from './sharedRequest';

beforeEach(() => clearSharedRequests());

describe('sharedRequest', () => {
  it('sends one request for callers that share a key', async () => {
    const load = vi.fn(async () => ['a']);
    const [x, y] = await Promise.all([sharedRequest('k', load), sharedRequest('k', load)]);
    expect(x).toEqual(['a']);
    expect(y).toBe(x);
    expect(load).toHaveBeenCalledTimes(1);
  });

  it('tries again after a failed request', async () => {
    const load = vi.fn().mockRejectedValueOnce(new Error('down')).mockResolvedValueOnce('ok');
    await expect(sharedRequest('k', load)).rejects.toThrow('down');
    await expect(sharedRequest('k', load)).resolves.toBe('ok');
    expect(load).toHaveBeenCalledTimes(2);
  });
});
