'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { auth } from '@/lib/auth';
import type { Prisma } from '@prisma/client';
import { WidgetType } from '@prisma/client';

async function requireUser() {
  const session = await auth();
  if (!session?.user?.id) throw new Error('Unauthorized');
  return session.user.id;
}

// === Types ===================================================================

export interface DashboardWithWidgets {
  id: string;
  name: string;
  isDefault: boolean;
  order: number;
  widgets: Array<{
    id: string;
    type: WidgetType;
    width: number;
    height: string;
    config: Record<string, unknown> | null;
    position: number;
  }>;
}

// === List ====================================================================

export async function listDashboards(): Promise<DashboardWithWidgets[]> {
  const userId = await requireUser();
  return prisma.dashboard.findMany({
    where: { userId },
    orderBy: [{ order: 'asc' }, { createdAt: 'asc' }],
    include: { widgets: { orderBy: { position: 'asc' } } },
  }) as Promise<DashboardWithWidgets[]>;
}

export async function getDashboard(id: string): Promise<DashboardWithWidgets | null> {
  const userId = await requireUser();
  return prisma.dashboard.findFirst({
    where: { id, userId },
    include: { widgets: { orderBy: { position: 'asc' } } },
  }) as Promise<DashboardWithWidgets | null>;
}

// === Create ==================================================================

const createSchema = z.object({
  name: z.string().min(1).max(64),
});

export async function createDashboard(name: string) {
  const userId = await requireUser();
  const parsed = createSchema.parse({ name });

  const last = await prisma.dashboard.findFirst({
    where: { userId },
    orderBy: { order: 'desc' },
    select: { order: true },
  });
  const nextOrder = (last?.order ?? -1) + 1;

  const dashboard = await prisma.dashboard.create({
    data: {
      userId,
      name: parsed.name.trim(),
      order: nextOrder,
      isDefault: false,
    },
  });

  // If this is the user's first dashboard, mark it default
  const count = await prisma.dashboard.count({ where: { userId } });
  if (count === 1) {
    await prisma.dashboard.update({
      where: { id: dashboard.id },
      data: { isDefault: true },
    });
  }

  revalidatePath('/dashboards');
  return dashboard;
}

// === Update ==================================================================

const updateSchema = z.object({
  name: z.string().min(1).max(64).optional(),
  isDefault: z.boolean().optional(),
});

export async function updateDashboard(id: string, input: z.infer<typeof updateSchema>) {
  const userId = await requireUser();
  const parsed = updateSchema.parse(input);

  const existing = await prisma.dashboard.findFirst({
    where: { id, userId },
    select: { id: true },
  });
  if (!existing) throw new Error('Dashboard not found');

  if (parsed.isDefault === true) {
    // Unset default on all others
    await prisma.dashboard.updateMany({
      where: { userId, NOT: { id } },
      data: { isDefault: false },
    });
  }

  await prisma.dashboard.update({
    where: { id },
    data: parsed,
  });

  revalidatePath('/dashboards');
  return { id };
}

// === Delete ==================================================================

export async function deleteDashboard(id: string) {
  const userId = await requireUser();
  const existing = await prisma.dashboard.findFirst({
    where: { id, userId },
    select: { id: true, isDefault: true },
  });
  if (!existing) throw new Error('Dashboard not found');

  await prisma.dashboard.delete({ where: { id } });

  // If we deleted the default, mark another as default
  if (existing.isDefault) {
    const next = await prisma.dashboard.findFirst({
      where: { userId },
      orderBy: { order: 'asc' },
      select: { id: true },
    });
    if (next) {
      await prisma.dashboard.update({
        where: { id: next.id },
        data: { isDefault: true },
      });
    }
  }

  revalidatePath('/dashboards');
  return { id };
}

// === Widgets =================================================================

const widgetSchema = z.object({
  type: z.nativeEnum(WidgetType),
  width: z.number().int().min(1).max(12).default(6),
  height: z.enum(['sm', 'md', 'lg']).default('md'),
  config: z.record(z.string(), z.unknown()).nullable().optional(),
});

export async function addWidget(dashboardId: string, input: z.infer<typeof widgetSchema>) {
  const userId = await requireUser();
  const parsed = widgetSchema.parse(input);

  const dashboard = await prisma.dashboard.findFirst({
    where: { id: dashboardId, userId },
    select: { id: true },
  });
  if (!dashboard) throw new Error('Dashboard not found');

  const last = await prisma.dashboardWidget.findFirst({
    where: { dashboardId },
    orderBy: { position: 'desc' },
    select: { position: true },
  });
  const nextPos = (last?.position ?? -1) + 1;

  await prisma.dashboardWidget.create({
    data: {
      dashboardId,
      type: parsed.type,
      width: parsed.width,
      height: parsed.height,
      config: parsed.config ? (parsed.config as Prisma.InputJsonValue) : undefined,
      position: nextPos,
    },
  });

  revalidatePath('/dashboards');
  return { ok: true };
}

export async function updateWidget(
  widgetId: string,
  input: Partial<z.infer<typeof widgetSchema>>,
) {
  const userId = await requireUser();
  const widget = await prisma.dashboardWidget.findFirst({
    where: { id: widgetId, dashboard: { userId } },
    select: { id: true },
  });
  if (!widget) throw new Error('Widget not found');

  await prisma.dashboardWidget.update({
    where: { id: widgetId },
    data: {
      ...(input.width !== undefined && { width: input.width }),
      ...(input.height !== undefined && { height: input.height }),
      ...(input.config !== undefined && {
        config: input.config ? (input.config as Prisma.InputJsonValue) : undefined,
      }),
    },
  });

  revalidatePath('/dashboards');
  return { ok: true };
}

export async function removeWidget(widgetId: string) {
  const userId = await requireUser();
  const widget = await prisma.dashboardWidget.findFirst({
    where: { id: widgetId, dashboard: { userId } },
    select: { id: true, dashboardId: true, position: true },
  });
  if (!widget) throw new Error('Widget not found');

  await prisma.$transaction([
    prisma.dashboardWidget.delete({ where: { id: widgetId } }),
    // Re-pack positions
    prisma.dashboardWidget.updateMany({
      where: {
        dashboardId: widget.dashboardId,
        position: { gt: widget.position },
      },
      data: { position: { decrement: 1 } },
    }),
  ]);

  revalidatePath('/dashboards');
  return { ok: true };
}

export async function reorderWidgets(
  dashboardId: string,
  orderedIds: string[],
) {
  const userId = await requireUser();
  const dashboard = await prisma.dashboard.findFirst({
    where: { id: dashboardId, userId },
    include: { widgets: { select: { id: true } } },
  });
  if (!dashboard) throw new Error('Dashboard not found');

  const owned = new Set(dashboard.widgets.map((w) => w.id));
  if (orderedIds.some((id) => !owned.has(id))) {
    throw new Error('Some widgets do not belong to this dashboard');
  }

  await prisma.$transaction(
    orderedIds.map((id, idx) =>
      prisma.dashboardWidget.update({
        where: { id },
        data: { position: idx },
      }),
    ),
  );

  revalidatePath('/dashboards');
  return { ok: true };
}
