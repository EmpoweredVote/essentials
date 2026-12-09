/**
 * Tests for the profile's one-shot loader: which requests it sends for which office, and that one failed
 * part never sinks the rest.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

const api = vi.hoisted(() => ({
  fetchJudicialRecord: vi.fn(),
  fetchFullRecord: vi.fn(),
  fetchLegalDonorActivity: vi.fn(),
}));
const compass = vi.hoisted(() => ({
  fetchPoliticianAnswers: vi.fn(),
  fetchResearchStates: vi.fn(),
  sharedLenses: vi.fn(),
  sharedPoliticiansWithStances: vi.fn(),
}));
const councilVotes = vi.hoisted(() => ({ fetchCouncilVotes: vi.fn() }));
const finance = vi.hoisted(() => ({ loadFinanceSummary: vi.fn() }));

vi.mock('./api', () => api);
vi.mock('./auth', () => ({ apiFetch: vi.fn(async () => ({ ok: true, json: async () => [] })) }));
vi.mock('./compass', () => compass);
vi.mock('./councilVotes', () => councilVotes);
vi.mock('../components/CampaignFinance/hooks/useCampaignFinance', () => finance);

import { isLegalOffice, compassKind, loadProfileCore, loadProfileSections, RECORD_DEADLINE_MS } from './profileLoad';

beforeEach(() => {
  vi.clearAllMocks();
  api.fetchJudicialRecord.mockResolvedValue({ evaluations: [] });
  api.fetchFullRecord.mockResolvedValue({ bills: [] });
  api.fetchLegalDonorActivity.mockResolvedValue({ firms: [] });
  compass.fetchPoliticianAnswers.mockResolvedValue([{ topic_id: 't1', value: 3 }]);
  compass.fetchResearchStates.mockResolvedValue([]);
  compass.sharedLenses.mockResolvedValue([]);
  compass.sharedPoliticiansWithStances.mockResolvedValue(['p1']);
  councilVotes.fetchCouncilVotes.mockResolvedValue({ votes: [], total: 0 });
  finance.loadFinanceSummary.mockResolvedValue({ id: 'p1', cycle: '2026', summary: {} });
});

describe('isLegalOffice', () => {
  it('covers judges, justices and prosecutors', () => {
    expect(isLegalOffice({ district_type: 'JUDICIAL' })).toBe(true);
    expect(isLegalOffice({ office_title: 'District Attorney' })).toBe(true);
    expect(isLegalOffice({ office_title: 'Supreme Court Justice' })).toBe(true);
    expect(isLegalOffice({ office_title: 'County Treasurer', district_type: 'COUNTY' })).toBe(false);
  });
});

describe('compassKind', () => {
  it('is none for an administrative office, judicial for courts, card otherwise', () => {
    expect(compassKind({ policy_engagement_level: 'none' })).toBe('none');
    expect(compassKind({ district_type: 'NATIONAL_JUDICIAL' })).toBe('judicial');
    expect(compassKind({ district_type: 'STATE_LOWER' })).toBe('card');
  });
});

describe('loadProfileCore', () => {
  it('keeps the judicial record only for a legal office', async () => {
    const out = await loadProfileCore('p1', Promise.resolve({ district_type: 'STATE_LOWER' }));
    expect(out.judicialRecord).toBeNull();
    expect(out.record).toEqual({ bills: [] });
  });

  it('shows the page without a record when the record fails', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    api.fetchFullRecord.mockRejectedValue(new Error('down'));
    const out = await loadProfileCore('p1', Promise.resolve({}));
    expect(out.record).toBeNull();
  });

  it('rejects when the person cannot be loaded', async () => {
    await expect(loadProfileCore('p1', Promise.reject(new Error('404')))).rejects.toThrow('404');
  });

  // 🔴 THE BLANK-PAGE BUG. Profile.jsx shows a bare spinner until loadProfileCore resolves, and
  // `fetchFullRecord` fans out to six calls including the paginated council record. Measured on
  // essentials CI 2026-12-09: council-record took 15,413 ms while every other call on the same
  // profile answered in 28-300 ms, so the whole page was still a spinner at the 15 s limit.
  // A request that never settles is the only thing that can do this -- a rejection already falls
  // back to null above -- so the fix is a deadline, not another catch.
  describe('when the record stalls', () => {
    beforeEach(() => { vi.useFakeTimers(); });
    afterEach(() => { vi.useRealTimers(); });

    it('shows the page without the record instead of hanging on it', async () => {
      api.fetchFullRecord.mockReturnValue(new Promise(() => {})); // never settles
      const core = loadProfileCore('p1', Promise.resolve({}));
      await vi.advanceTimersByTimeAsync(RECORD_DEADLINE_MS);
      const out = await core;
      expect(out.id).toBe('p1');
      expect(out.record).toBeNull();
    });

    // Giving up on the wait must not mean giving up on the record: it arrives in place.
    it('hands back the still-running request so the record can arrive late', async () => {
      let land;
      api.fetchFullRecord.mockReturnValue(new Promise((resolve) => { land = resolve; }));
      const core = loadProfileCore('p1', Promise.resolve({}));
      await vi.advanceTimersByTimeAsync(RECORD_DEADLINE_MS);
      const out = await core;
      expect(out.lateRecord).toBeInstanceOf(Promise);
      land({ bills: ['HB1'] });
      await expect(out.lateRecord).resolves.toEqual({ bills: ['HB1'] });
    });

    // The deadline must not fire on a record that is merely slow. A profile opened right after a
    // results page measured 4-7 s on production (see e2e/support.js), so a tight budget would
    // start dropping records that were going to load fine.
    it('waits out a slow record rather than dropping it', async () => {
      api.fetchFullRecord.mockReturnValue(
        new Promise((resolve) => { setTimeout(() => resolve({ bills: ['slow'] }), 7_000); }),
      );
      const core = loadProfileCore('p1', Promise.resolve({}));
      await vi.advanceTimersByTimeAsync(7_000);
      const out = await core;
      expect(out.record).toEqual({ bills: ['slow'] });
      expect(out.lateRecord).toBeNull();
    });
  });

  it('leaves lateRecord null when the record arrives on time', async () => {
    const out = await loadProfileCore('p1', Promise.resolve({}));
    expect(out.record).toEqual({ bills: [] });
    expect(out.lateRecord).toBeNull();
  });
});

describe('loadProfileSections', () => {
  it('loads the compass for a compass office, with the quotes started alongside', async () => {
    const warmQuotes = vi.fn(async () => []);
    const out = await loadProfileSections('p1', Promise.resolve({ district_type: 'LOCAL' }), { warmQuotes });
    expect(out.compass).toEqual({ id: 'p1', answers: [{ topic_id: 't1', value: 3 }], researchStates: [] });
    expect(warmQuotes).toHaveBeenCalledTimes(1);
    expect(out.legalDonor).toBeNull();
    expect(api.fetchLegalDonorActivity).not.toHaveBeenCalled();
  });

  it('gives null answers to someone with no stances', async () => {
    compass.sharedPoliticiansWithStances.mockResolvedValue(['someone-else']);
    const out = await loadProfileSections('p1', Promise.resolve({ district_type: 'LOCAL' }));
    expect(out.compass.answers).toBeNull();
  });

  it('skips the compass for an administrative office', async () => {
    const out = await loadProfileSections('p1', Promise.resolve({ policy_engagement_level: 'none' }));
    expect(out.compass).toBeNull();
    expect(compass.fetchResearchStates).not.toHaveBeenCalled();
  });

  it('loads legal-donor activity for a legal office', async () => {
    const out = await loadProfileSections('p1', Promise.resolve({ district_type: 'JUDICIAL' }));
    expect(out.legalDonor).toEqual({ id: 'p1', data: { firms: [] } });
    expect(out.compass).toBeNull();
  });

  it('reports a failed council-votes page instead of rejecting', async () => {
    councilVotes.fetchCouncilVotes.mockRejectedValue(new Error('500'));
    const out = await loadProfileSections('p1', Promise.resolve({}));
    expect(out.councilVotes).toEqual({ id: 'p1', data: null, error: '500' });
  });

  it('still loads the sections when the person fails', async () => {
    const out = await loadProfileSections('p1', Promise.reject(new Error('404')));
    expect(out.compass).toBeNull();
    expect(out.finance).toEqual({ id: 'p1', cycle: '2026', summary: {} });
  });
});
