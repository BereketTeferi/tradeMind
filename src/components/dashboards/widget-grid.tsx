'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  rectSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { GripVertical, X, Maximize2, Minimize2 } from 'lucide-react';
import { toast } from 'sonner';
import { Card, Button, Badge } from '@/components/ui';
import { cn } from '@/lib/utils';
import { WidgetRenderer } from './widget-renderer';
import { reorderWidgets, removeWidget, updateWidget } from '@/lib/actions/dashboards';
import type { WidgetType } from '@prisma/client';

interface WidgetData {
  id: string;
  type: WidgetType;
  width: number;
  height: 'sm' | 'md' | 'lg';
  config: Record<string, unknown> | null;
  position: number;
}

interface WidgetGridProps {
  dashboardId: string;
  widgets: WidgetData[];
  onChange: () => void;
  readOnly?: boolean;
}

const HEIGHTS = {
  sm: 'min-h-[160px]',
  md: 'min-h-[300px]',
  lg: 'min-h-[420px]',
} as const;

export function WidgetGrid({ dashboardId, widgets, onChange, readOnly }: WidgetGridProps) {
  const router = useRouter();
  const [items, setItems] = React.useState(widgets);
  const [dragDisabled, setDragDisabled] = React.useState(false);

  React.useEffect(() => {
    setItems(widgets);
  }, [widgets]);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const handleDragEnd = async (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;

    const oldIndex = items.findIndex((w) => w.id === active.id);
    const newIndex = items.findIndex((w) => w.id === over.id);
    if (oldIndex < 0 || newIndex < 0) return;

    const next = arrayMove(items, oldIndex, newIndex);
    setItems(next);

    try {
      await reorderWidgets(dashboardId, next.map((w) => w.id));
      onChange();
      router.refresh();
    } catch (e) {
      toast.error('Failed to reorder');
      setItems(items); // revert
    }
  };

  const handleRemove = async (id: string) => {
    if (!confirm('Remove this widget?')) return;
    try {
      await removeWidget(id);
      onChange();
      router.refresh();
      toast.success('Widget removed');
    } catch (e) {
      toast.error('Failed to remove');
    }
  };

  const handleResize = async (id: string, current: 'sm' | 'md' | 'lg') => {
    const order: Array<'sm' | 'md' | 'lg'> = ['sm', 'md', 'lg'];
    const next = order[(order.indexOf(current) + 1) % order.length]!;
    try {
      await updateWidget(id, { height: next });
      onChange();
    } catch (e) {
      toast.error('Failed to resize');
    }
  };

  if (items.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center gap-3 rounded-lg border border-dashed border-border bg-card/30 px-6 py-16 text-center">
        <div className="flex size-12 items-center justify-center rounded-full bg-muted text-foreground-muted">
          <Maximize2 className="size-5" />
        </div>
        <div>
          <h3 className="font-semibold text-foreground">This dashboard is empty</h3>
          <p className="mt-1 text-sm text-foreground-muted">
            Add widgets from the palette on the right to start building.
          </p>
        </div>
      </div>
    );
  }

  return (
    <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
      <SortableContext items={items.map((w) => w.id)} strategy={rectSortingStrategy}>
        <div className="grid grid-cols-12 gap-4">
          {items.map((w) => (
            <SortableWidget
              key={w.id}
              widget={w}
              onRemove={() => handleRemove(w.id)}
              onResize={() => handleResize(w.id, w.height)}
              readOnly={readOnly}
            />
          ))}
        </div>
      </SortableContext>
    </DndContext>
  );
}

// === Sortable widget wrapper =================================================

function SortableWidget({
  widget,
  onRemove,
  onResize,
  readOnly,
}: {
  widget: WidgetData;
  onRemove: () => void;
  onResize: () => void;
  readOnly?: boolean;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: widget.id,
    disabled: readOnly,
  });

  const style: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.6 : 1,
    zIndex: isDragging ? 10 : 0,
  };

  // Column span based on width (1-12)
  const colSpan = `col-span-12 lg:col-span-${widget.width}`;

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={cn(colSpan, HEIGHTS[widget.height], 'group relative')}
    >
      {/* Widget controls overlay */}
      {!readOnly && (
        <div className="pointer-events-none absolute right-2 top-2 z-10 flex items-center gap-1 opacity-0 transition-opacity group-hover:opacity-100">
          <button
            {...attributes}
            {...listeners}
            className="pointer-events-auto inline-flex size-7 cursor-grab items-center justify-center rounded-md bg-background/80 text-foreground-muted backdrop-blur hover:text-foreground"
            aria-label="Drag"
          >
            <GripVertical className="size-3.5" />
          </button>
          <button
            onClick={onResize}
            className="pointer-events-auto inline-flex size-7 items-center justify-center rounded-md bg-background/80 text-foreground-muted backdrop-blur hover:text-foreground"
            aria-label="Resize"
          >
            {widget.height === 'lg' ? <Minimize2 className="size-3.5" /> : <Maximize2 className="size-3.5" />}
          </button>
          <button
            onClick={onRemove}
            className="pointer-events-auto inline-flex size-7 items-center justify-center rounded-md bg-background/80 text-foreground-muted backdrop-blur hover:text-loss"
            aria-label="Remove"
          >
            <X className="size-3.5" />
          </button>
        </div>
      )}

      <WidgetRenderer widget={widget} />
    </div>
  );
}
