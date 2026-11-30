import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Shield,
  ArrowRight,
  Check,
  Minus,
  Sparkles,
  Building2,
  Zap,
  Lock,
  Info
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '@/components/ui/Card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/Dialog';
import { ThemeToggle } from '@/components/layout/ThemeToggle';
import { PublicFooter } from '@/components/layout/PublicFooter';
import { RevealOnScroll } from '@/components/common/RevealOnScroll';
import { FloatingChatWidget } from '@/components/chat/FloatingChatWidget';
import { useAuth } from '@/hooks/useAuth';

type BillingCycle = 'monthly' | 'yearly';

interface ComparisonRow {
  feature: string;
  free: string | boolean;
  pro: string | boolean;
  enterprise: string | boolean;
}

const COMPARISON_ROWS: ComparisonRow[] = [
  { feature: 'Organizations / Workspaces', free: '1 Organization', pro: 'Expanded Limits', enterprise: 'Custom Limits' },
  { feature: 'Team Members & Invitations', free: 'Basic Team', pro: 'Expanded Team', enterprise: 'Organization-Wide' },
  { feature: 'Role-Based Access (Admin, Developer, Auditor)', free: true, pro: true, enterprise: true },
  { feature: 'Advanced Role & Permission Management', free: false, pro: true, enterprise: true },
  { feature: 'AI Playground & Gateway Processing', free: true, pro: true, enterprise: true },
  { feature: 'Monthly AI Token / Request Allowance', free: 'Standard Allowance', pro: 'Higher Allowance', enterprise: 'Custom Limits' },
  { feature: 'Privacy Scanning & Data Masking', free: 'Basic Rules', pro: 'Extended Rules', enterprise: 'Custom Policies' },
  { feature: 'Policy Governance & Approval Center', free: 'Standard Workflows', pro: 'Configurable Workflows', enterprise: 'Custom Enterprise Rules' },
  { feature: 'Model Provider Configurations', free: 'Standard Access', pro: 'Additional Providers', enterprise: 'Custom Configurations' },
  { feature: 'Security Audit & Trace History', free: 'Basic Visibility', pro: 'Extended History', enterprise: 'Extended Retention' },
  { feature: 'Analytics & Reporting', free: 'Overview Metrics', pro: 'Advanced Analytics', enterprise: 'Organization-Wide Monitoring' },
  { feature: 'Support Level', free: 'Community / Docs', pro: 'Standard Support', enterprise: 'Priority Support' }
];

export const PricingPage: React.FC = () => {
  const { isAuthenticated } = useAuth();
  const [billing, setBilling] = useState<BillingCycle>('monthly');
  const [selectedFuturePlan, setSelectedFuturePlan] = useState<'Pro' | 'Enterprise' | null>(null);

  const proPrice = billing === 'monthly' ? '$49' : '$39';

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col selection:bg-primary/25">
      {/* Sticky Navigation Bar */}
      <header className="sticky top-0 z-50 w-full border-b border-border/80 bg-background/85 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-[#7C3AED] to-[#6366F1] text-white flex items-center justify-center shadow-md shadow-primary/30">
              <Shield className="h-5 w-5" />
            </div>
            <span className="font-bold text-lg tracking-tight text-foreground flex items-center gap-1.5">
              AegisAI
              <span className="text-[10px] uppercase font-bold bg-primary/15 text-primary border border-primary/25 px-1.5 py-0.5 rounded">
                Gateway
              </span>
            </span>
          </Link>

          <nav className="hidden md:flex items-center gap-6 text-xs font-medium text-muted-foreground">
            <Link to="/#how-it-works" className="hover:text-foreground transition-colors">How It Works</Link>
            <Link to="/#architecture" className="hover:text-foreground transition-colors">Architecture</Link>
            <Link to="/#lifecycle" className="hover:text-foreground transition-colors">Request Lifecycle</Link>
            <Link to="/#security" className="hover:text-foreground transition-colors">Security &amp; Governance</Link>
            <Link to="/chat" className="hover:text-primary transition-colors">AI Playground</Link>
            <Link to="/pricing" className="text-primary font-semibold transition-colors">Pricing</Link>
            <Link to="/docs" className="hover:text-foreground transition-colors">Documentation</Link>
          </nav>

          <div className="flex items-center gap-3">
            <ThemeToggle />
            {isAuthenticated ? (
              <Link to="/overview">
                <Button size="sm" className="gap-1.5 text-xs font-medium">
                  <span>Open Dashboard</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Button>
              </Link>
            ) : (
              <>
                <Link to="/login">
                  <Button variant="ghost" size="sm" className="text-xs">
                    Sign In
                  </Button>
                </Link>
                <Link to="/get-started">
                  <Button size="sm" className="gap-1.5 text-xs font-medium">
                    <span>Get Started</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Button>
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 relative overflow-hidden">
        {/* Ambient radial glow */}
        <div
          className="pointer-events-none absolute top-0 left-1/2 -translate-x-1/2 w-[780px] h-[380px] opacity-30 blur-3xl"
          style={{ background: 'radial-gradient(ellipse at top, #8B5CF6 0%, transparent 70%)' }}
        />

        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 md:py-20 space-y-16">
          {/* Header & Billing Toggle */}
          <div className="text-center max-w-3xl mx-auto space-y-5">
            <Badge variant="default" className="text-xs px-3 py-1">
              <Sparkles className="h-3.5 w-3.5 mr-1" />
              Transparent Enterprise Plans
            </Badge>
            <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight text-foreground">
              Security &amp; Governance{' '}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#C084FC] via-[#A855F7] to-[#22D3EE]">
                Built for Every Scale
              </span>
            </h1>
            <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">
              Start immediately on the Free plan with full core gateway protection, privacy scanning, policy governance, and audit trails—or scale with Pro and Enterprise limits as your organization grows.
            </p>

            {/* Billing Cycle Toggle */}
            <div className="inline-flex items-center p-1 rounded-xl border border-border bg-card/80 backdrop-blur-md">
              <button
                type="button"
                onClick={() => setBilling('monthly')}
                className={`px-4 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                  billing === 'monthly'
                    ? 'bg-gradient-to-r from-[#7C3AED] to-[#8B5CF6] text-white shadow-sm'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                Monthly
              </button>
              <button
                type="button"
                onClick={() => setBilling('yearly')}
                className={`px-4 py-1.5 rounded-lg text-xs font-semibold transition-all flex items-center gap-1.5 cursor-pointer ${
                  billing === 'yearly'
                    ? 'bg-gradient-to-r from-[#7C3AED] to-[#8B5CF6] text-white shadow-sm'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                <span>Yearly</span>
                <span className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-bold">
                  Save 20%
                </span>
              </button>
            </div>
          </div>

          {/* 3 Pricing Tier Cards */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch">
            {/* FREE */}
            <RevealOnScroll delayMs={0}>
              <Card className="h-full flex flex-col justify-between p-1">
                <div>
                  <CardHeader>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-mono uppercase tracking-wider text-muted-foreground">
                        Individual Experience
                      </span>
                      <Badge variant="success">Active Now</Badge>
                    </div>
                    <CardTitle className="text-xl font-bold">Free — Personal AI Playground</CardTitle>
                    <CardDescription className="text-xs mt-1">
                      ChatGPT-like protected AI playground for individuals to test real PII detection and masking.
                    </CardDescription>
                    <div className="pt-4 flex items-baseline gap-1.5">
                      <span className="text-4xl font-extrabold text-foreground">$0</span>
                      <span className="text-xs text-muted-foreground">/ month</span>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-2.5 text-xs text-muted-foreground">
                    {[
                      'Personal AI Playground (ChatGPT-like UI)',
                      'Real-time privacy & PII detection',
                      'Side-by-side data masking visualization',
                      'Protected AI model responses',
                      '6-stage security pipeline inspection',
                      'Basic request & trace history',
                      'No billing or credit card required'
                    ].map((item) => (
                      <div key={item} className="flex items-start gap-2.5">
                        <Check className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" />
                        <span className="text-foreground/90">{item}</span>
                      </div>
                    ))}
                  </CardContent>
                </div>
                <CardFooter className="pt-4">
                  <Link to="/chat" className="w-full">
                    <Button variant="outline" className="w-full gap-2">
                      <span>Try AI Playground</span>
                      <ArrowRight className="h-4 w-4" />
                    </Button>
                  </Link>
                </CardFooter>
              </Card>
            </RevealOnScroll>

            {/* PRO (Recommended) */}
            <RevealOnScroll delayMs={100}>
              <Card className="h-full flex flex-col justify-between relative border-purple-400/50 shadow-[0_0_40px_-12px_rgba(139,92,246,0.45)] p-1">
                <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                  <span className="px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-gradient-to-r from-[#7C3AED] via-[#A855F7] to-[#6366F1] text-white shadow-md">
                    Recommended
                  </span>
                </div>
                <div>
                  <CardHeader>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-mono uppercase tracking-wider text-primary">
                        Enterprise Teams
                      </span>
                      <Zap className="h-4 w-4 text-primary" />
                    </div>
                    <CardTitle className="text-xl font-bold">Organization — Enterprise Management</CardTitle>
                    <CardDescription className="text-xs mt-1">
                      Full organization workspace with RBAC, governance policies, approvals, and audit trails.
                    </CardDescription>
                    <div className="pt-4 flex items-baseline gap-1.5">
                      <span className="text-4xl font-extrabold text-foreground">{proPrice}</span>
                      <span className="text-xs text-muted-foreground">
                        / month {billing === 'yearly' && '(billed annually)'}
                      </span>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-2.5 text-xs text-muted-foreground">
                    {[
                      'Everything in Personal AI Playground',
                      'Organization workspace & team invitations',
                      'Role-based access (Admin, Developer, Auditor)',
                      'Custom governance policies & Approval Center',
                      'Centralized Model Provider management',
                      'Cryptographic Security Audit & Trace Explorer',
                      'Higher monthly AI token & request allowance',
                      'Advanced analytics and governance reporting'
                    ].map((item) => (
                      <div key={item} className="flex items-start gap-2.5">
                        <Check className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                        <span className="text-foreground/95">{item}</span>
                      </div>
                    ))}
                  </CardContent>
                </div>
                <CardFooter className="pt-4 flex-col gap-2">
                  <Link to="/get-started" className="w-full">
                    <Button variant="primary" className="w-full gap-2">
                      <span>Create Organization</span>
                      <ArrowRight className="h-4 w-4" />
                    </Button>
                  </Link>
                  <span className="text-[10px] text-muted-foreground text-center">
                    Billing not enforced — available for immediate testing
                  </span>
                </CardFooter>
              </Card>
            </RevealOnScroll>

            {/* ENTERPRISE */}
            <RevealOnScroll delayMs={200}>
              <Card className="h-full flex flex-col justify-between p-1">
                <div>
                  <CardHeader>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-mono uppercase tracking-wider text-cyan-400">
                        Large Organizations
                      </span>
                      <Building2 className="h-4 w-4 text-cyan-400" />
                    </div>
                    <CardTitle className="text-xl font-bold">Enterprise — Organization-Wide</CardTitle>
                    <CardDescription className="text-xs mt-1">
                      Tailored governance policies, custom limits, extended retention, and priority support.
                    </CardDescription>
                    <div className="pt-4 flex items-baseline gap-1.5">
                      <span className="text-4xl font-extrabold text-foreground">Custom</span>
                      <span className="text-xs text-muted-foreground">/ annual contract</span>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-2.5 text-xs text-muted-foreground">
                    {[
                      'Custom organization & workspace limits',
                      'Customized high-volume AI usage limits',
                      'Advanced role-based access control',
                      'Custom governance & compliance policies',
                      'Advanced audit & compliance capabilities',
                      'Organization-wide security monitoring',
                      'Extended audit & trace retention options',
                      'Priority support & custom configuration'
                    ].map((item) => (
                      <div key={item} className="flex items-start gap-2.5">
                        <Check className="h-4 w-4 text-cyan-400 shrink-0 mt-0.5" />
                        <span className="text-foreground/90">{item}</span>
                      </div>
                    ))}
                  </CardContent>
                </div>
                <CardFooter className="pt-4 flex-col gap-2">
                  <Button
                    variant="outline"
                    className="w-full gap-2"
                    onClick={() => setSelectedFuturePlan('Enterprise')}
                  >
                    <Lock className="h-3.5 w-3.5" />
                    <span>Request Enterprise Plan</span>
                  </Button>
                  <span className="text-[10px] text-muted-foreground text-center">
                    Future enterprise onboarding placeholder
                  </span>
                </CardFooter>
              </Card>
            </RevealOnScroll>
          </div>

          {/* Feature Comparison Table */}
          <RevealOnScroll>
            <div className="space-y-6">
              <div className="text-center space-y-2">
                <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
                  Compare Plan Capabilities
                </h2>
                <p className="text-xs sm:text-sm text-muted-foreground">
                  Every organization starts with core zero-trust gateway protection on the Free plan.
                </p>
              </div>

              <Card className="overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs sm:text-sm">
                    <thead className="bg-muted/40 border-b border-border">
                      <tr>
                        <th className="py-3.5 px-5 font-semibold text-foreground">Capability</th>
                        <th className="py-3.5 px-5 font-semibold text-foreground text-center">Free</th>
                        <th className="py-3.5 px-5 font-semibold text-primary text-center">Pro</th>
                        <th className="py-3.5 px-5 font-semibold text-cyan-400 text-center">Enterprise</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/70">
                      {COMPARISON_ROWS.map((row) => (
                        <tr key={row.feature} className="hover:bg-accent/30 transition-colors">
                          <td className="py-3.5 px-5 font-medium text-foreground">{row.feature}</td>
                          {(['free', 'pro', 'enterprise'] as const).map((tier) => {
                            const val = row[tier];
                            return (
                              <td key={tier} className="py-3.5 px-5 text-center text-muted-foreground">
                                {typeof val === 'boolean' ? (
                                  val ? (
                                    <Check className="h-4 w-4 text-emerald-400 mx-auto" />
                                  ) : (
                                    <Minus className="h-4 w-4 text-muted-foreground/40 mx-auto" />
                                  )
                                ) : (
                                  <span className="text-xs font-medium text-foreground/90">{val}</span>
                                )}
                              </td>
                            );
                          })}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </Card>
            </div>
          </RevealOnScroll>
        </div>
      </main>

      {/* Non-functional Future Billing Placeholder Dialog */}
      <Dialog
        open={Boolean(selectedFuturePlan)}
        onOpenChange={(open) => {
          if (!open) setSelectedFuturePlan(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Info className="h-5 w-5 text-primary" />
              <span>{selectedFuturePlan} Plan — Billing Integration Pending</span>
            </DialogTitle>
            <DialogDescription>
              Self-serve payment processing and automated plan upgrades are not yet enabled in this deployment.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3 text-xs text-muted-foreground leading-relaxed">
            <p>
              All core AegisAI Gateway features—including organization workspaces, RBAC roles, AI Playground, Privacy Scanner, Policy Governance, Approval Center, and Security Audit—are fully available right now under the <strong className="text-foreground">Free</strong> plan.
            </p>
            <p className="p-3 rounded-xl border border-primary/25 bg-primary/10 text-foreground">
              No charge or subscription has been created. You can create a workspace immediately on the Free plan and explore the full platform.
            </p>
          </div>
          <DialogFooter>
            <Button variant="outline" size="sm" onClick={() => setSelectedFuturePlan(null)}>
              Close
            </Button>
            <Link to="/get-started">
              <Button variant="primary" size="sm" className="gap-1.5">
                <span>Continue on Free Plan</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            </Link>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Footer */}
      <PublicFooter />

      {/* Floating AI Chatbot Widget */}
      <FloatingChatWidget />
    </div>
  );
};

