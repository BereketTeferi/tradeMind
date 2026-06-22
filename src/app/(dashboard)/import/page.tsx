import { redirect } from 'next/navigation';
import { auth } from '@/lib/auth';
import { ImportWizard, ImportHistory } from '@/components/import/import-wizard';

export const metadata = {
  title: 'Import',
};

export default async function ImportPage() {
  const session = await auth();
  if (!session?.user?.id) redirect('/login');

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">Import</h1>
        <p className="text-sm text-foreground-muted">
          Upload a CSV export from your broker. We auto-map columns and detect duplicates.
        </p>
      </div>

      <ImportWizard />
      <ImportHistory />
    </div>
  );
}
