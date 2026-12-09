// The write half of spoke orientation. Essentials used to only READ orientation;
// these pin the shape the server actually wants and the silence a failed write
// owes the person, because a Stance Max carries ~60 spokes and a visible error
// on every one would be its own bug.
import { describe, it, expect, vi, afterEach, beforeEach } from 'vitest';

vi.mock('./auth', () => ({ apiFetch: vi.fn(), publicFetch: vi.fn() }));

import { apiFetch } from './auth';
import { putSpokeOrientation } from './compass';

// vi.fn()s made by vi.mock keep their call history across tests; restoreAllMocks does
// not clear it. Without this, bodyOf() reads the previous test's call.
beforeEach(() => vi.clearAllMocks());
afterEach(() => vi.restoreAllMocks());

const bodyOf = () => JSON.parse(apiFetch.mock.calls[0][1].body);

describe('putSpokeOrientation', () => {
  it('wraps items and converts them to snake_case', async () => {
    apiFetch.mockResolvedValue({ ok: true, json: async () => [] });
    await putSpokeOrientation([{ topicId: 't1', inverted: true }]);
    expect(apiFetch).toHaveBeenCalledWith('/compass/orientation', expect.objectContaining({ method: 'PUT' }));
    expect(bodyOf()).toEqual({ items: [{ topic_id: 't1', inverted: true }] });
  });

  it('survives the hard navigation to Compass', async () => {
    // Results.jsx sends the person to Compass with window.location.assign. apiFetch is
    // async, so the PUT is still in flight when the document unloads, and without
    // keepalive the browser may abort it — losing the flip on the exact cross-app
    // journey this feature exists to make consistent. Nothing would log.
    apiFetch.mockResolvedValue({ ok: true, json: async () => [] });
    await putSpokeOrientation([{ topicId: 't1', inverted: true }]);
    expect(apiFetch.mock.calls[0][1]).toEqual(expect.objectContaining({ keepalive: true }));
  });

  it('sends an explicit false rather than omitting the topic', async () => {
    // Absence means "the seed decides", and the seed may say true. An un-flip
    // has to be a real stored false or it reverts on the next load.
    apiFetch.mockResolvedValue({ ok: true, json: async () => [] });
    await putSpokeOrientation([{ topicId: 't1', inverted: false }]);
    expect(bodyOf()).toEqual({ items: [{ topic_id: 't1', inverted: false }] });
  });

  it('sends nothing when there is nothing to send', async () => {
    await putSpokeOrientation([]);
    await putSpokeOrientation(null);
    expect(apiFetch).not.toHaveBeenCalled();
  });

  it('does not throw when the request fails', async () => {
    const err = vi.spyOn(console, 'error').mockImplementation(() => {});
    apiFetch.mockResolvedValue({ ok: false, status: 500 });
    await expect(putSpokeOrientation([{ topicId: 't1', inverted: true }])).resolves.toBeUndefined();
    expect(err).toHaveBeenCalled();
  });

  it('does not throw when apiFetch returns null', async () => {
    // apiFetch returns null on the 401 path, having already redirected.
    vi.spyOn(console, 'error').mockImplementation(() => {});
    apiFetch.mockResolvedValue(null);
    await expect(putSpokeOrientation([{ topicId: 't1', inverted: true }])).resolves.toBeUndefined();
  });

  it('does not throw on a network error', async () => {
    const err = vi.spyOn(console, 'error').mockImplementation(() => {});
    apiFetch.mockRejectedValue(new Error('offline'));
    await expect(putSpokeOrientation([{ topicId: 't1', inverted: true }])).resolves.toBeUndefined();
    expect(err).toHaveBeenCalled();
  });
});
