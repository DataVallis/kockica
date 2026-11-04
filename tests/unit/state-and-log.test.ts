import { buildLogRecord, sendLogRecord } from '../../src/log';
import { consentAction, toState } from '../../src/state';
import type { CategoryName } from '../../src/types';

const offered: CategoryName[] = ['necessary', 'analytics', 'marketing'];

describe('consentAction', () => {
  it.each([
    [['necessary'], 'reject_all'],
    [[], 'reject_all'],
    [['necessary', 'analytics', 'marketing'], 'accept_all'],
    [['necessary', 'analytics'], 'custom'],
    [['necessary', 'marketing'], 'custom'],
  ])('accepted %j → %s', (accepted, expected) => {
    expect(consentAction(offered, accepted)).toBe(expected);
  });

  it('treats a site with only necessary cookies as accept_all', () => {
    expect(consentAction(['necessary'], ['necessary'])).toBe('accept_all');
  });
});

const cookie = {
  consentId: '3c0c1e2a-0000-4000-8000-000000000001',
  revision: 2,
  categories: ['necessary', 'analytics', 'unknown'],
  languageCode: 'sl',
  lastConsentTimestamp: '2026-11-04T09:00:00.000Z',
};

describe('toState', () => {
  it('splits offered categories into accepted and rejected and ignores unknown ones', () => {
    const s = toState(offered, cookie);
    expect(s.accepted).toEqual(['necessary', 'analytics']);
    expect(s.rejected).toEqual(['marketing']);
    expect(s.action).toBe('custom');
    expect(s.revision).toBe(2);
  });

  it('always counts necessary as accepted, even if the cookie omits it', () => {
    expect(toState(offered, { ...cookie, categories: [] }).accepted).toEqual(['necessary']);
  });
});

describe('consent log', () => {
  const state = toState(offered, cookie);

  it('builds a record without query string, hash or personal data', () => {
    const record = buildLogRecord('beachrex', state, { origin: 'https://beachrex.com', pathname: '/plaze/piran' });
    expect(record).toEqual({
      siteId: 'beachrex',
      consentId: cookie.consentId,
      revision: 2,
      action: 'custom',
      accepted: ['necessary', 'analytics'],
      rejected: ['marketing'],
      language: 'sl',
      page: 'https://beachrex.com/plaze/piran',
      timestamp: '2026-11-04T09:00:00.000Z',
      sdkVersion: '0.1.0',
    });
    expect(Object.keys(record)).not.toContain('ip');
    expect(Object.keys(record)).not.toContain('userAgent');
  });

  it('sends with sendBeacon as text/plain (no CORS preflight)', async () => {
    const beacon = vi.fn(() => true);
    vi.stubGlobal('navigator', { sendBeacon: beacon });
    const record = buildLogRecord('demo', state, { origin: 'https://x.si', pathname: '/' });
    expect(sendLogRecord('https://log.example/v1', record)).toBe(true);
    expect(beacon).toHaveBeenCalledTimes(1);
    const [url, blob] = beacon.mock.calls[0] as unknown as [string, Blob];
    expect(url).toBe('https://log.example/v1');
    expect(blob.type).toBe('text/plain;charset=utf-8');
    expect(JSON.parse(await blob.text())).toEqual(record);
    vi.unstubAllGlobals();
  });

  it('never throws if sending fails', () => {
    vi.stubGlobal('navigator', {
      sendBeacon: () => {
        throw new Error('blocked');
      },
    });
    vi.stubGlobal('fetch', undefined);
    const record = buildLogRecord('demo', state, { origin: 'https://x.si', pathname: '/' });
    expect(() => sendLogRecord('https://log.example/v1', record)).not.toThrow();
    expect(sendLogRecord('https://log.example/v1', record)).toBe(false);
    vi.unstubAllGlobals();
  });
});
