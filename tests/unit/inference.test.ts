import { describe, expect, it } from 'vitest';
import { inferField, normalizeFieldText, rankKinds } from '../../src/core/inference';
import { KIND_ORDER, type FieldKind } from '../../src/shared/kinds';

function top(ctx: Parameters<typeof inferField>[0], enabled?: readonly FieldKind[]): FieldKind {
  return inferField(ctx, enabled).topKind;
}

describe('field inference', () => {
  it('normalizes camelCase, snake_case and kebab-case', () => {
    expect(normalizeFieldText('contactPhone')).toBe('contact phone');
    expect(normalizeFieldText('ID_Card-No')).toBe('id card no');
    expect(normalizeFieldText('creditCode')).toBe('credit code');
  });

  it('recognizes Chinese labels from Vue / Element Plus forms', () => {
    expect(top({ label: '联系人姓名' })).toBe('name');
    expect(top({ label: '联系电话' })).toBe('mobile');
    expect(top({ label: '联系电话', placeholder: '请输入手机号' })).toBe('mobile');
    expect(top({ label: '座机' })).toBe('landline');
    expect(top({ label: '联系邮箱' })).toBe('email');
    expect(top({ label: '身份证号' })).toBe('idCard');
    expect(top({ label: '详细地址' })).toBe('address');
    expect(top({ label: '统一社会信用代码' })).toBe('creditCode');
  });

  it('ranks mobile above landline for generic phone wording', () => {
    const result = inferField({ label: '联系电话' });
    const kinds = result.ranked.map((item) => item.kind);
    expect(kinds.indexOf('mobile')).toBeLessThan(kinds.indexOf('landline') || Number.MAX_SAFE_INTEGER);
  });

  it('uses placeholder, name and id attributes', () => {
    expect(top({ placeholder: '请输入邮箱' })).toBe('email');
    expect(top({ name: 'contactPhone' })).toBe('mobile');
    expect(top({ name: 'idCardNo' })).toBe('idCard');
    expect(top({ id: 'creditCode' })).toBe('creditCode');
    expect(top({ name: 'detailAddress' })).toBe('address');
    expect(top({ placeholder: '请输入座机号' })).toBe('landline');
  });

  it('handles English labels and autocomplete hints', () => {
    expect(top({ label: 'Email Address', type: 'email' })).toBe('email');
    expect(top({ label: 'Full Name' })).toBe('name');
    expect(top({ label: 'Street Address' })).toBe('address');
    expect(top({ autocomplete: 'tel' })).toBe('mobile');
    expect(top({ autocomplete: 'name' })).toBe('name');
    expect(top({ autocomplete: 'street-address' })).toBe('address');
  });

  it('prefers email over address in "Email Address"', () => {
    const result = inferField({ label: 'Email Address' });
    expect(result.ranked[0].kind).toBe('email');
  });

  it('reports unknown fields as unrecognized with stable order', () => {
    const result = inferField({ label: '备注' });
    expect(result.recognized).toBe(false);
    expect(result.ranked.map((item) => item.kind)).toEqual([...KIND_ORDER]);
    expect(result.ranked.every((item) => item.score === 0)).toBe(true);
  });

  it('only returns enabled kinds and preserves their scores', () => {
    const enabled: FieldKind[] = ['email', 'landline'];
    const result = inferField({ label: '联系电话', placeholder: '请输入电话' }, enabled);
    expect(result.ranked.map((item) => item.kind)).toEqual(['landline', 'email']);
    expect(result.recognized).toBe(true);
    expect(rankKinds({ label: '邮箱' }, ['landline', 'email'])[0]).toEqual({ kind: 'email', score: 44 });
  });

  it('combines nearby text for labels rendered outside the label element', () => {
    expect(top({ nearText: '统一社会信用代码', placeholder: '请输入' })).toBe('creditCode');
  });
});
