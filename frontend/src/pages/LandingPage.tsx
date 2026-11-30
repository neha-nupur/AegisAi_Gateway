import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Shield,
  ArrowRight,
  Lock,
  Eye,
  Sliders,
  CheckCircle2,
  FileSearch,
  Cpu,
  Layers,
  Bot,
  Sparkles,
  Play,
  RotateCcw,
  ChevronRight,
  ExternalLink,
  Server,
  Database,
  Building2,
  Terminal,
  Activity,
  UserCheck
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/Card';
import { useAuth } from '@/hooks/useAuth';
import { ThemeToggle } from '@/components/layout/ThemeToggle';
import { RevealOnScroll } from '@/components/common/RevealOnScroll';
import { LandingSections } from '@/components/landing/LandingSections';
import { FloatingChatWidget } from '@/components/chat/FloatingChatWidget';

// ─────────────────────────── Hero Animation ───────────────────────────

type AnimPhase =
  | 'idle'
  | 'requestMoving'
  | 'gatewayScanning'
  | 'sanitizedMoving'
  | 'providerProcessing'
  | 'responseMoving'
  | 'responseVerifying'
  | 'safeDelivered';

const PHASE_DURATION: Record<AnimPhase, number> = {
  idle: 800,
  requestMoving: 1400,
  gatewayScanning: 1600,
  sanitizedMoving: 1200,
  providerProcessing: 1000,
  responseMoving: 1200,
  responseVerifying: 1000,
  safeDelivered: 900,
};

const PHASE_ORDER: AnimPhase[] = [
  'idle',
  'requestMoving',
  'gatewayScanning',
  'sanitizedMoving',
  'providerProcessing',
  'responseMoving',
  'responseVerifying',
  'safeDelivered',
];

function useAnimationPhase() {
  const [phase, setPhase] = useState<AnimPhase>('idle');
  const [tick, setTick] = useState(0);

  useEffect(() => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    let cancelled = false;
    const run = async () => {
      while (!cancelled) {
        for (const p of PHASE_ORDER) {
          if (cancelled) break;
          setPhase(p);
          setTick((t) => t + 1);
          await new Promise((r) => setTimeout(r, PHASE_DURATION[p]));
        }
      }
    };
    run();
    return () => { cancelled = true; };
  }, []);

  return { phase, tick };
}

// ── Floating particle dot
interface Particle { x: number; y: number; r: number; opacity: number; speed: number; angle: number }

function useParticles(count: number) {
  const [particles] = useState<Particle[]>(() =>
    Array.from({ length: count }, () => ({
      x: Math.random() * 100,
      y: Math.random() * 100,
      r: Math.random() * 1.5 + 0.5,
      opacity: Math.random() * 0.5 + 0.2,
      speed: Math.random() * 0.3 + 0.1,
      angle: Math.random() * Math.PI * 2,
    }))
  );
  return particles;
}

// ── The right-side animated gateway illustration
interface GatewayVizProps {
  phase: AnimPhase;
  mouseX: number;
  mouseY: number;
}

function GatewayVisualization({ phase, mouseX, mouseY }: GatewayVizProps) {
  const particles = useParticles(14);
  const [animTick, setAnimTick] = useState(0);

  useEffect(() => {
    const id = setInterval(() => setAnimTick((t) => t + 1), 50);
    return () => clearInterval(id);
  }, []);

  const orbGlow =
    phase === 'gatewayScanning' || phase === 'responseVerifying'
      ? 'drop-shadow(0 0 38px rgba(168,85,247,0.85)) drop-shadow(0 0 72px rgba(124,58,237,0.65))'
      : 'drop-shadow(0 0 24px rgba(139,92,246,0.65)) drop-shadow(0 0 48px rgba(109,40,217,0.45))';

  const scanBeam = phase === 'gatewayScanning' || phase === 'responseVerifying';
  const showRequest = phase === 'requestMoving';
  const showSanitized = phase === 'sanitizedMoving';
  const showResponse = phase === 'responseMoving';
  const providerActive =
    phase === 'providerProcessing' || phase === 'sanitizedMoving' || phase === 'responseMoving';
  const safeDelivered = phase === 'safeDelivered';

  const statusBadgeText =
    phase === 'gatewayScanning'
      ? 'SCANNING & MASKING PII'
      : phase === 'sanitizedMoving' || phase === 'providerProcessing'
      ? 'SECURITY CHECK PASSED'
      : phase === 'responseVerifying'
      ? 'VERIFYING RESPONSE'
      : phase === 'safeDelivered'
      ? 'SAFE RESPONSE DELIVERED'
      : 'ZERO-TRUST GATEWAY';

  const statusBadgeColor =
    phase === 'safeDelivered' || phase === 'sanitizedMoving'
      ? '#10B981'
      : phase === 'responseVerifying'
      ? '#22D3EE'
      : '#C084FC';

  const px = (mouseX - 0.5) * 10;
  const py = (mouseY - 0.5) * 8;
  const t = animTick * 0.05;

  const models = [
    { label: 'AI Model 01', sub: 'Primary LLM', y: 95, active: true },
    { label: 'AI Model 02', sub: 'Reasoning', y: 215, active: false },
    { label: 'AI Model 03', sub: 'Embeddings', y: 335, active: false },
  ];

  return (
    <div className="relative w-full flex items-center justify-center select-none" style={{ minHeight: 430 }}>
      <svg
        viewBox="0 0 560 430"
        className="w-full h-auto max-w-[580px]"
        style={{
          transform: `translate(${px}px, ${py}px)`,
          transition: 'transform 0.3s ease-out',
        }}
        aria-label="AegisAI Gateway Architecture: Client Application to AegisAI Gateway to External AI Models"
      >
        <defs>
          <radialGradient id="orbGrad" cx="45%" cy="35%" r="60%">
            <stop offset="0%" stopColor="#E9D5FF" stopOpacity="0.95" />
            <stop offset="28%" stopColor="#A855F7" stopOpacity="0.9" />
            <stop offset="68%" stopColor="#6D28D9" stopOpacity="0.92" />
            <stop offset="100%" stopColor="#2E1065" stopOpacity="0.98" />
          </radialGradient>
          <radialGradient id="orbHighlight" cx="35%" cy="28%" r="42%">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.32" />
            <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="orbAura" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#8B5CF6" stopOpacity="0.48" />
            <stop offset="55%" stopColor="#6366F1" stopOpacity="0.16" />
            <stop offset="100%" stopColor="#8B5CF6" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="nodeGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#19152D" stopOpacity="0.96" />
            <stop offset="100%" stopColor="#0D0A1A" stopOpacity="0.98" />
          </linearGradient>
          <linearGradient id="scanBeam" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#C084FC" stopOpacity="0" />
            <stop offset="50%" stopColor="#E9D5FF" stopOpacity="0.55" />
            <stop offset="100%" stopColor="#C084FC" stopOpacity="0" />
          </linearGradient>
          <clipPath id="orbClip">
            <circle cx="275" cy="215" r="102" />
          </clipPath>
        </defs>

        {/* Ambient radial glow */}
        <ellipse cx="275" cy="215" rx="185" ry="175" fill="url(#orbAura)" />

        {/* Subtle ambient particles */}
        {particles.map((p, i) => (
          <circle
            key={i}
            cx={`${p.x + Math.sin(t * p.speed + p.angle) * 1.5}%`}
            cy={`${p.y + Math.cos(t * p.speed + p.angle) * 1.5}%`}
            r={p.r}
            fill="#C084FC"
            opacity={p.opacity * (0.5 + 0.5 * Math.sin(t + i))}
          />
        ))}

        {/* Connection paths: Client -> Gateway */}
        <path
          d="M 106 205 L 170 205"
          stroke="#8B5CF6"
          strokeOpacity="0.45"
          strokeWidth="2"
          strokeDasharray="5 4"
        />
        <polygon points="169,200 177,205 169,210" fill="#A855F7" opacity="0.85" />
        <text x="138" y="193" textAnchor="middle" fontSize="8.5" fill="#C084FC" fontWeight="600">
          AI Request
        </text>

        {/* Return path: Gateway -> Client */}
        <path
          d="M 173 227 L 111 227"
          stroke={safeDelivered ? '#10B981' : '#22D3EE'}
          strokeOpacity={safeDelivered ? 0.85 : 0.3}
          strokeWidth="1.75"
          strokeDasharray="4 4"
        />
        <polygon
          points="113,222 105,227 113,232"
          fill={safeDelivered ? '#10B981' : '#22D3EE'}
          opacity={safeDelivered ? 0.95 : 0.4}
        />

        {/* Branching paths: Gateway -> 3 External AI Models */}
        {models.map((m, idx) => (
          <g key={m.label}>
            <path
              d={`M 377 215 C 405 215, 405 ${m.y}, 434 ${m.y}`}
              fill="none"
              stroke={providerActive && idx === 0 ? '#A855F7' : '#6366F1'}
              strokeOpacity={providerActive && idx === 0 ? 0.85 : 0.32}
              strokeWidth={providerActive && idx === 0 ? 2 : 1.5}
              strokeDasharray="5 4"
            />
            <polygon
              points={`432,${m.y - 4} 440,${m.y} 432,${m.y + 4}`}
              fill={providerActive && idx === 0 ? '#A855F7' : '#6366F1'}
              opacity={providerActive && idx === 0 ? 0.95 : 0.45}
            />
          </g>
        ))}

        {/* Orbital rings around large sphere */}
        <ellipse
          cx="275"
          cy="215"
          rx="132"
          ry="34"
          fill="none"
          stroke="#A855F7"
          strokeOpacity="0.32"
          strokeWidth="1.5"
          transform="rotate(-14 275 215)"
        />
        <ellipse
          cx="275"
          cy="215"
          rx="144"
          ry="28"
          fill="none"
          stroke="#6366F1"
          strokeOpacity="0.2"
          strokeWidth="1"
          transform="rotate(16 275 215)"
        />
        {/* Orbiting energy dots */}
        <circle
          cx={275 + 130 * Math.cos(t * 0.55)}
          cy={215 + 32 * Math.sin(t * 0.55)}
          r="4"
          fill="#C084FC"
          transform="rotate(-14 275 215)"
        />
        <circle
          cx={275 + 142 * Math.cos(-t * 0.4 + 2)}
          cy={215 + 26 * Math.sin(-t * 0.4 + 2)}
          r="3"
          fill="#22D3EE"
          opacity="0.8"
          transform="rotate(16 275 215)"
        />

        {/* Subtle circular pedestal ring beneath sphere */}
        <ellipse cx="275" cy="336" rx="115" ry="18" fill="#4C1D95" opacity="0.22" />
        <ellipse cx="275" cy="336" rx="115" ry="18" fill="none" stroke="#8B5CF6" strokeOpacity="0.3" strokeWidth="1" />

        {/* LARGE CENTRAL AEGISAI HOLOGRAPHIC SPHERE (~45% of illustration) */}
        <circle
          cx="275"
          cy="215"
          r="102"
          fill="url(#orbGrad)"
          style={{ filter: orbGlow }}
        />
        <circle cx="275" cy="215" r="102" fill="url(#orbHighlight)" />
        <circle cx="275" cy="215" r="102" fill="none" stroke="#C084FC" strokeOpacity="0.55" strokeWidth="1.5" />
        <circle cx="275" cy="215" r="90" fill="none" stroke="#E9D5FF" strokeOpacity="0.16" strokeWidth="1" strokeDasharray="3 5" />

        {/* Scanning beam */}
        {scanBeam && (
          <rect
            x="173"
            y={120 + 135 * Math.abs(Math.sin(t * 2.2))}
            width="204"
            height="42"
            fill="url(#scanBeam)"
            clipPath="url(#orbClip)"
          />
        )}

        {/* AegisAI Shield & Lock Emblem in center */}
        <g transform="translate(245, 165)">
          <path
            d="M 30 4 L 54 14 L 54 32 Q 54 50 30 62 Q 6 50 6 32 L 6 14 Z"
            fill="rgba(13, 10, 26, 0.45)"
            stroke="#F3E8FF"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <rect x="20" y="29" width="20" height="14" rx="3" fill="#F3E8FF" opacity="0.95" />
          <path
            d="M 23 29 L 23 23 Q 23 17 30 17 Q 37 17 37 23 L 37 29"
            fill="none"
            stroke="#F3E8FF"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
        </g>

        <text
          x="275"
          y="252"
          textAnchor="middle"
          fontSize="13"
          fontWeight="700"
          fill="#F8FAFC"
          letterSpacing="0.4"
        >
          AegisAI Gateway
        </text>

        {/* Compact Status Pill inside/bottom of sphere */}
        <g transform="translate(198, 264)">
          <rect
            x="0"
            y="0"
            width="154"
            height="22"
            rx="11"
            fill="rgba(7, 6, 17, 0.72)"
            stroke={statusBadgeColor}
            strokeOpacity="0.6"
            strokeWidth="1"
          />
          <circle cx="14" cy="11" r="3" fill={statusBadgeColor} />
          <text
            x="82"
            y="14"
            textAnchor="middle"
            fontSize="7.5"
            fontWeight="700"
            letterSpacing="0.6"
            fill="#F8FAFC"
          >
            {statusBadgeText}
          </text>
        </g>

        {/* Animated Request Particles: Client -> Gateway */}
        {showRequest &&
          [0, 0.35, 0.7].map((offset, i) => {
            const progress = (animTick * 0.03 + offset) % 1;
            const x = 106 + 66 * progress;
            return (
              <g key={`req-${i}`}>
                <circle cx={x} cy="205" r={4.5 - i * 0.8} fill="#C084FC" />
                <circle cx={x} cy="205" r={9 - i * 1.5} fill="#8B5CF6" opacity="0.25" />
              </g>
            );
          })}

        {/* Animated Sanitized Request Particles: Gateway -> AI Models */}
        {showSanitized &&
          [0, 0.5].map((offset, i) => {
            const p = (animTick * 0.03 + offset) % 1;
            const x = 377 + (434 - 377) * p;
            const y = 215 + (95 - 215) * p;
            return <circle key={`san-${i}`} cx={x} cy={y} r={4 - i} fill="#A855F7" />;
          })}

        {/* Animated Response Particles: AI Model 01 -> Gateway */}
        {showResponse &&
          [0, 0.5].map((offset, i) => {
            const p = 1 - ((animTick * 0.03 + offset) % 1);
            const x = 377 + (434 - 377) * p;
            const y = 215 + (95 - 215) * p;
            return <circle key={`res-${i}`} cx={x} cy={y} r={4 - i} fill="#22D3EE" />;
          })}

        {/* Animated Safe Response Particles: Gateway -> Client */}
        {safeDelivered && (
          <>
            {[0, 0.45].map((offset, i) => {
              const p = 1 - ((animTick * 0.03 + offset) % 1);
              const x = 108 + 64 * p;
              return <circle key={`safe-${i}`} cx={x} cy="227" r={4 - i} fill="#10B981" />;
            })}
            <text x="138" y="244" textAnchor="middle" fontSize="8" fill="#10B981" fontWeight="600">
              Safe Response
            </text>
          </>
        )}

        {/* LEFT NODE: Client Application */}
        <g transform="translate(16, 170)">
          <rect
            x="0"
            y="0"
            width="90"
            height="90"
            rx="14"
            fill="url(#nodeGrad)"
            stroke={safeDelivered ? '#10B981' : '#8B5CF6'}
            strokeOpacity={safeDelivered ? 0.75 : 0.45}
            strokeWidth="1.5"
          />
          <rect x="25" y="16" width="40" height="28" rx="5" fill="rgba(139,92,246,0.12)" stroke="#C084FC" strokeWidth="1.4" />
          <text x="45" y="34" textAnchor="middle" fontSize="11" fill="#C084FC" fontFamily="monospace" fontWeight="700">
            {'</>'}
          </text>
          <text x="45" y="61" textAnchor="middle" fontSize="8.5" fill="#F8FAFC" fontWeight="600">
            Client
          </text>
          <text x="45" y="73" textAnchor="middle" fontSize="8" fill="#A1A1AA">
            Application
          </text>
        </g>

        {/* RIGHT NODES: 3 Generic External AI Models */}
        {models.map((m, idx) => {
          const isProcessing = providerActive && idx === 0;
          return (
            <g key={m.label} transform={`translate(442, ${m.y - 38})`}>
              <rect
                x="0"
                y="0"
                width="104"
                height="76"
                rx="13"
                fill="url(#nodeGrad)"
                stroke={isProcessing ? '#A855F7' : '#6366F1'}
                strokeOpacity={isProcessing ? 0.85 : 0.38}
                strokeWidth="1.5"
              />
              <circle
                cx="22"
                cy="26"
                r="10"
                fill="rgba(99,102,241,0.16)"
                stroke={isProcessing ? '#C084FC' : '#818CF8'}
                strokeWidth="1.4"
              />
              <circle cx="22" cy="26" r="3.5" fill={isProcessing ? '#C084FC' : '#818CF8'} />
              {isProcessing && (
                <circle
                  cx="22"
                  cy="26"
                  r={11 + 4 * Math.abs(Math.sin(animTick * 0.16))}
                  fill="none"
                  stroke="#A855F7"
                  strokeOpacity="0.5"
                  strokeWidth="1"
                />
              )}
              <text x="40" y="25" fontSize="9.5" fill="#F8FAFC" fontWeight="700">
                {m.label}
              </text>
              <text x="40" y="37" fontSize="7.5" fill="#A1A1AA">
                {m.sub}
              </text>
              <line x1="12" y1="51" x2="92" y2="51" stroke="rgba(167,139,250,0.14)" strokeWidth="1" />
              <circle cx="17" cy="63" r="2.5" fill={isProcessing ? '#10B981' : '#8B5CF6'} opacity="0.85" />
              <text x="25" y="65.5" fontSize="7" fill="#A1A1AA" fontFamily="monospace">
                {isProcessing ? 'Inferencing…' : 'Gateway Routed'}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

// ─────────────────────────── Hero Section ───────────────────────────

interface HeroSectionProps { isAuthenticated: boolean }

function HeroSection({ isAuthenticated }: HeroSectionProps) {
  const { phase } = useAnimationPhase();
  const heroRef = useRef<HTMLElement>(null);
  const [mouse, setMouse] = useState({ x: 0.5, y: 0.5 });
  const [spotlight, setSpotlight] = useState({ x: 50, y: 50 });

  const handleMouseMove = useCallback((e: MouseEvent) => {
    const rect = heroRef.current?.getBoundingClientRect();
    if (!rect) return;
    const x = (e.clientX - rect.left) / rect.width;
    const y = (e.clientY - rect.top) / rect.height;
    setMouse({ x, y });
    setSpotlight({ x: x * 100, y: y * 100 });
  }, []);

  useEffect(() => {
    const el = heroRef.current;
    if (!el) return;
    el.addEventListener('mousemove', handleMouseMove);
    return () => el.removeEventListener('mousemove', handleMouseMove);
  }, [handleMouseMove]);

  return (
    <section
      ref={heroRef}
      className="relative overflow-hidden border-b border-border"
      style={{
        background: 'linear-gradient(135deg, #070611 0%, #0d0a1a 50%, #0a0618 100%)',
        minHeight: '90vh',
      }}
    >
      {/* ── Animated mesh background ── */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          backgroundImage: `
            linear-gradient(rgba(139,92,246,0.06) 1px, transparent 1px),
            linear-gradient(90deg, rgba(139,92,246,0.06) 1px, transparent 1px)
          `,
          backgroundSize: '48px 48px',
        }}
      />

      {/* ── Cursor-following spotlight ── */}
      <div
        className="absolute inset-0 pointer-events-none transition-all duration-300"
        style={{
          background: `radial-gradient(circle 320px at ${spotlight.x}% ${spotlight.y}%, rgba(139,92,246,0.12) 0%, transparent 70%)`,
        }}
      />

      {/* ── Static purple radial glow behind illustration ── */}
      <div className="absolute right-0 top-1/2 -translate-y-1/2 w-[600px] h-[600px] pointer-events-none"
        style={{ background: 'radial-gradient(circle, rgba(139,92,246,0.18) 0%, transparent 70%)' }} />
      <div className="absolute left-0 top-1/2 -translate-y-1/2 w-[300px] h-[300px] pointer-events-none"
        style={{ background: 'radial-gradient(circle, rgba(99,102,241,0.08) 0%, transparent 70%)' }} />

      {/* ── Floating ambient particles ── */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        {Array.from({ length: 24 }, (_, i) => (
          <div
            key={i}
            className="absolute rounded-full"
            style={{
              width: `${Math.random() * 3 + 1}px`,
              height: `${Math.random() * 3 + 1}px`,
              left: `${Math.random() * 100}%`,
              top: `${Math.random() * 100}%`,
              background: i % 3 === 0 ? '#c084fc' : i % 3 === 1 ? '#818cf8' : '#22d3ee',
              opacity: Math.random() * 0.4 + 0.1,
              animation: `float-particle ${4 + Math.random() * 6}s ease-in-out infinite`,
              animationDelay: `${Math.random() * 4}s`,
            }}
          />
        ))}
      </div>

      {/* ── Main two-column layout ── */}
      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col lg:flex-row items-center gap-12 py-16 md:py-20">

        {/* ── LEFT: Existing content (preserved exactly) ── */}
        <div className="flex-1 flex flex-col items-start gap-6 text-left max-w-xl">

          {/* Eyebrow label */}
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-violet-500/40 bg-violet-900/20 text-violet-300 text-xs font-medium backdrop-blur-sm">
            <Shield className="h-3.5 w-3.5 text-violet-400" />
            <span>Zero-Trust Enterprise AI Security &amp; Governance Platform</span>
          </div>

          {/* Heading — exact wording preserved */}
          <h1 className="text-4xl sm:text-5xl md:text-5xl font-extrabold tracking-tight leading-[1.1]"
            style={{ color: '#f8fafc' }}>
            Secure Every AI Interaction.{' '}
            <span
              className="text-transparent bg-clip-text"
              style={{
                backgroundImage: 'linear-gradient(90deg, #c084fc 0%, #a855f7 40%, #818cf8 80%, #22d3ee 100%)',
              }}
            >
              Govern Every Decision.
            </span>
          </h1>

          {/* Description — exact wording preserved */}
          <p className="text-base sm:text-lg leading-relaxed" style={{ color: '#94a3b8' }}>
            AegisAI is an enterprise AI security and governance gateway that screens sensitive data,
            evaluates organizational policies, controls model access, and creates auditable request
            traces before and after AI inference.
          </p>

          {/* CTAs — exact labels and destinations preserved */}
          <div className="flex flex-col sm:flex-row items-center gap-3 w-full sm:w-auto">
            <Link to="/get-started" className="w-full sm:w-auto">
              <button
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 h-11 rounded-lg text-sm font-semibold text-white transition-all duration-200"
                style={{
                  background: 'linear-gradient(135deg, #7c3aed 0%, #8b5cf6 50%, #6366f1 100%)',
                  boxShadow: '0 0 20px rgba(139,92,246,0.4), 0 4px 16px rgba(0,0,0,0.3)',
                }}
                onMouseEnter={(e) => {
                  (e.currentTarget as HTMLButtonElement).style.boxShadow =
                    '0 0 32px rgba(139,92,246,0.7), 0 4px 24px rgba(0,0,0,0.4)';
                }}
                onMouseLeave={(e) => {
                  (e.currentTarget as HTMLButtonElement).style.boxShadow =
                    '0 0 20px rgba(139,92,246,0.4), 0 4px 16px rgba(0,0,0,0.3)';
                }}
              >
                Get Started
                <ArrowRight className="h-4 w-4" />
              </button>
            </Link>

            <a href="#how-it-works" className="w-full sm:w-auto">
              <button
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 h-11 rounded-lg text-sm font-medium transition-all duration-200"
                style={{
                  background: 'rgba(139,92,246,0.08)',
                  border: '1px solid rgba(139,92,246,0.35)',
                  color: '#c4b5fd',
                }}
                onMouseEnter={(e) => {
                  (e.currentTarget as HTMLButtonElement).style.background = 'rgba(139,92,246,0.15)';
                  (e.currentTarget as HTMLButtonElement).style.borderColor = 'rgba(139,92,246,0.6)';
                }}
                onMouseLeave={(e) => {
                  (e.currentTarget as HTMLButtonElement).style.background = 'rgba(139,92,246,0.08)';
                  (e.currentTarget as HTMLButtonElement).style.borderColor = 'rgba(139,92,246,0.35)';
                }}
              >
                Explore How It Works
              </button>
            </a>
          </div>

          {/* Sign-in link — exact wording preserved */}
          <p className="text-xs" style={{ color: '#64748b' }}>
            Already have an organization account?{' '}
            <Link to="/login" className="font-medium hover:underline" style={{ color: '#a78bfa' }}>
              Sign in to workspace
            </Link>
          </p>
        </div>

        {/* ── RIGHT: Animated Gateway Visualization ── */}
        <div className="flex-1 w-full lg:max-w-[520px] relative">
          <GatewayVisualization phase={phase} mouseX={mouse.x} mouseY={mouse.y} />
        </div>
      </div>

      {/* ── Particle float keyframes (injected once) ── */}
      <style>{`
        @keyframes float-particle {
          0%, 100% { transform: translateY(0px) translateX(0px); opacity: 0.2; }
          33% { transform: translateY(-12px) translateX(6px); opacity: 0.6; }
          66% { transform: translateY(6px) translateX(-8px); opacity: 0.3; }
        }
        @media (prefers-reduced-motion: reduce) {
          .float-particle { animation: none !important; }
        }
      `}</style>
    </section>
  );
}

// ─────────────────────────── Main Landing Page ───────────────────────────

export const LandingPage: React.FC = () => {
  const { isAuthenticated } = useAuth();
  const [activeStep, setActiveStep] = useState(0);
  const [isSimulating, setIsSimulating] = useState(false);
  const [selectedService, setSelectedService] = useState<number>(0);

  // Microservices architecture details
  const microservices = [
    {
      id: 'gateway',
      name: 'AI Gateway',
      port: ':3001',
      role: 'Request Orchestration & Rate Limiting',
      description: 'Single secure entry point for all enterprise AI traffic. Coordinates the 16-step security pipeline, enforces tenant rate limits, manages request lifecycle states, and handles idempotency.',
      db: 'PostgreSQL (aegis_gateway) + Redis',
      color: 'from-blue-500/20 to-cyan-500/20 border-cyan-500/40 text-cyan-500',
    },
    {
      id: 'identity',
      name: 'Identity & Access',
      port: ':3000',
      role: 'Authentication & Tenant Scoping',
      description: 'Issues cryptographic JWT session tokens, verifies caller identities, and enforces organization-level RBAC across Developers, Security Auditors, and Organization Administrators.',
      db: 'PostgreSQL (aegis_identity)',
      color: 'from-blue-600/20 to-indigo-600/20 border-indigo-500/40 text-indigo-500',
    },
    {
      id: 'privacy',
      name: 'Privacy Scanner',
      port: ':3002',
      role: 'PII Detection & Sanitization',
      description: 'Scans prompts and model completions for sensitive data (PII, credentials, healthcare data, secrets). Enforces ALLOW, MASK, ROUTE, REQUIRE_APPROVAL, or BLOCK actions.',
      db: 'PostgreSQL (aegis_privacy)',
      color: 'from-purple-500/20 to-pink-500/20 border-pink-500/40 text-pink-500',
    },
    {
      id: 'policy',
      name: 'Policy Approval',
      port: ':3003',
      role: 'Governance Rules & Approvals',
      description: 'Evaluates enterprise rules (model allowlists, budget ceilings, risk tolerances). Halts risky executions for human approval in the Approval Center before invoking providers.',
      db: 'PostgreSQL (aegis_policy)',
      color: 'from-amber-500/20 to-orange-500/20 border-amber-500/40 text-amber-500',
    },
    {
      id: 'model',
      name: 'Model Provider',
      port: ':3004',
      role: 'Provider Routing & Completion',
      description: 'Multi-provider adapter normalizing OpenAI, Anthropic, and custom LLM interfaces. Handles credential isolation, dynamic model registration, and token usage telemetry.',
      db: 'PostgreSQL (aegis_model)',
      color: 'from-emerald-500/20 to-teal-500/20 border-emerald-500/40 text-emerald-500',
    },
    {
      id: 'audit',
      name: 'Security Audit',
      port: ':3005',
      role: 'Cryptographic Event Logging',
      description: 'Cross-cutting compliance engine. Records immutable lifecycle events linked by trace IDs with SHA-256 cryptographic verification chains to detect any tampering.',
      db: 'MongoDB (aegis_audit)',
      color: 'from-red-500/20 to-rose-500/20 border-rose-500/40 text-rose-500',
    },
  ];

  // Synthetic simulation steps
  const simulationSteps = [
    {
      title: '1. Inbound Developer Request',
      description: 'Developer submits prompt containing sensitive customer email.',
      content: 'Please summarize this sample customer record: user@example.test',
      status: 'ACCEPTED',
      badge: 'Client -> Gateway :3001',
    },
    {
      title: '2. Privacy Scanner Detection',
      description: 'Preflight scanner detects EMAIL category and applies deterministic MASK action.',
      content: 'Please summarize this sample customer record: [EMAIL_1]',
      status: 'MASKED',
      badge: 'PrivacyScanner :3002',
    },
    {
      title: '3. Enterprise Policy Governance',
      description: 'Governance rules evaluate model permission and token quota. Decision: ALLOW.',
      content: 'Governance evaluation passed: Model allowlisted, quota available.',
      status: 'APPROVED',
      badge: 'PolicyApproval :3003',
    },
    {
      title: '4. Model Provider Invocation',
      description: 'Dispatches sanitized prompt to configured model provider (real or mock).',
      content: 'Summary: Processed record for customer [EMAIL_1]. Account status is verified.',
      status: 'COMPLETED',
      badge: 'ModelProvider :3004',
    },
    {
      title: '5. Cryptographic Trace Recorded',
      description: 'Security Audit records immutable SHA-256 event chain for auditability.',
      content: 'Trace ID: trc_e89a1c... | Event: AI_REQUEST_COMPLETED | Hash: 8f4b...3a1c',
      status: 'VERIFIED',
      badge: 'SecurityAudit :3005',
    },
  ];

  const handleStepForward = () => {
    setActiveStep((prev) => (prev + 1) % simulationSteps.length);
  };

  const handleStepReset = () => {
    setActiveStep(0);
  };

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col selection:bg-primary/20">
      {/* Sticky Navigation Bar */}
      <header className="sticky top-0 z-50 w-full border-b border-border/60 bg-background/80 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-lg bg-primary text-primary-foreground flex items-center justify-center shadow-md shadow-primary/25">
              <Shield className="h-5 w-5" />
            </div>
            <span className="font-bold text-lg tracking-tight text-foreground flex items-center gap-1.5">
              AegisAI
              <span className="text-[10px] uppercase font-bold bg-primary/10 text-primary px-1.5 py-0.5 rounded">
                Gateway
              </span>
            </span>
          </div>

          <nav className="hidden md:flex items-center gap-6 text-xs font-medium text-muted-foreground">
            <a href="#how-it-works" className="hover:text-foreground transition-colors">How It Works</a>
            <a href="#organization-roles" className="hover:text-foreground transition-colors">Organizations</a>
            <a href="#security" className="hover:text-foreground transition-colors">Security</a>
            <Link to="/chat" className="text-primary hover:text-primary/80 font-semibold transition-colors">AI Playground</Link>
            <Link to="/pricing" className="hover:text-primary transition-colors">Pricing</Link>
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

      {/* Hero Section — Premium Animated Gateway Visualization */}
      <HeroSection isAuthenticated={isAuthenticated} />

      {/* Enhanced Landing Page Sections Below Hero */}
      <LandingSections />

      {/* Floating AI Chatbot Widget */}
      <FloatingChatWidget />
    </div>
  );
};
