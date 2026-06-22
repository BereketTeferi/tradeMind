'use client';

import Link from 'next/link';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  Check,
  Sparkles,
  Brain,
  LayoutDashboard,
  BarChart3,
  Upload,
  Zap,
  Shield,
  ChevronDown,
} from 'lucide-react';
import { Button, Card, CardContent, Badge } from '@/components/ui';
import { Logo } from '@/components/layout/logo';

const fadeUp = {
  initial: { opacity: 0, y: 20 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: '-80px' },
  transition: { duration: 0.6, ease: [0.16, 1, 0.3, 1] as const },
};

const stagger = {
  initial: { opacity: 0, y: 20 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: '-80px' },
  transition: { duration: 0.5 },
};

export default function HomePage() {
  return (
    <div className="relative overflow-hidden">
      {/* === Background === */}
      <div aria-hidden className="pointer-events-none fixed inset-0 -z-10">
        <div className="absolute left-1/2 top-0 size-[900px] -translate-x-1/2 rounded-full bg-accent-blue/15 blur-[140px]" />
        <div className="absolute right-0 top-1/3 size-[600px] rounded-full bg-accent-purple/15 blur-[140px]" />
        <div className="absolute bottom-0 left-0 size-[500px] rounded-full bg-accent-cyan/10 blur-[120px]" />
      </div>

      {/* === Nav === */}
      <nav className="relative z-10 mx-auto flex max-w-7xl items-center justify-between px-4 py-6">
        <Link href="/" className="flex items-center gap-2.5">
          <Logo size="md" />
          <span className="text-lg font-semibold tracking-tight">TradeMind</span>
        </Link>
        <div className="flex items-center gap-2">
          <Link href="/login">
            <Button variant="ghost" size="sm">Sign in</Button>
          </Link>
          <Link href="/register">
            <Button size="sm">
              Get started
              <ArrowRight className="size-3.5" />
            </Button>
          </Link>
        </div>
      </nav>

      {/* === Hero === */}
      <section className="relative px-4 pt-12 pb-24 sm:pt-20 sm:pb-32">
        <div className="mx-auto max-w-5xl text-center">
          <motion.div {...fadeUp}>
            <Badge variant="default" className="mb-6">
              <Sparkles className="size-3" />
              Built for serious traders
            </Badge>
          </motion.div>

          <motion.h1
            {...fadeUp}
            transition={{ duration: 0.6, delay: 0.1, ease: [0.16, 1, 0.3, 1] as const }}
            className="text-balance text-5xl font-semibold tracking-tighter sm:text-6xl md:text-7xl"
          >
            The trader&apos;s journal for the{' '}
            <span className="gradient-text">modern era</span>
          </motion.h1>

          <motion.p
            {...fadeUp}
            transition={{ duration: 0.6, delay: 0.2, ease: [0.16, 1, 0.3, 1] as const }}
            className="mx-auto mt-6 max-w-2xl text-balance text-lg text-foreground-muted sm:text-xl"
          >
            Record every trade, upload your charts, track your psychology, and let the
            data show you where your edge really lives.
          </motion.p>

          <motion.div
            {...fadeUp}
            transition={{ duration: 0.6, delay: 0.3, ease: [0.16, 1, 0.3, 1] as const }}
            className="mt-10 flex flex-col items-center justify-center gap-3 sm:flex-row"
          >
            <Link href="/register">
              <Button size="xl">
                Start journaling free
                <ArrowRight className="size-4" />
              </Button>
            </Link>
            <Link href="#features">
              <Button size="xl" variant="glass">
                See features
              </Button>
            </Link>
          </motion.div>

          <motion.p
            {...fadeUp}
            transition={{ duration: 0.6, delay: 0.4, ease: [0.16, 1, 0.3, 1] as const }}
            className="mt-6 text-xs text-foreground-subtle"
          >
            No credit card required · Your data stays yours · Built on Neon Postgres
          </motion.p>
        </div>

        {/* Hero product preview */}
        <motion.div
          {...fadeUp}
          transition={{ duration: 0.8, delay: 0.5, ease: [0.16, 1, 0.3, 1] as const }}
          className="mx-auto mt-20 max-w-5xl"
        >
          <Card variant="gradient" className="overflow-hidden shadow-glass-lg">
            <CardContent className="p-0">
              {/* Window chrome */}
              <div className="flex items-center gap-2 border-b border-border bg-background-elevated/60 px-4 py-3">
                <div className="flex size-3 rounded-full bg-loss/60" />
                <div className="flex size-3 rounded-full bg-foreground-subtle/40" />
                <div className="flex size-3 rounded-full bg-profit/60" />
                <span className="ml-3 text-xs text-foreground-subtle">trademind.app / dashboard</span>
              </div>

              {/* KPI grid */}
              <div className="grid grid-cols-2 gap-px border-b border-border bg-border sm:grid-cols-4">
                {[
                  { label: 'Net Profit', value: '+$12,480.50', delta: '+18.4%', tone: 'profit' },
                  { label: 'Win Rate', value: '64.2%', delta: '+2.1%', tone: 'neutral' },
                  { label: 'Profit Factor', value: '2.41', delta: '+0.32', tone: 'profit' },
                  { label: 'Total Trades', value: '87', delta: '+12', tone: 'neutral' },
                ].map((kpi) => (
                  <div key={kpi.label} className="bg-background-elevated/40 p-6 text-left">
                    <div className="text-xs uppercase tracking-wider text-foreground-subtle">{kpi.label}</div>
                    <div className="mt-2 font-mono text-2xl font-semibold tabular-nums text-foreground">
                      {kpi.value}
                    </div>
                    <div className={`mt-1 text-xs ${kpi.tone === 'profit' ? 'text-profit' : 'text-foreground-muted'}`}>
                      {kpi.delta}
                    </div>
                  </div>
                ))}
              </div>

              {/* Animated equity curve */}
              <div className="h-80 bg-gradient-to-b from-background-elevated/40 to-background p-6">
                <svg viewBox="0 0 800 220" className="h-full w-full" preserveAspectRatio="none">
                  <defs>
                    <linearGradient id="heroGrad" x1="0" x2="0" y1="0" y2="1">
                      <stop offset="0%" stopColor="#3b82f6" stopOpacity="0.5" />
                      <stop offset="100%" stopColor="#3b82f6" stopOpacity="0" />
                    </linearGradient>
                    <linearGradient id="heroStroke" x1="0" x2="1" y1="0" y2="0">
                      <stop offset="0%" stopColor="#3b82f6" />
                      <stop offset="100%" stopColor="#a855f7" />
                    </linearGradient>
                  </defs>
                  <motion.path
                    d="M0,200 L80,180 L160,190 L240,160 L320,170 L400,130 L480,140 L560,100 L640,110 L720,70 L800,60 L800,220 L0,220 Z"
                    fill="url(#heroGrad)"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ duration: 1.2, delay: 0.8 }}
                  />
                  <motion.path
                    d="M0,200 L80,180 L160,190 L240,160 L320,170 L400,130 L480,140 L560,100 L640,110 L720,70 L800,60"
                    fill="none"
                    stroke="url(#heroStroke)"
                    strokeWidth="2"
                    initial={{ pathLength: 0 }}
                    animate={{ pathLength: 1 }}
                    transition={{ duration: 1.6, delay: 0.6, ease: 'easeOut' }}
                  />
                  {/* Glow dot at end */}
                  <motion.circle
                    cx="800"
                    cy="60"
                    r="4"
                    fill="#a855f7"
                    initial={{ scale: 0, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ duration: 0.4, delay: 2 }}
                  />
                </svg>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </section>

      {/* === Features === */}
      <section id="features" className="border-t border-border bg-background-subtle/40 px-4 py-24 sm:py-32">
        <div className="mx-auto max-w-7xl">
          <motion.div {...stagger} className="mx-auto max-w-2xl text-center">
            <Badge variant="default" className="mb-4">Features</Badge>
            <h2 className="text-balance text-4xl font-semibold tracking-tight sm:text-5xl">
              Everything your edge needs.
            </h2>
            <p className="mt-4 text-pretty text-foreground-muted sm:text-lg">
              Built around the workflow of professional traders. No bloat, no gimmicks — just the tools that compound into better decisions.
            </p>
          </motion.div>

          <div className="mt-20 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {features.map((f, i) => (
              <motion.div
                key={f.title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-80px' }}
                transition={{ duration: 0.5, delay: i * 0.05 }}
              >
                <Card className="h-full transition-colors hover:bg-card-hover">
                  <CardContent className="p-6">
                    <div className="flex size-10 items-center justify-center rounded-md bg-primary/10 text-primary">
                      <f.icon className="size-5" />
                    </div>
                    <h3 className="mt-4 font-semibold text-foreground">{f.title}</h3>
                    <p className="mt-2 text-sm text-foreground-muted">{f.desc}</p>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* === Deep-dive: Dynamic Field Engine === */}
      <section className="px-4 py-24 sm:py-32">
        <div className="mx-auto max-w-7xl">
          <motion.div {...stagger} className="grid grid-cols-1 items-center gap-12 lg:grid-cols-2">
            <div>
              <Badge variant="default" className="mb-4">Your schema</Badge>
              <h2 className="text-balance text-3xl font-semibold tracking-tight sm:text-4xl">
                Define your own trade fields.
              </h2>
              <p className="mt-4 text-pretty text-foreground-muted">
                Every trader tracks different things. TradeMind lets you define the dimensions that matter to you — setup, emotion, confidence, mistakes — and the analytics engine learns from them automatically.
              </p>
              <ul className="mt-6 space-y-2">
                {['Text · Number · Select · Multi-select · Date · Boolean · Rating', 'Live preview as you type', 'Validation rules per field', 'Reorder with one click'].map((b) => (
                  <li key={b} className="flex items-center gap-2 text-sm text-foreground-muted">
                    <Check className="size-4 text-profit" />
                    {b}
                  </li>
                ))}
              </ul>
            </div>

            {/* Field preview mock */}
            <Card variant="gradient" className="overflow-hidden">
              <CardContent className="space-y-3 p-6">
                {[
                  { icon: '🎭', name: 'Emotion', type: 'SELECT', value: 'Calm', tone: 'profit' },
                  { icon: '💪', name: 'Confidence', type: 'RATING', value: '★★★★☆', tone: 'amber' },
                  { icon: '📋', name: 'Followed Plan', type: 'BOOLEAN', value: 'Yes', tone: 'profit' },
                  { icon: '⚙️', name: 'Setup', type: 'SELECT', value: 'ICT FVG', tone: 'profit' },
                ].map((row) => (
                  <div key={row.name} className="flex items-center justify-between rounded-md border border-border bg-card/40 p-3">
                    <div className="flex items-center gap-3">
                      <span className="text-xl">{row.icon}</span>
                      <div>
                        <div className="text-sm font-medium text-foreground">{row.name}</div>
                        <div className="font-mono text-[10px] uppercase tracking-wider text-foreground-subtle">{row.type}</div>
                      </div>
                    </div>
                    <span className={`font-mono text-sm ${row.tone === 'profit' ? 'text-profit' : 'text-amber-400'}`}>
                      {row.value}
                    </span>
                  </div>
                ))}
              </CardContent>
            </Card>
          </motion.div>
        </div>
      </section>

      {/* === Pricing === */}
      <section className="border-t border-border bg-background-subtle/40 px-4 py-24 sm:py-32">
        <div className="mx-auto max-w-6xl">
          <motion.div {...stagger} className="mx-auto max-w-2xl text-center">
            <Badge variant="default" className="mb-4">Pricing</Badge>
            <h2 className="text-balance text-4xl font-semibold tracking-tight sm:text-5xl">
              Simple, fair pricing.
            </h2>
            <p className="mt-4 text-pretty text-foreground-muted">
              Start free. Upgrade when your journal grows.
            </p>
          </motion.div>

          <div className="mt-16 grid grid-cols-1 gap-6 md:grid-cols-3">
            {tiers.map((tier, i) => (
              <motion.div
                key={tier.name}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-80px' }}
                transition={{ duration: 0.5, delay: i * 0.05 }}
              >
                <Card variant={tier.featured ? 'gradient' : 'default'} className="h-full">
                  <CardContent className="flex h-full flex-col p-6">
                    {tier.featured && <Badge variant="default" className="mb-3 w-fit">Most popular</Badge>}
                    <h3 className="text-xl font-semibold">{tier.name}</h3>
                    <div className="mt-3 flex items-baseline gap-1">
                      <span className="font-mono text-4xl font-bold tabular-nums">{tier.price}</span>
                      {tier.price !== 'Free' && <span className="text-sm text-foreground-muted">/ month</span>}
                    </div>
                    <p className="mt-3 text-sm text-foreground-muted">{tier.desc}</p>
                    <ul className="mt-6 flex-1 space-y-2">
                      {tier.features.map((feat) => (
                        <li key={feat} className="flex items-start gap-2 text-sm text-foreground-muted">
                          <Check className="mt-0.5 size-4 shrink-0 text-profit" />
                          {feat}
                        </li>
                      ))}
                    </ul>
                    <Link href="/register" className="mt-6 block">
                      <Button
                        size="lg"
                        className="w-full"
                        variant={tier.featured ? 'default' : 'outline'}
                      >
                        {tier.cta}
                        <ArrowRight className="size-4" />
                      </Button>
                    </Link>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* === FAQ === */}
      <section className="px-4 py-24 sm:py-32">
        <div className="mx-auto max-w-3xl">
          <motion.div {...stagger} className="text-center">
            <Badge variant="default" className="mb-4">FAQ</Badge>
            <h2 className="text-balance text-4xl font-semibold tracking-tight sm:text-5xl">
              Questions, answered.
            </h2>
          </motion.div>

          <div className="mt-12 space-y-3">
            {faqs.map((faq, i) => (
              <motion.details
                key={faq.q}
                initial={{ opacity: 0, y: 10 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-80px' }}
                transition={{ duration: 0.4, delay: i * 0.03 }}
                className="group rounded-lg border border-border bg-card/40 open:bg-card-hover"
              >
                <summary className="flex cursor-pointer items-center justify-between gap-4 p-5 text-left">
                  <span className="font-medium text-foreground">{faq.q}</span>
                  <ChevronDown className="size-4 text-foreground-muted transition-transform group-open:rotate-180" />
                </summary>
                <div className="px-5 pb-5 text-sm text-foreground-muted">{faq.a}</div>
              </motion.details>
            ))}
          </div>
        </div>
      </section>

      {/* === Final CTA === */}
      <section className="relative px-4 py-24 sm:py-32">
        <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
          <div className="absolute left-1/2 top-1/2 size-[600px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-accent-blue/10 blur-[120px]" />
        </div>
        <motion.div {...stagger} className="mx-auto max-w-3xl text-center">
          <h2 className="text-balance text-4xl font-semibold tracking-tight sm:text-5xl">
            Ready to see your edge?
          </h2>
          <p className="mt-4 text-pretty text-foreground-muted sm:text-lg">
            Start your journal today. Free, private, and built to scale with you.
          </p>
          <div className="mt-8 flex justify-center">
            <Link href="/register">
              <Button size="xl">
                Create your account
                <ArrowRight className="size-4" />
              </Button>
            </Link>
          </div>
          <div className="mt-6 flex items-center justify-center gap-2 text-xs text-foreground-subtle">
            <Shield className="size-3" />
            Encrypted at rest · Your data is yours
          </div>
        </motion.div>
      </section>

      {/* === Footer === */}
      <footer className="border-t border-border px-4 py-8">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 text-sm text-foreground-subtle sm:flex-row">
          <div className="flex items-center gap-2">
            <Logo size="sm" />
            <span>TradeMind</span>
          </div>
          <div className="flex items-center gap-4">
            <Link href="/login" className="hover:text-foreground">Sign in</Link>
            <Link href="/register" className="hover:text-foreground">Get started</Link>
            <span>© {new Date().getFullYear()} TradeMind</span>
          </div>
        </div>
      </footer>
    </div>
  );
}

// === Data ====================================================================

const features = [
  { icon: LayoutDashboard, title: 'Premium dashboard', desc: 'Real-time KPIs, equity curve, performance analytics at a glance.' },
  { icon: Brain, title: 'Psychology tracking', desc: 'Log emotion, confidence, and discipline — see what actually wins.' },
  { icon: BarChart3, title: 'Dynamic analytics', desc: 'Every custom field you create auto-generates insights.' },
  { icon: Sparkles, title: 'AI insights', desc: 'Actionable, data-driven reports on your best setups and worst days.' },
  { icon: Upload, title: 'Broker import', desc: 'Drop in CSV exports from your broker. We map and dedupe automatically.' },
  { icon: Zap, title: 'Custom dashboards', desc: 'Drag-and-drop widgets. Build the exact view you trade by.' },
];

const tiers = [
  {
    name: 'Free',
    price: 'Free',
    desc: 'For traders starting their journal.',
    features: ['Unlimited trades', 'Up to 10 custom fields', 'Dashboard with 8 KPIs', '3 charts', 'Screenshot uploads'],
    cta: 'Start free',
    featured: false,
  },
  {
    name: 'Pro',
    price: '$19',
    desc: 'For active traders who want the full toolkit.',
    features: ['Everything in Free', 'Unlimited custom fields', 'Custom dashboards (drag-drop)', 'AI insights engine', 'Broker import (CSV + MT4/MT5)', 'Psychology tracking', 'Priority support'],
    cta: 'Start free trial',
    featured: true,
  },
  {
    name: 'Team',
    price: '$49',
    desc: 'For trading groups & coaching businesses.',
    features: ['Everything in Pro', 'Up to 10 team members', 'Shared dashboards', 'Team analytics', 'White-label reports'],
    cta: 'Contact sales',
    featured: false,
  },
];

const faqs = [
  {
    q: 'Do you actually hallucinate stats in AI insights?',
    a: 'No. Every number comes from your real trades via our analytics engine. We never fabricate statistics — if the data isn\'t there, we don\'t show an insight.',
  },
  {
    q: 'Can I import trades from MT4/MT5?',
    a: 'Yes — via CSV exports. Most brokers offer this under Tools → History → Export. We auto-detect your columns and let you override mappings before importing.',
  },
  {
    q: 'How is my data stored?',
    a: 'On Neon Postgres (encrypted at rest). Each account\'s data is fully isolated. You can export or delete your account at any time.',
  },
  {
    q: 'Can I add my own trade fields?',
    a: 'Yes — that\'s the Dynamic Field Engine. Add any field you care about (setup, emotion, confidence, mistakes) and analytics auto-generates insights about each.',
  },
  {
    q: 'Do you have a mobile app?',
    a: 'Not yet — the web app is fully responsive and works great on mobile browsers. Native apps are on the roadmap.',
  },
  {
    q: 'What if I cancel?',
    a: 'You can export all your data as CSV anytime. We don\'t lock you in.',
  },
];
