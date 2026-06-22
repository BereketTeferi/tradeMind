'use client';

import * as React from 'react';
import { Star, Check } from 'lucide-react';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';
import { Switch } from '@/components/ui/switch';
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from '@/components/ui/select';
import { cn } from '@/lib/utils';
import {
  validateFieldValue,
  type FieldType,
  type ValidationRules,
} from '@/lib/field-types';

export interface DynamicFieldDefinition {
  id: string;
  key: string;
  name: string;
  type: FieldType;
  required: boolean;
  validation: ValidationRules | null;
  options: { label: string; value: string }[];
}

export interface DynamicFieldRendererProps {
  field: DynamicFieldDefinition;
  value: unknown;
  onChange: (value: unknown) => void;
  error?: string;
  disabled?: boolean;
}

/**
 * DynamicFieldRenderer — given a field definition, render the right input
 * with built-in validation. Used by the field manager preview AND by the
 * Trade form (Phase 4).
 */
export function DynamicFieldRenderer({
  field,
  value,
  onChange,
  error,
  disabled,
}: DynamicFieldRendererProps) {
  const labelEl = (
    <div className="flex items-center justify-between">
      <Label htmlFor={field.key}>
        {field.name}
        {field.required && <span className="ml-1 text-loss">*</span>}
      </Label>
      <span className="font-mono text-[10px] uppercase tracking-wider text-foreground-subtle">
        {field.type.replace('_', '-')}
      </span>
    </div>
  );

  const inputEl = renderInput(field, value, onChange, disabled);

  return (
    <div className="space-y-1.5">
      {labelEl}
      {inputEl}
      {error && <p className="text-xs text-loss">{error}</p>}
    </div>
  );
}

function renderInput(
  field: DynamicFieldDefinition,
  value: unknown,
  onChange: (v: unknown) => void,
  disabled?: boolean,
) {
  const v = field.validation ?? {};

  switch (field.type) {
    case 'TEXT':
      return (
        <Input
          id={field.key}
          value={(value as string) ?? ''}
          onChange={(e) => onChange(e.target.value)}
          maxLength={v.maxLength}
          placeholder={field.name}
          disabled={disabled}
        />
      );

    case 'NUMBER':
      return (
        <Input
          id={field.key}
          type="number"
          step="any"
          value={value !== undefined && value !== null ? String(value) : ''}
          onChange={(e) =>
            onChange(e.target.value === '' ? null : Number(e.target.value))
          }
          placeholder="0"
          min={v.min}
          max={v.max}
          disabled={disabled}
        />
      );

    case 'SELECT':
      return (
        <Select
          value={(value as string) ?? undefined}
          onValueChange={(v) => onChange(v)}
          disabled={disabled}
        >
          <SelectTrigger id={field.key}>
            <SelectValue placeholder="Select…" />
          </SelectTrigger>
          <SelectContent>
            {field.options.map((opt) => (
              <SelectItem key={opt.value} value={opt.value}>
                {opt.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      );

    case 'MULTI_SELECT': {
      const arr = Array.isArray(value) ? (value as string[]) : [];
      return (
        <div className="space-y-1.5">
          {field.options.map((opt) => {
            const checked = arr.includes(opt.value);
            return (
              <label
                key={opt.value}
                className={cn(
                  'flex items-center gap-3 rounded-md border border-transparent px-3 py-2 text-sm transition-colors cursor-pointer',
                  'hover:bg-card-hover hover:border-border',
                  disabled && 'opacity-50 pointer-events-none',
                )}
              >
                <Checkbox
                  checked={checked}
                  onCheckedChange={(c) => {
                    const next = c
                      ? Array.from(new Set([...arr, opt.value]))
                      : arr.filter((x) => x !== opt.value);
                    onChange(next);
                  }}
                  disabled={disabled}
                />
                <span className="text-foreground">{opt.label}</span>
              </label>
            );
          })}
        </div>
      );
    }

    case 'DATE':
      return (
        <Input
          id={field.key}
          type="date"
          value={
            value instanceof Date
              ? value.toISOString().slice(0, 10)
              : (value as string)?.slice(0, 10) ?? ''
          }
          onChange={(e) => onChange(e.target.value ? new Date(e.target.value) : null)}
          disabled={disabled}
        />
      );

    case 'BOOLEAN':
      return (
        <div className="flex items-center gap-3 rounded-md border border-border bg-input/40 px-3 py-2">
          <Switch
            id={field.key}
            checked={Boolean(value)}
            onCheckedChange={(c) => onChange(c)}
            disabled={disabled}
          />
          <span className="text-sm text-foreground-muted">
            {value ? 'Yes' : 'No'}
          </span>
        </div>
      );

    case 'RATING': {
      const max = v.max ?? 5;
      const min = v.min ?? 1;
      const current = typeof value === 'number' ? value : 0;
      const items = Array.from({ length: max - min + 1 }, (_, i) => min + i);
      return (
        <div id={field.key} className="flex items-center gap-1">
          {items.map((n) => {
            const active = current >= n;
            return (
              <button
                key={n}
                type="button"
                disabled={disabled}
                onClick={() => onChange(n)}
                className={cn(
                  'rounded-md p-1.5 transition-colors',
                  active
                    ? 'text-amber-400 hover:text-amber-300'
                    : 'text-foreground-subtle hover:text-foreground-muted',
                  disabled && 'opacity-50 pointer-events-none',
                )}
                aria-label={`Rate ${n}`}
              >
                <Star className={cn('size-5', active && 'fill-current')} />
              </button>
            );
          })}
          {current > 0 && (
            <button
              type="button"
              onClick={() => onChange(0)}
              disabled={disabled}
              className="ml-2 text-xs text-foreground-subtle hover:text-foreground-muted"
            >
              Clear
            </button>
          )}
        </div>
      );
    }
  }
}

// === Field form — renders a full form from a list of fields ==================

export interface DynamicFieldFormProps {
  fields: DynamicFieldDefinition[];
  values: Record<string, unknown>;
  onChange: (values: Record<string, unknown>) => void;
  errors?: Record<string, string>;
  disabled?: boolean;
  className?: string;
}

export function DynamicFieldForm({
  fields,
  values,
  onChange,
  errors,
  disabled,
  className,
}: DynamicFieldFormProps) {
  const sorted = [...fields].sort((a, b) => {
    const ao = (a as DynamicFieldDefinition & { order?: number }).order ?? 0;
    const bo = (b as DynamicFieldDefinition & { order?: number }).order ?? 0;
    return ao - bo;
  });

  const handleChange = (key: string, v: unknown) => {
    onChange({ ...values, [key]: v });
  };

  return (
    <div className={cn('space-y-4', className)}>
      {sorted.map((field) => (
        <DynamicFieldRenderer
          key={field.id}
          field={field}
          value={values[field.key]}
          onChange={(v) => handleChange(field.key, v)}
          error={errors?.[field.key]}
          disabled={disabled}
        />
      ))}
    </div>
  );
}

// === Live-validating wrapper =================================================

export interface LiveValidatingFieldFormProps extends DynamicFieldFormProps {
  onValidationChange?: (result: { valid: boolean; errors: Record<string, string> }) => void;
}

/**
 * Like DynamicFieldForm but runs client-side validation on every change.
 * Used in the field manager preview to demonstrate the validation engine.
 */
export function LiveValidatingFieldForm({
  fields,
  values,
  onChange,
  onValidationChange,
  ...rest
}: LiveValidatingFieldFormProps) {
  const errors: Record<string, string> = {};
  for (const field of fields) {
    const result = validateFieldValue(
      {
        type: field.type,
        required: field.required,
        validation: field.validation,
        options: field.options,
      },
      values[field.key],
    );
    if (!result.valid && result.error) errors[field.key] = result.error;
  }

  React.useEffect(() => {
    onValidationChange?.({
      valid: Object.keys(errors).length === 0,
      errors,
    });
  }, [JSON.stringify(errors)]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <DynamicFieldForm
      {...rest}
      fields={fields}
      values={values}
      onChange={onChange}
      errors={errors}
    />
  );
}

// === Single-value display (for tables/lists) =================================

export function DynamicFieldDisplay({
  field,
  value,
}: {
  field: DynamicFieldDefinition;
  value: unknown;
}) {
  if (value === null || value === undefined || value === '') {
    return <span className="text-foreground-subtle">—</span>;
  }

  switch (field.type) {
    case 'BOOLEAN':
      return value ? (
        <span className="inline-flex items-center gap-1 text-profit">
          <Check className="size-3.5" /> Yes
        </span>
      ) : (
        <span className="text-loss">No</span>
      );
    case 'RATING': {
      const n = Number(value);
      const max = field.validation?.max ?? 5;
      const min = field.validation?.min ?? 1;
      return (
        <span className="inline-flex items-center gap-0.5 font-mono tabular-nums">
          {Array.from({ length: max - min + 1 }, (_, i) => (
            <Star
              key={i}
              className={cn(
                'size-3',
                n >= min + i ? 'fill-amber-400 text-amber-400' : 'text-foreground-subtle',
              )}
            />
          ))}
          <span className="ml-1.5 text-foreground-muted">{n}/{max}</span>
        </span>
      );
    }
    case 'MULTI_SELECT': {
      const arr = Array.isArray(value) ? (value as string[]) : [];
      const labels = arr
        .map((v) => field.options.find((o) => o.value === v)?.label ?? v)
        .join(', ');
      return <span>{labels || '—'}</span>;
    }
    case 'DATE':
      return (
        <span className="font-mono tabular-nums">
          {new Date(String(value)).toLocaleDateString()}
        </span>
      );
    case 'NUMBER':
      return (
        <span className="font-mono tabular-nums">{Number(value).toLocaleString()}</span>
      );
    default:
      return <span>{String(value)}</span>;
  }
}
