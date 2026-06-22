import Link from 'next/link';
import { auth } from '@/lib/auth';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, Badge, Separator } from '@/components/ui';
import { User as UserIcon, Mail, Calendar, Shield, Sliders, ArrowRight } from 'lucide-react';

export const metadata = {
  title: 'Settings',
};

export default async function SettingsPage() {
  const session = await auth();
  const user = session!.user;

  return (
    <div className="space-y-8">
      <div className="space-y-1">
        <h1 className="text-3xl font-semibold tracking-tight">Settings</h1>
        <p className="text-foreground-muted">Manage your account, fields, and preferences.</p>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <Link
          href="/settings/fields"
          className="group rounded-lg border border-border bg-card/40 p-5 transition-all hover:bg-card-hover hover:border-border-strong"
        >
          <div className="flex items-start justify-between">
            <div className="flex size-10 items-center justify-center rounded-md bg-primary/10 text-primary">
              <Sliders className="size-5" />
            </div>
            <ArrowRight className="size-4 text-foreground-subtle transition-transform group-hover:translate-x-1" />
          </div>
          <h3 className="mt-4 font-semibold text-foreground">Custom fields</h3>
          <p className="mt-1 text-sm text-foreground-muted">
            Define the dimensions of every trade — setups, emotions, confidence, anything.
          </p>
          <Badge variant="default" className="mt-3">Phase 3 ✓</Badge>
        </Link>

        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>Trading preferences</CardTitle>
                <CardDescription>Coming in Phase 4</CardDescription>
              </div>
              <Badge variant="secondary">Phase 4</Badge>
            </div>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-foreground-muted">
              Default symbol list, base currency, risk model, and timezone.
            </p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Profile</CardTitle>
          <CardDescription>Your account information</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <Row icon={UserIcon} label="Name" value={user.name ?? '—'} />
          <Separator />
          <Row icon={Mail} label="Email" value={user.email ?? '—'} />
          <Separator />
          <Row
            icon={Shield}
            label="Auth provider"
            value={<Badge variant="default">Email &amp; Password</Badge>}
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-loss">Danger zone</CardTitle>
          <CardDescription>Irreversible actions</CardDescription>
        </CardHeader>
        <CardContent>
          <p className="mb-4 text-sm text-foreground-muted">
            Account deletion is permanent. All trades, fields, dashboards, and insights
            will be removed.
          </p>
          <button
            disabled
            className="inline-flex h-9 items-center rounded-md border border-loss/30 bg-loss-subtle px-3 text-sm font-medium text-loss opacity-60 cursor-not-allowed"
          >
            Delete account (coming soon)
          </button>
        </CardContent>
      </Card>
    </div>
  );
}

function Row({
  icon: Icon,
  label,
  value,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: React.ReactNode;
}) {
  return (
    <div className="flex items-center justify-between">
      <div className="flex items-center gap-3">
        <div className="flex size-8 items-center justify-center rounded-md bg-muted text-foreground-muted">
          <Icon className="size-4" />
        </div>
        <span className="text-sm font-medium text-foreground">{label}</span>
      </div>
      <span className="text-sm text-foreground-muted">{value}</span>
    </div>
  );
}
