import React from 'react';
import { Link } from 'react-router-dom';
import { Breadcrumbs } from './Breadcrumbs';
import { ThemeToggle } from './ThemeToggle';
import { UserMenu } from './UserMenu';
import { Menu, BookOpen } from 'lucide-react';

interface TopNavProps {
  onOpenMobileSidebar: () => void;
}

export function TopNav({ onOpenMobileSidebar }: TopNavProps) {
  return (
    <header className="h-16 border-b border-border bg-[var(--sidebar)]/85 backdrop-blur-md sticky top-0 z-30 px-4 md:px-6 flex items-center justify-between gap-4">
      <div className="flex items-center gap-3 min-w-0">
        <button
          onClick={onOpenMobileSidebar}
          className="p-2 rounded-lg border border-border md:hidden text-muted-foreground hover:text-foreground hover:bg-accent/60 focus:outline-none transition-colors"
          aria-label="Open sidebar"
        >
          <Menu className="h-4 w-4" />
        </button>
        <Breadcrumbs />
      </div>

      <div className="flex items-center gap-2.5 shrink-0">
        <Link
          to="/docs"
          className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-border bg-card/60 hover:bg-accent/60 text-xs font-medium text-muted-foreground hover:text-foreground transition-colors"
        >
          <BookOpen className="h-3.5 w-3.5 text-primary" />
          <span>Docs</span>
        </Link>
        <ThemeToggle />
        <div className="h-5 w-px bg-border mx-0.5 hidden sm:block" />
        <UserMenu />
      </div>
    </header>
  );
}
