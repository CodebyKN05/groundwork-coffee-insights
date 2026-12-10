import Link from "next/link";
import { Activity, Coffee, FileStack, LayoutDashboard, Plus, ShieldCheck } from "lucide-react";

export const dynamic = "force-dynamic";

export default function WorkspaceLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <div className="workspace">
      <aside className="sidebar">
        <Link className="brand-lockup sidebar-brand" href="/dashboard" aria-label="Groundwork home">
          <span className="brand-mark"><Coffee size={19} strokeWidth={2.2} /></span>
          <span>groundwork<span className="brand-period">.</span></span>
        </Link>
        <div className="sidebar-label">WORKSPACE</div>
        <nav className="sidebar-nav" aria-label="Main navigation">
          <Link className="nav-link" href="/dashboard">
            <LayoutDashboard size={18} />
            <span>Overview</span>
          </Link>
          <Link className="nav-link" href="/batches">
            <FileStack size={18} />
            <span>All batches</span>
          </Link>
          <Link className="nav-link nav-link-primary" href="/batches/new">
            <Plus size={18} />
            <span>New analysis</span>
          </Link>
        </nav>
        <div className="sidebar-spacer" />
        <div className="sidebar-footnote">
          <span className="sidebar-footnote-icon"><ShieldCheck size={16} /></span>
          <div>
            <strong>Prototype workspace</strong>
            <span>Single-user access for Ananya.</span>
          </div>
        </div>
        <div className="sidebar-version"><Activity size={13} /> COFFEE REVIEW INTELLIGENCE</div>
      </aside>
      <div className="workspace-main">
        <header className="topbar">
          <div className="topbar-mobile-brand brand-lockup">
            <span className="brand-mark"><Coffee size={18} /></span>
            <span>groundwork<span className="brand-period">.</span></span>
          </div>
          <div className="topbar-context">
            <span className="online-dot" />
            <span>Insights workspace</span>
          </div>
          <div className="topbar-user">
            <div className="avatar" aria-hidden="true">A</div>
            <div className="topbar-user-copy">
              <strong>Ananya</strong>
              <span>Prototype owner</span>
            </div>
          </div>
        </header>
        <main className="main-content">{children}</main>
      </div>
    </div>
  );
}
