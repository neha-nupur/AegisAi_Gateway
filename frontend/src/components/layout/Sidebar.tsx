import React from 'react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import {
  Shield,
  LayoutDashboard,
  Bot,
  FileText,
  GitCommit,
  ShieldCheck,
  Sliders,
  CheckSquare,
  FileSearch,
  Cpu,
  Users,
  Building2,
  Settings,
  ChevronLeft,
  ChevronRight
} from 'lucide-react';

interface SidebarProps {
  isCollapsed: boolean;
  onToggleCollapse: () => void;
  isMobileOpen: boolean;
  onCloseMobile: () => void;
}

export function Sidebar({
  isCollapsed,
  onToggleCollapse,
  isMobileOpen,
  onCloseMobile
}: SidebarProps) {
  const { user, isAdmin } = useAuth();

  const navGroups = [
    {
      title: 'WORKSPACE',
      items: [
        { label: 'Overview', to: '/overview', icon: LayoutDashboard },
        { label: 'AI Playground', to: '/playground', icon: Bot },
        { label: 'AI Requests', to: '/requests', icon: FileText },
        { label: 'Request Traces', to: '/traces', icon: GitCommit }
      ]
    },
    {
      title: 'SECURITY & GOVERNANCE',
      items: [
        { label: 'Privacy Scanner', to: '/privacy', icon: ShieldCheck },
        { label: 'Policies', to: '/policies', icon: Sliders },
        { label: 'Approval Center', to: '/approvals', icon: CheckSquare },
        { label: 'Security Audit', to: '/audit', icon: FileSearch }
      ]
    },
    {
      title: 'PLATFORM',
      items: [
        { label: 'Model Providers', to: '/models', icon: Cpu },
        ...(isAdmin
          ? [
              { label: 'Organization', to: '/organization', icon: Building2 },
              { label: 'Developers & Team', to: '/developers', icon: Users }
            ]
          : []),
        { label: 'Settings', to: '/settings', icon: Settings }
      ]
    }
  ];

  const sidebarContent = (
    <aside
      className={`h-full flex flex-col border-r border-border bg-[var(--sidebar)] transition-all duration-200 select-none ${
        isCollapsed ? 'w-18' : 'w-64'
      }`}
    >
      {/* Brand Header */}
      <div className="h-16 flex items-center justify-between px-4 border-b border-border">
        <NavLink to="/" className="flex items-center gap-2.5 overflow-hidden group">
          <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-[#7C3AED] to-[#6366F1] text-white flex items-center justify-center shrink-0 shadow-[0_4px_14px_rgba(139,92,246,0.45)] group-hover:brightness-110 transition-all">
            <Shield className="h-4.5 w-4.5" />
          </div>
          {!isCollapsed && (
            <div className="flex flex-col">
              <span className="font-bold text-sm tracking-tight text-foreground flex items-center gap-1.5">
                AegisAI
                <span className="text-[9px] uppercase font-bold bg-primary/15 text-primary border border-primary/25 px-1.5 py-0.5 rounded">
                  Gateway
                </span>
              </span>
              <span className="text-[10px] text-muted-foreground truncate max-w-[130px]">
                Security Control Plane
              </span>
            </div>
          )}
        </NavLink>
        <button
          onClick={onToggleCollapse}
          className="hidden md:flex p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-accent/60 focus:outline-none transition-colors"
          title={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          aria-label={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {isCollapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
        </button>
      </div>

      {/* Organization / Tenant Chip */}
      {!isCollapsed && (
        <div className="px-3 pt-3">
          <div className="px-3 py-2 rounded-xl border border-border bg-muted/40 flex items-center justify-between">
            <div className="min-w-0">
              <p className="text-[10px] uppercase tracking-wider font-semibold text-muted-foreground">
                Workspace Tenant
              </p>
              <p className="text-xs font-mono font-semibold text-foreground truncate mt-0.5">
                {user?.organizationId || 'default'}
              </p>
            </div>
            <span className="h-2 w-2 rounded-full bg-emerald-500 shrink-0 shadow-[0_0_8px_rgba(16,185,129,0.7)]" />
          </div>
        </div>
      )}

      {/* Navigation Groups */}
      <div className="flex-1 overflow-y-auto py-4 px-3 space-y-5">
        {navGroups.map((group) => (
          <div key={group.title} className="space-y-1">
            {!isCollapsed && (
              <h4 className="px-3 text-[10px] font-bold uppercase tracking-widest text-muted-foreground/80 mb-2">
                {group.title}
              </h4>
            )}
            {group.items.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.to === '/'}
                  onClick={onCloseMobile}
                  className={({ isActive }) =>
                    `relative flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-medium transition-all duration-150 ${
                      isActive
                        ? 'bg-gradient-to-r from-[#7C3AED]/90 via-[#8B5CF6]/80 to-[#6366F1]/75 text-white shadow-[0_4px_16px_-4px_rgba(139,92,246,0.55)] font-semibold'
                        : 'text-muted-foreground hover:bg-accent/60 hover:text-foreground'
                    } ${isCollapsed ? 'justify-center px-0' : ''}`
                  }
                  title={isCollapsed ? item.label : undefined}
                >
                  {({ isActive }) => (
                    <>
                      {isActive && !isCollapsed && (
                        <span className="absolute left-0 top-1.5 bottom-1.5 w-1 rounded-r-full bg-white/90" />
                      )}
                      <Icon className="h-4 w-4 shrink-0" />
                      {!isCollapsed && <span className="truncate">{item.label}</span>}
                    </>
                  )}
                </NavLink>
              );
            })}
          </div>
        ))}
      </div>

      {/* Footer Info */}
      {!isCollapsed && (
        <div className="p-3 border-t border-border m-3 rounded-xl bg-muted/30">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
              <span className="text-[11px] font-medium text-foreground">Zero-Trust Gateway</span>
            </div>
            <span className="text-[10px] font-mono text-primary">v1.0</span>
          </div>
          <p className="text-[10px] text-muted-foreground mt-1 truncate">
            {user?.displayName || user?.email || 'Authenticated Session'} &bull; {user?.role || 'USER'}
          </p>
        </div>
      )}
    </aside>
  );

  return (
    <>
      {/* Desktop Persistent Sidebar */}
      <div className="hidden md:block h-screen shrink-0">{sidebarContent}</div>

      {/* Mobile Drawer Overlay */}
      {isMobileOpen && (
        <div className="fixed inset-0 z-50 flex md:hidden">
          <div className="fixed inset-0 bg-black/70 backdrop-blur-xs" onClick={onCloseMobile} />
          <div className="relative z-10 w-64 max-w-[80vw] h-full shadow-2xl animate-in slide-in-from-left duration-200">
            {sidebarContent}
          </div>
        </div>
      )}
    </>
  );
}
