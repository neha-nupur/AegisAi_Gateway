import React, { useState, useEffect, useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Shield,
  ArrowRight,
  Search,
  Copy,
  Check,
  BookOpen,
  Building2,
  Bot,
  Eye,
  Sliders,
  UserCheck,
  Cpu,
  FileSearch,
  Terminal,
  HelpCircle,
  ChevronRight,
  CheckCircle2,
  AlertTriangle,
  Lock,
  Layers
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { ThemeToggle } from '@/components/layout/ThemeToggle';
import { PublicFooter } from '@/components/layout/PublicFooter';
import { FloatingChatWidget } from '@/components/chat/FloatingChatWidget';
import { useAuth } from '@/hooks/useAuth';

type SectionId =
  | 'getting-started'
  | 'organization-team'
  | 'playground-requests'
  | 'privacy-protection'
  | 'policies-governance'
  | 'approval-center'
  | 'model-providers'
  | 'security-audit'
  | 'developer-guide'
  | 'faq';

interface DocSectionMeta {
  id: SectionId;
  title: string;
  shortTitle: string;
  audience: string;
  icon: React.ComponentType<{ className?: string }>;
  toc: { id: string; label: string }[];
  keywords: string;
}

const DOC_SECTIONS: DocSectionMeta[] = [
  {
    id: 'getting-started',
    title: 'Getting Started',
    shortTitle: 'Getting Started',
    audience: 'All Users',
    icon: BookOpen,
    toc: [
      { id: 'what-is-aegisai', label: 'What is AegisAI?' },
      { id: 'conceptual-architecture', label: 'Conceptual Architecture' },
      { id: 'first-time-setup', label: 'First-Time Onboarding' }
    ],
    keywords: 'intro onboarding setup overview architecture workspace'
  },
  {
    id: 'organization-team',
    title: 'Organization & Team Management',
    shortTitle: 'Organization & Team',
    audience: 'Admins',
    icon: Building2,
    toc: [
      { id: 'workspaces', label: 'Organization Workspaces' },
      { id: 'roles-rbac', label: 'Roles & Permissions (RBAC)' }
    ],
    keywords: 'organization team members invite roles admin developer auditor rbac'
  },
  {
    id: 'playground-requests',
    title: 'AI Playground & Request Management',
    shortTitle: 'Playground & Requests',
    audience: 'Developers',
    icon: Bot,
    toc: [
      { id: 'using-playground', label: 'Using the AI Playground' },
      { id: 'request-statuses', label: 'Understanding Request Statuses' }
    ],
    keywords: 'playground prompt model select status completed blocked pending failed'
  },
  {
    id: 'privacy-protection',
    title: 'Privacy & Data Protection',
    shortTitle: 'Privacy Scanner',
    audience: 'Admins & Auditors',
    icon: Eye,
    toc: [
      { id: 'sensitive-detection', label: 'Sensitive Data Detection' },
      { id: 'scanner-outcomes', label: 'Scanner Outcomes & Masking' }
    ],
    keywords: 'privacy scanner pii masking redaction secrets allow block route'
  },
  {
    id: 'policies-governance',
    title: 'Policies & Governance',
    shortTitle: 'Policies',
    audience: 'Admins',
    icon: Sliders,
    toc: [
      { id: 'policy-rules', label: 'Configuring Governance Policies' },
      { id: 'policy-effects', label: 'Policy Effects & Decisions' }
    ],
    keywords: 'policy governance rules allow deny require approval model access'
  },
  {
    id: 'approval-center',
    title: 'Approval Center',
    shortTitle: 'Approval Center',
    audience: 'Admins & Auditors',
    icon: UserCheck,
    toc: [
      { id: 'why-approval', label: 'Human-in-the-Loop Review' },
      { id: 'approval-workflow', label: 'Approve, Reject & Resume' }
    ],
    keywords: 'approval center human review pending approve reject resume'
  },
  {
    id: 'model-providers',
    title: 'AI Model Providers',
    shortTitle: 'Model Providers',
    audience: 'Admins & Developers',
    icon: Cpu,
    toc: [
      { id: 'provider-management', label: 'Managing Providers & Models' },
      { id: 'routing-reliability', label: 'Selection & Availability' }
    ],
    keywords: 'models providers routing default availability'
  },
  {
    id: 'security-audit',
    title: 'Security Audit & Monitoring',
    shortTitle: 'Security Audit',
    audience: 'Auditors & Admins',
    icon: FileSearch,
    toc: [
      { id: 'audit-ledger', label: 'Tamper-Evident Audit Records' },
      { id: 'request-traces', label: 'Distributed Request Traces' }
    ],
    keywords: 'security audit logs sha-256 verification trace explorer monitoring'
  },
  {
    id: 'developer-guide',
    title: 'Developer Integration Guide',
    shortTitle: 'Developer Guide & API',
    audience: 'Developers',
    icon: Terminal,
    toc: [
      { id: 'auth-token', label: 'Authentication & Access Token' },
      { id: 'submit-request', label: 'Submitting an AI Request' },
      { id: 'polling-trace', label: 'Status, Responses & Errors' }
    ],
    keywords: 'api curl javascript fetch authentication token idempotency trace'
  },
  {
    id: 'faq',
    title: 'Troubleshooting & FAQ',
    shortTitle: 'Troubleshooting & FAQ',
    audience: 'All Users',
    icon: HelpCircle,
    toc: [{ id: 'common-questions', label: 'Frequently Asked Questions' }],
    keywords: 'faq blocked waiting approval model unavailable masked permissions invite'
  }
];

interface CodeBlockProps {
  id: string;
  label: string;
  code: string;
  copiedKey: string | null;
  onCopy: (code: string, id: string) => void;
}

function CodeBlock({ id, label, code, copiedKey, onCopy }: CodeBlockProps) {
  const isCopied = copiedKey === id;
  return (
    <div className="rounded-xl border border-purple-500/25 bg-[#0d0a1a] text-slate-100 overflow-hidden shadow-sm">
      <div className="flex items-center justify-between px-4 py-2 border-b border-purple-500/20 bg-[#140f26]">
        <span className="text-[11px] font-mono text-purple-300">{label}</span>
        <button
          type="button"
          onClick={() => onCopy(code, id)}
          className="inline-flex items-center gap-1.5 text-[11px] text-slate-300 hover:text-white px-2 py-1 rounded-md hover:bg-white/10 transition-colors cursor-pointer"
        >
          {isCopied ? (
            <>
              <Check className="h-3.5 w-3.5 text-emerald-400" />
              <span className="text-emerald-400">Copied</span>
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5" />
              <span>Copy</span>
            </>
          )}
        </button>
      </div>
      <pre className="p-4 text-xs font-mono leading-relaxed overflow-x-auto text-slate-100">
        <code>{code}</code>
      </pre>
    </div>
  );
}

export const DocsPage: React.FC = () => {
  const { isAuthenticated } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const [searchQuery, setSearchQuery] = useState('');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const paramSection = searchParams.get('section') as SectionId | null;
  const [activeSection, setActiveSection] = useState<SectionId>(
    paramSection && DOC_SECTIONS.some((s) => s.id === paramSection)
      ? paramSection
      : 'getting-started'
  );

  useEffect(() => {
    if (paramSection && DOC_SECTIONS.some((s) => s.id === paramSection)) {
      setActiveSection(paramSection);
    }
  }, [paramSection]);

  const handleSelectSection = (id: SectionId) => {
    setActiveSection(id);
    setSearchParams({ section: id });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleCopy = (text: string, key: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const filteredSections = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return DOC_SECTIONS;
    return DOC_SECTIONS.filter(
      (s) =>
        s.title.toLowerCase().includes(q) ||
        s.audience.toLowerCase().includes(q) ||
        s.keywords.toLowerCase().includes(q)
    );
  }, [searchQuery]);

  const currentMeta = DOC_SECTIONS.find((s) => s.id === activeSection) || DOC_SECTIONS[0];

  const loginCurl = `curl -X POST https://your-aegisai-domain.com/api/identity/v1/auth/login \\
  -H "Content-Type: application/json" \\
  -d '{
    "email": "developer@your-organization.com",
    "password": "YOUR_PASSWORD"
  }'`;

  const submitCurl = `curl -X POST https://your-aegisai-domain.com/api/gateway/v1/ai-requests \\
  -H "Content-Type: application/json" \\
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN" \\
  -H "Idempotency-Key: req-unique-id-001" \\
  -d '{
    "messages": [
      { "role": "user", "content": "Summarize our quarterly onboarding checklist." }
    ],
    "modelPreference": {
      "capability": "general"
    },
    "metadata": {
      "organizationId": "YOUR_ORGANIZATION_ID",
      "source": "internal-app"
    }
  }'`;

  const submitJs = `const response = await fetch("https://your-aegisai-domain.com/api/gateway/v1/ai-requests", {
  method: "POST",
  headers: {
    "Content-Type": "application/json",
    "Authorization": "Bearer YOUR_ACCESS_TOKEN",
    "Idempotency-Key": crypto.randomUUID()
  },
  body: JSON.stringify({
    messages: [
      { role: "user", content: "Summarize our quarterly onboarding checklist." }
    ],
    modelPreference: { capability: "general" },
    metadata: { organizationId: "YOUR_ORGANIZATION_ID" }
  })
});

const submission = await response.json();
// Poll GET /api/gateway/v1/ai-requests/\${submission.requestId} for final output`;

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
                Docs
              </span>
            </span>
          </Link>

          <nav className="hidden md:flex items-center gap-6 text-xs font-medium text-muted-foreground">
            <Link to="/#how-it-works" className="hover:text-foreground transition-colors">How It Works</Link>
            <Link to="/#architecture" className="hover:text-foreground transition-colors">Architecture</Link>
            <Link to="/#security" className="hover:text-foreground transition-colors">Security &amp; Governance</Link>
            <Link to="/chat" className="hover:text-primary transition-colors">AI Playground</Link>
            <Link to="/pricing" className="hover:text-foreground transition-colors">Pricing</Link>
            <Link to="/docs" className="text-primary font-semibold transition-colors">Documentation</Link>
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

      {/* Main 3-Column Portal */}
      <div className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left Navigation Sidebar */}
        <aside className="lg:col-span-3 space-y-4">
          <div className="sticky top-24 space-y-4">
            <div className="relative">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search documentation..."
                className="pl-9 text-xs"
              />
            </div>

            <nav className="space-y-1">
              {filteredSections.map((sec) => {
                const Icon = sec.icon;
                const active = sec.id === activeSection;
                return (
                  <button
                    key={sec.id}
                    type="button"
                    onClick={() => handleSelectSection(sec.id)}
                    className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-medium transition-all cursor-pointer ${
                      active
                        ? 'bg-gradient-to-r from-[#7C3AED] to-[#8B5CF6] text-white shadow-sm font-semibold'
                        : 'text-muted-foreground hover:bg-accent/60 hover:text-foreground'
                    }`}
                  >
                    <span className="flex items-center gap-2.5 truncate">
                      <Icon className="h-4 w-4 shrink-0" />
                      <span className="truncate">{sec.shortTitle}</span>
                    </span>
                  </button>
                );
              })}
              {filteredSections.length === 0 && (
                <p className="text-xs text-muted-foreground px-3 py-4">
                  No matching documentation topics.
                </p>
              )}
            </nav>
          </div>
        </aside>

        {/* Central Reading Area */}
        <main className="lg:col-span-7 space-y-8 min-w-0">
          {/* Breadcrumbs */}
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <Link to="/" className="hover:text-foreground">Home</Link>
            <ChevronRight className="h-3.5 w-3.5" />
            <span>Documentation</span>
            <ChevronRight className="h-3.5 w-3.5" />
            <span className="text-foreground font-semibold">{currentMeta.title}</span>
          </div>

          {/* Section Content */}
          {activeSection === 'getting-started' && (
            <div className="space-y-6">
              <div className="space-y-2">
                <Badge variant="default" className="text-xs">Audience: All Users</Badge>
                <h1 id="what-is-aegisai" className="text-3xl font-extrabold tracking-tight text-foreground">
                  Introduction to AegisAI
                </h1>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  AegisAI is an enterprise AI security and governance gateway. It sits between your applications or users and external AI model providers—screening sensitive information, enforcing organizational policies, routing risky prompts for human approval, and recording verifiable audit trails.
                </p>
              </div>

              <Card>
                <CardHeader>
                  <CardTitle id="conceptual-architecture" className="text-base flex items-center gap-2">
                    <Layers className="h-4 w-4 text-primary" />
                    High-Level Request Architecture
                  </CardTitle>
                  <CardDescription>
                    Every prompt and response passes through centralized security and governance stages.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex flex-wrap items-center gap-2 p-4 rounded-xl border border-border bg-muted/40 text-xs font-semibold">
                    {[
                      'Your Application',
                      'AegisAI Gateway',
                      'Security & Privacy Checks',
                      'Policy Evaluation',
                      'AI Model Provider',
                      'Response Verification',
                      'Your Application'
                    ].map((node, i, arr) => (
                      <React.Fragment key={`${node}-${i}`}>
                        <span className="px-3 py-1.5 rounded-lg border border-primary/25 bg-card text-foreground">
                          {node}
                        </span>
                        {i < arr.length - 1 && <ArrowRight className="h-3.5 w-3.5 text-primary shrink-0" />}
                      </React.Fragment>
                    ))}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    {[
                      { name: 'Organization & Identity Management', desc: 'Manages workspaces, user accounts, and role-based access.' },
                      { name: 'AI Gateway', desc: 'Single controlled entry point coordinating request validation and delivery.' },
                      { name: 'Privacy & Data Protection', desc: 'Detects and masks sensitive data before external AI inference.' },
                      { name: 'Policy & Approval Management', desc: 'Evaluates organizational rules and handles human approvals.' },
                      { name: 'AI Model Providers', desc: 'Manages configured models and routes sanitized prompts safely.' },
                      { name: 'Security Audit & Monitoring', desc: 'Records tamper-evident event logs and execution traces.' }
                    ].map((c) => (
                      <div key={c.name} className="p-3 rounded-xl border border-border bg-card/70">
                        <p className="font-semibold text-foreground">{c.name}</p>
                        <p className="text-muted-foreground mt-1 leading-relaxed">{c.desc}</p>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle id="first-time-setup" className="text-base">
                    First-Time Organization Onboarding
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3 text-xs text-muted-foreground leading-relaxed">
                  {[
                    'Visit Get Started to create a new Organization workspace (you become the Organization Admin).',
                    'Open Developers & Team to invite Developers and Security Auditors with scoped roles.',
                    'Review or configure Model Providers and active Governance Policies.',
                    'Test prompts safely in the AI Playground and inspect results in AI Requests and Security Audit.'
                  ].map((step, i) => (
                    <div key={step} className="flex items-start gap-3">
                      <span className="h-5 w-5 rounded-full bg-primary/15 text-primary font-bold flex items-center justify-center shrink-0">
                        {i + 1}
                      </span>
                      <span className="text-foreground/90">{step}</span>
                    </div>
                  ))}
                </CardContent>
              </Card>
            </div>
          )}

          {activeSection === 'organization-team' && (
            <div className="space-y-6">
              <div className="space-y-2">
                <Badge variant="default" className="text-xs">Audience: Organization Admins</Badge>
                <h1 id="workspaces" className="text-3xl font-extrabold tracking-tight text-foreground">
                  Organization &amp; Team Management
                </h1>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  AegisAI isolates workspaces by organization. Every user belongs to an organization tenant and interacts with the platform according to their assigned role.
                </p>
              </div>

              <Card>
                <CardHeader>
                  <CardTitle id="roles-rbac" className="text-base">
                    Supported Roles &amp; Permissions (RBAC)
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4 text-xs">
                  <div className="p-4 rounded-xl border border-border bg-muted/30 space-y-1.5">
                    <p className="font-bold text-sm text-foreground">Organization Admin</p>
                    <p className="text-muted-foreground">
                      Manages the organization workspace, invites team members, assigns roles, configures governance policies, and manages AI provider and platform settings.
                    </p>
                  </div>
                  <div className="p-4 rounded-xl border border-border bg-muted/30 space-y-1.5">
                    <p className="font-bold text-sm text-foreground">Developer</p>
                    <p className="text-muted-foreground">
                      Uses the AI Playground, submits AI requests through the gateway, works with configured AI models, and inspects their permitted AI requests and execution traces.
                    </p>
                  </div>
                  <div className="p-4 rounded-xl border border-border bg-muted/30 space-y-1.5">
                    <p className="font-bold text-sm text-foreground">Security Auditor</p>
                    <p className="text-muted-foreground">
                      Reviews AI security activity, examines immutable audit records, monitors policy violations, and tracks approval-related compliance events.
                    </p>
                  </div>
                </CardContent>
              </Card>
            </div>
          )}

          {activeSection === 'playground-requests' && (
            <div className="space-y-6">
              <div className="space-y-2">
                <Badge variant="default" className="text-xs">Audience: Developers</Badge>
                <h1 id="using-playground" className="text-3xl font-extrabold tracking-tight text-foreground">
                  AI Playground &amp; Request Management
                </h1>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  The AI Playground lets you test prompts directly through the AegisAI Gateway, preview privacy scan results, select configured models, and inspect responses.
                </p>
              </div>

              <Card>
                <CardHeader>
                  <CardTitle id="request-statuses" className="text-base">
                    Request Lifecycle Statuses
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3 text-xs">
                  {[
                    { status: 'COMPLETED', desc: 'Request passed security and policy checks, executed against a model provider, and returned a verified response.' },
                    { status: 'WAITING_FOR_APPROVAL', desc: 'A governance policy flagged the request for human review in the Approval Center.' },
                    { status: 'BLOCKED', desc: 'Privacy Scanner or Policy Engine denied the request due to sensitive data or policy rules.' },
                    { status: 'FAILED', desc: 'An error occurred during downstream provider invocation or processing.' }
                  ].map((s) => (
                    <div key={s.status} className="p-3 rounded-xl border border-border bg-muted/30 flex items-start gap-3">
                      <Badge variant="outline" className="font-mono shrink-0">{s.status}</Badge>
                      <span className="text-muted-foreground leading-relaxed">{s.desc}</span>
                    </div>
                  ))}
                </CardContent>
              </Card>
            </div>
          )}

          {activeSection === 'privacy-protection' && (
            <div className="space-y-6">
              <div className="space-y-2">
                <Badge variant="default" className="text-xs">Audience: Admins &amp; Security Auditors</Badge>
                <h1 id="sensitive-detection" className="text-3xl font-extrabold tracking-tight text-foreground">
                  Privacy &amp; Data Protection
                </h1>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  Before any prompt is sent to an external AI model provider, the Privacy Scanner inspects payloads for supported sensitive data patterns such as email addresses, credentials, API secrets, and configured custom patterns.
                </p>
              </div>
              <Card>
                <CardHeader>
                  <CardTitle id="scanner-outcomes" className="text-base">
                    Scanner Outcomes
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-2.5 text-xs text-muted-foreground">
                  <p><strong className="text-foreground">ALLOW:</strong> No restricted sensitive content detected; payload proceeds unchanged.</p>
                  <p><strong className="text-foreground">MASK:</strong> Detected sensitive tokens are replaced with safe redaction placeholders (e.g., <code className="font-mono text-primary">[EMAIL_1]</code>) before reaching the AI model.</p>
                  <p><strong className="text-foreground">REQUIRE_APPROVAL:</strong> Payload is held for human review before external inference.</p>
                  <p><strong className="text-foreground">BLOCK:</strong> Request is immediately stopped and recorded in the Security Audit log.</p>
                </CardContent>
              </Card>
            </div>
          )}

          {activeSection === 'policies-governance' && (
            <div className="space-y-6">
              <div className="space-y-2">
                <Badge variant="default" className="text-xs">Audience: Organization Admins</Badge>
                <h1 id="policy-rules" className="text-3xl font-extrabold tracking-tight text-foreground">
                  Policies &amp; Governance
                </h1>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  Organization Admins define governance policies to control which models can be used, enforce request conditions, and require approvals for sensitive operations.
                </p>
              </div>
              <Card>
                <CardHeader>
                  <CardTitle id="policy-effects" className="text-base">
                    How Policy Evaluation Works
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3 text-xs text-muted-foreground leading-relaxed">
                  <p>
                    During request orchestration, active organizational policies are evaluated against request attributes (such as preferred model or metadata). Policies can return <strong className="text-foreground">ALLOW</strong>, <strong className="text-foreground">DENY</strong> (blocking the request), or <strong className="text-foreground">REQUIRE_APPROVAL</strong> (pausing execution until reviewed).
                  </p>
                </CardContent>
              </Card>
            </div>
          )}

          {activeSection === 'approval-center' && (
            <div className="space-y-6">
              <div className="space-y-2">
                <Badge variant="default" className="text-xs">Audience: Admins &amp; Security Auditors</Badge>
                <h1 id="why-approval" className="text-3xl font-extrabold tracking-tight text-foreground">
                  Approval Center
                </h1>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  When a policy rule returns <code className="font-mono text-primary">REQUIRE_APPROVAL</code>, the gateway suspends the request in <code className="font-mono text-primary">WAITING_FOR_APPROVAL</code> status and creates an item in the Approval Center.
                </p>
              </div>
              <Card>
                <CardHeader>
                  <CardTitle id="approval-workflow" className="text-base">
                    Approve, Reject, and Resume Workflow
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-2.5 text-xs text-muted-foreground leading-relaxed">
                  <p>1. Authorized reviewers inspect the pending request context and triggering policy in the Approval Center.</p>
                  <p>2. Choosing <strong className="text-emerald-500">Approve</strong> records the decision and allows the gateway to resume processing toward the configured AI model provider.</p>
                  <p>3. Choosing <strong className="text-rose-500">Reject</strong> terminates the request and logs the rejection in the Security Audit trail.</p>
                </CardContent>
              </Card>
            </div>
          )}

          {activeSection === 'model-providers' && (
            <div className="space-y-6">
              <div className="space-y-2">
                <Badge variant="default" className="text-xs">Audience: Admins &amp; Developers</Badge>
                <h1 id="provider-management" className="text-3xl font-extrabold tracking-tight text-foreground">
                  AI Model Providers
                </h1>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  Administrators configure and register AI model providers centrally in the Model Providers console. Provider credentials are stored server-side and masked in all UI views.
                </p>
              </div>
              <Card>
                <CardHeader>
                  <CardTitle id="routing-reliability" className="text-base">
                    Model Selection &amp; Availability
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-2 text-xs text-muted-foreground leading-relaxed">
                  <p>
                    Developers can select an enabled model in the Playground or pass a <code className="font-mono text-primary">modelPreference</code> in API calls. If a provider fails or is disabled, the request transitions to <code className="font-mono text-rose-500">FAILED</code> and records an error trace for troubleshooting.
                  </p>
                </CardContent>
              </Card>
            </div>
          )}

          {activeSection === 'security-audit' && (
            <div className="space-y-6">
              <div className="space-y-2">
                <Badge variant="default" className="text-xs">Audience: Security Auditors &amp; Admins</Badge>
                <h1 id="audit-ledger" className="text-3xl font-extrabold tracking-tight text-foreground">
                  Security Audit &amp; Monitoring
                </h1>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  Every lifecycle transition—from authentication and privacy scanning to policy decisions and completions—is recorded in the Security Audit Explorer with cryptographic SHA-256 verification digests.
                </p>
              </div>
              <Card>
                <CardHeader>
                  <CardTitle id="request-traces" className="text-base">
                    Distributed Request Traces
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-2 text-xs text-muted-foreground leading-relaxed">
                  <p>
                    Use Request Traces to follow a single request across every processing stage by Request ID or Trace ID, and click verify on any audit event to confirm its cryptographic digest has not been altered.
                  </p>
                </CardContent>
              </Card>
            </div>
          )}

          {activeSection === 'developer-guide' && (
            <div className="space-y-6">
              <div className="space-y-2">
                <Badge variant="default" className="text-xs">Audience: Developers</Badge>
                <h1 id="auth-token" className="text-3xl font-extrabold tracking-tight text-foreground">
                  Developer Integration Guide
                </h1>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  Integrate external applications with AegisAI using standard HTTPS REST calls. Replace <code className="font-mono text-primary">your-aegisai-domain.com</code> with your organization&apos;s gateway URL.
                </p>
              </div>

              <div className="space-y-3">
                <h2 className="text-lg font-bold text-foreground">1. Obtain an Access Token</h2>
                <p className="text-xs text-muted-foreground">
                  Authenticate with your workspace credentials to receive a short-lived Bearer access token.
                </p>
                <CodeBlock
                  id="login-curl"
                  label="POST /api/identity/v1/auth/login (cURL)"
                  code={loginCurl}
                  copiedKey={copiedKey}
                  onCopy={handleCopy}
                />
              </div>

              <div className="space-y-3">
                <h2 id="submit-request" className="text-lg font-bold text-foreground">2. Submit an AI Request</h2>
                <p className="text-xs text-muted-foreground">
                  Include the <code className="font-mono text-primary">Authorization: Bearer YOUR_ACCESS_TOKEN</code> header and an <code className="font-mono text-primary">Idempotency-Key</code> header to prevent duplicate execution on retries.
                </p>
                <CodeBlock
                  id="submit-curl"
                  label="POST /api/gateway/v1/ai-requests (cURL)"
                  code={submitCurl}
                  copiedKey={copiedKey}
                  onCopy={handleCopy}
                />
                <CodeBlock
                  id="submit-js"
                  label="JavaScript (fetch)"
                  code={submitJs}
                  copiedKey={copiedKey}
                  onCopy={handleCopy}
                />
              </div>

              <Card>
                <CardHeader>
                  <CardTitle id="polling-trace" className="text-base">
                    3. Checking Request Status &amp; Traces
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-2 text-xs text-muted-foreground leading-relaxed">
                  <p>
                    <strong className="text-foreground">Poll Request Detail:</strong>{' '}
                    <code className="font-mono text-primary">GET /api/gateway/v1/ai-requests/REQUEST_ID</code>
                  </p>
                  <p>
                    <strong className="text-foreground">Inspect Request Trace:</strong>{' '}
                    <code className="font-mono text-primary">GET /api/gateway/v1/ai-requests/REQUEST_ID/trace</code>
                  </p>
                  <p>
                    Requests return <code className="font-mono">202 Accepted</code> or <code className="font-mono">200 OK</code> with a <code className="font-mono">requestId</code>, <code className="font-mono">traceId</code>, and lifecycle <code className="font-mono">status</code>. Errors return structured JSON with <code className="font-mono">error.code</code> and <code className="font-mono">error.message</code>.
                  </p>
                </CardContent>
              </Card>
            </div>
          )}

          {activeSection === 'faq' && (
            <div className="space-y-6">
              <div className="space-y-2">
                <Badge variant="default" className="text-xs">Audience: All Users</Badge>
                <h1 id="common-questions" className="text-3xl font-extrabold tracking-tight text-foreground">
                  Troubleshooting &amp; FAQ
                </h1>
              </div>

              <div className="space-y-4">
                {[
                  {
                    q: 'Why is my AI request blocked?',
                    a: 'Either the Privacy Scanner detected restricted sensitive data configured to BLOCK, or an organizational Policy rule evaluated to DENY. Open the request in AI Requests to view the exact privacy action or policy decision.'
                  },
                  {
                    q: 'Why is my request waiting for approval?',
                    a: 'A governance policy matched your request with REQUIRE_APPROVAL. An Organization Admin or authorized reviewer must approve it in the Approval Center before execution can resume.'
                  },
                  {
                    q: 'Why is sensitive information being masked?',
                    a: 'When Privacy Scanner rules detect PII or secrets configured with MASK, sensitive values are replaced with placeholders like [EMAIL_1] before leaving the gateway.'
                  },
                  {
                    q: 'Why am I unable to access Organization or Developers & Team?',
                    a: 'Organization settings and team member management require the Organization Admin role. Developers and Security Auditors only see routes permitted by their role.'
                  },
                  {
                    q: 'How do I invite a team member or review a request trace?',
                    a: 'Admins can invite members in Developers & Team. Any permitted user can inspect end-to-end execution stages in Request Traces using a Request ID or Trace ID.'
                  }
                ].map((item) => (
                  <Card key={item.q}>
                    <CardContent className="p-5 space-y-1.5">
                      <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
                        <CheckCircle2 className="h-4 w-4 text-primary shrink-0" />
                        {item.q}
                      </h3>
                      <p className="text-xs text-muted-foreground leading-relaxed pl-6">
                        {item.a}
                      </p>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          )}
        </main>

        {/* Right Table of Contents */}
        <aside className="hidden lg:block lg:col-span-2">
          <div className="sticky top-24 space-y-3 border-l border-border pl-4">
            <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
              On This Page
            </p>
            <ul className="space-y-2 text-xs">
              {currentMeta.toc.map((item) => (
                <li key={item.id}>
                  <a
                    href={`#${item.id}`}
                    className="text-muted-foreground hover:text-primary transition-colors block"
                  >
                    {item.label}
                  </a>
                </li>
              ))}
            </ul>
            <div className="pt-4 border-t border-border/70 space-y-2">
              <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
                Quick Links
              </p>
              <Link to="/pricing" className="block text-xs text-primary hover:underline">
                View Pricing Plans &rarr;
              </Link>
              <Link to="/get-started" className="block text-xs text-muted-foreground hover:text-foreground">
                Create Workspace &rarr;
              </Link>
            </div>
          </div>
        </aside>
      </div>

      {/* Unified Public Footer */}
      <PublicFooter />

      {/* Floating AI Chatbot Widget */}
      <FloatingChatWidget />
    </div>
  );
};
