import {
  KIND_ORDER,
  isDataMode,
  isFieldKind,
  isLongTextKind,
  type DataMode,
  type FieldKind,
} from './kinds';

export interface Settings {
  version: number;
  defaultMode: DataMode;
  enabledKinds: FieldKind[];
  disabledDomains: string[];
}

export const SETTINGS_STORAGE_KEY = 'settings';
export const SETTINGS_VERSION = 3;

const V1_KINDS: readonly FieldKind[] = [
  'name',
  'mobile',
  'email',
  'idCard',
  'address',
  'creditCode',
  'landline',
];

const V2_KINDS: readonly FieldKind[] = KIND_ORDER.filter((kind) => !isLongTextKind(kind));

export const DEFAULT_SETTINGS: Settings = {
  version: SETTINGS_VERSION,
  defaultMode: 'realistic',
  enabledKinds: [...KIND_ORDER],
  disabledDomains: [],
};

export function cloneDefaultSettings(): Settings {
  return {
    version: DEFAULT_SETTINGS.version,
    defaultMode: DEFAULT_SETTINGS.defaultMode,
    enabledKinds: [...DEFAULT_SETTINGS.enabledKinds],
    disabledDomains: [],
  };
}

export function normalizeDomain(input: string): string {
  let value = input.trim().toLowerCase();
  if (!value) return '';
  value = value.replace(/^[a-z][a-z0-9+.-]*:\/\//, '');
  value = value.split('/')[0].split('?')[0].split('#')[0];
  if (value.startsWith('*.')) value = value.slice(2);
  value = value.replace(/:\d+$/, '');
  value = value.replace(/\.+$/, '');
  if (!value || /\s/.test(value) || value.includes('*')) return '';
  if (!/^[a-z0-9.:[\]-]+$/.test(value)) return '';
  return value;
}

export function parseDomainList(input: string): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const token of input.split(/[\s,;，；]+/)) {
    const domain = normalizeDomain(token);
    if (domain && !seen.has(domain)) {
      seen.add(domain);
      result.push(domain);
    }
  }
  return result;
}

export function normalizeSettings(raw: unknown): Settings {
  const fallback = cloneDefaultSettings();
  if (!raw || typeof raw !== 'object') return fallback;
  const value = raw as Partial<Record<keyof Settings, unknown>>;

  const rawVersion =
    typeof value.version === 'number' && Number.isFinite(value.version) ? value.version : 1;
  const defaultMode = isDataMode(value.defaultMode) ? value.defaultMode : fallback.defaultMode;

  let enabledKinds: FieldKind[] = fallback.enabledKinds;
  if (Array.isArray(value.enabledKinds)) {
    const selected = new Set(value.enabledKinds.filter(isFieldKind));
    if (rawVersion < SETTINGS_VERSION && selected.size > 0) {
      const knownAtVersion = rawVersion < 2 ? V1_KINDS : V2_KINDS;
      for (const kind of KIND_ORDER) {
        if (!knownAtVersion.includes(kind)) selected.add(kind);
      }
    }
    const ordered = KIND_ORDER.filter((kind) => selected.has(kind));
    if (ordered.length > 0) enabledKinds = ordered;
  }

  let disabledDomains: string[] = [];
  if (Array.isArray(value.disabledDomains)) {
    const seen = new Set<string>();
    for (const entry of value.disabledDomains) {
      if (typeof entry !== 'string') continue;
      const domain = normalizeDomain(entry);
      if (domain && !seen.has(domain)) {
        seen.add(domain);
        disabledDomains.push(domain);
      }
    }
  }

  return { version: SETTINGS_VERSION, defaultMode, enabledKinds, disabledDomains };
}

export function isHostDisabled(hostname: string, disabledDomains: readonly string[]): boolean {
  const host = hostname.trim().toLowerCase().replace(/\.+$/, '');
  if (!host) return false;
  for (const entry of disabledDomains) {
    const rule = normalizeDomain(entry);
    if (!rule) continue;
    if (host === rule || host.endsWith(`.${rule}`)) return true;
  }
  return false;
}
