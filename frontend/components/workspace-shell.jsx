'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

export default function WorkspaceShell({ children }) {
  const pathname = usePathname();

  return (
    <>
      <a className="skip-link" href="#main-content">Skip to content</a>
      <header className="home-header">
        <div className="home-header-inner">
          <Link className="home-brand" href="/dashboard" aria-label="DiabeticCARE dashboard">
            <span className="auth-wordmark">Diabetic<span>CARE</span></span>
          </Link>
          <nav className="home-nav" aria-label="Research sections">
            <Link href="/dashboard">Dashboard</Link>
            <Link href="/dashboard/wound">DFU</Link>
            <Link href="/retinopathy">Retinopathy</Link>
            <Link href="/members/1" aria-current={pathname === '/members/1' ? 'page' : undefined}>Member 1</Link>
            <Link href="/members/2" aria-current={pathname === '/members/2' ? 'page' : undefined}>Member 2</Link>
            <Link href="/members/3" aria-current={pathname === '/members/3' ? 'page' : undefined}>Member 3</Link>
          </nav>
        </div>
      </header>
      <main id="main-content" className="container" tabIndex={-1}>{children}</main>
      <footer className="home-footer">
        <span>DiabeticCARE</span>
        <span>Student research project</span>
      </footer>
    </>
  );
}
