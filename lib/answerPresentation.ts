import type { AnswerSchema } from './types';

function asFields(value: unknown): Record<string, unknown> | null {
  if (typeof value === 'string') {
    try { value = JSON.parse(value); } catch { return null; }
  }
  return value !== null && typeof value === 'object' && !Array.isArray(value)
    ? value as Record<string, unknown> : null;
}

function filled(value: unknown): boolean {
  return (typeof value === 'string' && value.trim().length > 0)
    || (typeof value === 'number' && Number.isFinite(value));
}

/** Completeness only. Correctness is checked by the answer checker. */
export function isAnswerComplete(value: unknown, schema?: AnswerSchema): boolean {
  if (schema?.kind === 'multi_field') {
    const fields = asFields(value);
    return !!fields && schema.fields.length > 0 && schema.fields.every(field => filled(fields[field.id]));
  }
  if (Array.isArray(value)) return value.length > 0 && value.every(filled);
  return filled(value);
}

/** Render stored answers using the labels children see in the question. */
export function formatAnswer(value: unknown, schema?: AnswerSchema): string {
  const fields = asFields(value);
  if (schema?.kind === 'multi_field' && fields) {
    return schema.fields.map((field, index) => {
      const raw = fields[field.id];
      const display = filled(raw) ? String(raw) : '未填写';
      const unit = field.unit && !display.endsWith(field.unit) ? field.unit : '';
      const label = !field.label.trim() || /^[\w.-]+$/.test(field.label) ? `第${index + 1}项` : field.label;
      return `${label}：${display}${filled(raw) ? unit : ''}`;
    }).join('，');
  }
  if (fields) {
    return Object.values(fields).map((entry, i) => `第${i + 1}项：${filled(entry) ? String(entry) : '未填写'}`).join('，');
  }
  if (schema?.kind === 'choice' && filled(value)) {
    const parts = schema.multiple ? String(value).split(/[,，;；]+/) : [String(value)];
    return parts.map(part => {
      const key = part.trim();
      const choice = schema.options.find(option => option.id === key)
        ?? schema.options.find(option => String(option.value) === key || option.label === key);
      return choice?.label ?? (/^[a-z_][a-z0-9_-]+$/i.test(key) ? '未选择' : key);
    }).join('、');
  }
  if (Array.isArray(value)) return value.map(entry => filled(entry) ? String(entry) : '未填写').join('、');
  if (typeof value === 'string' && /^\s*[\[{]/.test(value)) return '答案暂无法显示';
  return filled(value) ? String(value) : '未填写';
}
