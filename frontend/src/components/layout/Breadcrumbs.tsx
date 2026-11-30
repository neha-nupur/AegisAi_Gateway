import React from 'react';
import { useLocation, Link } from 'react-router-dom';
import { ChevronRight, Home } from 'lucide-react';

const routeNames: Record<string, string> = {
  overview: 'Overview',
  playground: 'AI Playground',
  requests: 'AI Requests',
  traces: 'Request Traces',
  privacy: 'Privacy Scanner',
  policies: 'Policies',
  approvals: 'Approval Center',
  audit: 'Security Audit',
  models: 'Model Providers',
  organization: 'Organization',
  organizations: 'Organization',
  developers: 'Developers & Team',
  users: 'Developers & Team',
  settings: 'Settings'
};

export function Breadcrumbs() {
  const location = useLocation();
  const segments = location.pathname.split('/').filter(Boolean);

  if (segments.length === 0) {
    return (
      <div className="flex items-center gap-1.5 text-xs text-muted-foreground font-medium">
        <Home className="h-3.5 w-3.5 text-primary" />
        <span>Workspace</span>
        <ChevronRight className="h-3 w-3 opacity-60" />
        <span className="text-foreground font-semibold">Overview</span>
      </div>
    );
  }

  return (
    <nav className="flex items-center gap-1.5 text-xs text-muted-foreground font-medium min-w-0" aria-label="Breadcrumb">
      <Link to="/overview" className="flex items-center gap-1 hover:text-foreground transition-colors shrink-0">
        <Home className="h-3.5 w-3.5 text-primary" />
      </Link>
      {segments.map((seg, idx) => {
        const isLast = idx === segments.length - 1;
        const path = `/${segments.slice(0, idx + 1).join('/')}`;
        const name = routeNames[seg] || seg;

        return (
          <React.Fragment key={path}>
            <ChevronRight className="h-3 w-3 opacity-60 shrink-0" />
            {isLast ? (
              <span className="text-foreground font-semibold truncate max-w-[180px]">{name}</span>
            ) : (
              <Link to={path} className="hover:text-foreground transition-colors truncate max-w-[120px]">
                {name}
              </Link>
            )}
          </React.Fragment>
        );
      })}
    </nav>
  );
}
