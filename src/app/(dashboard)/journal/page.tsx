import { redirect } from 'next/navigation';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { TradeJournal } from '@/components/trades/trade-journal';
import type { DynamicFieldDefinition } from '@/components/fields/dynamic-field-renderer';

export const metadata = {
  title: 'Trade Journal',
};

export default async function JournalPage() {
  const session = await auth();
  if (!session?.user?.id) redirect('/login');
  const userId = session.user.id;

  const [trades, fields] = await Promise.all([
    prisma.trade.findMany({
      where: { userId },
      orderBy: { openDate: 'desc' },
      take: 50,
      include: {
        values: { include: { field: { include: { options: true } } } },
        _count: { select: { screenshots: true } },
      },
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

  return (
    <TradeJournal
      initialTrades={trades}
      initialTotal={await prisma.trade.count({ where: { userId } })}
      initialFields={fieldDefs}
    />
  );
}
