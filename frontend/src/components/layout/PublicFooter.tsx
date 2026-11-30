import React from 'react';
import { Link } from 'react-router-dom';
import { Shield } from 'lucide-react';

export const PublicFooter: React.FC = () => {
  return (
    <footer className="relative border-t border-border bg-background text-foreground">
      {/* Subtle top purple gradient divider */}
      <div
        className="h-px w-full"
        style={{
          background:
            'linear-gradient(90deg, transparent 0%, rgba(139, 92, 246, 0.45) 50%, transparent 100%)'
        }}
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-10">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-8">
          {/* Brand Column */}
          <div className="lg:col-span-2 space-y-3">
            <Link to="/" className="inline-flex items-center gap-2.5">
              <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-[#7C3AED] to-[#6366F1] text-white flex items-center justify-center shadow-sm shadow-primary/30">
                <Shield className="h-4.5 w-4.5" />
              </div>
              <span className="font-bold text-base tracking-tight text-foreground">
                AegisAI
              </span>
            </Link>
            <p className="text-xs font-semibold text-foreground/90">
              Enterprise AI Security &amp; Governance Gateway
            </p>
            <p className="text-xs text-muted-foreground max-w-sm leading-relaxed">
              Securing enterprise AI interactions, protecting sensitive organizational data, and enforcing governance policies before and after model inference.
            </p>
          </div>

          {/* Product */}
          <div className="space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-foreground">
              Product
            </h4>
            <ul className="space-y-2 text-xs text-muted-foreground">
              <li>
                <Link to="/chat" className="hover:text-primary transition-colors">
                  AI Playground
                </Link>
              </li>
              <li>
                <Link to="/get-started" className="hover:text-primary transition-colors">
                  Organization Management
                </Link>
              </li>
              <li>
                <Link to="/pricing" className="hover:text-primary transition-colors">
                  Pricing
                </Link>
              </li>
              <li>
                <Link to="/docs" className="hover:text-primary transition-colors">
                  Documentation
                </Link>
              </li>
            </ul>
          </div>

          {/* Resources */}
          <div className="space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-foreground">
              Resources
            </h4>
            <ul className="space-y-2 text-xs text-muted-foreground">
              <li>
                <Link to="/docs?section=getting-started" className="hover:text-primary transition-colors">
                  Getting Started
                </Link>
              </li>
              <li>
                <Link to="/docs?section=developer-guide" className="hover:text-primary transition-colors">
                  Developer Guide
                </Link>
              </li>
              <li>
                <Link to="/docs?section=developer-guide" className="hover:text-primary transition-colors">
                  API Documentation
                </Link>
              </li>
              <li>
                <Link to="/docs?section=faq" className="hover:text-primary transition-colors">
                  FAQ &amp; Troubleshooting
                </Link>
              </li>
            </ul>
          </div>

          {/* Account */}
          <div className="space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-foreground">
              Account
            </h4>
            <ul className="space-y-2 text-xs text-muted-foreground">
              <li>
                <Link to="/login" className="hover:text-primary transition-colors">
                  Sign In
                </Link>
              </li>
              <li>
                <Link to="/get-started" className="hover:text-primary transition-colors">
                  Get Started
                </Link>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Footer */}
        <div className="pt-6 border-t border-border/70 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-muted-foreground">
          <p>
            &copy; {new Date().getFullYear()} AegisAI. All rights reserved.
          </p>
          <p className="font-medium text-foreground/80">
            Secure AI. Governed by Design.
          </p>
        </div>
      </div>
    </footer>
  );
};

