import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { TARGET_NAMES, TARGETS, createManifest, type BuildTarget } from '../../scripts/manifest.mjs';

const root = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const base = JSON.parse(readFileSync(path.join(root, 'public/manifest.json'), 'utf8'));

describe('browser manifests', () => {
  it('declares one output directory per target', () => {
    expect(TARGET_NAMES).toEqual(['chromium', 'firefox', 'safari']);
    expect(new Set(Object.values(TARGETS).map((target) => target.dir)).size).toBe(TARGET_NAMES.length);
  });

  it('keeps the chromium manifest on the MV3 service worker', () => {
    const manifest = createManifest(base, 'chromium');
    expect(manifest.background).toEqual({ service_worker: 'background.js' });
    expect(manifest.minimum_chrome_version).toBe('116');
    expect(manifest.browser_specific_settings).toBeUndefined();
  });

  it('builds a firefox event-page manifest with gecko metadata', () => {
    const manifest = createManifest(base, 'firefox');
    expect(manifest.background).toEqual({ scripts: ['background.js'] });
    expect(manifest.minimum_chrome_version).toBeUndefined();
    expect(manifest.browser_specific_settings.gecko.id).toBe('formmint@formmint.dev');
    expect(manifest.browser_specific_settings.gecko.strict_min_version).toBe('140.0');
    expect(manifest.browser_specific_settings.gecko.data_collection_permissions).toEqual({
      required: ['none'],
    });
    expect(manifest.commands['fill-mobile'].suggested_key).toEqual({
      default: 'Alt+1',
      linux: 'Alt+Shift+1',
    });
  });

  it('builds a safari manifest with background scripts and no chrome-only fields', () => {
    const manifest = createManifest(base, 'safari');
    expect(manifest.background).toEqual({ scripts: ['background.js'] });
    expect(manifest.minimum_chrome_version).toBeUndefined();
    expect(manifest.browser_specific_settings).toBeUndefined();
  });

  it('keeps the browser limit on suggested shortcuts and wires the scanner command', () => {
    const manifest = createManifest(base, 'chromium');
    const commands = Object.values(manifest.commands) as Array<{
      suggested_key?: Record<string, string>;
    }>;
    expect(commands.filter((command) => command.suggested_key)).toHaveLength(4);
    expect(manifest.commands['open-scanner'].suggested_key).toEqual({ default: 'Alt+Shift+S' });
    expect(manifest.commands['fill-id-card'].suggested_key).toBeUndefined();
    expect(manifest.action.default_title).toContain('扫描');
  });

  it('does not mutate the base manifest or accept unknown targets', () => {
    const snapshot = JSON.stringify(base);
    createManifest(base, 'firefox');
    createManifest(base, 'safari');
    expect(JSON.stringify(base)).toBe(snapshot);
    expect(() => createManifest(base, 'opera' as BuildTarget)).toThrow(/Unknown build target/);
  });
});
