import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import {
  ShieldCheck,
  Lock,
  Building2,
  Users,
  Code2,
  ArrowRight,
  CheckCircle2,
  Play,
  Pause,
  RotateCcw,
  Sparkles,
  Bot,
  FileSearch,
  Server,
  Check,
  Zap
} from 'lucide-react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { RevealOnScroll } from '@/components/common/RevealOnScroll';
import { PublicFooter } from '@/components/layout/PublicFooter';
import { Playground3DShowcase } from '@/components/landing/Playground3DShowcase';

const LIFECYCLE_STAGES = [
  { step: 1, title: 'Submit AI Request', summary: 'A user or application sends a prompt to the AegisAI Gateway.', tag: 'Entry' },
  { step: 2, title: 'Verify Identity & Access', summary: 'Authenticated identity, role, and workspace permissions are validated.', tag: 'Identity' },
  { step: 3, title: 'Detect Sensitive Data', summary: 'Privacy Scanner inspects the prompt for PII, credentials, and regulated values.', tag: 'Privacy' },
  { step: 4, title: 'Mask or Handle Data', summary: 'Detected sensitive values are masked or blocked per configured rules.', tag: 'Masking' },
  { step: 5, title: 'Evaluate Governance Policies', summary: 'Organization rules check model access, risk thresholds, and usage conditions.', tag: 'Policy' },
  { step: 6, title: 'Human Approval Gate', summary: 'Flagged requests pause for authorized reviewer approval when required.', tag: 'Approval' },
  { step: 7, title: 'Forward Sanitized Prompt', summary: 'Only the sanitized, policy-cleared request is sent to the AI provider.', tag: 'Routing' },
  { step: 8, title: 'AI Generates Response', summary: 'The selected AI provider processes the safe prompt and returns output.', tag: 'Inference' },
  { step: 9, title: 'Inspect & Verify Output', summary: 'The returned response is checked before leaving the gateway boundary.', tag: 'Verification' },
  { step: 10, title: 'Return Result & Record Audit', summary: 'The safe response is delivered and key security events are recorded.', tag: 'Audit' }
];

const ORG_WORKFLOW_STEPS = [
  'Create Organization',
  'Invite Members',
  'Assign Roles',
  'Manage Projects',
  'Monitor AI Usage & Security'
];

const ROLE_CARDS = [
  {
    role: 'Organization Admin',
    badge: 'Workspace Control',
    icon: Building2,
    border: 'border-violet-500/35 hover:border-violet-400/60',
    iconClass: 'bg-violet-500/15 text-violet-400 border-violet-500/30',
    permissions: [
      'Creates and manages the organization',
      'Invites and manages team members',
      'Assigns roles and permissions',
      'Configures governance policies and AI providers',
      'Oversees organization-wide activity'
    ]
  },
  {
    role: 'Developer',
    badge: 'Build Safely',
    icon: Code2,
    border: 'border-indigo-500/35 hover:border-indigo-400/60',
    iconClass: 'bg-indigo-500/15 text-indigo-400 border-indigo-500/30',
    permissions: [
      'Uses the AI Playground',
      'Submits AI requests through AegisAI',
      'Works with organization-approved AI models',
      'Views their own requests and traces'
    ]
  },
  {
    role: 'Security Auditor',
    badge: 'Compliance & Oversight',
    icon: FileSearch,
    border: 'border-cyan-500/35 hover:border-cyan-400/60',
    iconClass: 'bg-cyan-500/15 text-cyan-400 border-cyan-500/30',
    permissions: [
      'Monitors organization-wide security activity',
      'Reviews privacy and policy events',
      'Examines request traces and audit records',
      'Tracks compliance and verification activity'
    ]
  }
];

const SECURITY_GUARANTEES = [
  {
    title: 'Server-Side Enforcement',
    description:
      'Security checks are performed by the gateway and backend services, not merely by frontend controls.',
    icon: Server,
    accent: 'text-violet-400 bg-violet-500/15 border-violet-500/30'
  },
  {
    title: 'Privacy Protection',
    description:
      'Sensitive information is detected and masked before the sanitized request reaches an external AI provider, according to configured policies.',
    icon: Lock,
    accent: 'text-purple-400 bg-purple-500/15 border-purple-500/30'
  },
  {
    title: 'Verifiable Audit Trails',
    description:
      'Important request and security events are recorded to support traceability and organizational oversight.',
    icon: ShieldCheck,
    accent: 'text-emerald-400 bg-emerald-500/15 border-emerald-500/30'
  }
];

export const LandingSections: React.FC = () => {
  const [activeStage, setActiveStage] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const lifecycleRef = useRef<HTMLDivElement>(null);

  // Auto-start lifecycle animation when section enters viewport (respecting reduced motion)
  useEffect(() => {
    const el = lifecycleRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setIsPlaying(true);
          observer.disconnect();
        }
      },
      { threshold: 0.2 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!isPlaying) return;
    if (typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return;
    }
    const timer = setInterval(() => {
      setActiveStage((prev) => (prev + 1) % LIFECYCLE_STAGES.length);
    }, 2000);
    return () => clearInterval(timer);
  }, [isPlaying]);

  return (
    <div className="bg-background dark:bg-[#080611] text-foreground">
      {/* SECTION 2 — Interactive AI Playground */}
      <section
        id="try-playground"
        className="relative py-20 md:py-24 border-b border-border overflow-hidden"
      >
        <div
          className="pointer-events-none absolute top-0 left-1/2 -translate-x-1/2 w-[780px] h-[340px] opacity-25 blur-3xl"
          style={{ background: 'radial-gradient(ellipse, #8B5CF6 0%, transparent 70%)' }}
        />

        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          <RevealOnScroll>
            <div className="text-center max-w-3xl mx-auto space-y-3">
              <Badge variant="default" className="text-xs px-3 py-1">
                <Bot className="h-3.5 w-3.5 mr-1" />
                Interactive AI Playground
              </Badge>
              <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-foreground">
                See Sensitive Data Masked Before It Reaches AI
              </h2>
              <p className="text-sm sm:text-base text-muted-foreground">
                Switch between sample prompts below to see what AegisAI detects and masks—or open the full playground to test your own prompts live.
              </p>
            </div>
          </RevealOnScroll>

          <RevealOnScroll delayMs={80}>
            <Playground3DShowcase />
          </RevealOnScroll>
        </div>
      </section>

      {/* SECTION 3 — How AegisAI Works (Request Lifecycle) */}
      <section
        id="how-it-works"
        ref={lifecycleRef}
        className="relative py-20 md:py-24 border-b border-border bg-muted/25 dark:bg-[#100B1F]/40 overflow-hidden"
      >
        <div id="lifecycle" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          <RevealOnScroll>
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
              <div className="max-w-2xl space-y-3">
                <Badge variant="default" className="text-xs px-3 py-1">
                  How AegisAI Works
                </Badge>
                <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-foreground">
                  From Prompt Submission to Safe Response
                </h2>
                <p className="text-sm sm:text-base text-muted-foreground">
                  Follow every step an AI request takes through AegisAI before reaching an external model and returning to your user.
                </p>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setIsPlaying((p) => !p)}
                  className="gap-1.5 text-xs"
                >
                  {isPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                  <span>{isPlaying ? 'Pause' : 'Play'}</span>
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setActiveStage(0);
                    setIsPlaying(true);
                  }}
                  className="gap-1.5 text-xs"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Replay</span>
                </Button>
              </div>
            </div>
          </RevealOnScroll>

          <Card className="p-6 border-purple-500/35 space-y-5">
            {/* Active Node Spotlight */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-border/70">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-[#7C3AED] to-[#6366F1] text-white font-bold text-sm flex items-center justify-center shadow-[0_0_20px_rgba(139,92,246,0.5)] shrink-0">
                  {LIFECYCLE_STAGES[activeStage].step}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-base sm:text-lg font-bold text-foreground">
                      {LIFECYCLE_STAGES[activeStage].title}
                    </h3>
                    <Badge variant="default" className="text-[10px]">
                      {LIFECYCLE_STAGES[activeStage].tag}
                    </Badge>
                  </div>
                  <p className="text-xs sm:text-sm text-muted-foreground mt-0.5">
                    {LIFECYCLE_STAGES[activeStage].summary}
                  </p>
                </div>
              </div>
              <span className="text-xs font-mono text-primary shrink-0">
                Step {activeStage + 1} of {LIFECYCLE_STAGES.length}
              </span>
            </div>

            {/* Animated Connection Line */}
            <div className="h-1.5 w-full rounded-full bg-muted overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#7C3AED] via-[#A855F7] to-[#22D3EE] transition-all duration-500"
                style={{ width: `${((activeStage + 1) / LIFECYCLE_STAGES.length) * 100}%` }}
              />
            </div>

            {/* 10 Interactive Nodes (Horizontal grid on desktop, vertical stack on mobile) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
              {LIFECYCLE_STAGES.map((stage, idx) => {
                const isActive = idx === activeStage;
                const isPassed = idx < activeStage;
                return (
                  <button
                    key={stage.step}
                    type="button"
                    onClick={() => {
                      setActiveStage(idx);
                      setIsPlaying(false);
                    }}
                    className={`text-left p-3.5 rounded-xl border transition-all cursor-pointer ${
                      isActive
                        ? 'border-purple-400 bg-primary/15 shadow-[0_0_24px_-6px_rgba(139,92,246,0.55)]'
                        : isPassed
                        ? 'border-emerald-500/30 bg-emerald-500/5 hover:border-emerald-400/50'
                        : 'border-border bg-card/80 dark:bg-[#080611]/55 hover:border-primary/40'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1.5">
                      <span
                        className={`text-[10px] font-mono font-bold ${
                          isActive ? 'text-primary' : 'text-muted-foreground'
                        }`}
                      >
                        {String(stage.step).padStart(2, '0')} &bull; {stage.tag}
                      </span>
                      {isActive ? (
                        <span className="h-2 w-2 rounded-full bg-primary animate-ping" />
                      ) : isPassed ? (
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                      ) : null}
                    </div>
                    <p className="text-xs font-semibold text-foreground">{stage.title}</p>
                    <p className="text-[11px] text-muted-foreground mt-1 line-clamp-2">
                      {stage.summary}
                    </p>
                  </button>
                );
              })}
            </div>
          </Card>
        </div>
      </section>

      {/* SECTION 4 — Organization & Role Management */}
      <section
        id="organization-roles"
        className="relative py-20 md:py-24 border-b border-border overflow-hidden"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          <RevealOnScroll>
            <div className="text-center max-w-3xl mx-auto space-y-3">
              <Badge variant="default" className="text-xs px-3 py-1">
                Organization &amp; Role Management
              </Badge>
              <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-foreground">
                Collaborate Across Teams With Clear Roles
              </h2>
              <p className="text-sm sm:text-base text-muted-foreground">
                Organize AI projects inside dedicated workspaces where administrators, developers, and security auditors each have focused responsibilities.
              </p>
            </div>
          </RevealOnScroll>

          {/* Workflow Strip */}
          <RevealOnScroll>
            <Card className="p-5 border-purple-500/25">
              <div className="flex flex-col lg:flex-row items-center justify-between gap-3">
                {ORG_WORKFLOW_STEPS.map((step, i) => (
                  <React.Fragment key={step}>
                    <div className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl border border-border bg-card dark:bg-[#080611]/70 w-full lg:w-auto justify-center lg:justify-start">
                      <span className="h-6 w-6 rounded-full bg-gradient-to-br from-[#7C3AED] to-[#6366F1] text-white text-[11px] font-bold flex items-center justify-center shrink-0">
                        {i + 1}
                      </span>
                      <span className="text-xs font-semibold text-foreground whitespace-nowrap">
                        {step}
                      </span>
                    </div>
                    {i < ORG_WORKFLOW_STEPS.length - 1 && (
                      <ArrowRight className="h-4 w-4 text-primary shrink-0 rotate-90 lg:rotate-0 opacity-80" />
                    )}
                  </React.Fragment>
                ))}
              </div>
            </Card>
          </RevealOnScroll>

          {/* 3 Role Glass Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {ROLE_CARDS.map((card, idx) => {
              const Icon = card.icon;
              return (
                <RevealOnScroll key={card.role} delayMs={idx * 80}>
                  <Card
                    className={`h-full flex flex-col justify-between p-6 transition-all duration-200 hover:-translate-y-1 ${card.border}`}
                  >
                    <div>
                      <div className="flex items-center justify-between mb-4">
                        <div
                          className={`h-11 w-11 rounded-xl border flex items-center justify-center ${card.iconClass}`}
                        >
                          <Icon className="h-5 w-5" />
                        </div>
                        <Badge variant="outline" className="text-[10px]">
                          {card.badge}
                        </Badge>
                      </div>
                      <h3 className="text-lg font-bold text-foreground mb-4">{card.role}</h3>
                      <ul className="space-y-2.5">
                        {card.permissions.map((perm) => (
                          <li
                            key={perm}
                            className="flex items-start gap-2.5 text-xs text-muted-foreground leading-relaxed"
                          >
                            <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" />
                            <span>{perm}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                    <div className="mt-6 pt-4 border-t border-border/70 flex items-center gap-1.5 text-[11px] text-muted-foreground">
                      <Users className="h-3.5 w-3.5 text-primary" />
                      <span>Organization-scoped permissions</span>
                    </div>
                  </Card>
                </RevealOnScroll>
              );
            })}
          </div>
        </div>
      </section>

      {/* SECTION 5 — Security & Trust */}
      <section
        id="security"
        className="py-20 border-b border-border bg-muted/25 dark:bg-[#100B1F]/40"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          <RevealOnScroll>
            <div className="text-center max-w-2xl mx-auto space-y-3">
              <Badge variant="outline" className="text-xs">
                Security &amp; Trust
              </Badge>
              <h2 className="text-3xl font-bold tracking-tight text-foreground">
                Three Core Security Guarantees
              </h2>
              <p className="text-sm text-muted-foreground">
                Built so privacy protection, access control, and auditability do not depend on browser-side trust.
              </p>
            </div>
          </RevealOnScroll>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {SECURITY_GUARANTEES.map((item, idx) => {
              const Icon = item.icon;
              return (
                <RevealOnScroll key={item.title} delayMs={idx * 80}>
                  <Card className="p-6 space-y-3 h-full hover:-translate-y-1 transition-all duration-200 border-purple-500/25">
                    <div className={`h-10 w-10 rounded-xl border flex items-center justify-center ${item.accent}`}>
                      <Icon className="h-5 w-5" />
                    </div>
                    <h3 className="font-bold text-base text-foreground">{item.title}</h3>
                    <p className="text-xs text-muted-foreground leading-relaxed">
                      {item.description}
                    </p>
                  </Card>
                </RevealOnScroll>
              );
            })}
          </div>
        </div>
      </section>

      {/* SECTION 6 — Pricing Plans */}
      <section id="pricing" className="relative py-20 md:py-24 border-b border-border overflow-hidden">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          <RevealOnScroll>
            <div className="text-center max-w-2xl mx-auto space-y-3">
              <Badge variant="default" className="text-xs px-3 py-1">
                Plans &amp; Experiences
              </Badge>
              <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-foreground">
                Start Individually or Govern an Entire Organization
              </h2>
              <p className="text-sm sm:text-base text-muted-foreground">
                Both experiences are open for testing and demonstration—no billing or payment setup required.
              </p>
            </div>
          </RevealOnScroll>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">
            {/* Free — Individual AI Playground */}
            <RevealOnScroll delayMs={0}>
              <Card className="h-full flex flex-col justify-between p-2">
                <div>
                  <CardHeader>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-mono uppercase tracking-wider text-muted-foreground">
                        Individual Experience
                      </span>
                      <Badge variant="success">Available Now</Badge>
                    </div>
                    <CardTitle className="text-xl font-bold">
                      Free — Individual AI Playground
                    </CardTitle>
                    <CardDescription className="text-xs mt-1">
                      For individuals exploring privacy-aware AI prompts and sensitive-data masking.
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-2.5 text-xs">
                    {[
                      'Individual account',
                      'Access to the AI Playground',
                      'Test AI prompts in a chat interface',
                      'Preview sensitive-data detection and masking',
                      'View request results and privacy-protection details',
                      'Limited free AI usage, subject to configured limits'
                    ].map((feature) => (
                      <div key={feature} className="flex items-start gap-2.5">
                        <Check className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" />
                        <span className="text-foreground/90">{feature}</span>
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

            {/* Organization — Advanced Management */}
            <RevealOnScroll delayMs={100}>
              <Card className="h-full flex flex-col justify-between p-2 border-purple-400/50 shadow-[0_0_40px_-14px_rgba(139,92,246,0.45)]">
                <div>
                  <CardHeader>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-mono uppercase tracking-wider text-primary flex items-center gap-1.5">
                        <Zap className="h-3.5 w-3.5" />
                        Team &amp; Enterprise
                      </span>
                      <Badge variant="default">Full Governance</Badge>
                    </div>
                    <CardTitle className="text-xl font-bold">
                      Organization — Advanced Management
                    </CardTitle>
                    <CardDescription className="text-xs mt-1">
                      For teams managing members, governance policies, approved models, and security audits.
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-2.5 text-xs">
                    {[
                      'Create and manage organizations',
                      'Invite multiple members and assign organization roles',
                      'Manage projects and configure governance policies',
                      'Manage approved AI providers and models',
                      'Review organization-wide AI requests',
                      'Access security audit and monitoring features',
                      'Higher configurable AI usage limits'
                    ].map((feature) => (
                      <div key={feature} className="flex items-start gap-2.5">
                        <Check className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                        <span className="text-foreground/95">{feature}</span>
                      </div>
                    ))}
                  </CardContent>
                </div>
                <CardFooter className="pt-4">
                  <Link to="/get-started" className="w-full">
                    <Button variant="primary" className="w-full gap-2">
                      <span>Create Organization</span>
                      <ArrowRight className="h-4 w-4" />
                    </Button>
                  </Link>
                </CardFooter>
              </Card>
            </RevealOnScroll>
          </div>
        </div>
      </section>

      {/* SECTION 7 — Final CTA */}
      <section className="relative py-20 overflow-hidden">
        <div
          className="pointer-events-none absolute inset-0 opacity-30"
          style={{ background: 'radial-gradient(ellipse at center, rgba(139,92,246,0.22) 0%, transparent 70%)' }}
        />
        <div className="relative z-10 max-w-4xl mx-auto px-4 text-center space-y-6">
          <Badge variant="default" className="text-xs px-3 py-1">
            <Sparkles className="h-3.5 w-3.5 mr-1" />
            Get Started with AegisAI
          </Badge>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-foreground tracking-tight">
            Bring Security and Control to Every AI Interaction.
          </h2>
          <p className="text-sm sm:text-base text-muted-foreground max-w-2xl mx-auto">
            Experience privacy-aware AI usage with AegisAI, from individual experimentation to organization-wide governance.
          </p>

          <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
            <Link to="/chat" className="w-full sm:w-auto">
              <Button size="lg" className="w-full sm:w-auto gap-2 text-sm font-semibold h-11 px-6">
                <span>Try AI Playground</span>
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
            <Link to="/get-started" className="w-full sm:w-auto">
              <Button variant="outline" size="lg" className="w-full sm:w-auto text-sm h-11 px-6">
                Explore Organization Features
              </Button>
            </Link>
            <Link to="/pricing" className="w-full sm:w-auto">
              <Button variant="ghost" size="lg" className="w-full sm:w-auto text-sm h-11 px-6">
                View Pricing
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* SECTION 8 — Footer */}
      <PublicFooter />
    </div>
  );
};
