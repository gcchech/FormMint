import type { FieldContext, RankedKind } from '../core/inference';
import type { DataMode, FieldKind } from './kinds';
import type { Settings } from './settings';

export type ControlType = 'text' | 'textarea' | 'select' | 'select-multiple' | 'radio' | 'checkbox';
export type Stability = 'high' | 'medium' | 'low';

export interface ScanEnumOption {
  text: string;
  value: string;
}

export interface ScanDebug {
  total: number;
  included: number;
  errors: number;
}

export interface ScanEntry {
  localIndex: number;
  tag: string;
  controlType: ControlType;
  text: string;
  css: string;
  xpath: string;
  cssUnique: boolean;
  xpathUnique: boolean;
  stability: Stability;
  fillable: boolean;
  matchable: boolean;
  enumOptions: ScanEnumOption[] | null;
  enumReason: string | null;
  enumMatched: boolean;
  optionValue: string | null;
  checked: boolean | null;
  kind: string | null;
  value: string;
  score: number;
  frameLabel: string;
  frameUrl: string;
  scanId?: string;
  frameId?: number;
  globalIndex?: number;
  frameError?: string | null;
  frameDebug?: ScanDebug;
}

export interface ScanFramePayload {
  scanId: string;
  entries: ScanEntry[];
  error: string | null;
  debug?: ScanDebug;
  frameLabel: string;
  frameUrl: string;
  isTop: boolean;
}

export interface ScanFrameSummary {
  frameId: number;
  frameLabel: string;
  frameUrl: string;
  count: number;
  error?: string | null;
  debug?: ScanDebug;
}

export interface ScanAction {
  type: string;
  globalIndex?: number | null;
  scanId?: string;
  actionId?: string;
  items?: ScanEntry[];
}

export interface ScanResultsMessage {
  type: 'FORM_MINT_SCAN_RESULTS';
  requestId: string;
  results: ScanEntry[];
  frames: ScanFrameSummary[];
}

export interface ScanStartMessage {
  type: 'FORM_MINT_SCAN_START';
  requestId: string;
}

export interface ScanUpdateMessage {
  type: 'FORM_MINT_SCAN_UPDATE';
  payload: { scanId: string; entries: ScanEntry[] };
}

export interface ScanFillResultMessage {
  type: 'FORM_MINT_SCAN_FILL_RESULT';
  actionId: string;
  ok: number;
  fail: number;
  scanId: string;
}

export interface FormMintBridge {
  generate: (
    kind: FieldKind,
    options?: { mode?: DataMode; multiline?: boolean; regenerate?: boolean },
  ) => string;
  buildContext: (element: HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement) => FieldContext;
  classify: (context: FieldContext, enabledKinds?: readonly FieldKind[]) => RankedKind[];
  kinds: readonly FieldKind[];
  defaults: () => Settings;
  readSettings: () => Promise<Settings>;
  labels: Readonly<Partial<Record<string, { label: string }>>>;
}
