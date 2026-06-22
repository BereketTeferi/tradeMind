'use client';

import * as React from 'react';
import { useForm, useFieldArray } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { Plus, Trash2, GripVertical } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogClose,
} from '@/components/ui/dialog';
import { Button, Input, Label, Textarea, Switch, Badge, Separator } from '@/components/ui';
import { LiveValidatingFieldForm } from './dynamic-field-renderer';
import {
  createFieldSchema,
  fieldKeyFromName,
  FIELD_TYPE_META,
  type CreateFieldInput,
  type FieldType,
} from '@/lib/field-types';
import type { DynamicFieldDefinition } from './dynamic-field-renderer';
import { createField, updateField } from '@/lib/actions/fields';
import { cn } from '@/lib/utils';

interface FieldEditorDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initial?: DynamicFieldDefinition; // undefined = create mode
  // Used to show the live preview
  allFields: DynamicFieldDefinition[];
}

export function FieldEditorDialog({
  open,
  onOpenChange,
  initial,
  allFields,
}: FieldEditorDialogProps) {
  const isEdit = Boolean(initial);

  const form = useForm<CreateFieldInput>({
    resolver: zodResolver(createFieldSchema),
    defaultValues: {
      name: initial?.name ?? '',
      key: initial?.key ?? '',
      type: initial?.type ?? 'TEXT',
      required: initial?.required ?? false,
      options: initial?.options ?? [],
      validation: initial?.validation ?? undefined,
    },
  });

  const { register, control, handleSubmit, watch, setValue, reset, formState } = form;
  const { errors } = formState;
  const { fields: optionRows, append, remove, move } = useFieldArray({
    control,
    name: 'options',
  });

  const [submitting, setSubmitting] = React.useState(false);

  // Reset when opening with new initial values
  React.useEffect(() => {
    if (open) {
      reset({
        name: initial?.name ?? '',
        key: initial?.key ?? '',
        type: initial?.type ?? 'TEXT',
        required: initial?.required ?? false,
        options: initial?.options ?? [],
        validation: initial?.validation ?? undefined,
      });
    }
  }, [open, initial, reset]);

  const watchedName = watch('name');
  const watchedKey = watch('key');
  const watchedType = watch('type');
  const watchedRequired = watch('required');
  const watchedOptions = watch('options') ?? [];
  const watchedValidation = watch('validation');

  // Auto-generate key from name (only on create + if user hasn't customized it)
  const lastAutoName = React.useRef<string>('');
  React.useEffect(() => {
    if (isEdit) return;
    if (watchedName === lastAutoName.current) return;
    lastAutoName.current = watchedName;
    if (!watchedKey || watchedKey === fieldKeyFromName(lastAutoName.current)) {
      setValue('key', fieldKeyFromName(watchedName));
    }
  }, [watchedName, isEdit, setValue, watchedKey]);

  const typeMeta = FIELD_TYPE_META[watchedType as FieldType];
  const needsOptions = typeMeta.hasOptions;

  // Live preview: build a synthetic field from the form values
  const previewField: DynamicFieldDefinition = React.useMemo(
    () => ({
      id: initial?.id ?? 'preview',
      key: watchedKey || 'preview',
      name: watchedName || 'Field name',
      type: watchedType as FieldType,
      required: watchedRequired,
      validation: watchedValidation ?? null,
      options: (watchedOptions ?? []).map((o, i) => ({
        value: o.value || `option_${i + 1}`,
        label: o.label || `Option ${i + 1}`,
      })),
    }),
    [initial, watchedKey, watchedName, watchedType, watchedRequired, watchedValidation, watchedOptions],
  );

  const [previewValues, setPreviewValues] = React.useState<Record<string, unknown>>({});
  const [validationOk, setValidationOk] = React.useState(true);

  async function onSubmit(values: CreateFieldInput) {
    if (!validationOk) {
      toast.error('Preview validation failing — fix the issue before saving.');
      return;
    }
    setSubmitting(true);
    try {
      if (initial) {
        await updateField(initial.id, values);
        toast.success(`Field "${values.name}" updated`);
      } else {
        await createField(values);
        toast.success(`Field "${values.name}" created`);
      }
      onOpenChange(false);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Failed to save field');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent size="xl" className="max-h-[90vh] overflow-hidden">
        <DialogHeader>
          <DialogTitle>{isEdit ? 'Edit field' : 'Create field'}</DialogTitle>
          <DialogDescription>
            Define a custom field that will appear on every trade you log.
          </DialogDescription>
        </DialogHeader>

        <div className="grid grid-cols-1 gap-6 overflow-y-auto pr-2 lg:grid-cols-2">
          {/* === Form === */}
          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="name">Name</Label>
              <Input
                id="name"
                placeholder="e.g. Setup"
                {...register('name')}
                error={errors.name?.message}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="key">
                Key
                <span className="ml-1 text-foreground-subtle">(auto-generated)</span>
              </Label>
              <Input
                id="key"
                placeholder="setup"
                {...register('key')}
                error={errors.key?.message}
                className="font-mono"
              />
            </div>

            <div className="space-y-1.5">
              <Label>Type</Label>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {Object.values(FIELD_TYPE_META).map((meta) => {
                  const selected = watchedType === meta.type;
                  return (
                    <button
                      key={meta.type}
                      type="button"
                      onClick={() => {
                        setValue('type', meta.type as FieldType);
                        if (!meta.hasOptions) setValue('options', []);
                        if (meta.defaultValidation) setValue('validation', meta.defaultValidation);
                      }}
                      className={cn(
                        'flex flex-col items-start gap-1 rounded-md border p-3 text-left transition-all',
                        selected
                          ? 'border-primary bg-primary/10 shadow-glow-blue/30'
                          : 'border-border bg-card/40 hover:bg-card-hover hover:border-border-strong',
                      )}
                    >
                      <div className="flex items-center gap-2">
                        <Badge variant={selected ? 'default' : 'secondary'}>{meta.label}</Badge>
                      </div>
                      <p className="text-[11px] leading-snug text-foreground-muted">
                        {meta.description}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex items-center justify-between rounded-md border border-border bg-card/40 px-3 py-2">
              <div className="space-y-0.5">
                <Label htmlFor="required">Required</Label>
                <p className="text-xs text-foreground-muted">
                  Force a value before saving a trade.
                </p>
              </div>
              <Switch
                id="required"
                checked={watchedRequired}
                onCheckedChange={(c) => setValue('required', c)}
              />
            </div>

            {/* Options editor (for SELECT / MULTI_SELECT) */}
            {needsOptions && (
              <div className="space-y-2 rounded-md border border-border bg-card/40 p-3">
                <div className="flex items-center justify-between">
                  <Label>Options</Label>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      append({ label: '', value: '' })
                    }
                  >
                    <Plus />
                    Add
                  </Button>
                </div>
                <div className="space-y-2">
                  {optionRows.length === 0 && (
                    <p className="text-xs text-foreground-muted">
                      No options yet. Add at least one so traders can select a value.
                    </p>
                  )}
                  {optionRows.map((row, i) => (
                    <div key={row.id} className="flex items-center gap-2">
                      <button
                        type="button"
                        className="cursor-grab text-foreground-subtle hover:text-foreground"
                        title="Drag"
                      >
                        <GripVertical className="size-4" />
                      </button>
                      <Input
                        placeholder="Label"
                        {...register(`options.${i}.label` as const)}
                        className="flex-1"
                      />
                      <Input
                        placeholder="value"
                        {...register(`options.${i}.value` as const)}
                        className="flex-1 font-mono"
                        onChange={(e) => {
                          register(`options.${i}.value` as const).onChange(e);
                          // Auto-fill value from label if empty
                          const labelVal = (document.getElementById(`options.${i}.label`) as HTMLInputElement | null)?.value;
                          if (!e.target.value && labelVal) {
                            setValue(`options.${i}.value` as const, fieldKeyFromName(labelVal));
                          }
                        }}
                      />
                      <Button
                        type="button"
                        size="icon"
                        variant="ghost"
                        onClick={() => remove(i)}
                      >
                        <Trash2 />
                      </Button>
                    </div>
                  ))}
                </div>
                {optionRows.length > 1 && (
                  <p className="text-xs text-foreground-subtle">
                    Tip: values should be lowercase with underscores.
                  </p>
                )}
              </div>
            )}

            {/* Validation (for TEXT / NUMBER / RATING) */}
            {(watchedType === 'TEXT' ||
              watchedType === 'NUMBER' ||
              watchedType === 'RATING') && (
              <div className="space-y-3 rounded-md border border-border bg-card/40 p-3">
                <Label>Validation</Label>
                {watchedType === 'TEXT' && (
                  <div className="space-y-1.5">
                    <Label htmlFor="maxLength" className="text-xs text-foreground-muted">
                      Max characters
                    </Label>
                    <Input
                      id="maxLength"
                      type="number"
                      min={1}
                      max={5000}
                      value={watchedValidation?.maxLength ?? ''}
                      onChange={(e) =>
                        setValue('validation', {
                          ...watchedValidation,
                          maxLength: e.target.value ? Number(e.target.value) : undefined,
                        })
                      }
                    />
                  </div>
                )}
                {(watchedType === 'NUMBER' || watchedType === 'RATING') && (
                  <div className="grid grid-cols-2 gap-2">
                    <div className="space-y-1.5">
                      <Label htmlFor="min" className="text-xs text-foreground-muted">
                        Min
                      </Label>
                      <Input
                        id="min"
                        type="number"
                        value={watchedValidation?.min ?? ''}
                        onChange={(e) =>
                          setValue('validation', {
                            ...watchedValidation,
                            min: e.target.value ? Number(e.target.value) : undefined,
                          })
                        }
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="max" className="text-xs text-foreground-muted">
                        Max
                      </Label>
                      <Input
                        id="max"
                        type="number"
                        value={watchedValidation?.max ?? ''}
                        onChange={(e) =>
                          setValue('validation', {
                            ...watchedValidation,
                            max: e.target.value ? Number(e.target.value) : undefined,
                          })
                        }
                      />
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Notes (optional, free-form) */}
            <div className="space-y-1.5">
              <Label htmlFor="notes" className="text-foreground-muted">
                Notes (optional, future use)
              </Label>
              <Textarea
                id="notes"
                rows={2}
                placeholder="Why does this field matter to your trading?"
                disabled
              />
              <p className="text-xs text-foreground-subtle">
                Stored locally for now — full editor in a later phase.
              </p>
            </div>
          </div>

          {/* === Preview === */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <Label>Live preview</Label>
              <Badge variant={validationOk ? 'profit' : 'loss'}>
                {validationOk ? 'Valid' : 'Invalid'}
              </Badge>
            </div>
            <Separator />
            <Card className="p-4">
              <LiveValidatingFieldForm
                fields={[previewField]}
                values={previewValues}
                onChange={(v) => setPreviewValues(v)}
                onValidationChange={(r) => setValidationOk(r.valid)}
              />
            </Card>
            <p className="text-xs text-foreground-muted">
              The preview mirrors exactly what your traders will see when logging a trade.
            </p>
          </div>
        </div>

        <DialogFooter className="border-t border-border pt-4">
          <DialogClose asChild>
            <Button variant="outline" type="button">
              Cancel
            </Button>
          </DialogClose>
          <Button
            type="button"
            loading={submitting}
            onClick={handleSubmit(onSubmit)}
            disabled={!validationOk}
          >
            {isEdit ? 'Save changes' : 'Create field'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// Local import to avoid circular reference
import { Card } from '@/components/ui';
