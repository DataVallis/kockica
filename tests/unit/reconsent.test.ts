import { resolveConfig, withDetected } from '../../src/config';
import { buildLogRecord } from '../../src/log';
import { mergeSeen, readSeen, unseenCategories } from '../../src/reconsent';

describe('re-consent bookkeeping (ADR-025)', () => {
  it('reads the categories the visitor has seen from the cookie data', () => {
    expect(readSeen({ offered: ['necessary', 'analytics'] })).toEqual(['necessary', 'analytics']);
  });

  it('treats a cookie without that list (written by 0.4 or older) as unknown', () => {
    expect(readSeen(undefined)).toBeUndefined();
    expect(readSeen({})).toBeUndefined();
    expect(readSeen({ offered: 'analytics' })).toBeUndefined();
    expect(readSeen({ offered: [1, 2] })).toBeUndefined();
  });

  it('finds offered categories the visitor has not seen', () => {
    expect(unseenCategories(['necessary', 'analytics', 'marketing'], ['necessary', 'analytics'])).toEqual(['marketing']);
    expect(unseenCategories(['necessary', 'analytics'], ['necessary', 'analytics', 'marketing'])).toEqual([]);
  });

  it('never asks a pre-0.5 cookie again just because of the upgrade', () => {
    expect(unseenCategories(['necessary', 'analytics', 'marketing'], undefined)).toEqual([]);
  });

  it('remembers every category ever shown, so none is asked about twice', () => {
    expect(mergeSeen(['necessary', 'marketing'], ['necessary', 'analytics'])).toEqual(['necessary', 'marketing', 'analytics']);
    expect(mergeSeen(undefined, ['necessary'])).toEqual(['necessary']);
  });
});

describe('Google Tag Manager offers every category', () => {
  const base = resolveConfig({ siteId: 's', controller: { name: 'Example Ltd.' }, policyUrl: '/p' });

  it('adds functional, analytics and marketing when GTM is on the page', () => {
    expect(withDetected(base, ['gtm']).categories).toEqual(['functional', 'analytics', 'marketing']);
  });

  it('can be switched off', () => {
    const off = resolveConfig({ siteId: 's', controller: { name: 'X' }, policyUrl: '/p', gtmOffersAllCategories: false });
    expect(withDetected(off, ['gtm']).categories).toEqual(['analytics', 'marketing']);
  });

  it('re-consent is on by default and can be switched off', () => {
    expect(base.reconsentOnNewCategories).toBe(true);
    expect(resolveConfig({ siteId: 's', controller: { name: 'X' }, policyUrl: '/p', reconsentOnNewCategories: false }).reconsentOnNewCategories).toBe(false);
  });
});

describe('log record trigger', () => {
  const state = {
    consentId: 'c',
    revision: 0,
    accepted: ['necessary' as const],
    rejected: [],
    action: 'reject_all' as const,
    language: 'en',
    timestamp: '2026-11-05T09:00:00.000Z',
  };
  it('says why the choice was made', () => {
    expect(buildLogRecord('s', state, { origin: 'https://example.com', pathname: '/' }).trigger).toBe('first');
    expect(buildLogRecord('s', state, { origin: 'https://example.com', pathname: '/' }, 'reconsent').trigger).toBe('reconsent');
  });
});
