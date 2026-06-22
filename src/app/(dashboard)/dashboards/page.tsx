import { redirect } from 'next/navigation';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { DashboardBuilder } from '@/components/dashboards/dashboard-builder';
import type { DynamicFieldDefinition } from '@/components/fields/dynamic-field-renderer';

export const metadata = {
  title: 'Dashboards',
};

export default async function DashboardsPage() {
  const session = await auth();
  if (!session?.user?.id) redirect('/login');
  const userId = session.user.id;

  const [dashboards, fields] = await Promise.all([
    prisma.dashboard.findMany({
      where: { userId },
      orderBy: [{ order: 'asc' }, { createdAt: 'asc' }],
      include: { widgets: { orderBy: { position: 'asc' } } },
    }),
    prisma.customField.findMany({
      where: { userId },
      orderBy: { order: 'asc' },
      include: { options: { orderBy: { order: 'asc' } } },
    }),
  ]);

  const fieldDefs: DynamicFieldDefinition[] = fields.map((f) => ({
    id: f.id,
    key: f.key,
    name: f.name,
    type: f.type,
    required: f.required,
    validation: (f.validation as DynamicFieldDefinition['validation']) ?? null,
    options: f.options.map((o) => ({ label: o.label, value: o.value })),
  }));

  const dashboardData = dashboards.map((d) => ({
    id: d.id,
    name: d.name,
    isDefault: d.isDefault,
    order: d.order,
    widgets: d.widgets.map((w) => ({
      id: w.id,
      type: w.type,
      width: w.width,
      height: w.height,
      config: (w.config as Record<string, unknown> | null) ?? null,
      position: w.position,
    })),
  }));

  return (
    <DashboardBuilder
      initialDashboards={dashboardData}
      fields={fieldDefs}
    />
  );
}
