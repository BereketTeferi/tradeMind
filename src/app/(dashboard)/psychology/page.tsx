import { redirect } from 'next/navigation';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { PsychologyDashboard } from '@/components/psychology/psychology-dashboard';
import type { DynamicFieldDefinition } from '@/components/fields/dynamic-field-renderer';

export const metadata = {
  title: 'Psychology',
};

export default async function PsychologyPage() {
  const session = await auth();
  if (!session?.user?.id) redirect('/login');
  const userId = session.user.id;

  const fields = await prisma.customField.findMany({
    where: { userId },
    orderBy: { order: 'asc' },
    include: { options: { orderBy: { order: 'asc' } } },
  });

  const fieldDefs: DynamicFieldDefinition[] = fields.map((f) => ({
    id: f.id,
    key: f.key,
    name: f.name,
    type: f.type,
    required: f.required,
    validation: (f.validation as DynamicFieldDefinition['validation']) ?? null,
    options: f.options.map((o) => ({ label: o.label, value: o.value })),
  }));

  return <PsychologyDashboard initialFields={fieldDefs} />;
}
