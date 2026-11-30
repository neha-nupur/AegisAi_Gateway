import React, { useState, useRef, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Shield,
  ShieldCheck,
  MessageSquare,
  X,
  Send,
  Loader2,
  Maximize2,
  Eye,
  Lock,
  CheckCircle2,
  AlertTriangle,
  Bot
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { useAiProtectedChat, MAX_GUEST_TRIALS } from '@/hooks/useAiProtectedChat';

const WIDGET_EXAMPLES = [
  'Email john.doe@example.com about account 458923761.',
  'Check config: api_key="sk_live_9876543210abcdef".'
];

export const FloatingChatWidget: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [input, setInput] = useState('');
  const {
    turns,
    isProcessing,
    isAuthenticated,
    guestTrialsRemaining,
    isGuestLimitReached,
    submitPrompt
  } = useAiProtectedChat();
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isOpen && scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [turns, isOpen]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isProcessing || isGuestLimitReached) return;
    const prompt = input;
    setInput('');
    await submitPrompt(prompt, 'general');
  };

  return (
    <div className="fixed bottom-5 right-5 z-50 flex flex-col items-end gap-3">
      {/* Floating Panel */}
      {isOpen && (
        <div className="w-[calc(100vw-2.5rem)] sm:w-[400px] h-[540px] max-h-[80vh] rounded-2xl border border-purple-500/35 bg-card/95 backdrop-blur-xl shadow-2xl shadow-purple-950/40 flex flex-col overflow-hidden animate-in fade-in slide-in-from-bottom-4 duration-200">
          {/* Header */}
          <div className="px-4 py-3 border-b border-border bg-gradient-to-r from-[#7C3AED]/20 via-[#8B5CF6]/15 to-[#6366F1]/20 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="h-8 w-8 rounded-xl bg-gradient-to-br from-[#7C3AED] to-[#6366F1] text-white flex items-center justify-center shadow-sm">
                <Shield className="h-4 w-4" />
              </div>
              <div>
                <h3 className="text-xs font-bold text-foreground leading-tight">
                  Try AegisAI Protection
                </h3>
                <p className="text-[10px] text-muted-foreground">
                  Live Privacy Scanner &amp; Gateway
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1">
              <Link
                to="/chat"
                title="Open Full AI Playground"
                className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-accent/50 transition-colors"
              >
                <Maximize2 className="h-3.5 w-3.5" />
              </Link>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                aria-label="Close chat widget"
                className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-accent/50 transition-colors cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Messages / Body */}
          <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-3 text-xs">
            {turns.length === 0 ? (
              <div className="space-y-3">
                <div className="rounded-xl border border-primary/25 bg-primary/10 p-3 space-y-1.5">
                  <p className="font-semibold text-foreground flex items-center gap-1.5">
                    <ShieldCheck className="h-3.5 w-3.5 text-primary" />
                    See Real Data Protection in Action
                  </p>
                  <p className="text-[11px] text-muted-foreground leading-relaxed">
                    Submit a prompt containing an email, phone number, or API key. AegisAI detects and masks sensitive data before sending it to the AI model.
                  </p>
                </div>

                <div className="space-y-1.5">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                    Try an Example
                  </p>
                  {WIDGET_EXAMPLES.map((ex) => (
                    <button
                      key={ex}
                      type="button"
                      onClick={() => setInput(ex)}
                      className="w-full text-left p-2.5 rounded-xl border border-border bg-muted/25 hover:bg-accent/40 hover:border-primary/40 transition-colors text-[11px] text-foreground/90 cursor-pointer"
                    >
                      {ex}
                    </button>
                  ))}
                </div>

                {!isAuthenticated && (
                  <div className="rounded-xl border border-primary/25 bg-primary/5 p-3 space-y-1.5">
                    <p className="text-[11px] font-medium text-foreground">
                      Guest Preview: {guestTrialsRemaining} of {MAX_GUEST_TRIALS} free tries available
                    </p>
                    <p className="text-[11px] text-muted-foreground">
                      Try submitting a prompt right now—no sign-in required for your first {MAX_GUEST_TRIALS} prompts!
                    </p>
                  </div>
                )}
              </div>
            ) : (
              turns.map((turn) => (
                <div key={turn.id} className="space-y-2.5">
                  {/* User message */}
                  <div className="flex justify-end">
                    <div className="max-w-[85%] rounded-2xl rounded-tr-sm bg-gradient-to-br from-[#7C3AED] to-[#6366F1] text-white px-3 py-2 text-[11px] whitespace-pre-wrap break-words">
                      {turn.prompt}
                    </div>
                  </div>

                  {/* Inline Security Result */}
                  <div className="rounded-xl border border-purple-500/25 bg-muted/30 p-2.5 space-y-1.5 text-[11px]">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-foreground flex items-center gap-1.5">
                        {turn.phase === 'scanning' || turn.phase === 'submitting' || turn.phase === 'polling' ? (
                          <Loader2 className="h-3 w-3 animate-spin text-primary" />
                        ) : turn.phase === 'completed' ? (
                          <CheckCircle2 className="h-3 w-3 text-emerald-400" />
                        ) : (
                          <AlertTriangle className="h-3 w-3 text-amber-400" />
                        )}
                        <span>
                          {turn.phase === 'scanning'
                            ? 'Scanning for PII...'
                            : turn.phase === 'submitting'
                            ? 'Submitting to Gateway...'
                            : turn.phase === 'polling'
                            ? 'Evaluating policy & generating...'
                            : turn.phase === 'completed'
                            ? 'Protected Pipeline Complete'
                            : turn.phase === 'blocked'
                            ? 'Blocked by Policy'
                            : turn.phase === 'waiting_approval'
                            ? 'Waiting for Approval'
                            : 'Request Failed'}
                        </span>
                      </span>
                      {turn.findings.length > 0 && (
                        <Badge variant="warning" className="text-[9px]">
                          <Eye className="h-2.5 w-2.5 mr-1" />
                          {turn.findings.length} Masked
                        </Badge>
                      )}
                    </div>

                    {turn.maskedPrompt && turn.findings.length > 0 && (
                      <div className="rounded-lg border border-emerald-500/25 bg-emerald-500/5 p-2 text-[10px] text-emerald-300 font-mono break-words">
                        <span className="inline-flex items-center gap-1 font-sans font-semibold mr-1">
                          <Lock className="h-2.5 w-2.5" /> Masked:
                        </span>
                        {turn.maskedPrompt}
                      </div>
                    )}
                  </div>

                  {/* Assistant Answer */}
                  {turn.phase === 'completed' && turn.answer && (
                    <div className="flex items-start gap-2">
                      <div className="h-6 w-6 rounded-full bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center shrink-0 mt-0.5">
                        <Bot className="h-3 w-3 text-emerald-400" />
                      </div>
                      <div className="rounded-2xl rounded-tl-sm border border-border bg-card px-3 py-2 text-[11px] text-foreground leading-relaxed whitespace-pre-wrap break-words">
                        {turn.answer}
                      </div>
                    </div>
                  )}

                  {turn.errorMessage && (
                    <p className="text-[11px] text-rose-400 px-1">{turn.errorMessage}</p>
                  )}
                </div>
              ))
            )}
          </div>

          {/* Guest Limit Reached Banner */}
          {!isAuthenticated && isGuestLimitReached && (
            <div className="px-3 py-2.5 border-t border-primary/30 bg-primary/10 space-y-2 text-[11px]">
              <p className="font-semibold text-foreground">
                Free preview limit reached ({MAX_GUEST_TRIALS}/{MAX_GUEST_TRIALS})
              </p>
              <p className="text-muted-foreground">
                Sign up free or sign in with your existing account to continue using AegisAI.
              </p>
              <div className="flex items-center gap-2">
                <Link to="/get-started?next=/chat&plan=free" className="flex-1">
                  <Button size="sm" variant="primary" className="w-full h-7 text-[11px]">
                    Sign Up Free
                  </Button>
                </Link>
                <Link to="/login?next=/chat" className="flex-1">
                  <Button size="sm" variant="outline" className="w-full h-7 text-[11px]">
                    Sign In
                  </Button>
                </Link>
              </div>
            </div>
          )}

          {/* Input Footer */}
          <form onSubmit={handleSubmit} className="p-3 border-t border-border bg-background/80 flex items-center gap-2">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={
                isGuestLimitReached
                  ? 'Sign up or sign in above to continue...'
                  : isAuthenticated
                  ? 'Ask AegisAI anything...'
                  : `Try a prompt (${guestTrialsRemaining} free left)...`
              }
              disabled={isProcessing || isGuestLimitReached}
              className="flex-1 h-9 rounded-xl border border-border bg-card px-3 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary disabled:opacity-60"
            />
            <Button
              type="submit"
              size="sm"
              variant="primary"
              disabled={isGuestLimitReached || isProcessing || !input.trim()}
              className="h-9 px-3 rounded-xl"
            >
              {isProcessing ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Send className="h-3.5 w-3.5" />
              )}
            </Button>
          </form>
        </div>
      )}

      {/* Floating Toggle Button */}
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        title="Try AegisAI"
        aria-label="Try AegisAI"
        className="group relative h-14 w-14 rounded-full bg-gradient-to-br from-[#7C3AED] via-[#8B5CF6] to-[#6366F1] text-white shadow-[0_0_28px_rgba(139,92,246,0.55)] hover:shadow-[0_0_38px_rgba(139,92,246,0.8)] hover:scale-105 transition-all duration-200 flex items-center justify-center cursor-pointer"
      >
        <span className="pointer-events-none absolute right-16 px-2.5 py-1 rounded-lg bg-card border border-border text-xs font-medium text-foreground shadow-lg opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap">
          Try AegisAI
        </span>
        {isOpen ? <X className="h-6 w-6" /> : <MessageSquare className="h-6 w-6" />}
      </button>
    </div>
  );
};

