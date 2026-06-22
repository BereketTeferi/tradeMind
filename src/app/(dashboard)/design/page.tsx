import {
  Button,
  Input,
  Textarea,
  Label,
  Checkbox,
  Switch,
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  CardFooter,
  Separator,
  Skeleton,
  Spinner,
  Badge,
  Alert,
  AlertTitle,
  AlertDescription,
  Progress,
  EmptyState,
  Dialog,
  DialogTrigger,
  DialogContent,
  DialogHeader,
  DialogFooter,
  DialogTitle,
  DialogDescription,
  DialogClose,
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuCheckboxItem,
  Tabs,
  TabsList,
  TabsTrigger,
  TabsContent,
  Tooltip,
  TooltipTrigger,
  TooltipContent,
  TooltipProvider,
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
  Avatar,
  AvatarFallback,
  Kbd,
  KbdGroup,
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
  StatCard,
  Sparkline,
  Eyebrow,
  H1,
  H2,
  H3,
  Text,
  Muted,
} from '@/components/ui';
import {
  ArrowRight,
  Bell,
  Check,
  Inbox,
  Sparkles,
  TrendingUp,
  AlertTriangle,
  MoreHorizontal,
  Search,
  Mail,
} from 'lucide-react';

export const metadata = {
  title: 'Design system',
};

// Sample data for tables & sparklines
const sampleTrades = [
  { symbol: 'EURUSD', direction: 'Long', pnl: 320.5, rr: 2.1 },
  { symbol: 'GBPJPY', direction: 'Short', pnl: -150.0, rr: 0.8 },
  { symbol: 'XAUUSD', direction: 'Long', pnl: 1240.75, rr: 3.4 },
  { symbol: 'NAS100', direction: 'Short', pnl: -89.25, rr: 1.2 },
  { symbol: 'BTCUSD', direction: 'Long', pnl: 2100.0, rr: 4.2 },
];

const equityCurve = [10, 22, 18, 30, 35, 28, 42, 50, 45, 58, 62, 70, 68, 82, 90];

export default function DesignSystemPage() {
  return (
    <TooltipProvider delayDuration={150}>
      <div className="space-y-12">
        <div className="space-y-2">
          <Eyebrow>TradeMind</Eyebrow>
          <H1>Design system</H1>
          <Text>
            Every primitive that powers TradeMind. Use this page to audit the
            visual language as we add features.
          </Text>
        </div>

        {/* === TYPOGRAPHY === */}
        <Section title="Typography">
          <div className="space-y-4">
            <div>
              <Eyebrow>Eyebrow / Label</Eyebrow>
              <H1 className="mt-2">Display H1 — The trader&apos;s journal</H1>
              <H2 className="mt-2">Display H2 — Track every edge</H2>
              <H3 className="mt-2">Display H3 — Performance at a glance</H3>
            </div>
            <Separator />
            <div className="space-y-1">
              <Text>
                Body text — used for descriptions, paragraphs, and the bulk of
                inline copy across the product.
              </Text>
              <Muted>
                Muted helper text — metadata, captions, timestamps.
              </Muted>
              <div className="font-mono text-sm tabular-nums text-foreground">
                Mono numerics — $1,240.75 · 64.2% · RR 3.4 — always tabular.
              </div>
            </div>
          </div>
        </Section>

        {/* === COLORS === */}
        <Section title="Colors">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
            <Swatch label="Background" className="bg-background border border-border" />
            <Swatch label="Card" className="bg-card border border-border" />
            <Swatch label="Border" className="bg-border" />
            <Swatch label="Profit" className="bg-profit" />
            <Swatch label="Loss" className="bg-loss" />
            <Swatch label="Accent Blue" className="bg-accent-blue" />
            <Swatch label="Accent Purple" className="bg-accent-purple" />
          </div>
        </Section>

        {/* === BUTTONS === */}
        <Section title="Buttons">
          <div className="flex flex-wrap gap-3">
            <Button>Primary</Button>
            <Button variant="secondary">Secondary</Button>
            <Button variant="outline">Outline</Button>
            <Button variant="ghost">Ghost</Button>
            <Button variant="glass">Glass</Button>
            <Button variant="destructive">Destructive</Button>
            <Button variant="link">Link</Button>
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <Button size="sm">Small</Button>
            <Button size="default">Default</Button>
            <Button size="lg">Large</Button>
            <Button size="xl">Extra large</Button>
            <Button loading>Loading</Button>
            <Button>
              Get started
              <ArrowRight />
            </Button>
          </div>
        </Section>

        {/* === FORMS === */}
        <Section title="Form controls">
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div className="space-y-4">
              <div>
                <Label>Input</Label>
                <Input placeholder="Type something…" startIcon={<Search className="size-4" />} />
              </div>
              <div>
                <Label>Input with error</Label>
                <Input placeholder="Email" defaultValue="not-an-email" error="Invalid email" />
              </div>
              <div>
                <Label>Textarea</Label>
                <Textarea placeholder="Trade notes…" rows={3} />
              </div>
              <div>
                <Label>Select</Label>
                <Select>
                  <SelectTrigger>
                    <SelectValue placeholder="Choose a symbol" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="eurusd">EURUSD</SelectItem>
                    <SelectItem value="gbpjpy">GBPJPY</SelectItem>
                    <SelectItem value="xauusd">XAUUSD</SelectItem>
                    <SelectItem value="btcusd">BTCUSD</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-4">
              <div className="flex items-center justify-between rounded-md border border-border bg-card/40 p-3">
                <div className="flex items-center gap-3">
                  <Checkbox id="c1" defaultChecked />
                  <Label htmlFor="c1">Remember me</Label>
                </div>
                <Switch defaultChecked />
              </div>
              <div className="flex items-center justify-between rounded-md border border-border bg-card/40 p-3">
                <Label>Enable notifications</Label>
                <Switch />
              </div>
              <div className="space-y-2">
                <Label>Progress</Label>
                <Progress value={64} />
                <Progress value={42} tone="profit" />
                <Progress value={18} tone="loss" />
                <Progress indeterminate />
              </div>
            </div>
          </div>
        </Section>

        {/* === BADGES & ALERTS === */}
        <Section title="Badges & alerts">
          <div className="flex flex-wrap gap-2">
            <Badge>Default</Badge>
            <Badge variant="secondary">Secondary</Badge>
            <Badge variant="profit">+12.4%</Badge>
            <Badge variant="loss">-3.2%</Badge>
            <Badge variant="outline">Outline</Badge>
          </div>
          <div className="mt-4 space-y-3">
            <Alert>
              <Bell className="size-4" />
              <AlertTitle>Heads up</AlertTitle>
              <AlertDescription>
                Default alert — useful for in-page notifications.
              </AlertDescription>
            </Alert>
            <Alert variant="info">
              <Sparkles className="size-4" />
              <AlertTitle>New insight available</AlertTitle>
              <AlertDescription>
                Your AI insights engine has generated a new report.
              </AlertDescription>
            </Alert>
            <Alert variant="success">
              <Check className="size-4" />
              <AlertTitle>Trade saved</AlertTitle>
              <AlertDescription>EURUSD long +$320.50 added to your journal.</AlertDescription>
            </Alert>
            <Alert variant="warning">
              <AlertTriangle className="size-4" />
              <AlertTitle>Risk warning</AlertTitle>
              <AlertDescription>
                Your current position size exceeds 2% of account.
              </AlertDescription>
            </Alert>
            <Alert variant="destructive">
              <AlertTriangle className="size-4" />
              <AlertTitle>Duplicate trade detected</AlertTitle>
              <AlertDescription>
                This trade matches an existing entry — review before importing.
              </AlertDescription>
            </Alert>
          </div>
        </Section>

        {/* === CARDS === */}
        <Section title="Cards">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <Card>
              <CardHeader>
                <CardTitle>Default</CardTitle>
                <CardDescription>Subtle glass surface</CardDescription>
              </CardHeader>
              <CardContent>
                <Text>The default card style used throughout the app.</Text>
              </CardContent>
            </Card>
            <Card variant="elevated">
              <CardHeader>
                <CardTitle>Elevated</CardTitle>
                <CardDescription>Stronger blur + shadow</CardDescription>
              </CardHeader>
              <CardContent>
                <Text>For emphasis, popovers, modals.</Text>
              </CardContent>
            </Card>
            <Card variant="gradient">
              <CardHeader>
                <CardTitle>Gradient</CardTitle>
                <CardDescription>Animated gradient border</CardDescription>
              </CardHeader>
              <CardContent>
                <Text>Premium accents for hero content.</Text>
              </CardContent>
            </Card>
          </div>
        </Section>

        {/* === STAT CARDS / DASHBOARD WIDGETS === */}
        <Section title="Dashboard widgets">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard
              label="Net Profit"
              value="$12,480.50"
              delta={{ value: '+18.4%', direction: 'up', context: 'vs last month' }}
              icon={<TrendingUp className="size-4" />}
              tone="profit"
              sparkline={<Sparkline data={equityCurve} tone="profit" />}
            />
            <StatCard
              label="Win Rate"
              value="64.2%"
              delta={{ value: '+2.1%', direction: 'up', context: 'vs last week' }}
              tone="neutral"
              sparkline={<Sparkline data={equityCurve} tone="primary" />}
            />
            <StatCard
              label="Profit Factor"
              value="2.41"
              delta={{ value: '-0.12', direction: 'down', context: 'vs last month' }}
              tone="loss"
              sparkline={<Sparkline data={[...equityCurve].reverse()} tone="loss" />}
            />
            <StatCard
              label="Total Trades"
              value="87"
              delta={{ value: '+12', direction: 'up', context: 'this week' }}
              tone="neutral"
            />
          </div>
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
            <StatCard label="Loading" value="$0.00" loading />
            <StatCard label="Avg RR" value="2.1" tone="neutral" />
            <StatCard label="Largest Win" value="+$4,250" tone="profit" />
          </div>
        </Section>

        {/* === TABLE === */}
        <Section title="Table (terminal-style)">
          <Card>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Symbol</TableHead>
                  <TableHead>Direction</TableHead>
                  <TableHead className="text-right">RR</TableHead>
                  <TableHead className="text-right">P&amp;L</TableHead>
                  <TableHead className="w-10" />
                </TableRow>
              </TableHeader>
              <TableBody>
                {sampleTrades.map((t) => (
                  <TableRow key={t.symbol}>
                    <TableCell className="font-medium">{t.symbol}</TableCell>
                    <TableCell>
                      <Badge variant={t.direction === 'Long' ? 'profit' : 'loss'}>
                        {t.direction}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right font-mono tabular-nums">
                      {t.rr.toFixed(1)}
                    </TableCell>
                    <TableCell
                      className={`text-right font-mono tabular-nums ${
                        t.pnl >= 0 ? 'text-profit' : 'text-loss'
                      }`}
                    >
                      {t.pnl >= 0 ? '+' : ''}${t.pnl.toFixed(2)}
                    </TableCell>
                    <TableCell>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon">
                            <MoreHorizontal className="size-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem>Edit trade</DropdownMenuItem>
                          <DropdownMenuItem>View screenshots</DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem destructive>Delete trade</DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Card>
        </Section>

        {/* === TABS === */}
        <Section title="Tabs">
          <Tabs defaultValue="overview">
            <TabsList>
              <TabsTrigger value="overview">Overview</TabsTrigger>
              <TabsTrigger value="trades">Trades</TabsTrigger>
              <TabsTrigger value="analytics">Analytics</TabsTrigger>
              <TabsTrigger value="settings">Settings</TabsTrigger>
            </TabsList>
            <TabsContent value="overview">
              <Card>
                <CardContent className="p-6">
                  <Text>Overview tab content goes here.</Text>
                </CardContent>
              </Card>
            </TabsContent>
            <TabsContent value="trades">
              <Card>
                <CardContent className="p-6">
                  <Text>Trade list.</Text>
                </CardContent>
              </Card>
            </TabsContent>
            <TabsContent value="analytics">
              <Card>
                <CardContent className="p-6">
                  <Text>Analytics charts.</Text>
                </CardContent>
              </Card>
            </TabsContent>
            <TabsContent value="settings">
              <Card>
                <CardContent className="p-6">
                  <Text>Settings form.</Text>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </Section>

        {/* === DIALOG === */}
        <Section title="Dialog / Modal">
          <div className="flex flex-wrap gap-3">
            <Dialog>
              <DialogTrigger asChild>
                <Button>Open modal</Button>
              </DialogTrigger>
              <DialogContent size="md">
                <DialogHeader>
                  <DialogTitle>Create new trade</DialogTitle>
                  <DialogDescription>
                    Record a new trade in your journal. Custom fields appear here.
                  </DialogDescription>
                </DialogHeader>
                <div className="space-y-3">
                  <div>
                    <Label>Symbol</Label>
                    <Input placeholder="e.g. EURUSD" />
                  </div>
                  <div>
                    <Label>Direction</Label>
                    <Select>
                      <SelectTrigger>
                        <SelectValue placeholder="Choose direction" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="long">Long</SelectItem>
                        <SelectItem value="short">Short</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <DialogFooter>
                  <DialogClose asChild>
                    <Button variant="outline">Cancel</Button>
                  </DialogClose>
                  <Button>
                    Save trade
                    <Check />
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </div>
        </Section>

        {/* === TOOLTIPS, KBD, AVATARS === */}
        <Section title="Tooltips, Kbd, Avatars">
          <div className="flex flex-wrap items-center gap-6">
            <Tooltip>
              <TooltipTrigger asChild>
                <Button variant="outline">Hover me</Button>
              </TooltipTrigger>
              <TooltipContent>
                Tooltips provide context on hover without cluttering the UI.
              </TooltipContent>
            </Tooltip>

            <KbdGroup>
              <Kbd>⌘</Kbd>
              <Kbd>K</Kbd>
            </KbdGroup>
            <Muted>Press the shortcut above to open the command palette (coming in Phase 4).</Muted>

            <div className="flex -space-x-2">
              {['JD', 'MK', 'AS', '+3'].map((initials, i) => (
                <Avatar key={initials} className="border-2 border-background">
                  <AvatarFallback
                    className={
                      i === 0
                        ? 'bg-gradient-to-br from-accent-blue to-accent-purple'
                        : i === 1
                        ? 'bg-gradient-to-br from-accent-purple to-accent-cyan'
                        : i === 2
                        ? 'bg-gradient-to-br from-profit to-accent-blue'
                        : 'bg-muted text-foreground-muted'
                    }
                  >
                    {initials}
                  </AvatarFallback>
                </Avatar>
              ))}
            </div>
          </div>
        </Section>

        {/* === EMPTY STATE + SKELETON === */}
        <Section title="Empty & loading states">
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <EmptyState
              icon={<Inbox className="size-5" />}
              title="No trades yet"
              description="Once you log your first trade, it'll appear here with full analytics."
              action={<Button>Log your first trade</Button>}
            />
            <Card>
              <CardHeader>
                <CardTitle>Loading…</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <Skeleton className="h-4 w-3/4" />
                <Skeleton className="h-4 w-1/2" />
                <Skeleton className="h-20 w-full" />
                <div className="flex items-center gap-2 text-sm text-foreground-muted">
                  <Spinner className="size-4" />
                  Loading data…
                </div>
              </CardContent>
            </Card>
          </div>
        </Section>

        {/* === DROPDOWN === */}
        <Section title="Dropdown menu">
          <div className="flex flex-wrap gap-3">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline">
                  <MoreHorizontal />
                  Actions
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start">
                <DropdownMenuLabel>Trade actions</DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem>
                  <Mail />
                  Email report
                </DropdownMenuItem>
                <DropdownMenuItem>
                  <Sparkles />
                  Run AI insight
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuCheckboxItem checked>
                  Show in dashboard
                </DropdownMenuCheckboxItem>
                <DropdownMenuCheckboxItem>Show in summary</DropdownMenuCheckboxItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem destructive>
                  <AlertTriangle />
                  Delete trade
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </Section>
      </div>
    </TooltipProvider>
  );
}

// === Local helpers ===
function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-4">
      <div className="flex items-center gap-3">
        <H2>{title}</H2>
        <Separator className="flex-1" />
      </div>
      <div className="space-y-4">{children}</div>
    </section>
  );
}

function Swatch({ label, className }: { label: string; className?: string }) {
  return (
    <div className="space-y-1.5">
      <div className={`h-16 rounded-md ${className}`} />
      <Eyebrow>{label}</Eyebrow>
    </div>
  );
}
