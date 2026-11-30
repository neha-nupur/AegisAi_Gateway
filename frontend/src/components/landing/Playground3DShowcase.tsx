import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Shield,
  ShieldCheck,
  Brain,
  ArrowRight,
  ArrowDown,
  User,
  Code2,
  Play,
  Lock
} from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';

interface DemoPrompt {
  id: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  parts: Array<{ text: string; sensitive?: boolean; masked?: string }>;
}

const DEMO_PROMPTS: DemoPrompt[] = [
  {
    id: 'account',
    label: 'Customer Account Summary',
    icon: User,
    parts: [
      { text: 'Summarize account for ' },
      { text: 'John Doe', sensitive: true, masked: '[PERSON]' },
      { text: ' (' },
      { text: 'john@example.com', sensitive: true, masked: '[EMAIL]' },
      { text: ', #' },
      { text: '123456789', sensitive: true, masked: '[ACCOUNT_ID]' },
      { text: ').' }
    ]
  },
  {
    id: 'secret',
    label: 'Config & API Key Review',
    icon: Code2,
    parts: [
      { text: 'Check config: api_key="' },
      { text: 'sk_live_9876543210abcdef', sensitive: true, masked: '[MASKED_KEY]' },
      { text: '", ip="' },
      { text: '192.168.10.42', sensitive: true, masked: '[MASKED_IP]' },
      { text: '".' }
    ]
  }
];

interface BoxRect {
  left: number;
  right: number;
  top: number;
  bottom: number;
  midX: number;
  midY: number;
}

interface SvgCoords {
  width: number;
  height: number;
  prompt: BoxRect;
  gateway: BoxRect;
  provider: BoxRect;
}

interface Point {
  x: number;
  y: number;
}

function lerpPoint(a: Point, b: Point, t: number): Point {
  const clamped = Math.max(0, Math.min(1, t));
  return {
    x: a.x + (b.x - a.x) * clamped,
    y: a.y + (b.y - a.y) * clamped
  };
}

function cubicBezierPoint(p0: Point, p1: Point, p2: Point, p3: Point, t: number): Point {
  const u = Math.max(0, Math.min(1, t));
  const inv = 1 - u;
  const inv2 = inv * inv;
  const u2 = u * u;
  return {
    x: inv2 * inv * p0.x + 3 * inv2 * u * p1.x + 3 * inv * u2 * p2.x + u2 * u * p3.x,
    y: inv2 * inv * p0.y + 3 * inv2 * u * p1.y + 3 * inv * u2 * p2.y + u2 * u * p3.y
  };
}

const CYCLE_DURATION_MS = 9600;

export const Playground3DShowcase: React.FC = () => {
  const [selectedId, setSelectedId] = useState<string>(DEMO_PROMPTS[0].id);
  const [progress, setProgress] = useState<number>(0.36);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [coords, setCoords] = useState<SvgCoords | null>(null);

  const stageRef = useRef<HTMLDivElement>(null);
  const promptRef = useRef<HTMLDivElement>(null);
  const gatewayRef = useRef<HTMLDivElement>(null);
  const providerRef = useRef<HTMLDivElement>(null);
  const startTimeRef = useRef<number | null>(null);

  const selected = DEMO_PROMPTS.find((d) => d.id === selectedId) || DEMO_PROMPTS[0];
  const sensitiveTokens = selected.parts.filter((p) => p.sensitive);

  const measurePositions = useCallback(() => {
    const stage = stageRef.current;
    const pEl = promptRef.current;
    const gEl = gatewayRef.current;
    const mEl = providerRef.current;
    if (!stage || !pEl || !gEl || !mEl) return;

    const sRect = stage.getBoundingClientRect();
    const toRel = (el: HTMLElement): BoxRect => {
      const r = el.getBoundingClientRect();
      const left = r.left - sRect.left;
      const right = r.right - sRect.left;
      const top = r.top - sRect.top;
      const bottom = r.bottom - sRect.top;
      return {
        left,
        right,
        top,
        bottom,
        midX: (left + right) / 2,
        midY: (top + bottom) / 2
      };
    };

    setCoords({
      width: sRect.width,
      height: sRect.height,
      prompt: toRel(pEl),
      gateway: toRel(gEl),
      provider: toRel(mEl)
    });
  }, []);

  useEffect(() => {
    measurePositions();
    const ro =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => measurePositions())
        : null;
    if (ro && stageRef.current) ro.observe(stageRef.current);
    window.addEventListener('resize', measurePositions);
    return () => {
      ro?.disconnect();
      window.removeEventListener('resize', measurePositions);
    };
  }, [measurePositions, selectedId]);

  // Smooth 60fps requestAnimationFrame loop
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mq.matches);
    if (mq.matches) {
      setProgress(0.36);
      return;
    }

    let rafId = 0;
    const tick = (now: number) => {
      if (startTimeRef.current === null) startTimeRef.current = now;
      const elapsed = (now - startTimeRef.current) % CYCLE_DURATION_MS;
      setProgress(elapsed / CYCLE_DURATION_MS);
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, []);

  // Derived smooth timeline states (progress: 0.0 -> 1.0)
  const isSensitiveGlowing = progress >= 0.04 && progress < 0.14;
  const isReqToGateway = progress >= 0.12 && progress < 0.26;
  const req1T = (progress - 0.12) / 0.14;

  const isGatewayLit = (progress >= 0.24 && progress < 0.50) || (progress >= 0.78 && progress < 0.87);
  const isScanning = progress >= 0.28 && progress < 0.44;
  const scanPercent = Math.max(0, Math.min(100, ((progress - 0.28) / 0.16) * 100));
  const isMasked = progress >= 0.40;

  const isReqToProvider = progress >= 0.46 && progress < 0.60;
  const req2T = (progress - 0.46) / 0.14;

  const isProviderLit = progress >= 0.58 && progress < 0.70;

  const isResToGateway = progress >= 0.68 && progress < 0.82;
  const res1T = (progress - 0.68) / 0.14;

  const isResToUser = progress >= 0.84 && progress < 0.97;
  const res2T = (progress - 0.84) / 0.13;

  const isSafeReturnedLit = progress >= 0.84;

  const renderSvgPaths = () => {
    if (!coords || coords.width < 768) return null;
    const { prompt, gateway, provider, width, height } = coords;

    // Align horizontal outgoing request lines to gateway's vertical center
    const lineY = gateway.midY;

    // Outgoing Request 1: Prompt -> Gateway
    const r1Start: Point = { x: prompt.right + 10, y: lineY };
    const r1End: Point = { x: gateway.left - 14, y: lineY };

    // Outgoing Request 2: Gateway -> AI Provider
    const r2Start: Point = { x: gateway.right + 10, y: lineY };
    const r2End: Point = { x: provider.left - 14, y: lineY };

    // Lower Return Path: smooth curves below the 3 objects
    const baseBottom = Math.max(prompt.bottom, gateway.bottom, provider.bottom);
    const arcControlY = baseBottom + 64;

    // Return 1: AI Provider -> Gateway
    const ret1P0: Point = { x: provider.midX, y: provider.bottom + 14 };
    const ret1P1: Point = { x: provider.midX, y: arcControlY };
    const ret1P2: Point = { x: gateway.midX + 44, y: arcControlY };
    const ret1P3: Point = { x: gateway.midX + 44, y: gateway.bottom + 16 };
    const ret1Path = `M ${ret1P0.x} ${ret1P0.y} C ${ret1P1.x} ${ret1P1.y}, ${ret1P2.x} ${ret1P2.y}, ${ret1P3.x} ${ret1P3.y}`;

    // Return 2: Gateway -> User Prompt
    const ret2P0: Point = { x: gateway.midX - 44, y: gateway.bottom + 16 };
    const ret2P1: Point = { x: gateway.midX - 44, y: arcControlY };
    const ret2P2: Point = { x: prompt.midX, y: arcControlY };
    const ret2P3: Point = { x: prompt.midX, y: prompt.bottom + 14 };
    const ret2Path = `M ${ret2P0.x} ${ret2P0.y} C ${ret2P1.x} ${ret2P1.y}, ${ret2P2.x} ${ret2P2.y}, ${ret2P3.x} ${ret2P3.y}`;

    // Active particle positions (computed at 60fps via rAF)
    const p1Pos = isReqToGateway ? lerpPoint(r1Start, r1End, req1T) : null;
    const p1Tail = isReqToGateway ? lerpPoint(r1Start, r1End, Math.max(0, req1T - 0.14)) : null;

    const p2Pos = isReqToProvider ? lerpPoint(r2Start, r2End, req2T) : null;
    const p2Tail = isReqToProvider ? lerpPoint(r2Start, r2End, Math.max(0, req2T - 0.14)) : null;

    const p3Pos = isResToGateway ? cubicBezierPoint(ret1P0, ret1P1, ret1P2, ret1P3, res1T) : null;
    const p3Tail = isResToGateway
      ? cubicBezierPoint(ret1P0, ret1P1, ret1P2, ret1P3, Math.max(0, res1T - 0.1))
      : null;

    const p4Pos = isResToUser ? cubicBezierPoint(ret2P0, ret2P1, ret2P2, ret2P3, res2T) : null;
    const p4Tail = isResToUser
      ? cubicBezierPoint(ret2P0, ret2P1, ret2P2, ret2P3, Math.max(0, res2T - 0.1))
      : null;

    return (
      <svg
        className="pointer-events-none absolute inset-0 z-0 hidden lg:block overflow-visible"
        width={width}
        height={height}
        viewBox={`0 0 ${width} ${height}`}
      >
        <defs>
          <linearGradient id="reqGrad" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#D946EF" stopOpacity="0.9" />
            <stop offset="100%" stopColor="#8B5CF6" stopOpacity="1" />
          </linearGradient>
          <linearGradient id="resGrad" x1="100%" y1="0%" x2="0%" y2="0%">
            <stop offset="0%" stopColor="#22D3EE" stopOpacity="0.95" />
            <stop offset="100%" stopColor="#10D9A0" stopOpacity="1" />
          </linearGradient>
          <filter id="glowViolet" x="-40%" y="-40%" width="180%" height="180%">
            <feGaussianBlur stdDeviation="3.5" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
          <filter id="glowTeal" x="-40%" y="-40%" width="180%" height="180%">
            <feGaussianBlur stdDeviation="3.5" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
          <marker
            id="arrow-violet"
            viewBox="0 0 14 14"
            refX="11"
            refY="7"
            markerWidth="14"
            markerHeight="14"
            markerUnits="userSpaceOnUse"
            orient="auto"
          >
            <path d="M 1 2 L 13 7 L 1 12 L 4 7 z" fill="#C084FC" />
          </marker>
          <marker
            id="arrow-teal"
            viewBox="0 0 14 14"
            refX="11"
            refY="7"
            markerWidth="14"
            markerHeight="14"
            markerUnits="userSpaceOnUse"
            orient="auto"
          >
            <path d="M 1 2 L 13 7 L 1 12 L 4 7 z" fill="#10D9A0" />
          </marker>
        </defs>

        {/* Outgoing Request Line 1: Prompt -> Gateway */}
        <line
          x1={r1Start.x}
          y1={r1Start.y}
          x2={r1End.x}
          y2={r1End.y}
          stroke="url(#reqGrad)"
          strokeWidth={isReqToGateway ? 3.5 : 2.5}
          markerEnd="url(#arrow-violet)"
          filter="url(#glowViolet)"
          opacity={isReqToGateway ? 1 : 0.65}
        />

        {/* Outgoing Request Line 2: Gateway -> AI Provider */}
        <line
          x1={r2Start.x}
          y1={r2Start.y}
          x2={r2End.x}
          y2={r2End.y}
          stroke="url(#reqGrad)"
          strokeWidth={isReqToProvider ? 3.5 : 2.5}
          markerEnd="url(#arrow-violet)"
          filter="url(#glowViolet)"
          opacity={isReqToProvider ? 1 : 0.65}
        />

        {/* Returning Response Curve 1: AI Provider -> Gateway */}
        <path
          d={ret1Path}
          fill="none"
          stroke="url(#resGrad)"
          strokeWidth={isResToGateway ? 3.5 : 2.5}
          markerEnd="url(#arrow-teal)"
          filter="url(#glowTeal)"
          opacity={isResToGateway || isSafeReturnedLit ? 1 : 0.6}
        />

        {/* Returning Response Curve 2: Gateway -> User Prompt */}
        <path
          d={ret2Path}
          fill="none"
          stroke="url(#resGrad)"
          strokeWidth={isResToUser ? 3.5 : 2.5}
          markerEnd="url(#arrow-teal)"
          filter="url(#glowTeal)"
          opacity={isResToUser || isSafeReturnedLit ? 1 : 0.6}
        />

        {/* Smooth 60fps Outgoing Particle 1 (with glowing tail) */}
        {!reducedMotion && p1Pos && p1Tail && (
          <g filter="url(#glowViolet)">
            <line
              x1={p1Tail.x}
              y1={p1Tail.y}
              x2={p1Pos.x}
              y2={p1Pos.y}
              stroke="#F0ABFC"
              strokeWidth="4"
              strokeLinecap="round"
              opacity="0.7"
            />
            <circle cx={p1Pos.x} cy={p1Pos.y} r="6.5" fill="#F5D0FE" />
          </g>
        )}

        {/* Smooth 60fps Outgoing Particle 2 */}
        {!reducedMotion && p2Pos && p2Tail && (
          <g filter="url(#glowViolet)">
            <line
              x1={p2Tail.x}
              y1={p2Tail.y}
              x2={p2Pos.x}
              y2={p2Pos.y}
              stroke="#C084FC"
              strokeWidth="4"
              strokeLinecap="round"
              opacity="0.7"
            />
            <circle cx={p2Pos.x} cy={p2Pos.y} r="6.5" fill="#E9D5FF" />
          </g>
        )}

        {/* Smooth 60fps Return Particle 1 */}
        {!reducedMotion && p3Pos && p3Tail && (
          <g filter="url(#glowTeal)">
            <line
              x1={p3Tail.x}
              y1={p3Tail.y}
              x2={p3Pos.x}
              y2={p3Pos.y}
              stroke="#22D3EE"
              strokeWidth="4"
              strokeLinecap="round"
              opacity="0.7"
            />
            <circle cx={p3Pos.x} cy={p3Pos.y} r="6.5" fill="#A5F3FC" />
          </g>
        )}

        {/* Smooth 60fps Return Particle 2 */}
        {!reducedMotion && p4Pos && p4Tail && (
          <g filter="url(#glowTeal)">
            <line
              x1={p4Tail.x}
              y1={p4Tail.y}
              x2={p4Pos.x}
              y2={p4Pos.y}
              stroke="#10D9A0"
              strokeWidth="4"
              strokeLinecap="round"
              opacity="0.7"
            />
            <circle cx={p4Pos.x} cy={p4Pos.y} r="6.5" fill="#A7F3D0" />
          </g>
        )}
      </svg>
    );
  };

  return (
    <div className="space-y-8">
      {/* Top Scenario Switcher + Label */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {DEMO_PROMPTS.map((demo) => {
            const Icon = demo.icon;
            const active = selectedId === demo.id;
            return (
              <button
                key={demo.id}
                type="button"
                onClick={() => {
                  setSelectedId(demo.id);
                  if (!reducedMotion) startTimeRef.current = performance.now();
                }}
                className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-medium transition-all cursor-pointer ${
                  active
                    ? 'bg-gradient-to-r from-[#7C3AED] to-[#8B5CF6] text-white shadow-[0_0_20px_rgba(139,92,246,0.45)]'
                    : 'bg-[#160B2A]/80 text-muted-foreground hover:text-foreground border border-purple-500/25'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{demo.label}</span>
              </button>
            );
          })}
        </div>

        <Badge
          variant="outline"
          className="text-[11px] px-3 py-1 border-purple-500/30 bg-[#160B2A]/70 text-purple-200 self-start sm:self-auto"
        >
          <Play className="h-3 w-3 mr-1.5 text-purple-400" />
          Interactive Demo Preview
        </Badge>
      </div>

      {/* Main 3D Stage */}
      <div
        ref={stageRef}
        className="relative rounded-3xl border border-purple-500/25 bg-gradient-to-b from-[#0d071b] via-[#080511] to-[#120826] px-6 pt-10 pb-16 lg:px-10 lg:pt-12 lg:pb-24 overflow-hidden shadow-[0_24px_80px_-20px_rgba(139,92,246,0.35)]"
      >
        {/* Ambient radial glow */}
        <div
          className="pointer-events-none absolute inset-0 opacity-40"
          style={{
            backgroundImage:
              'radial-gradient(circle at 50% 42%, rgba(139, 92, 246, 0.35) 0%, rgba(168, 85, 247, 0.1) 42%, transparent 72%)'
          }}
        />
        {/* Perspective floor grid */}
        <div
          className="pointer-events-none absolute inset-x-0 bottom-0 h-36 opacity-25"
          style={{
            backgroundImage:
              'linear-gradient(to right, rgba(168,85,247,0.22) 1px, transparent 1px), linear-gradient(to bottom, rgba(168,85,247,0.22) 1px, transparent 1px)',
            backgroundSize: '38px 26px',
            transform: 'perspective(420px) rotateX(62deg)',
            transformOrigin: 'bottom'
          }}
        />

        {/* SVG Request & Return Paths (Desktop) */}
        {renderSvgPaths()}

        {/* Horizontally Aligned 3D Objects */}
        <div className="relative z-10 flex flex-col lg:flex-row items-center justify-between gap-8 lg:gap-6">
          {/* ───── LEFT: 3D Layered Glass User Prompt Window ───── */}
          <div className="w-full lg:w-[27%] flex flex-col items-center">
            <div
              ref={promptRef}
              className="relative w-full max-w-[280px]"
              style={{ perspective: '1100px' }}
            >
              {/* Soft ambient purple illumination behind the card */}
              <div
                className="pointer-events-none absolute -inset-6 -z-10 rounded-3xl opacity-80"
                style={{
                  backgroundImage:
                    'radial-gradient(ellipse at 52% 48%, rgba(139, 92, 246, 0.22) 0%, rgba(124, 58, 237, 0.08) 48%, transparent 74%)'
                }}
              />

              {/* 3D Perspective Container */}
              <div
                className="relative w-full"
                style={{
                  transform: 'rotateY(16deg) rotateX(5deg)',
                  transformStyle: 'preserve-3d'
                }}
              >
                {/* Rear Glass Layer 3 (deepest, darkest, subtle edge) */}
                <div
                  className="pointer-events-none absolute inset-0 rounded-2xl border border-purple-400/15 bg-[#0c061a]/55"
                  style={{
                    transform: 'translate3d(-12px, 10px, -24px)',
                    boxShadow: 'inset 1px 1px 0 rgba(192, 132, 252, 0.12)'
                  }}
                />

                {/* Rear Glass Layer 2 (mid-depth, slightly brighter edge) */}
                <div
                  className="pointer-events-none absolute inset-0 rounded-2xl border border-purple-400/25 bg-[#120926]/65 backdrop-blur-xs"
                  style={{
                    transform: 'translate3d(-6px, 5px, -12px)',
                    boxShadow: 'inset 1px 1px 0 rgba(216, 180, 254, 0.18)'
                  }}
                />

                {/* Main Front 3D Glass Card */}
                <div
                  className="relative rounded-2xl border border-purple-300/30 backdrop-blur-xl p-4 overflow-hidden"
                  style={{
                    backgroundImage:
                      'linear-gradient(145deg, rgba(34, 18, 68, 0.84) 0%, rgba(20, 10, 42, 0.88) 55%, rgba(13, 7, 28, 0.94) 100%)',
                    boxShadow: [
                      '0 6px 14px -4px rgba(5, 2, 14, 0.65)',
                      '0 18px 34px -12px rgba(7, 3, 20, 0.72)',
                      '0 24px 48px -18px rgba(109, 40, 217, 0.24)',
                      '0 0 18px -4px rgba(168, 85, 247, 0.14)',
                      'inset 1px 1px 0 rgba(233, 213, 255, 0.24)',
                      'inset 0 -1px 0 rgba(139, 92, 246, 0.12)'
                    ].join(', ')
                  }}
                >
                  {/* Subtle top-left reflected ambient light & edge sheen */}
                  <div
                    className="pointer-events-none absolute inset-0 rounded-2xl"
                    style={{
                      backgroundImage:
                        'linear-gradient(135deg, rgba(233, 213, 255, 0.1) 0%, rgba(168, 85, 247, 0.03) 34%, transparent 64%)'
                    }}
                  />
                  {/* Crisp top-left edge highlight */}
                  <div
                    className="pointer-events-none absolute top-0 left-3 right-12 h-px"
                    style={{
                      backgroundImage:
                        'linear-gradient(90deg, rgba(233, 213, 255, 0.45) 0%, rgba(192, 132, 252, 0.2) 55%, transparent 100%)'
                    }}
                  />
                  <div
                    className="pointer-events-none absolute top-3 bottom-12 left-0 w-px"
                    style={{
                      backgroundImage:
                        'linear-gradient(180deg, rgba(233, 213, 255, 0.4) 0%, rgba(192, 132, 252, 0.16) 55%, transparent 100%)'
                    }}
                  />

                  <div className="relative z-10">
                    <div className="flex items-center justify-between pb-2.5 mb-2.5 border-b border-purple-400/20">
                      <div className="flex items-center gap-2">
                        <div className="h-6 w-6 rounded-full bg-purple-500/25 border border-purple-400/45 flex items-center justify-center">
                          <User className="h-3.5 w-3.5 text-purple-200" />
                        </div>
                        <div>
                          <p className="text-[11px] font-semibold text-white leading-none">
                            User Prompt
                          </p>
                          <p className="text-[9px] text-purple-300/75 mt-0.5">Private Input</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-1">
                        <span className="h-2 w-2 rounded-full bg-fuchsia-400/60" />
                        <span className="h-2 w-2 rounded-full bg-purple-400/60" />
                        <span className="h-2 w-2 rounded-full bg-indigo-400/60" />
                      </div>
                    </div>

                    <p className="text-xs leading-relaxed text-slate-200 font-mono min-h-[68px]">
                      {selected.parts.map((part, idx) =>
                        part.sensitive ? (
                          <span
                            key={idx}
                            className={`inline-block px-1.5 py-0.5 mx-0.5 rounded font-semibold transition-all duration-300 ${
                              isSensitiveGlowing
                                ? 'bg-[#D946EF] text-white shadow-[0_0_18px_rgba(217,70,239,0.95)] scale-105'
                                : 'bg-gradient-to-r from-[#D946EF]/75 to-[#A855F7]/75 text-white shadow-[0_0_10px_rgba(217,70,239,0.5)]'
                            }`}
                          >
                            {part.text}
                          </span>
                        ) : (
                          <React.Fragment key={idx}>{part.text}</React.Fragment>
                        )
                      )}
                      <span
                        className={`inline-block w-1.5 h-3.5 ml-1 align-middle bg-purple-300 ${
                          reducedMotion ? '' : 'animate-pulse'
                        }`}
                      />
                    </p>
                  </div>
                </div>
              </div>
            </div>
            {/* Soft ambient floor shadow that fades smoothly into the dark stage */}
            <div
              className="pointer-events-none mt-5 h-5 w-56 rounded-full opacity-90"
              style={{
                backgroundImage:
                  'radial-gradient(ellipse at center, rgba(6, 3, 14, 0.72) 0%, rgba(124, 58, 237, 0.16) 45%, transparent 74%)'
              }}
            />
          </div>

          {/* Mobile vertical connector */}
          <div className="lg:hidden flex flex-col items-center gap-1 text-purple-300">
            <ArrowDown className="h-5 w-5 animate-bounce" />
          </div>

          {/* ───── CENTER: Hero Layered 3D Holographic AegisAI Gateway ───── */}
          <div className="w-full lg:w-[38%] flex flex-col items-center">
            <div
              className="relative w-full max-w-[350px] flex items-center justify-center"
              style={{ perspective: '1200px' }}
            >
              {/* Outer Tilted Orbital Rings */}
              <div
                className={`pointer-events-none absolute -inset-6 rounded-full border border-purple-400/30 ${
                  reducedMotion ? '' : 'animate-[spin_20s_linear_infinite]'
                }`}
              >
                <span className="absolute -top-1 left-1/2 h-2.5 w-2.5 rounded-full bg-purple-300 shadow-[0_0_12px_#C084FC]" />
              </div>
              <div
                className="pointer-events-none absolute -inset-3 rounded-full border border-indigo-400/20"
                style={{ transform: 'rotateX(68deg) rotateY(15deg)' }}
              />

              {/* Stacked 3D Glass Layers (ref attached to device body) */}
              <div
                ref={gatewayRef}
                className="relative w-full"
                style={{
                  transform: 'rotateY(-6deg) rotateX(4deg)',
                  transformStyle: 'preserve-3d'
                }}
              >
                {/* Back Glass Layer */}
                <div
                  className="pointer-events-none absolute inset-0 rounded-2xl border border-purple-500/25 bg-purple-900/20 backdrop-blur-xs"
                  style={{ transform: 'translate3d(-14px, -12px, -22px)' }}
                />
                {/* Middle Glass Layer */}
                <div
                  className="pointer-events-none absolute inset-0 rounded-2xl border border-purple-400/35 bg-purple-800/20 backdrop-blur-xs"
                  style={{ transform: 'translate3d(-7px, -6px, -11px)' }}
                />

                {/* Front Holographic Glass Device */}
                <div
                  className={`relative rounded-2xl border backdrop-blur-xl p-6 transition-all duration-300 overflow-hidden ${
                    isGatewayLit
                      ? 'border-purple-300/80 bg-gradient-to-br from-[#231247]/90 to-[#120826]/95 shadow-[0_0_65px_-10px_rgba(168,85,247,0.85)]'
                      : 'border-purple-400/45 bg-gradient-to-br from-[#1b0e36]/85 to-[#100720]/90 shadow-[0_0_40px_-12px_rgba(139,92,246,0.5)]'
                  }`}
                >
                  <div className="pointer-events-none absolute top-0 right-0 bottom-0 w-2 bg-gradient-to-b from-purple-300/30 via-purple-500/20 to-indigo-500/30" />
                  <div className="pointer-events-none absolute -top-1/2 -left-1/4 w-3/4 h-[200%] rotate-12 bg-gradient-to-r from-transparent via-white/10 to-transparent" />

                  {/* Smooth 60fps Scanning Light Sweep */}
                  {isScanning && !reducedMotion && (
                    <div
                      className="pointer-events-none absolute inset-y-0 w-20 bg-gradient-to-r from-transparent via-fuchsia-400/50 to-transparent"
                      style={{ left: `${scanPercent - 15}%` }}
                    />
                  )}

                  <div className="relative z-10 flex flex-col items-center text-center space-y-4">
                    <div
                      className={`h-16 w-16 rounded-2xl bg-gradient-to-br from-[#8B5CF6] via-[#A855F7] to-[#6366F1] flex items-center justify-center transition-all duration-300 ${
                        isGatewayLit
                          ? 'shadow-[0_0_36px_rgba(168,85,247,0.95)] scale-105'
                          : 'shadow-[0_0_20px_rgba(139,92,246,0.55)]'
                      }`}
                    >
                      <Shield className="h-8 w-8 text-white" />
                    </div>

                    <div>
                      <h3 className="text-lg font-bold text-white tracking-tight">
                        AegisAI Gateway
                      </h3>
                      <p className="text-[11px] text-purple-200/80 mt-0.5">
                        {isScanning
                          ? 'Scanning & masking sensitive data...'
                          : isMasked
                          ? 'Sensitive data protected'
                          : 'Holographic privacy shield'}
                      </p>
                    </div>

                    {/* Protected Placeholder Transformation Bar */}
                    <div className="w-full rounded-xl border border-purple-400/25 bg-[#080511]/75 p-3 space-y-2">
                      <div className="flex items-center justify-between text-[10px]">
                        <span className="flex items-center gap-1 text-purple-200/75">
                          <Lock className="h-3 w-3 text-purple-400" />
                          <span>Protection Layer</span>
                        </span>
                        <span
                          className={`font-semibold ${
                            isMasked ? 'text-[#10D9A0]' : 'text-fuchsia-300'
                          }`}
                        >
                          {isMasked ? 'Protected' : 'Scanning'}
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center justify-center gap-1.5">
                        {sensitiveTokens.map((tok, i) => (
                          <span
                            key={i}
                            className={`px-2 py-0.5 rounded-md font-mono text-[10px] border transition-all duration-300 ${
                              isMasked
                                ? 'bg-[#10D9A0]/15 border-[#10D9A0]/50 text-[#10D9A0] shadow-[0_0_12px_rgba(16,217,160,0.3)]'
                                : 'bg-fuchsia-500/20 border-fuchsia-400/50 text-fuchsia-200'
                            }`}
                          >
                            {isMasked ? tok.masked : tok.text}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
            <div className="mt-4 h-3.5 w-60 rounded-full bg-purple-500/35 blur-md" />
          </div>

          {/* Mobile vertical connector */}
          <div className="lg:hidden flex flex-col items-center gap-1 text-purple-300">
            <ArrowDown className="h-5 w-5 animate-bounce" />
          </div>

          {/* ───── RIGHT: True 3D Glass Cube AI Provider Node ───── */}
          <div className="w-full lg:w-[22%] flex flex-col items-center">
            <div
              ref={providerRef}
              className="relative flex items-center justify-center w-36 h-36"
              style={{ perspective: '900px' }}
            >
              {/* 3D Glass Cube Container */}
              <div
                className="relative w-32 h-32 transition-transform duration-300"
                style={{
                  transform: `rotateX(-16deg) rotateY(-28deg) ${
                    isProviderLit ? 'scale(1.06)' : 'scale(1)'
                  }`,
                  transformStyle: 'preserve-3d'
                }}
              >
                <div
                  className={`absolute inset-0 rounded-xl border backdrop-blur-md flex flex-col items-center justify-center p-2 transition-all duration-300 ${
                    isProviderLit
                      ? 'border-[#10D9A0]/80 bg-[#181030]/80 shadow-[0_0_35px_rgba(16,217,160,0.5)]'
                      : 'border-purple-400/50 bg-[#180d30]/75 shadow-[0_0_25px_rgba(139,92,246,0.35)]'
                  }`}
                  style={{ transform: 'translateZ(64px)' }}
                >
                  <Brain
                    className={`h-9 w-9 mb-1.5 transition-colors duration-300 ${
                      isProviderLit ? 'text-[#10D9A0]' : 'text-purple-200'
                    }`}
                  />
                  <span className="text-[11px] font-bold text-white leading-tight">
                    AI Provider
                  </span>
                  <span className="text-[9px] text-purple-200/75">External Model</span>
                </div>

                <div
                  className="absolute inset-0 rounded-xl border border-purple-500/25 bg-purple-900/20"
                  style={{ transform: 'rotateY(180deg) translateZ(64px)' }}
                />
                <div
                  className={`absolute inset-0 rounded-xl border backdrop-blur-xs transition-colors duration-300 ${
                    isProviderLit
                      ? 'border-[#10D9A0]/50 bg-[#10D9A0]/10'
                      : 'border-purple-400/40 bg-purple-600/20'
                  }`}
                  style={{ transform: 'rotateY(90deg) translateZ(64px)' }}
                />
                <div
                  className="absolute inset-0 rounded-xl border border-purple-500/25 bg-purple-800/15"
                  style={{ transform: 'rotateY(-90deg) translateZ(64px)' }}
                />
                <div
                  className={`absolute inset-0 rounded-xl border backdrop-blur-xs transition-colors duration-300 ${
                    isProviderLit
                      ? 'border-[#10D9A0]/60 bg-[#10D9A0]/15'
                      : 'border-purple-300/45 bg-purple-400/20'
                  }`}
                  style={{ transform: 'rotateX(90deg) translateZ(64px)' }}
                />
                <div
                  className="absolute inset-0 rounded-xl border border-purple-500/25 bg-purple-950/40"
                  style={{ transform: 'rotateX(-90deg) translateZ(64px)' }}
                />
              </div>
            </div>
            <div className="mt-4 h-3 w-36 rounded-full bg-purple-500/25 blur-md" />
          </div>
        </div>

        {/* ───── Compact Lower Return Indicator (Aligned below Lower Return Arc) ───── */}
        <div className="relative z-10 mt-10 lg:mt-16 flex justify-center">
          <div
            className={`inline-flex items-center gap-2 px-4 py-1.5 rounded-full border text-xs font-medium transition-all duration-300 ${
              isSafeReturnedLit
                ? 'border-[#10D9A0]/85 bg-[#10D9A0]/20 text-[#10D9A0] shadow-[0_0_26px_rgba(16,217,160,0.5)]'
                : 'border-[#10D9A0]/40 bg-[#080511]/90 text-emerald-300/90'
            }`}
          >
            <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
            <span>Safe Response Returned</span>
          </div>
        </div>
      </div>

      {/* Prominent CTA */}
      <div className="flex justify-center">
        <Link to="/chat">
          <Button
            size="lg"
            variant="primary"
            className="gap-2 px-7 h-11 text-sm font-semibold shadow-[0_0_28px_rgba(139,92,246,0.45)]"
          >
            <span>Try AI Playground</span>
            <ArrowRight className="h-4 w-4" />
          </Button>
        </Link>
      </div>
    </div>
  );
};
