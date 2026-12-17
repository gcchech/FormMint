export type BuildTarget = 'chromium' | 'firefox' | 'safari';

export interface BuildTargetConfig {
  dir: string;
  esbuildTarget: string[];
}

export const TARGETS: Record<BuildTarget, BuildTargetConfig>;
export const TARGET_NAMES: BuildTarget[];
export function createManifest(
  base: Record<string, any>,
  target: BuildTarget,
): Record<string, any>;
