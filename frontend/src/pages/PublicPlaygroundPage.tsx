import React, { useState, useRef, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Shield,
  ShieldCheck,
  Send,
  Plus,
  Sparkles,
  Eye,
  Lock,
  Cpu,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Clock,
  Loader2,
  Bot,
  User,
  ChevronDown,
  ChevronUp,
  ArrowRight,
  Menu,
  X,
  FileSearch
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { ThemeToggle } from '@/components/layout/ThemeToggle';
import { useAiProtectedChat, MAX_GUEST_TRIALS, type ProtectedChatTurn } from '@/hooks/useAiProtectedChat';

interface ExamplePrompt {
  title: string;
  tag: string;
  prompt: string;
}

const EXAMPLE_PROMPTS: ExamplePrompt[] = [
  {
    title: 'Customer Email & Account PII',
    tag: 'Email + ID',
    prompt:
      'Draft a polite follow-up email to john.doe@example.com regarding his account #458923761 and phone +1-555-019-8372.'
  },
  {
    title: 'API Key & Credential Leak Check',
    tag: 'Secrets',
    prompt:
      'Review this config snippet for issues: api_key="sk_live_9876543210abcdef" and db_password="MySecretPassword!2026".'
  },
  {
    title: 'HR Onboarding Summary',
    tag: 'PII Masking',
    prompt:
      'Summarize onboarding tasks for Priya Sharma (priya.sharma@company.org, PAN ABCDE1234F) starting Monday.'
  },
  {
    title: 'Safe Architecture Question',
    tag: 'Clean Prompt',
    prompt:
      'Explain 3 best practices for securing enterprise LLM gateways against prompt injection and data leakage.'
  }
];

function highlightMatches(text: string, values: string[], highlightClass: string): React.ReactNode {
  const cleanValues = Array.from(new Set(values.filter((v) => v && v.length > 0)));
  if (!cleanValues.length) return text;

  const escaped = cleanValues.map((v) => v.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  const regex = new RegExp(`(${escaped.join('|')})`, 'g');
  const parts = text.split(regex);

  return parts.map((part, idx) =>
    cleanValues.includes(part) ? (
      <mark key={idx} className={`px-1 py-0.5 rounded font-mono text-[11px] ${highlightClass}`}>
        {part}
      </mark>
    ) : (
      <React.Fragment key={idx}>{part}</React.Fragment>
    )
  );
}

function SecurityPipelineCard({ turn }: { turn: ProtectedChatTurn }) {
  const isRunning =
    turn.phase === 'scanning' || turn.phase === 'submitting' || turn.phase === 'polling';
  const [expanded, setExpanded] = useState(true);

  const stage1Done = turn.phase !== 'scanning';
  const stage2Done = turn.phase !== 'scanning';
  const stage3Done = turn.phase !== 'scanning';
  const stage4Done =
    turn.phase === 'completed' ||
    turn.phase === 'blocked' ||
    turn.phase === 'waiting_approval' ||
    turn.phase === 'failed' ||
    Boolean(turn.policyDecision);
  const stage5Done = turn.phase === 'completed';

  const originalValues = turn.findings
    .map((f) => f.originalValue)
    .filter((v): v is string => Boolean(v));
  const replacementTokens = turn.findings
    .map((f) => f.replacementToken)
    .filter((v): v is string => Boolean(v));

  return (
    <div className="rounded-2xl border border-purple-500/25 bg-card/85 backdrop-blur-md overflow-hidden shadow-sm">
      {/* Header bar */}
      <button
        type="button"
        onClick={() => setExpanded((prev) => !prev)}
        className="w-full flex items-center justify-between px-4 py-3 text-left hover:bg-accent/30 transition-colors cursor-pointer"
      >
        <div className="flex items-center gap-2.5 flex-wrap">
          {isRunning ? (
            <Loader2 className="h-4 w-4 animate-spin text-primary shrink-0" />
          ) : turn.phase === 'completed' ? (
            <ShieldCheck className="h-4 w-4 text-emerald-400 shrink-0" />
          ) : turn.phase === 'blocked' ? (
            <XCircle className="h-4 w-4 text-rose-400 shrink-0" />
          ) : turn.phase === 'waiting_approval' ? (
            <Clock className="h-4 w-4 text-amber-400 shrink-0" />
          ) : (
            <AlertTriangle className="h-4 w-4 text-rose-400 shrink-0" />
          )}

          <span className="text-xs font-semibold text-foreground">
            AegisAI 6-Stage Security Pipeline
          </span>

          {turn.findings.length > 0 && (
            <Badge variant="warning" className="text-[10px]">
              {turn.findings.length} Sensitive {turn.findings.length === 1 ? 'Entity' : 'Entities'} Detected
            </Badge>
          )}
          {turn.privacyAction && (
            <Badge variant="outline" className="text-[10px] font-mono">
              Privacy: {turn.privacyAction}
            </Badge>
          )}
          {turn.policyDecision && (
            <Badge
              variant={
                turn.policyDecision === 'ALLOW'
                  ? 'success'
                  : turn.policyDecision === 'DENY'
                  ? 'destructive'
                  : 'warning'
              }
              className="text-[10px] font-mono"
            >
              Policy: {turn.policyDecision}
            </Badge>
          )}
        </div>

        <div className="flex items-center gap-2 text-muted-foreground shrink-0 ml-2">
          {turn.durationMs !== undefined && (
            <span className="text-[10px] font-mono hidden sm:inline">
              {(turn.durationMs / 1000).toFixed(2)}s
            </span>
          )}
          {expanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
        </div>
      </button>

      {expanded && (
        <div className="border-t border-border/70 p-4 space-y-4 text-xs">
          {/* Compact 6-stage progress stepper */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
            {[
              { num: 1, label: 'Request Received', done: stage1Done, active: turn.phase === 'submitting' },
              { num: 2, label: 'Privacy Scanner', done: stage2Done, active: turn.phase === 'scanning' },
              { num: 3, label: 'Data Masking', done: stage3Done, active: false },
              { num: 4, label: 'Policy Check', done: stage4Done, active: turn.phase === 'polling' && !turn.policyDecision },
              { num: 5, label: 'AI Provider', done: stage5Done, active: turn.phase === 'polling' && Boolean(turn.policyDecision) },
              { num: 6, label: 'Protected Output', done: stage5Done, active: false }
            ].map((s) => (
              <div
                key={s.num}
                className={`rounded-lg border px-2.5 py-2 flex items-center gap-2 transition-colors ${
                  s.active
                    ? 'border-primary/60 bg-primary/10 text-primary'
                    : s.done
                    ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-400'
                    : 'border-border bg-muted/20 text-muted-foreground'
                }`}
              >
                {s.active ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin shrink-0" />
                ) : s.done ? (
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                ) : (
                  <span className="h-3.5 w-3.5 rounded-full border border-current flex items-center justify-center text-[9px] font-bold shrink-0">
                    {s.num}
                  </span>
                )}
                <span className="text-[11px] font-medium truncate">{s.label}</span>
              </div>
            ))}
          </div>

          {/* Stage 1 metadata */}
          {(turn.requestId || turn.traceId) && (
            <div className="flex flex-wrap items-center gap-4 text-[11px] font-mono text-muted-foreground bg-muted/25 rounded-lg px-3 py-2 border border-border/60">
              {turn.requestId && (
                <span>
                  <strong className="text-foreground">Request ID:</strong> {turn.requestId}
                </span>
              )}
              {turn.traceId && (
                <span>
                  <strong className="text-foreground">Trace ID:</strong> {turn.traceId}
                </span>
              )}
              {turn.modelSelected && (
                <span>
                  <strong className="text-foreground">Model:</strong> {turn.modelSelected}
                </span>
              )}
            </div>
          )}

          {/* Stage 2: Privacy Scanner Findings */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-foreground flex items-center gap-1.5">
                <Eye className="h-3.5 w-3.5 text-primary" />
                Stage 2 — Privacy Scanner Inspection
              </span>
              {turn.scanResult && (
                <span className="text-[10px] font-mono text-muted-foreground">
                  Scan {turn.scanResult.durationMs}ms
                </span>
              )}
            </div>

            {turn.phase === 'scanning' ? (
              <div className="p-3 rounded-lg border border-border bg-muted/20 text-muted-foreground flex items-center gap-2">
                <Loader2 className="h-3.5 w-3.5 animate-spin text-primary" />
                Scanning prompt for PII, credentials, and sensitive patterns...
              </div>
            ) : turn.findings.length === 0 ? (
              <div className="p-2.5 rounded-lg border border-emerald-500/25 bg-emerald-500/10 text-emerald-400 flex items-center gap-2">
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                No sensitive data detected — prompt cleared for policy evaluation.
              </div>
            ) : (
              <div className="overflow-x-auto rounded-lg border border-border">
                <table className="w-full text-left text-[11px]">
                  <thead className="bg-muted/40 border-b border-border text-muted-foreground">
                    <tr>
                      <th className="py-2 px-3 font-medium">Category</th>
                      <th className="py-2 px-3 font-medium">Detected Value</th>
                      <th className="py-2 px-3 font-medium">Masked Token</th>
                      <th className="py-2 px-3 font-medium">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/60">
                    {turn.findings.map((f, idx) => (
                      <tr key={idx}>
                        <td className="py-2 px-3 font-mono font-semibold text-foreground">
                          {f.category}
                        </td>
                        <td className="py-2 px-3">
                          <span className="px-1.5 py-0.5 rounded bg-rose-500/15 text-rose-400 font-mono">
                            {f.originalValue || 'Sensitive match'}
                          </span>
                        </td>
                        <td className="py-2 px-3">
                          <span className="px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-400 font-mono">
                            {f.replacementToken}
                          </span>
                        </td>
                        <td className="py-2 px-3">
                          <Badge variant="outline" className="text-[10px]">
                            {f.action}
                          </Badge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Stage 3: Original vs Masked Prompt Comparison */}
          {turn.maskedPrompt && (
            <div className="space-y-2">
              <span className="font-semibold text-foreground flex items-center gap-1.5">
                <Lock className="h-3.5 w-3.5 text-primary" />
                Stage 3 — Data Masking Comparison
              </span>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="rounded-lg border border-amber-500/25 bg-amber-500/5 p-3 space-y-1">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-amber-400">
                    Original Prompt (Local)
                  </p>
                  <p className="text-xs text-foreground/90 leading-relaxed whitespace-pre-wrap break-words">
                    {highlightMatches(
                      turn.prompt,
                      originalValues,
                      'bg-amber-500/25 text-amber-200 border border-amber-500/40'
                    )}
                  </p>
                </div>
                <div className="rounded-lg border border-emerald-500/25 bg-emerald-500/5 p-3 space-y-1">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-400">
                    Sanitized Prompt Sent to AI Provider
                  </p>
                  <p className="text-xs text-foreground/90 leading-relaxed whitespace-pre-wrap break-words">
                    {highlightMatches(
                      turn.maskedPrompt,
                      replacementTokens,
                      'bg-emerald-500/25 text-emerald-300 border border-emerald-500/40'
                    )}
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Stage 4 & 5 Alerts if blocked or waiting approval */}
          {turn.phase === 'blocked' && (
            <div className="p-3 rounded-lg border border-rose-500/35 bg-rose-500/10 text-rose-300 flex items-start gap-2.5">
              <XCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold">Request Blocked by Governance Pipeline</p>
                <p className="text-[11px] opacity-90 mt-0.5">
                  {turn.errorMessage ||
                    'A privacy or organizational policy rule prevented this prompt from being sent to an external AI provider.'}
                </p>
              </div>
            </div>
          )}

          {turn.phase === 'waiting_approval' && (
            <div className="p-3 rounded-lg border border-amber-500/35 bg-amber-500/10 text-amber-300 flex items-start gap-2.5">
              <Clock className="h-4 w-4 shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold">Paused — Waiting for Approval Center Review</p>
                <p className="text-[11px] opacity-90 mt-0.5">
                  This request triggered a policy rule requiring human approval. An organization reviewer can approve or reject it in the{' '}
                  <Link to="/approvals" className="underline font-semibold">
                    Approval Center
                  </Link>
                  .
                </p>
              </div>
            </div>
          )}

          {turn.phase === 'failed' && turn.errorMessage && (
            <div className="p-3 rounded-lg border border-rose-500/35 bg-rose-500/10 text-rose-300 flex items-start gap-2.5">
              <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold">Processing Error</p>
                <p className="text-[11px] opacity-90 mt-0.5">{turn.errorMessage}</p>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export const PublicPlaygroundPage: React.FC = () => {
  const {
    turns,
    isProcessing,
    isAuthenticated,
    user,
    guestTrialsRemaining,
    isGuestLimitReached,
    submitPrompt,
    clearChat
  } = useAiProtectedChat();
  const [input, setInput] = useState('');
  const [capability, setCapability] = useState<'general' | 'code' | 'analysis' | 'creative'>('general');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [turns]);

  const handleSend = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!input.trim() || isProcessing || isGuestLimitReached) return;
    const prompt = input;
    setInput('');
    await submitPrompt(prompt, capability);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div className="h-screen flex bg-background text-foreground overflow-hidden selection:bg-primary/25">
      {/* Mobile sidebar backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/60 backdrop-blur-xs lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Left Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-72 border-r border-border bg-card/95 backdrop-blur-xl flex flex-col justify-between transition-transform duration-200 lg:static lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="p-4 space-y-4 overflow-y-auto">
          <div className="flex items-center justify-between">
            <Link to="/" className="flex items-center gap-2.5">
              <div className="h-8 w-8 rounded-xl bg-gradient-to-br from-[#7C3AED] to-[#6366F1] text-white flex items-center justify-center shadow-sm shadow-primary/30">
                <Shield className="h-4 w-4" />
              </div>
              <div>
                <span className="font-bold text-sm tracking-tight text-foreground block leading-none">
                  AegisAI
                </span>
                <span className="text-[10px] text-primary font-semibold">
                  AI Playground
                </span>
              </div>
            </Link>
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              className="lg:hidden p-1 rounded-md text-muted-foreground hover:text-foreground"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <Button
            variant="outline"
            className="w-full justify-start gap-2 text-xs"
            onClick={() => {
              clearChat();
              setSidebarOpen(false);
            }}
          >
            <Plus className="h-3.5 w-3.5" />
            <span>New Chat</span>
          </Button>

          <div className="rounded-xl border border-primary/25 bg-primary/10 p-3 space-y-1">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold uppercase tracking-wider text-primary">
                Free Plan
              </span>
              <Badge variant="success" className="text-[9px]">Live Gateway</Badge>
            </div>
            <p className="text-[11px] text-muted-foreground leading-relaxed">
              Real privacy scanning, data masking, policy checks, and protected AI responses.
            </p>
          </div>

          <div className="space-y-2">
            <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground px-1">
              Example Prompts
            </p>
            <div className="space-y-1.5">
              {EXAMPLE_PROMPTS.map((ex) => (
                <button
                  key={ex.title}
                  type="button"
                  onClick={() => {
                    setInput(ex.prompt);
                    setSidebarOpen(false);
                  }}
                  className="w-full text-left p-2.5 rounded-xl border border-border/70 bg-muted/20 hover:bg-accent/50 hover:border-primary/40 transition-all cursor-pointer space-y-1"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-foreground truncate">
                      {ex.title}
                    </span>
                    <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-primary/15 text-primary shrink-0">
                      {ex.tag}
                    </span>
                  </div>
                  <p className="text-[11px] text-muted-foreground line-clamp-2">
                    {ex.prompt}
                  </p>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Sidebar Footer */}
        <div className="p-4 border-t border-border space-y-3">
          {isAuthenticated ? (
            <div className="space-y-2">
              <div className="text-xs">
                <p className="font-semibold text-foreground truncate">{user?.displayName || user?.email}</p>
                <p className="text-[10px] text-muted-foreground truncate">{user?.email}</p>
              </div>
              <Link to="/overview" className="block">
                <Button size="sm" variant="primary" className="w-full gap-1.5 text-xs">
                  <span>Enterprise Dashboard</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Button>
              </Link>
            </div>
          ) : (
            <div className="space-y-2">
              <Link to="/login?next=/chat" className="block">
                <Button size="sm" variant="primary" className="w-full text-xs">
                  Sign In to Submit
                </Button>
              </Link>
              <Link to="/get-started?next=/chat&plan=free" className="block">
                <Button size="sm" variant="outline" className="w-full text-xs">
                  Create Free Workspace
                </Button>
              </Link>
            </div>
          )}

          <div className="flex items-center justify-between text-[11px] text-muted-foreground pt-1">
            <div className="flex items-center gap-3">
              <Link to="/" className="hover:text-foreground">Home</Link>
              <Link to="/pricing" className="hover:text-foreground">Pricing</Link>
              <Link to="/docs" className="hover:text-foreground">Docs</Link>
            </div>
            <ThemeToggle />
          </div>
        </div>
      </aside>

      {/* Main Chat Area */}
      <div className="flex-1 flex flex-col min-w-0 relative">
        {/* Top bar */}
        <header className="h-14 border-b border-border/80 bg-background/85 backdrop-blur-md px-4 sm:px-6 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-1.5 rounded-lg border border-border text-muted-foreground hover:text-foreground"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-primary" />
              <h1 className="text-sm font-semibold text-foreground">
                AegisAI Protected Chat
              </h1>
            </div>
            <Badge variant="outline" className="hidden sm:inline-flex text-[10px] border-emerald-500/30 text-emerald-400">
              <ShieldCheck className="h-3 w-3 mr-1" />
              Privacy &amp; Policy Enforced
            </Badge>
          </div>

          <div className="flex items-center gap-2">
            <select
              value={capability}
              onChange={(e) => setCapability(e.target.value as typeof capability)}
              className="text-xs bg-muted/40 border border-border rounded-lg px-2.5 py-1.5 text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
              aria-label="Model capability"
            >
              <option value="general">General</option>
              <option value="code">Code</option>
              <option value="analysis">Analysis</option>
              <option value="creative">Creative</option>
            </select>
            {isAuthenticated && (
              <Link to="/requests" className="hidden sm:inline-flex">
                <Button variant="ghost" size="sm" className="text-xs gap-1.5">
                  <FileSearch className="h-3.5 w-3.5" />
                  <span>History</span>
                </Button>
              </Link>
            )}
          </div>
        </header>

        {/* Scrollable Chat Thread */}
        <main className="flex-1 overflow-y-auto px-4 sm:px-6 py-6">
          <div className="max-w-4xl mx-auto space-y-6">
            {turns.length === 0 ? (
              <div className="py-10 sm:py-16 space-y-8 text-center">
                <div className="space-y-3 max-w-xl mx-auto">
                  <div className="h-14 w-14 rounded-2xl bg-gradient-to-br from-[#7C3AED] to-[#6366F1] text-white flex items-center justify-center mx-auto shadow-lg shadow-primary/30">
                    <ShieldCheck className="h-7 w-7" />
                  </div>
                  <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
                    Chat with AI Without Exposing Sensitive Data
                  </h2>
                  <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                    Every prompt passes through AegisAI&apos;s real-time Privacy Scanner, Data Masking engine, and Policy Governance pipeline before reaching an external AI model.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-left">
                  {EXAMPLE_PROMPTS.map((ex) => (
                    <button
                      key={ex.title}
                      type="button"
                      onClick={() => setInput(ex.prompt)}
                      className="p-4 rounded-2xl border border-border bg-card/70 hover:bg-accent/40 hover:border-primary/40 transition-all cursor-pointer space-y-1.5 group"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold text-foreground group-hover:text-primary transition-colors">
                          {ex.title}
                        </span>
                        <Badge variant="outline" className="text-[10px]">
                          {ex.tag}
                        </Badge>
                      </div>
                      <p className="text-xs text-muted-foreground line-clamp-2">
                        {ex.prompt}
                      </p>
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              turns.map((turn) => (
                <div key={turn.id} className="space-y-4">
                  {/* User Bubble */}
                  <div className="flex justify-end gap-3">
                    <div className="max-w-[85%] rounded-2xl rounded-tr-sm bg-gradient-to-br from-[#7C3AED] to-[#6366F1] text-white px-4 py-3 text-sm shadow-md shadow-primary/20 whitespace-pre-wrap break-words">
                      {turn.prompt}
                    </div>
                    <div className="h-8 w-8 rounded-full bg-primary/20 border border-primary/30 flex items-center justify-center shrink-0 mt-0.5">
                      <User className="h-4 w-4 text-primary" />
                    </div>
                  </div>

                  {/* 6-Stage Security Pipeline Visualization */}
                  <SecurityPipelineCard turn={turn} />

                  {/* Assistant Response Bubble (Stage 6) */}
                  {turn.phase === 'completed' && turn.answer && (
                    <div className="flex justify-start gap-3">
                      <div className="h-8 w-8 rounded-full bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center shrink-0 mt-0.5">
                        <Bot className="h-4 w-4 text-emerald-400" />
                      </div>
                      <div className="max-w-[88%] space-y-2">
                        <div className="rounded-2xl rounded-tl-sm border border-border bg-card/90 px-4 py-3.5 text-sm text-foreground leading-relaxed whitespace-pre-wrap break-words shadow-sm">
                          {turn.answer}
                        </div>

                        {/* Stage 6 Security Summary Card */}
                        <div className="flex flex-wrap items-center gap-2 px-3 py-2 rounded-xl border border-emerald-500/25 bg-emerald-500/5 text-[11px]">
                          <span className="inline-flex items-center gap-1 font-semibold text-emerald-400">
                            <ShieldCheck className="h-3.5 w-3.5" />
                            Protected by AegisAI
                          </span>
                          <span className="text-muted-foreground">&bull;</span>
                          <span className="text-muted-foreground">
                            Detected: <strong className="text-foreground">{turn.findings.length}</strong>
                          </span>
                          <span className="text-muted-foreground">&bull;</span>
                          <span className="text-muted-foreground">
                            Model: <strong className="text-foreground font-mono">{turn.modelSelected || 'Configured Provider'}</strong>
                          </span>
                          {turn.isDemoPreview ? (
                            <>
                              <span className="text-muted-foreground">&bull;</span>
                              <Badge variant="outline" className="text-[10px]">
                                Guest Preview
                              </Badge>
                            </>
                          ) : (
                            turn.requestId && (
                              <>
                                <span className="text-muted-foreground">&bull;</span>
                                <Link
                                  to={`/requests/${turn.requestId}`}
                                  className="text-primary hover:underline font-mono"
                                >
                                  View Trace &rarr;
                                </Link>
                              </>
                            )
                          )}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              ))
            )}
            <div ref={bottomRef} />
          </div>
        </main>

        {/* Bottom Composer */}
        <footer className="border-t border-border/80 bg-background/90 backdrop-blur-md p-4">
          <div className="max-w-4xl mx-auto space-y-2.5">
            {!isAuthenticated && isGuestLimitReached ? (
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-3 rounded-2xl border border-primary/40 bg-primary/10 text-xs">
                <div className="space-y-0.5">
                  <p className="text-foreground font-semibold">
                    You&apos;ve used all {MAX_GUEST_TRIALS} free guest previews!
                  </p>
                  <p className="text-muted-foreground">
                    Create a free account or sign in with your existing account to continue using the live AegisAI Gateway.
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <Link to="/get-started?next=/chat&plan=free">
                    <Button size="sm" variant="primary" className="h-8 text-xs">
                      Sign Up Free
                    </Button>
                  </Link>
                  <Link to="/login?next=/chat">
                    <Button size="sm" variant="outline" className="h-8 text-xs">
                      Sign In
                    </Button>
                  </Link>
                </div>
              </div>
            ) : !isAuthenticated ? (
              <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2 rounded-xl border border-border bg-muted/30 text-xs">
                <span className="text-muted-foreground">
                  <strong className="text-foreground">Guest Preview:</strong>{' '}
                  {guestTrialsRemaining} of {MAX_GUEST_TRIALS} free masked{' '}
                  {guestTrialsRemaining === 1 ? 'try' : 'tries'} remaining without signing in.
                </span>
                <div className="flex items-center gap-2">
                  <Link to="/login?next=/chat" className="text-primary hover:underline font-medium">
                    Sign In
                  </Link>
                  <span className="text-muted-foreground">&bull;</span>
                  <Link to="/get-started?next=/chat&plan=free" className="text-primary hover:underline font-medium">
                    Sign Up Free
                  </Link>
                </div>
              </div>
            ) : null}

            <form onSubmit={handleSend} className="relative flex items-end gap-2">
              <textarea
                rows={2}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder={
                  isGuestLimitReached
                    ? 'Sign up free or sign in above to continue chatting...'
                    : 'Enter a prompt (try including an email, phone, or API key to see live masking)...'
                }
                disabled={isProcessing || isGuestLimitReached}
                className="flex-1 resize-none rounded-2xl border border-border bg-card/80 px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/50 disabled:opacity-60"
              />
              <Button
                type="submit"
                variant="primary"
                disabled={isGuestLimitReached || isProcessing || !input.trim()}
                className="h-11 px-4 rounded-xl gap-1.5 shrink-0"
              >
                {isProcessing ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Send className="h-4 w-4" />
                )}
                <span className="hidden sm:inline">Send</span>
              </Button>
            </form>
            <p className="text-[10px] text-center text-muted-foreground">
              Press <kbd className="px-1 py-0.5 rounded bg-muted text-foreground">Enter</kbd> to send, <kbd className="px-1 py-0.5 rounded bg-muted text-foreground">Shift+Enter</kbd> for a new line.
            </p>
          </div>
        </footer>
      </div>
    </div>
  );
};

