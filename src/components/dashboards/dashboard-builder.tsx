'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { Plus, MoreHorizontal, Pencil, Trash2, Star, Check } from 'lucide-react';
import {
  Button,
  Input,
  Card,
  CardContent,
  Badge,
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogClose,
} from '@/components/ui';
import { cn } from '@/lib/utils';
import { WidgetGrid } from './widget-grid';
import { WidgetPalette } from './widget-palette';
import {
  listDashboards,
  createDashboard,
  deleteDashboard,
  updateDashboard,
} from '@/lib/actions/dashboards';
import type { DynamicFieldDefinition } from '@/components/fields/dynamic-field-renderer';

interface DashboardSummary {
  id: string;
  name: string;
  isDefault: boolean;
  order: number;
  widgets: Array<{
    id: string;
    type: string;
    width: number;
    height: string;
    config: Record<string, unknown> | null;
    position: number;
  }>;
}

export function DashboardBuilder({
  initialDashboards,
  fields,
}: {
  initialDashboards: DashboardSummary[];
  fields: DynamicFieldDefinition[];
}) {
  const router = useRouter();
  const [dashboards, setDashboards] = React.useState(initialDashboards);
  const [activeId, setActiveId] = React.useState(
    initialDashboards.find((d) => d.isDefault)?.id ?? initialDashboards[0]?.id ?? null,
  );
  const [editingName, setEditingName] = React.useState<string | null>(null);

  const active = dashboards.find((d) => d.id === activeId) ?? null;

  const refresh = React.useCallback(async () => {
    const next = await listDashboards();
    setDashboards(next as DashboardSummary[]);
  }, []);

  React.useEffect(() => {
    setDashboards(initialDashboards);
    if (
      !activeId ||
      !initialDashboards.find((d) => d.id === activeId)
    ) {
      setActiveId(
        initialDashboards.find((d) => d.isDefault)?.id ?? initialDashboards[0]?.id ?? null,
      );
    }
  }, [initialDashboards, activeId]);

  async function handleCreate() {
    const name = prompt('Dashboard name:', 'My Dashboard');
    if (!name?.trim()) return;
    try {
      const created = await createDashboard(name);
      await refresh();
      setActiveId(created.id);
      router.refresh();
      toast.success(`Created "${name}"`);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Failed to create');
    }
  }

  async function handleDelete(id: string, name: string) {
    if (!confirm(`Delete "${name}"? This cannot be undone.`)) return;
    try {
      await deleteDashboard(id);
      toast.success(`Deleted "${name}"`);
      await refresh();
      router.refresh();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Failed to delete');
    }
  }

  async function handleRename(id: string, newName: string) {
    try {
      await updateDashboard(id, { name: newName });
      await refresh();
      router.refresh();
      toast.success('Renamed');
    } catch (e) {
      toast.error('Failed to rename');
    }
  }

  async function handleSetDefault(id: string) {
    try {
      await updateDashboard(id, { isDefault: true });
      await refresh();
      router.refresh();
      setActiveId(id);
    } catch (e) {
      toast.error('Failed to set default');
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight">Dashboards</h1>
          <p className="text-sm text-foreground-muted">
            Build your own dashboards. Drag to reorder, click any widget to edit.
          </p>
        </div>
        <Button onClick={handleCreate}>
          <Plus />
          New dashboard
        </Button>
      </div>

      {dashboards.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center gap-3 py-16 text-center">
            <div className="flex size-12 items-center justify-center rounded-full bg-muted text-foreground-muted">
              <Plus className="size-5" />
            </div>
            <div>
              <h3 className="font-semibold text-foreground">No dashboards yet</h3>
              <p className="mt-1 text-sm text-foreground-muted">
                Create your first dashboard to start arranging widgets.
              </p>
            </div>
            <Button onClick={handleCreate}>
              <Plus />
              Create dashboard
            </Button>
          </CardContent>
        </Card>
      ) : (
        <>
          {/* Tabs row */}
          <div className="flex flex-wrap items-center gap-2 border-b border-border pb-2">
            {dashboards.map((d) => (
              <button
                key={d.id}
                onClick={() => setActiveId(d.id)}
                className={cn(
                  'group flex items-center gap-2 rounded-md px-3 py-1.5 text-sm font-medium transition-all',
                  activeId === d.id
                    ? 'bg-primary/10 text-primary'
                    : 'text-foreground-muted hover:bg-card-hover hover:text-foreground',
                )}
              >
                {d.name}
                {d.isDefault && <Badge variant="secondary">Default</Badge>}
                <span className="font-mono text-[10px] text-foreground-subtle">
                  {d.widgets.length}
                </span>
              </button>
            ))}
          </div>

          {/* Active dashboard */}
          {active && (
            <div className="space-y-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-2">
                  <h2 className="text-lg font-semibold">{active.name}</h2>
                  {active.isDefault && <Badge variant="default">Default</Badge>}
                </div>
                <div className="flex items-center gap-2">
                  <WidgetPalette
                    dashboardId={active.id}
                    fields={fields}
                    onChange={() => {
                      refresh();
                      router.refresh();
                    }}
                  />
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="outline" size="icon">
                        <MoreHorizontal />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem onClick={() => setEditingName(active.id)}>
                        <Pencil />
                        Rename
                      </DropdownMenuItem>
                      {!active.isDefault && (
                        <DropdownMenuItem onClick={() => handleSetDefault(active.id)}>
                          <Star />
                          Set as default
                        </DropdownMenuItem>
                      )}
                      <DropdownMenuSeparator />
                      <DropdownMenuItem destructive onClick={() => handleDelete(active.id, active.name)}>
                        <Trash2 />
                        Delete dashboard
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </div>

              <WidgetGrid
                dashboardId={active.id}
                widgets={active.widgets.map((w) => ({
                  ...w,
                  type: w.type as keyof typeof import('@prisma/client').WidgetType,
                  height: w.height as 'sm' | 'md' | 'lg',
                })) as any}
                onChange={() => {
                  refresh();
                  router.refresh();
                }}
              />
            </div>
          )}
        </>
      )}

      {/* Rename dialog */}
      <Dialog open={Boolean(editingName)} onOpenChange={(o) => !o && setEditingName(null)}>
        <DialogContent size="sm">
          <DialogHeader>
            <DialogTitle>Rename dashboard</DialogTitle>
            <DialogDescription>Choose a new name for this dashboard.</DialogDescription>
          </DialogHeader>
          <RenameForm
            initial={dashboards.find((d) => d.id === editingName)?.name ?? ''}
            onSubmit={(newName) => {
              if (editingName) {
                handleRename(editingName, newName);
                setEditingName(null);
              }
            }}
            onCancel={() => setEditingName(null)}
          />
        </DialogContent>
      </Dialog>
    </div>
  );
}

function RenameForm({
  initial,
  onSubmit,
  onCancel,
}: {
  initial: string;
  onSubmit: (name: string) => void;
  onCancel: () => void;
}) {
  const [name, setName] = React.useState(initial);
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (name.trim()) onSubmit(name.trim());
      }}
      className="space-y-4"
    >
      <Input value={name} onChange={(e) => setName(e.target.value)} autoFocus />
      <DialogFooter>
        <DialogClose asChild>
          <Button type="button" variant="outline" onClick={onCancel}>
            Cancel
          </Button>
        </DialogClose>
        <Button type="submit">
          <Check />
          Save
        </Button>
      </DialogFooter>
    </form>
  );
}
