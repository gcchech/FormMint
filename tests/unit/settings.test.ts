import { describe, expect, it } from 'vitest';
import { KIND_ORDER } from '../../src/shared/kinds';
import {
  SETTINGS_VERSION,
  cloneDefaultSettings,
  isHostDisabled,
  normalizeDomain,
  normalizeSettings,
  parseDomainList,
} from '../../src/shared/settings';

describe('settings helpers', () => {
  it('falls back to defaults for invalid stored values', () => {
    expect(normalizeSettings(undefined)).toEqual(cloneDefaultSettings());
    expect(normalizeSettings({ defaultMode: 'nope', enabledKinds: 'x', disabledDomains: 'y' })).toEqual(
      cloneDefaultSettings(),
    );
  });

  it('normalizes enabled kinds to canonical order and drops invalid entries', () => {
    const result = normalizeSettings({
      version: SETTINGS_VERSION,
      defaultMode: 'test',
      enabledKinds: ['email', 'unknown', 'name', 'email'],
      disabledDomains: [],
    });
    expect(result.version).toBe(SETTINGS_VERSION);
    expect(result.defaultMode).toBe('test');
    expect(result.enabledKinds).toEqual(['name', 'email']);
  });

  it('enables newly added kinds when migrating legacy settings but keeps disabled kinds off', () => {
    const result = normalizeSettings({
      defaultMode: 'test',
      enabledKinds: ['name', 'email'],
      disabledDomains: [],
    });
    expect(result.version).toBe(SETTINGS_VERSION);
    expect(result.defaultMode).toBe('test');
    expect(result.enabledKinds).toContain('name');
    expect(result.enabledKinds).toContain('email');
    expect(result.enabledKinds).toContain('company');
    expect(result.enabledKinds).toContain('uuid');
    expect(result.enabledKinds).toContain('longText');
    expect(result.enabledKinds).toContain('newsContent');
    expect(result.enabledKinds).not.toContain('mobile');
    expect(result.enabledKinds).not.toContain('idCard');
  });

  it('enables long-text kinds when migrating v2 settings without re-enabling disabled kinds', () => {
    const result = normalizeSettings({
      version: 2,
      defaultMode: 'realistic',
      enabledKinds: ['name', 'email'],
      disabledDomains: [],
    });
    expect(result.version).toBe(SETTINGS_VERSION);
    expect(result.enabledKinds).toContain('name');
    expect(result.enabledKinds).toContain('email');
    expect(result.enabledKinds).toContain('longText');
    expect(result.enabledKinds).toContain('newsTitle');
    expect(result.enabledKinds).toContain('projectIntro');
    expect(result.enabledKinds).toContain('personalBio');
    expect(result.enabledKinds).toContain('eventIntro');
    expect(result.enabledKinds).not.toContain('company');
    expect(result.enabledKinds).not.toContain('mobile');
    expect(result.enabledKinds).not.toContain('idCard');
  });

  it('does not re-enable disabled kinds for current-version settings', () => {
    const result = normalizeSettings({
      version: SETTINGS_VERSION,
      defaultMode: 'realistic',
      enabledKinds: ['name', 'email'],
      disabledDomains: [],
    });
    expect(result.enabledKinds).toEqual(['name', 'email']);
  });

  it('falls back to all kinds when stored list is empty', () => {
    const result = normalizeSettings({ enabledKinds: [] });
    expect(result.enabledKinds).toEqual([...KIND_ORDER]);
  });

  it('normalizes domains from URLs, ports, wildcards and casing', () => {
    expect(normalizeDomain('  HTTPS://Bank.Example.com:443/path?x=1 ')).toBe('bank.example.com');
    expect(normalizeDomain('*.Sub.Example.com')).toBe('sub.example.com');
    expect(normalizeDomain('example.com.')).toBe('example.com');
    expect(normalizeDomain('localhost:5173')).toBe('localhost');
    expect(normalizeDomain('not a domain')).toBe('');
    expect(normalizeDomain('')).toBe('');
  });

  it('parses and dedupes a mixed-line domain list', () => {
    const list = parseDomainList('Example.com\nhttps://a.example.com/path, EXAMPLE.com; beta.example.org');
    expect(list).toEqual(['example.com', 'a.example.com', 'beta.example.org']);
  });

  it('matches exact hosts and their subdomains only', () => {
    const rules = ['bank.example.com'];
    expect(isHostDisabled('bank.example.com', rules)).toBe(true);
    expect(isHostDisabled('secure.bank.example.com', rules)).toBe(true);
    expect(isHostDisabled('notbank.example.com', rules)).toBe(false);
    expect(isHostDisabled('example.com', rules)).toBe(false);
    expect(isHostDisabled('anything.test', [])).toBe(false);
  });
});
