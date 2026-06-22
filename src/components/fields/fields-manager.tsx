'use client';

import * as React from 'react';
import { toast } from 'sonner';
import {
  Plus,
  Pencil,
  Trash2,
  ArrowUp,
  ArrowDown,
  Type,
  Hash,
  List,
  Tags,
  Calendar,
  ToggleLeft,
  Star,
} from 'lucide-react';
import {
  Button,
  Card,
  CardContent,
  EmptyState,
  Badge,
  Spinner,
  Switch,
  Label,
} from '@/components/ui';
import {
  LiveValidatingFieldForm,
  DynamicFieldDisplay,
  type DynamicFieldDefinition,
} from './dynamic-field-renderer';
import { FieldEditorDialog } from './field-editor-dialog';
import { getFields, deleteField, reorderFields } from '@/lib/actions/fields';
import {
  FIELD_TYPE_META,
  type FieldType,
} from '@/lib/field-types';
import { cn } from '@/lib/utils';

const ICON_MAP: Record<FieldType, React.ComponentType<{ className?: string }>> = {
  TEXT: Type,
  NUMBER: Hash,
  SELECT: List,
  MULTI_SELECT: Tags,
  DATE: Calendar,
  BOOLEAN: ToggleLeft,
  RATING: Star,
};

export function FieldsManager() {
  const [fields, setFields] = React.useState<DynamicFieldDefinition[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [editing, setEditing] = React.useState<DynamicFieldDefinition | null>(null);
  const [creating, setCreating] = React.useState(false);
  const [reordering, setReordering] = React.useState(false);

  const refresh = React.useCallback(async () => {
    setLoading(true);
    try {
      const rows = await getFields();
      setFields(
        rows.map((f) => ({
          id: f.id,
          key: f.key,
          name: f.name,
          type: f.type,
          required: f.required,
          validation: (f.validation as DynamicFieldDefinition['validation']) ?? null,
          options: f.options.map((o) => ({ label: o.label, value: o.value })),
        })),
      );
    } catch (e) {
      toast.error('Failed to load fields');
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    refresh();
  }, [refresh]);

  async function handleDelete(id: string, name: string) {
    if (!confirm(`Delete field "${name}"? This cannot be undone.`)) return;
    try {
      await deleteField(id);
      toast.success(`Deleted "${name}"`);
      refresh();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Failed to delete');
    }
  }

  async function handleMove(index: number, dir: -1 | 1) {
    const next = index + dir;
    if (next < 0 || next >= fields.length) return;
    setReordering(true);
    try {
      const reordered = [...fields];
      const [moved] = reordered.splice(index, 1);
      reordered.splice(next, 0, moved!);
      setFields(reordered);
      await reorderFields(reordered.map((f) => f.id));
    } catch (e) {
      toast.error('Failed to reorder');
      refresh();
    } finally {
      setReordering(false);
    }
  }

  // Live preview state (all fields combined)
  const [previewValues, setPreviewValues] = React.useState<Record<string, unknown>>({});
  const [validationResult, setValidationResult] = React.useState<{
    valid: boolean;
    errors: Record<string, string>;
  }>({ valid: true, errors: {} });

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight">Custom fields</h1>
          <p className="text-sm text-foreground-muted">
            Define the dimensions of every trade you log. Fields appear on every trade form.
          </p>
        </div>
        <Button onClick={() => setCreating(true)}>
          <Plus />
          New field
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* === Left: list === */}
        <div className="lg:col-span-2">
          {loading ? (
            <Card>
              <CardContent className="flex items-center justify-center gap-2 py-16">
                <Spinner />
                <span className="text-sm text-foreground-muted">Loading fields…</span>
              </CardContent>
            </Card>
          ) : fields.length === 0 ? (
            <EmptyState
              icon={<Plus className="size-5" />}
              title="No custom fields yet"
              description="Create your first field to start capturing the dimensions of your trading — setups, emotions, mistakes, anything that matters to you."
              action={
                <Button onClick={() => setCreating(true)}>
                  <Plus />
                  Create your first field
                </Button>
              }
            />
          ) : (
            <Card>
              <div className="divide-y divide-border">
                {fields.map((field, i) => {
                  const meta = FIELD_TYPE_META[field.type];
                  const Icon = ICON_MAP[field.type];
                  return (
                    <div
                      key={field.id}
                      className={cn(
                        'flex items-center gap-3 p-4 transition-colors hover:bg-card-hover',
                        reordering && 'opacity-60',
                      )}
                    >
                      <div className="flex flex-col items-center gap-0.5">
                        <button
                          onClick={() => handleMove(i, -1)}
                          disabled={i === 0 || reordering}
                          className="rounded p-0.5 text-foreground-subtle hover:bg-card hover:text-foreground disabled:opacity-30 disabled:hover:bg-transparent"
                          aria-label="Move up"
                        >
                          <ArrowUp className="size-3" />
                        </button>
                        <button
                          onClick={() => handleMove(i, 1)}
                          disabled={i === fields.length - 1 || reordering}
                          className="rounded p-0.5 text-foreground-subtle hover:bg-card hover:text-foreground disabled:opacity-30 disabled:hover:bg-transparent"
                          aria-label="Move down"
                        >
                          <ArrowDown className="size-3" />
                        </button>
                      </div>

                      <div className="flex size-9 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary">
                        <Icon className="size-4" />
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span className="truncate font-medium text-foreground">
                            {field.name}
                          </span>
                          {field.required && (
                            <Badge variant="loss" className="text-[10px]">Required</Badge>
                          )}
                          <Badge variant="secondary" className="font-mono">
                            {meta.label}
                          </Badge>
                        </div>
                        <div className="flex items-center gap-2 text-xs text-foreground-subtle">
                          <span className="font-mono">{field.key}</span>
                          {field.options.length > 0 && (
                            <>
                              <span>·</span>
                              <span>{field.options.length} option{field.options.length === 1 ? '' : 's'}</span>
                            </>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => setEditing(field)}
                          aria-label="Edit"
                        >
                          <Pencil />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleDelete(field.id, field.name)}
                          aria-label="Delete"
                          className="hover:text-loss"
                        >
                          <Trash2 />
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </Card>
          )}
        </div>

        {/* === Right: live preview === */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <Label>Live form preview</Label>
            <Badge variant={validationResult.valid ? 'profit' : 'loss'}>
              {validationResult.valid ? 'Valid' : `${Object.keys(validationResult.errors).length} error${Object.keys(validationResult.errors).length === 1 ? '' : 's'}`}
            </Badge>
          </div>
          <Card>
            <CardContent className="p-4">
              {fields.length === 0 ? (
                <p className="text-center text-sm text-foreground-muted py-8">
                  Your trade form will appear here once you add a field.
                </p>
              ) : (
                <LiveValidatingFieldForm
                  fields={fields}
                  values={previewValues}
                  onChange={setPreviewValues}
                  onValidationChange={setValidationResult}
                />
              )}
            </CardContent>
          </Card>

          {/* Sample values display */}
          {fields.length > 0 && Object.keys(previewValues).length > 0 && (
            <Card>
              <CardContent className="p-4 space-y-2">
                <Label>Stored as</Label>
                <div className="space-y-1.5">
                  {fields.map((f) => (
                    <div
                      key={f.id}
                      className="flex items-center justify-between text-sm"
                    >
                      <span className="text-foreground-muted">{f.name}</span>
                      <DynamicFieldDisplay field={f} value={previewValues[f.key]} />
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label>Analytics auto-generation</Label>
                  <p className="text-xs text-foreground-muted">
                    Each field will auto-generate analytics in Phase 7.
                  </p>
                </div>
                <Switch checked disabled />
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      <FieldEditorDialog
        open={creating}
        onOpenChange={setCreating}
        allFields={fields}
      />
      <FieldEditorDialog
        open={Boolean(editing)}
        onOpenChange={(o) => !o && setEditing(null)}
        initial={editing ?? undefined}
        allFields={fields}
      />
    </div>
  );
}
