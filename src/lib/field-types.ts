// =============================================================================
// TradeMind — Field type system
// =============================================================================
// Single source of truth for the 7 supported custom field types.
// Every other module (schema, validation, dynamic form renderer, analytics)
// reads from this file.
// =============================================================================

import { z } from 'zod';
import { type CustomFieldType } from '@prisma/client';

export type FieldType = CustomFieldType;

export const FIELD_TYPES: FieldType[] = [
  'TEXT',
  'NUMBER',
  'SELECT',
  'MULTI_SELECT',
  'DATE',
  'BOOLEAN',
  'RATING',
];

export interface FieldTypeMeta {
  type: FieldType;
  label: string;
  description: string;
  icon: string; // lucide-react icon name
  hasOptions: boolean;
  defaultValidation: ValidationRules | null;
}

export const FIELD_TYPE_META: Record<FieldType, FieldTypeMeta> = {
  TEXT: {
    type: 'TEXT',
    label: 'Text',
    description: 'Free-form text — notes, observations, lessons.',
    icon: 'Type',
    hasOptions: false,
    defaultValidation: { maxLength: 500 },
  },
  NUMBER: {
    type: 'NUMBER',
    label: 'Number',
    description: 'Numeric value — RR, position size, score.',
    icon: 'Hash',
    hasOptions: false,
    defaultValidation: null,
  },
  SELECT: {
    type: 'SELECT',
    label: 'Select',
    description: 'Pick one from a list — setup type, session.',
    icon: 'List',
    hasOptions: true,
    defaultValidation: null,
  },
  MULTI_SELECT: {
    type: 'MULTI_SELECT',
    label: 'Multi-select',
    description: 'Pick multiple — tags, mistakes, confluences.',
    icon: 'Tags',
    hasOptions: true,
    defaultValidation: null,
  },
  DATE: {
    type: 'DATE',
    label: 'Date',
    description: 'A specific date — news event, expiration.',
    icon: 'Calendar',
    hasOptions: false,
    defaultValidation: null,
  },
  BOOLEAN: {
    type: 'BOOLEAN',
    label: 'Boolean',
    description: 'Yes/no — followed plan, broke rules.',
    icon: 'ToggleLeft',
    hasOptions: false,
    defaultValidation: null,
  },
  RATING: {
    type: 'RATING',
    label: 'Rating',
    description: '1–5 or 1–10 star scale — confidence, satisfaction.',
    icon: 'Star',
    hasOptions: false,
    defaultValidation: { min: 1, max: 5 },
  },
};

// === Validation rules =========================================================

export interface ValidationRules {
  /** For TEXT */
  maxLength?: number;
  /** For NUMBER & RATING */
  min?: number;
  /** For NUMBER & RATING */
  max?: number;
}

export const validationRulesSchema = z.object({
  maxLength: z.number().int().positive().optional(),
  min: z.number().optional(),
  max: z.number().optional(),
}).refine(
  (v) => v.min === undefined || v.max === undefined || v.min <= v.max,
  { message: 'Min must be ≤ max' },
);

// === Field CRUD schemas ======================================================

const reservedKeys = new Set([
  'symbol', 'direction', 'entry', 'exit', 'sl', 'tp',
  'entryprice', 'exitprice', 'stoploss', 'takeprofit',
  'opendate', 'closedate', 'notes', 'pnl', 'rr',
]);

const keyRegex = /^[a-z][a-z0-9_]{0,31}$/;

export const fieldKeySchema = z
  .string()
  .min(2)
  .max(32)
  .regex(keyRegex, 'Lowercase letters, digits and underscores only; must start with a letter')
  .refine((k) => !reservedKeys.has(k), {
    message: 'This key conflicts with a reserved trade field',
  });

export const optionSchema = z.object({
  label: z.string().min(1).max(64),
  value: z.string().min(1).max(64),
});

export const createFieldSchema = z.object({
  name: z.string().min(2).max(64),
  key: fieldKeySchema,
  type: z.enum(['TEXT', 'NUMBER', 'SELECT', 'MULTI_SELECT', 'DATE', 'BOOLEAN', 'RATING']),
  required: z.boolean().default(false),
  options: z.array(optionSchema).default([]),
  validation: validationRulesSchema.optional(),
});

export const updateFieldSchema = createFieldSchema.partial();

export type CreateFieldInput = z.infer<typeof createFieldSchema>;
export type UpdateFieldInput = z.infer<typeof updateFieldSchema>;
export type FieldOptionInput = z.infer<typeof optionSchema>;

// === Runtime value validation ================================================

/**
 * Validate a single field value against its definition.
 * Used by both the client (live form feedback) and the server (save).
 */
export interface ValueValidationResult {
  valid: boolean;
  error?: string;
}

export function validateFieldValue(
  field: {
    type: FieldType;
    required: boolean;
    validation: ValidationRules | null;
    options: { value: string }[];
  },
  value: unknown,
): ValueValidationResult {
  // Required check
  if (field.required) {
    if (value === null || value === undefined || value === '') {
      return { valid: false, error: 'This field is required' };
    }
    if (Array.isArray(value) && value.length === 0) {
      return { valid: false, error: 'Select at least one option' };
    }
  } else if (
    value === null ||
    value === undefined ||
    value === '' ||
    (Array.isArray(value) && value.length === 0)
  ) {
    return { valid: true }; // Optional + empty = ok
  }

  const v = field.validation ?? {};

  switch (field.type) {
    case 'TEXT': {
      if (typeof value !== 'string') return { valid: false, error: 'Expected text' };
      if (v.maxLength && value.length > v.maxLength) {
        return { valid: false, error: `Maximum ${v.maxLength} characters` };
      }
      return { valid: true };
    }
    case 'NUMBER': {
      const n = typeof value === 'number' ? value : Number(value);
      if (Number.isNaN(n)) return { valid: false, error: 'Expected a number' };
      if (v.min !== undefined && n < v.min) {
        return { valid: false, error: `Must be ≥ ${v.min}` };
      }
      if (v.max !== undefined && n > v.max) {
        return { valid: false, error: `Must be ≤ ${v.max}` };
      }
      return { valid: true };
    }
    case 'SELECT': {
      if (typeof value !== 'string') return { valid: false, error: 'Expected a single value' };
      const validValues = new Set(field.options.map((o) => o.value));
      if (!validValues.has(value)) {
        return { valid: false, error: 'Invalid option' };
      }
      return { valid: true };
    }
    case 'MULTI_SELECT': {
      if (!Array.isArray(value)) return { valid: false, error: 'Expected an array' };
      const validValues = new Set(field.options.map((o) => o.value));
      for (const item of value) {
        if (typeof item !== 'string' || !validValues.has(item)) {
          return { valid: false, error: `Invalid option: ${String(item)}` };
        }
      }
      return { valid: true };
    }
    case 'DATE': {
      const d = value instanceof Date ? value : new Date(String(value));
      if (Number.isNaN(d.getTime())) return { valid: false, error: 'Expected a valid date' };
      return { valid: true };
    }
    case 'BOOLEAN': {
      if (typeof value !== 'boolean') return { valid: false, error: 'Expected true or false' };
      return { valid: true };
    }
    case 'RATING': {
      const n = typeof value === 'number' ? value : Number(value);
      if (!Number.isInteger(n)) return { valid: false, error: 'Expected an integer' };
      if (v.min !== undefined && n < v.min) {
        return { valid: false, error: `Must be ≥ ${v.min}` };
      }
      if (v.max !== undefined && n > v.max) {
        return { valid: false, error: `Must be ≤ ${v.max}` };
      }
      return { valid: true };
    }
  }
}

/**
 * Validate an entire values map against a set of field definitions.
 */
export function validateAllValues(
  fields: (Parameters<typeof validateFieldValue>[0] & { key: string })[],
  values: Record<string, unknown>,
): { valid: boolean; errors: Record<string, string> } {
  const errors: Record<string, string> = {};
  for (const field of fields) {
    const result = validateFieldValue(field, values[field.key]);
    if (!result.valid && result.error) {
      errors[field.key] = result.error;
    }
  }
  return { valid: Object.keys(errors).length === 0, errors };
}

/** Generate a URL-safe key from a display name. */
export function fieldKeyFromName(name: string): string {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s_]/g, '')
    .replace(/\s+/g, '_')
    .replace(/_+/g, '_')
    .replace(/^[^a-z]/, 'f_')
    .slice(0, 32);
}
