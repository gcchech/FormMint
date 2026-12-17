const GECKO_ID = 'formmint@formmint.dev';

export const TARGETS = {
  chromium: { dir: 'dist', esbuildTarget: ['chrome116'] },
  firefox: { dir: 'dist-firefox', esbuildTarget: ['firefox140'] },
  safari: { dir: 'dist-safari', esbuildTarget: ['safari16.4'] },
};

export const TARGET_NAMES = Object.keys(TARGETS);

export function createManifest(base, target) {
  if (!Object.hasOwn(TARGETS, target)) {
    throw new Error(`Unknown build target: ${target}`);
  }

  const manifest = structuredClone(base);
  if (target === 'chromium') return manifest;

  manifest.background = { scripts: ['background.js'] };
  delete manifest.minimum_chrome_version;

  if (target === 'firefox') {
    manifest.browser_specific_settings = {
      gecko: {
        id: GECKO_ID,
        strict_min_version: '140.0',
        data_collection_permissions: { required: ['none'] },
      },
    };
  }

  return manifest;
}
