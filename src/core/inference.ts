import { KIND_ORDER, type FieldKind } from '../shared/kinds';

export interface FieldContext {
  label?: string;
  ariaLabel?: string;
  placeholder?: string;
  name?: string;
  id?: string;
  autocomplete?: string;
  type?: string;
  inputMode?: string;
  nearText?: string;
}

export interface RankedKind {
  kind: FieldKind;
  score: number;
}

export interface InferenceResult {
  ranked: RankedKind[];
  topKind: FieldKind;
  recognized: boolean;
}

interface PatternRule {
  kind: FieldKind;
  weight: number;
  patterns: RegExp[];
}

const PATTERN_RULES: readonly PatternRule[] = [
  {
    kind: 'creditCode',
    weight: 52,
    patterns: [/统一社会信用代码|社会信用代码|信用代码/, /\b(uscc|social ?credit ?code|credit ?code)\b/],
  },
  {
    kind: 'idCard',
    weight: 48,
    patterns: [/身份证号码?|身份证|证件号码?/, /\b(id ?card(?: ?no| ?number)?|id ?number|identity ?(?:card|no)|citizen ?id)\b/],
  },
  {
    kind: 'email',
    weight: 44,
    patterns: [/电子邮箱|邮箱/, /\b(e ?mail|mail)\b/],
  },
  {
    kind: 'name',
    weight: 42,
    patterns: [/姓名|联系人|真实姓名/, /\b(full ?name|real ?name|contact ?name|name)\b/],
  },
  {
    kind: 'address',
    weight: 42,
    patterns: [/详细地址|联系地址|通讯地址|收货地址|家庭住址|住址|地址/, /\b(street ?address|address|addr|street)\b/],
  },
  {
    kind: 'mobile',
    weight: 44,
    patterns: [/手机号码?|手机|移动电话/, /\b(mobile|cell ?phone|mobile ?phone)\b/],
  },
  {
    kind: 'landline',
    weight: 42,
    patterns: [/座机|固定电话|固话/, /\b(landline|fixed ?phone|telephone)\b/],
  },
  {
    kind: 'mobile',
    weight: 24,
    patterns: [/联系电话|电话号码?|电话/, /\b(phone|tel)\b/],
  },
  {
    kind: 'landline',
    weight: 18,
    patterns: [/联系电话|电话号码?|电话/, /\b(phone|tel)\b/],
  },
];

export function normalizeFieldText(input: string | undefined | null): string {
  if (!input) return '';
  return input
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .toLowerCase()
    .replace(/[_\-/]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function applyPatternRules(text: string, factor: number, scores: Map<FieldKind, number>): void {
  if (!text) return;
  for (const rule of PATTERN_RULES) {
    for (const pattern of rule.patterns) {
      if (pattern.test(text)) {
        scores.set(rule.kind, (scores.get(rule.kind) ?? 0) + rule.weight * factor);
        break;
      }
    }
  }
}

function resolveEnabledKinds(enabled?: readonly FieldKind[]): FieldKind[] {
  if (!enabled || enabled.length === 0) return [...KIND_ORDER];
  const set = new Set(enabled);
  const ordered = KIND_ORDER.filter((kind) => set.has(kind));
  return ordered.length > 0 ? ordered : [...KIND_ORDER];
}

export function rankKinds(ctx: FieldContext, enabledKinds?: readonly FieldKind[]): RankedKind[] {
  const scores = new Map<FieldKind, number>();
  const add = (kind: FieldKind, points: number) => {
    scores.set(kind, (scores.get(kind) ?? 0) + points);
  };

  const strong = [ctx.label, ctx.ariaLabel, ctx.nearText].map(normalizeFieldText).filter(Boolean).join(' ');
  const medium = [ctx.placeholder, ctx.name, ctx.id].map(normalizeFieldText).filter(Boolean).join(' ');
  applyPatternRules(strong, 1, scores);
  applyPatternRules(medium, 0.85, scores);

  const autocompleteTokens = (ctx.autocomplete ?? '').trim().toLowerCase().split(/\s+/).filter(Boolean);
  for (const token of autocompleteTokens) {
    if (token === 'tel' || token === 'tel-national') {
      add('mobile', 36);
      add('landline', 8);
    } else if (token === 'email') {
      add('email', 48);
    } else if (token === 'name') {
      add('name', 46);
    } else if (token === 'street-address' || token === 'address-line1') {
      add('address', 46);
    }
  }

  const type = (ctx.type ?? '').toLowerCase();
  if (type === 'email') add('email', 30);
  if (type === 'tel') {
    add('mobile', 14);
    add('landline', 10);
  }

  const inputMode = (ctx.inputMode ?? '').toLowerCase();
  if (inputMode === 'email') add('email', 20);
  if (inputMode === 'tel') {
    add('mobile', 12);
    add('landline', 6);
  }

  const allowed = resolveEnabledKinds(enabledKinds);
  const order = new Map(KIND_ORDER.map((kind, index) => [kind, index]));
  return allowed
    .map((kind) => ({ kind, score: Math.round((scores.get(kind) ?? 0) * 100) / 100 }))
    .sort((a, b) => b.score - a.score || (order.get(a.kind) ?? 0) - (order.get(b.kind) ?? 0));
}

export function inferField(ctx: FieldContext, enabledKinds?: readonly FieldKind[]): InferenceResult {
  const ranked = rankKinds(ctx, enabledKinds);
  const top = ranked[0] as RankedKind;
  return { ranked, topKind: top.kind, recognized: top.score > 0 };
}
