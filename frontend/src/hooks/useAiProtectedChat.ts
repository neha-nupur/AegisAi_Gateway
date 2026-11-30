import { useState, useCallback, useRef } from 'react';
import { privacyApi } from '@/services/privacy-api';
import { gatewayApi } from '@/services/gateway-api';
import { useAuth } from '@/hooks/useAuth';
import type {
  ChatMessage,
  PrivacyScanResponse,
  PrivacyFinding,
  AiRequestDetail,
  PrivacyAction,
  PolicyDecision,
  AiRequestStatus
} from '@/types';

export type ChatPipelinePhase =
  | 'idle'
  | 'scanning'
  | 'submitting'
  | 'polling'
  | 'completed'
  | 'blocked'
  | 'waiting_approval'
  | 'failed';

export interface ProtectedChatFinding {
  category: string;
  severity: string;
  action: string;
  originalValue?: string;
  replacementToken?: string;
  description?: string;
  startIndex?: number;
  endIndex?: number;
}

export interface ProtectedChatTurn {
  id: string;
  prompt: string;
  createdAt: string;
  phase: ChatPipelinePhase;
  isDemoPreview?: boolean;
  requestId?: string;
  traceId?: string;
  status?: AiRequestStatus;
  scanResult?: PrivacyScanResponse;
  findings: ProtectedChatFinding[];
  maskedPrompt?: string;
  privacyAction?: PrivacyAction | null;
  policyDecision?: PolicyDecision | null;
  modelSelected?: string | null;
  answer?: string | null;
  errorMessage?: string | null;
  durationMs?: number;
}

export const MAX_GUEST_TRIALS = 3;
const GUEST_TRIAL_STORAGE_KEY = 'aegis_guest_trials_used';

function readGuestTrialsUsed(): number {
  try {
    const raw = localStorage.getItem(GUEST_TRIAL_STORAGE_KEY);
    const parsed = raw ? parseInt(raw, 10) : 0;
    return Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
  } catch {
    return 0;
  }
}

function writeGuestTrialsUsed(count: number): void {
  try {
    localStorage.setItem(GUEST_TRIAL_STORAGE_KEY, String(count));
  } catch {
    // ignore storage errors
  }
}

function runGuestPreviewScan(prompt: string): {
  findings: ProtectedChatFinding[];
  maskedPrompt: string;
} {
  const rules: Array<{
    category: string;
    severity: string;
    regex: RegExp;
    token: string;
    description: string;
  }> = [
    {
      category: 'EMAIL',
      severity: 'HIGH',
      regex: /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g,
      token: '[MASKED_EMAIL]',
      description: 'Email address detected'
    },
    {
      category: 'CREDENTIAL_ASSIGNMENT',
      severity: 'CRITICAL',
      regex: /\b(?:api_key|password|db_password|secret|token)\s*=\s*["'][^"']+["']/gi,
      token: '[MASKED_CREDENTIAL]',
      description: 'Credential assignment detected'
    },
    {
      category: 'SECRET',
      severity: 'CRITICAL',
      regex: /\b(?:sk_live|sk_test|pk_live|ghp_|xoxb-|AIza)[A-Za-z0-9_-]{8,}\b/g,
      token: '[MASKED_SECRET]',
      description: 'API secret key detected'
    },
    {
      category: 'PAN',
      severity: 'HIGH',
      regex: /\b[A-Z]{5}[0-9]{4}[A-Z]\b/g,
      token: '[MASKED_PAN]',
      description: 'PAN identifier detected'
    },
    {
      category: 'PHONE',
      severity: 'MEDIUM',
      regex: /(?:\+\d{1,3}[\s-]?)?\(?\d{3}\)?[\s-]?\d{3}[\s-]?\d{4}\b/g,
      token: '[MASKED_PHONE]',
      description: 'Phone number detected'
    },
    {
      category: 'IP_ADDRESS',
      severity: 'MEDIUM',
      regex: /\b(?:\d{1,3}\.){3}\d{1,3}\b/g,
      token: '[MASKED_IP]',
      description: 'IP address detected'
    },
    {
      category: 'ACCOUNT_ID',
      severity: 'MEDIUM',
      regex: /#?\b\d{6,12}\b/g,
      token: '[MASKED_ACCOUNT_ID]',
      description: 'Numeric account or ID detected'
    }
  ];

  const findings: ProtectedChatFinding[] = [];
  const matchedRanges: Array<{ start: number; end: number }> = [];

  for (const rule of rules) {
    const matches = prompt.matchAll(rule.regex);
    for (const m of matches) {
      const value = m[0];
      const start = m.index ?? -1;
      const end = start + value.length;
      if (start < 0) continue;

      const overlaps = matchedRanges.some(
        (r) => (start >= r.start && start < r.end) || (end > r.start && end <= r.end)
      );
      if (overlaps) continue;

      matchedRanges.push({ start, end });
      findings.push({
        category: rule.category,
        severity: rule.severity,
        action: 'MASK',
        originalValue: value,
        replacementToken: rule.token,
        description: rule.description,
        startIndex: start,
        endIndex: end
      });
    }
  }

  let maskedPrompt = prompt;
  for (const f of findings) {
    if (f.originalValue && f.replacementToken) {
      maskedPrompt = maskedPrompt.split(f.originalValue).join(f.replacementToken);
    }
  }

  return { findings, maskedPrompt };
}

function buildGuestPreviewAnswer(
  findings: ProtectedChatFinding[],
  maskedPrompt: string
): string {
  if (findings.length > 0) {
    const summaryList = findings
      .map((f) => `${f.category} -> ${f.replacementToken}`)
      .join(', ');
    return (
      `Here is a safe preview response using your masked prompt:\n\n` +
      `Prompt received by the AI model:\n"${maskedPrompt}"\n\n` +
      `What AegisAI protected (${findings.length} ${findings.length === 1 ? 'item' : 'items'}): ${summaryList}.\n\n` +
      `Because sensitive values were replaced with safe placeholders before leaving the gateway, the external AI model can still help draft or analyze your request without ever seeing your private data. Sign up for a free account or sign in to run prompts through the live AegisAI Gateway.`
    );
  }

  return (
    `Your prompt contained no sensitive PII or secrets, so AegisAI cleared it directly for inference:\n\n` +
    `"${maskedPrompt}"\n\n` +
    `In a live workspace, AegisAI checks every prompt against Privacy Scanner rules, organizational policies, and Model Provider routing while recording a tamper-evident audit trace. Sign up free or sign in to chat with the live AI model.`
  );
}

const TERMINAL_STATUSES = new Set<string>([
  'COMPLETED',
  'BLOCKED',
  'FAILED',
  'DENIED',
  'REJECTED',
  'WAITING_FOR_APPROVAL'
]);

function extractFindings(
  scan: PrivacyScanResponse,
  prompt: string
): ProtectedChatFinding[] {
  return (scan.findings || []).map((f: PrivacyFinding & { originalValue?: string; matchedText?: string; replacedWith?: string }) => {
    let originalValue = f.originalValue || f.matchedText;
    if (
      !originalValue &&
      typeof f.startIndex === 'number' &&
      typeof f.endIndex === 'number' &&
      f.endIndex > f.startIndex
    ) {
      originalValue = prompt.slice(f.startIndex, f.endIndex);
    }
    return {
      category: f.category,
      severity: f.severity,
      action: f.action,
      originalValue,
      replacementToken: f.replacementToken || f.replacedWith || `[MASKED_${f.category}]`,
      description: f.description,
      startIndex: f.startIndex,
      endIndex: f.endIndex
    };
  });
}

function buildMaskedPrompt(
  prompt: string,
  scan: PrivacyScanResponse,
  findings: ProtectedChatFinding[]
): string {
  const sanitizedUserMsg = scan.sanitizedMessages?.find((m) => m.role === 'user')?.content;
  if (sanitizedUserMsg) return sanitizedUserMsg;

  let masked = prompt;
  for (const f of findings) {
    if (f.originalValue && f.replacementToken) {
      masked = masked.split(f.originalValue).join(f.replacementToken);
    }
  }
  return masked;
}

function extractAnswer(detail: AiRequestDetail | {
  assistantAnswer?: string | null;
  sanitizedResult?: string | null;
  response?: string | null;
  result?: string | null;
}): string | null {
  return (
    detail.assistantAnswer ||
    detail.sanitizedResult ||
    detail.response ||
    detail.result ||
    null
  );
}

export function useAiProtectedChat() {
  const { user, isAuthenticated } = useAuth();
  const [turns, setTurns] = useState<ProtectedChatTurn[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [guestTrialsUsed, setGuestTrialsUsed] = useState<number>(() => readGuestTrialsUsed());
  const cancelledRef = useRef(false);

  const guestTrialsRemaining = isAuthenticated
    ? MAX_GUEST_TRIALS
    : Math.max(0, MAX_GUEST_TRIALS - guestTrialsUsed);
  const isGuestLimitReached = !isAuthenticated && guestTrialsRemaining <= 0;

  const updateTurn = useCallback((id: string, patch: Partial<ProtectedChatTurn>) => {
    setTurns((prev) => prev.map((t) => (t.id === id ? { ...t, ...patch } : t)));
  }, []);

  const clearChat = useCallback(() => {
    cancelledRef.current = true;
    setTurns([]);
    setIsProcessing(false);
  }, []);

  const submitPrompt = useCallback(
    async (rawPrompt: string, capability: 'general' | 'code' | 'analysis' | 'creative' = 'general') => {
      const prompt = rawPrompt.trim();
      if (!prompt || isProcessing) return;

      // Guest Trial Mode (up to 3 free masked previews without logging in)
      if (!isAuthenticated || !user?.organizationId) {
        if (guestTrialsUsed >= MAX_GUEST_TRIALS) return;

        cancelledRef.current = false;
        const turnId = `guest_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
        const startedAt = Date.now();
        const nextUsed = guestTrialsUsed + 1;

        setTurns((prev) => [
          ...prev,
          {
            id: turnId,
            prompt,
            createdAt: new Date().toISOString(),
            phase: 'scanning',
            isDemoPreview: true,
            findings: []
          }
        ]);
        setIsProcessing(true);

        try {
          await new Promise((r) => setTimeout(r, 350));
          if (cancelledRef.current) return;

          const { findings, maskedPrompt } = runGuestPreviewScan(prompt);
          const privacyAction: PrivacyAction = findings.length > 0 ? 'MASK' : 'ALLOW';

          updateTurn(turnId, {
            phase: 'submitting',
            requestId: `preview_${Date.now().toString(36)}`,
            traceId: `trace_preview_${Math.random().toString(36).slice(2, 8)}`,
            findings,
            maskedPrompt,
            privacyAction
          });

          await new Promise((r) => setTimeout(r, 350));
          if (cancelledRef.current) return;

          updateTurn(turnId, {
            phase: 'polling',
            policyDecision: 'ALLOW',
            modelSelected: 'AegisAI Guest Preview'
          });

          await new Promise((r) => setTimeout(r, 450));
          if (cancelledRef.current) return;

          setGuestTrialsUsed(nextUsed);
          writeGuestTrialsUsed(nextUsed);

          updateTurn(turnId, {
            phase: 'completed',
            status: 'COMPLETED',
            answer: buildGuestPreviewAnswer(findings, maskedPrompt),
            durationMs: Date.now() - startedAt
          });
        } finally {
          setIsProcessing(false);
        }
        return;
      }

      cancelledRef.current = false;
      const turnId = `turn_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      const startedAt = Date.now();

      const initialTurn: ProtectedChatTurn = {
        id: turnId,
        prompt,
        createdAt: new Date().toISOString(),
        phase: 'scanning',
        findings: []
      };

      setTurns((prev) => [...prev, initialTurn]);
      setIsProcessing(true);

      const messages: ChatMessage[] = [{ role: 'user', content: prompt }];

      try {
        // Stage 2 & 3: Real Privacy Scanner preflight
        let scanRes: PrivacyScanResponse | undefined;
        let findings: ProtectedChatFinding[] = [];
        let maskedPrompt = prompt;

        try {
          scanRes = await privacyApi.scan({
            organizationId: user.organizationId,
            messages
          });
          findings = extractFindings(scanRes, prompt);
          maskedPrompt = buildMaskedPrompt(prompt, scanRes, findings);
        } catch {
          // If standalone scan fails, continue to gateway which still runs the full pipeline
        }

        if (cancelledRef.current) return;

        updateTurn(turnId, {
          phase: 'submitting',
          scanResult: scanRes,
          findings,
          maskedPrompt,
          privacyAction: scanRes?.action ?? null
        });

        // Stage 1: Submit through AegisAI Gateway
        const submission = await gatewayApi.submitRequest({
          messages,
          modelPreference: { capability }
        });

        if (cancelledRef.current) return;

        const immediateAnswer = extractAnswer(submission);
        const isImmediateTerminal = TERMINAL_STATUSES.has(submission.status);

        updateTurn(turnId, {
          requestId: submission.requestId,
          traceId: submission.traceId,
          status: submission.status,
          privacyAction: submission.privacyAction ?? scanRes?.action ?? null,
          policyDecision: submission.policyDecision ?? null,
          modelSelected: submission.modelSelected ?? null,
          maskedPrompt: submission.sanitizedPromptSummary || maskedPrompt,
          phase: isImmediateTerminal
            ? submission.status === 'COMPLETED'
              ? 'completed'
              : submission.status === 'WAITING_FOR_APPROVAL'
              ? 'waiting_approval'
              : submission.status === 'BLOCKED'
              ? 'blocked'
              : 'failed'
            : 'polling',
          answer: immediateAnswer,
          durationMs: isImmediateTerminal ? Date.now() - startedAt : undefined
        });

        if (isImmediateTerminal) {
          setIsProcessing(false);
          return;
        }

        // Stages 4-6: Poll Gateway until terminal state
        let attempts = 0;
        const maxAttempts = 40;
        while (attempts < maxAttempts && !cancelledRef.current) {
          attempts += 1;
          await new Promise((r) => setTimeout(r, 900));
          if (cancelledRef.current) return;

          const detail = await gatewayApi.getRequestById(submission.requestId);
          const detailAnswer = extractAnswer(detail);

          if (TERMINAL_STATUSES.has(detail.status)) {
            const finalPhase: ChatPipelinePhase =
              detail.status === 'COMPLETED'
                ? 'completed'
                : detail.status === 'WAITING_FOR_APPROVAL'
                ? 'waiting_approval'
                : detail.status === 'BLOCKED'
                ? 'blocked'
                : 'failed';

            updateTurn(turnId, {
              status: detail.status,
              phase: finalPhase,
              privacyAction: detail.privacyAction ?? scanRes?.action ?? null,
              policyDecision: detail.policyDecision ?? null,
              modelSelected: detail.modelSelected ?? submission.modelSelected ?? null,
              maskedPrompt: detail.sanitizedPromptSummary || maskedPrompt,
              answer: detailAnswer,
              errorMessage: detail.errorMessage || null,
              durationMs: Date.now() - startedAt
            });
            setIsProcessing(false);
            return;
          }

          updateTurn(turnId, {
            status: detail.status,
            privacyAction: detail.privacyAction ?? scanRes?.action ?? null,
            policyDecision: detail.policyDecision ?? null,
            modelSelected: detail.modelSelected ?? null
          });
        }

        updateTurn(turnId, {
          phase: 'failed',
          errorMessage: 'Request timed out while waiting for gateway completion.',
          durationMs: Date.now() - startedAt
        });
      } catch (err: any) {
        updateTurn(turnId, {
          phase: 'failed',
          errorMessage: err?.message || 'Failed to process AI request.',
          durationMs: Date.now() - startedAt
        });
      } finally {
        setIsProcessing(false);
      }
    },
    [guestTrialsUsed, isAuthenticated, isProcessing, updateTurn, user?.organizationId]
  );

  return {
    turns,
    isProcessing,
    isAuthenticated,
    user,
    guestTrialsUsed,
    guestTrialsRemaining,
    isGuestLimitReached,
    submitPrompt,
    clearChat
  };
}
