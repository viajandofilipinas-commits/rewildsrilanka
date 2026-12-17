import { useState } from 'react';
import { BrandLogo } from '../components/BrandLogo';

const NAV_ITEMS = [
  { label: 'About', href: '#about' },
  { label: 'Projects', href: '#projects' },
  { label: 'Impact', href: '#impact' },
  { label: 'Volunteer', href: '#volunteer' },
  { label: 'Gallery', href: '#gallery' },
  { label: 'Donate', href: '#donate' },
  { label: 'Updates', href: '#updates' },
];

export function SiteLayout({
  children,
  onOpenVolunteer,
  onOpenDonate,
  onOpenContact,
  onOpenAdmin,
  onNavigateHome,
  settings,
  donationConfig,
}) {
  const [menuOpen, setMenuOpen] = useState(false);

  const handleNavClick = (event, href) => {
    setMenuOpen(false);
    if (onNavigateHome) {
      event.preventDefault();
      onNavigateHome(href);
    }
  };

  const contactEmail = settings?.contactEmail || 'hello@rewildsrilanka.org';
  const contactPhone = settings?.contactPhone || '+94 77 777 1348';
  const address = settings?.address || 'Central Highlands Camp, Sri Lanka';
  const bmacUrl =
    donationConfig?.methods?.bmacUrl || 'https://buymeacoffee.com/rainforestprotectors';
  const showBmac = donationConfig?.methods?.bmacEnabled !== false;

  return (
    <>
      <header className="site-header">
        <div className="container header-inner">
          <a
            href="#top"
            aria-label="Rewild Sri Lanka home"
            onClick={(e) => handleNavClick(e, '#top')}
          >
            <BrandLogo variant="light" />
          </a>

          <nav aria-label="Main navigation">
            <ul className="nav-links">
              {NAV_ITEMS.map((item) => (
                <li key={item.href}>
                  <a href={item.href} onClick={(e) => handleNavClick(e, item.href)}>
                    {item.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>

          <div className="header-actions">
            {showBmac && (
              <a
                href={bmacUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-accent btn-sm"
              >
                ☕ Buy Me a Coffee
              </a>
            )}
            <button
              type="button"
              className="btn btn-outline-dark btn-sm"
              onClick={onOpenDonate}
            >
              Support Us
            </button>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => onOpenVolunteer('Individual')}
            >
              Become a Volunteer
            </button>
          </div>

          <button
            type="button"
            className="mobile-menu-btn"
            aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((open) => !open)}
          >
            {menuOpen ? '✕' : '☰'}
          </button>
        </div>

        <div className={`mobile-drawer ${menuOpen ? 'open' : ''}`}>
          <div className="container">
            <ul>
              {NAV_ITEMS.map((item) => (
                <li key={item.href}>
                  <a href={item.href} onClick={(e) => handleNavClick(e, item.href)}>
                    {item.label}
                  </a>
                </li>
              ))}
            </ul>
            <div style={{ display: 'grid', gap: '0.65rem' }}>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => {
                  setMenuOpen(false);
                  onOpenVolunteer('Individual');
                }}
              >
                Become a Volunteer
              </button>
              <button
                type="button"
                className="btn btn-outline-dark"
                onClick={() => {
                  setMenuOpen(false);
                  onOpenDonate();
                }}
              >
                Support Our Mission
              </button>
              {showBmac && (
                <a
                  href={bmacUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-accent"
                  onClick={() => setMenuOpen(false)}
                >
                  ☕ Buy Me a Coffee
                </a>
              )}
            </div>
          </div>
        </div>
      </header>

      <main id="top">{children}</main>

      <footer className="site-footer">
        <div className="container">
          <div className="footer-grid">
            <div>
              <BrandLogo variant="dark" />
              <p className="footer-mission">
                A community-led mountain reforestation camp in Sri Lanka dedicated to restoring
                native highland forests, watersheds, and biodiversity through shared fieldwork.
              </p>
            </div>

            <div className="footer-col">
              <h4>Explore</h4>
              <ul>
                <li>
                  <a href="#about" onClick={(e) => handleNavClick(e, '#about')}>
                    About the Camp
                  </a>
                </li>
                <li>
                  <a href="#projects" onClick={(e) => handleNavClick(e, '#projects')}>
                    Reforestation Projects
                  </a>
                </li>
                <li>
                  <a href="#impact" onClick={(e) => handleNavClick(e, '#impact')}>
                    Our Impact
                  </a>
                </li>
                <li>
                  <a href="#gallery" onClick={(e) => handleNavClick(e, '#gallery')}>
                    Field Gallery
                  </a>
                </li>
                <li>
                  <a href="#updates" onClick={(e) => handleNavClick(e, '#updates')}>
                    Latest Updates
                  </a>
                </li>
              </ul>
            </div>

            <div className="footer-col">
              <h4>Get Involved</h4>
              <ul>
                <li>
                  <a
                    href="#volunteer"
                    onClick={(e) => {
                      e.preventDefault();
                      onOpenVolunteer('Individual');
                    }}
                  >
                    Volunteer Application
                  </a>
                </li>
                <li>
                  <a
                    href="#donate"
                    onClick={(e) => {
                      e.preventDefault();
                      onOpenDonate();
                    }}
                  >
                    Make a Donation
                  </a>
                </li>
                <li>
                  <a href="#volunteer" onClick={(e) => handleNavClick(e, '#volunteer')}>
                    Schools &amp; Groups
                  </a>
                </li>
                {onOpenContact && (
                  <li>
                    <a
                      href="#contact"
                      onClick={(e) => {
                        e.preventDefault();
                        onOpenContact();
                      }}
                    >
                      Contact Camp Team
                    </a>
                  </li>
                )}
              </ul>
            </div>

            <div className="footer-col">
              <h4>Contact &amp; Channels</h4>
              <ul>
                <li>{address}</li>
                <li>{contactEmail}</li>
                <li>WhatsApp / Phone: {contactPhone}</li>
                <li>Instagram · Facebook · LinkedIn</li>
                {onOpenAdmin && (
                  <li>
                    <a
                      href="#/admin"
                      onClick={(e) => {
                        e.preventDefault();
                        onOpenAdmin();
                      }}
                    >
                      Camp Administration
                    </a>
                  </li>
                )}
              </ul>
            </div>
          </div>

          <div className="footer-bottom">
            <span>© {new Date().getFullYear()} Rewild Sri Lanka. All rights reserved.</span>
            <span>Environmental Conservation &amp; Community Reforestation</span>
          </div>
        </div>
      </footer>
    </>
  );
}
