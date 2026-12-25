import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import Link from 'next/link';
import Head from 'next/head';
import lightStyles from './AppShell.module.css';
import darkStyles from './AppShellDark.module.css';
import dynamic from 'next/dynamic';

// CAT 2026 "notify me" bell (client only, CAT pages only)
const CatAlertsBell = dynamic(() => import('./CatAlerts'), { ssr: false });
// First Bridge Business School offer card, shown under every CAT / XAT / MBA page
import FbbsCard from './FbbsCard';
import ScalerCard from './ScalerCard';
import CatResultBanner from './CatResultBanner';

// Score-calculator pages use the ipmcareer.com theme (near-black, gold, Fraunces)
const DARK_ROUTES = ['/response', '/jipmat', '/response-v1', '/report', '/jipmat-report', '/iimb-report', '/cat-score-calculator', '/cat-report', '/mba-application-forms', '/cat-exam-day-planner', '/cat-exam-centres', '/cat-percentile-predictor', '/cat-percentile', '/iim-call-predictor', '/cat-response-sheet-2026', '/cat-answer-key-2026', '/cat-2026-analysis', '/cat-2026-result', '/mba-college-predictor', '/xat-score-calculator', '/xat-report', '/xat-response-sheet-2027', '/xat-answer-key-2027', '/iimb-ug-mock-interview', '/iimb-mock-report', '/mba-colleges-by-cat-percentile', '/mba-colleges-for-50-percentile-in-cat', '/mba-colleges-for-60-percentile-in-cat', '/mba-colleges-for-70-percentile-in-cat'];

// minimal: focused landing pages (Nov 2026, IIMB UG calculator bounce-rate fix) hide the
// sidebar, the tool links in the top bar and the mobile menu; logo + one CTA only.
const AppShell = ({ activePage, children, pageTitle, breadcrumb, showBack, minimal = false }) => {
  const router = useRouter();
  const isDark = DARK_ROUTES.some((r) => router.pathname === r || router.pathname.startsWith(r + '/'));
  const styles = isDark ? darkStyles : lightStyles;
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [canGoBack, setCanGoBack] = useState(false);

  // Detect if user has browser history to go back to
  useEffect(() => {
    if (typeof window !== 'undefined') {
      setCanGoBack(window.history.length > 1 && document.referrer !== '');
    }
  }, [router.asPath]);

  // CAT pages get their own, separate menu (CAT calculator + Contact Us only)
  const isCatPage = router.pathname === '/mba-college-predictor' || router.pathname === '/cat-2026-result' || router.pathname.startsWith('/mba-colleges-') || router.pathname === '/cat-score-calculator' || router.pathname.startsWith('/cat-report') || router.pathname === '/mba-application-forms' || router.pathname.startsWith('/cat-exam-day-planner') || router.pathname.startsWith('/cat-exam-centres') || router.pathname === '/cat-percentile-predictor' || router.pathname === '/cat-percentile' || router.pathname.startsWith('/cat-percentile/') || router.pathname === '/iim-call-predictor' || router.pathname === '/cat-response-sheet-2026' || router.pathname === '/cat-answer-key-2026' || router.pathname === '/cat-2026-analysis' || router.pathname === '/xat-score-calculator' || router.pathname.startsWith('/xat-report') || router.pathname === '/xat-response-sheet-2027' || router.pathname === '/xat-answer-key-2027';

  const handleBack = () => {
    if (canGoBack) {
      router.back();
    } else {
      router.push(isCatPage ? '/cat-score-calculator' : '/response');
    }
  };

  // Auto-derive page title from route if not provided
  const routeTitleMap = {
    '/response': 'IPMAT Score Analyzer',
    '/jipmat': 'JIPMAT Score Calculator',
    '/cat-score-calculator': 'CAT 2026 Score Calculator',
    '/xat-score-calculator': 'XAT 2027 Score Calculator',
    '/cat-report': 'CAT 2026 Report',
    '/cat-2026-result': 'CAT 2026 Result',
    '/mba-college-predictor': 'MBA College Predictor',
    '/mba-application-forms': 'MBA Forms & Deadlines',
    '/mba-colleges-by-cat-percentile': 'MBA Colleges by CAT Percentile',
    '/jipmat-report': 'JIPMAT Report',
    '/report': 'My Report',
    '/interview-prep': 'AI Mock Interview',
    '/topperlist': 'Topper List',
    '/call': 'College Predictor',
    '/pi-batch': 'PI Preparation Batch',
    '/': 'Home',
  };
  const derivedTitle = pageTitle || Object.entries(routeTitleMap).find(([path]) =>
    router.pathname === path || router.pathname.startsWith(path + '/')
  )?.[1] || '';

  // Detect mobile screen size
  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 768);
      if (window.innerWidth < 768) {
        setSidebarOpen(false);
      } else {
        setSidebarOpen(true);
      }
    };

    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  // Handle scroll effect on top bar
  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 10);
    };

    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const isActive = (path) => {
    if (path === '/response') {
      return router.pathname === '/response';
    }
    if (path === '/xat-score-calculator') {
      return router.pathname === '/xat-score-calculator' || router.pathname.startsWith('/xat-report') || router.pathname === '/xat-response-sheet-2027' || router.pathname === '/xat-answer-key-2027';
    }
    if (path === '/cat-score-calculator') {
      return router.pathname === '/cat-score-calculator' || router.pathname.startsWith('/cat-report');
    }
    return router.pathname.startsWith(path);
  };

  const ipmNavItems = [
    { icon: '📊', label: 'IPMAT Score Analyzer', path: '/response' },
    { icon: '📝', label: 'JIPMAT Score Calculator', path: '/jipmat' },
    { icon: '🏛️', label: 'IIM-B UG Score Calculator', path: '/response-v1' },
    { icon: '🎤', label: 'IIMB UG Mock Interview', path: '/iimb-ug-mock-interview' },
    { icon: '📋', label: 'My Report', path: '/report', disabled: false },
    { icon: '🤖', label: 'AI Mock Interview', path: '/interview-prep' },
    { icon: '🏆', label: 'Topper List', path: '/topperlist' },
    { icon: '🎯', label: 'College Predictor', path: '/call' },
    { icon: '📚', label: 'PI Batch', path: '/pi-batch' },
  ];

  const ipmTopNavItems = [
    { label: 'IPMAT Score', path: '/response' },
    { label: 'JIPMAT Score', path: '/jipmat' },
    { label: 'IIM-B UG Score', path: '/response-v1' },
    { label: 'IIMB Interview', path: '/iimb-ug-mock-interview' },
    { label: 'AI Interview', path: '/interview-prep' },
    { label: 'College Predictor', path: '/call' },
  ];

  const catNavItems = [
    { icon: '📣', label: 'CAT 2026 Result: What Next?', path: '/cat-2026-result' },
    { icon: '🏛️', label: 'MBA College Predictor', path: '/mba-college-predictor' },
    { icon: '📝', label: 'CAT 2026 Exam Analysis', path: '/cat-2026-analysis' },
    { icon: '🎓', label: 'CAT 2026 Score Calculator', path: '/cat-score-calculator' },
    { icon: '✍️', label: 'XAT 2027 Score Calculator', path: '/xat-score-calculator' },
    { icon: '📈', label: 'CAT Percentile Predictor', path: '/cat-percentile-predictor' },
    { icon: '🎯', label: 'IIM Call Predictor', path: '/iim-call-predictor' },
    { icon: '🧭', label: 'CAT Exam Day Planner', path: '/cat-exam-day-planner' },
    { icon: '📍', label: 'CAT Exam Centres', path: '/cat-exam-centres' },
    { icon: '🗓️', label: 'MBA Forms & Deadlines', path: '/mba-application-forms' },
    { icon: '🏫', label: 'Colleges by Percentile', path: '/mba-colleges-by-cat-percentile' },
  ];
  const catTopNavItems = [
    { label: 'CAT Result', path: '/cat-2026-result' },
    { label: 'Exam Analysis', path: '/cat-2026-analysis' },
    { label: 'Score Calculator', path: '/cat-score-calculator' },
    { label: 'XAT Score', path: '/xat-score-calculator' },
    { label: 'Percentile', path: '/cat-percentile-predictor' },
    { label: 'IIM Calls', path: '/iim-call-predictor' },
    { label: 'Exam Day', path: '/cat-exam-day-planner' },
    { label: 'MBA Forms', path: '/mba-application-forms' },
    { label: 'College Predictor', path: '/mba-college-predictor' },
  ];

  const navItems = isCatPage ? catNavItems : ipmNavItems;
  const topNavItems = isCatPage ? catTopNavItems : ipmTopNavItems;

  return (
    <div className={styles.shell}>
      {isDark && (
        <Head>
          <link rel="preconnect" href="https://fonts.googleapis.com" />
          <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
          <link href="https://fonts.googleapis.com/css2?family=Fraunces:ital,opsz,wght@0,9..144,400..600;1,9..144,400..600&family=Inter:wght@400;500;600;700;800&display=swap" rel="stylesheet" />
          <meta name="theme-color" content="#0b0b0c" />
        </Head>
      )}
      {/* Top Navigation Bar */}
      <header className={`${styles.topbar} ${isScrolled ? styles.topbarScrolled : ''}`}>
        <div className={styles.topbarContent}>
          {/* Left: Back + Logo + Mobile Menu Toggle */}
          <div className={styles.topbarLeft}>
            {isMobile && !minimal && (
              <button
                className={styles.hamburger}
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                aria-label="Toggle menu"
              >
                <span className={styles.hamburgerLine}></span>
                <span className={styles.hamburgerLine}></span>
                <span className={styles.hamburgerLine}></span>
              </button>
            )}
            {(showBack !== false && router.pathname !== '/response' && router.pathname !== '/cat-score-calculator' && router.pathname !== '/') && (
              <button
                className={styles.backBtn}
                onClick={handleBack}
                aria-label="Go back"
                title="Back"
              >
                <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="15 18 9 12 15 6" />
                </svg>
                <span className={styles.backBtnLabel}>Back</span>
              </button>
            )}
            <Link href="/" className={styles.logo}>
              <img
                src={isDark ? "/whitelogoipm.svg" : "/hd-logo.svg"}
                alt="IPM Careers"
                className={styles.logoImg}
              />
{/* Logo text removed per user request */}
            </Link>
            {derivedTitle && !isMobile && (
              <div className={styles.breadcrumb}>
                <span className={styles.breadcrumbSep}>/</span>
                <span className={styles.breadcrumbCurrent}>{breadcrumb || derivedTitle}</span>
              </div>
            )}
          </div>

          {/* Center: Navigation (Desktop Only) */}
          {!isMobile && !minimal && (
            <nav className={styles.topbarNav}>
              {topNavItems.map((item) => (
                <Link
                  key={item.path}
                  href={item.path}
                  className={`${styles.topbarLink} ${
                    isActive(item.path) ? styles.topbarLinkActive : ''
                  }`}
                >
                  {item.label}
                </Link>
              ))}
            </nav>
          )}

          {/* Right: CTA Button (IPM pages only) */}
          {!isCatPage ? (
            <Link href="/pi-batch" className={styles.ctaButton}>
              Enroll in PI Batch
            </Link>
          ) : (
            <a href="tel:8299470392" className={styles.ctaButton}>
              Contact Us
            </a>
          )}
        </div>
      </header>

      {/* Mobile Menu Overlay */}
      {isMobile && mobileMenuOpen && !minimal && (
        <div className={styles.mobileMenuOverlay} onClick={() => setMobileMenuOpen(false)}>
          <div className={styles.mobileMenuContent} onClick={(e) => e.stopPropagation()}>
            <div className={styles.mobileMenuHeader}>
              <h3>Menu</h3>
              <button
                className={styles.mobileMenuClose}
                onClick={() => setMobileMenuOpen(false)}
              >
                ✕
              </button>
            </div>
            <nav className={styles.mobileNavList}>
              {navItems.map((item) => (
                <Link
                  key={item.path}
                  href={item.path}
                  className={`${styles.mobileNavItem} ${
                    isActive(item.path) ? styles.mobileNavItemActive : ''
                  } ${item.disabled ? styles.mobileNavItemDisabled : ''}`}
                  onClick={() => setMobileMenuOpen(false)}
                >
                  <span className={styles.mobileNavIcon}>{item.icon}</span>
                  <span className={styles.mobileNavLabel}>{item.label}</span>
                </Link>
              ))}
              <div className={styles.mobileNavDivider}></div>
              <a
                href="tel:8299470392"
                className={styles.mobileNavItem}
                onClick={() => setMobileMenuOpen(false)}
              >
                <span className={styles.mobileNavIcon}>📞</span>
                <span className={styles.mobileNavLabel}>Contact Us</span>
              </a>
            </nav>
          </div>
        </div>
      )}

      <div className={styles.container}>
        {/* Left Sidebar (Desktop Only) */}
        {!isMobile && !minimal && (
          <aside
            className={`${styles.sidebar} ${sidebarOpen ? styles.sidebarOpen : styles.sidebarCollapsed}`}
          >
            <div className={styles.sidebarContent}>
              <nav className={styles.sidebarNav}>
                {navItems.map((item) => (
                  <Link
                    key={item.path}
                    href={item.path}
                    className={`${styles.sidebarItem} ${
                      isActive(item.path) ? styles.sidebarItemActive : ''
                    } ${item.disabled ? styles.sidebarItemDisabled : ''}`}
                  >
                    <span className={styles.sidebarIcon}>{item.icon}</span>
                    {sidebarOpen && (
                      <span className={styles.sidebarLabel}>{item.label}</span>
                    )}
                  </Link>
                ))}
              </nav>

              <div className={styles.sidebarDivider}></div>

              <a
                href="tel:8299470392"
                className={`${styles.sidebarItem} ${styles.sidebarContact}`}
                title="Call us"
              >
                <span className={styles.sidebarIcon}>📞</span>
                {sidebarOpen && (
                  <span className={styles.sidebarLabel}>Contact Us</span>
                )}
              </a>
            </div>

            {/* Sidebar Footer */}
            <div className={styles.sidebarFooter}>
              <button
                className={styles.collapseToggle}
                onClick={() => setSidebarOpen(!sidebarOpen)}
                title={sidebarOpen ? 'Collapse sidebar' : 'Expand sidebar'}
              >
                {sidebarOpen ? '◀' : '▶'}
              </button>
              {sidebarOpen && (
                <div className={styles.sidebarInfo}>
                  <p className={styles.poweredBy}>Powered by IPM Careers</p>
                  <p className={styles.version}>v1.0.0</p>
                </div>
              )}
            </div>
          </aside>
        )}

        {/* Main Content */}
        <main className={`${styles.main} ${!sidebarOpen && !isMobile ? styles.mainExpanded : ''}`}>
          {isCatPage && !router.pathname.startsWith('/xat-') && !['/cat-2026-result', '/mba-college-predictor'].includes(router.pathname) && (
            <div style={{ padding: '12px 16px 0' }}><CatResultBanner src={`banner${router.pathname.replace(/[^a-z0-9]+/gi, '-')}`.slice(0, 60)} /></div>
          )}
          {children}
          {isCatPage && !router.pathname.startsWith('/cat-report') && !router.pathname.startsWith('/xat-report') && router.pathname !== '/mba-application-forms' && !router.pathname.startsWith('/mba-colleges-') && (
            <div style={{ maxWidth: 760, margin: '28px auto 40px', padding: '0 16px' }}>
              <FbbsCard src={`site${router.pathname.replace(/[^a-z0-9]+/gi, '-')}`.slice(0, 60)} />
              <ScalerCard src={`site${router.pathname.replace(/[^a-z0-9]+/gi, '-')}`.slice(0, 60)} style={{ marginTop: 14 }} />
            </div>
          )}
        </main>
        {isCatPage && !router.pathname.startsWith('/mba-colleges-') && !['/mba-application-forms', '/cat-score-calculator', '/cat-percentile-predictor', '/iim-call-predictor', '/cat-2026-analysis', '/xat-score-calculator'].includes(router.pathname) && <CatAlertsBell />}
      </div>
    </div>
  );
};

export default AppShell;
export { AppShell };
