import { useEffect, useMemo, useState } from 'react';
import {
  CAMP_DAILY_RHYTHM,
  CAMP_FACILITIES,
  DEMO_IMPACT_STATS,
  DONATION_ALLOCATIONS,
  DONATION_AMOUNTS,
  IMAGES,
  IMPACT_PILLARS,
  LATEST_UPDATES,
  STAGE2_GALLERY_ITEMS,
  STAGE2_PROJECTS,
  VOLUNTEER_PROGRAMS,
} from '../data/stage2Data';

const GALLERY_CATEGORIES = ['All', 'Landscapes', 'Volunteers', 'Nursery', 'Reforestation', 'Camp'];

const LKR_DONATION_AMOUNTS = [
  { amount: 2500, impact: 'Supports ~15 native nursery seedlings & compost care (illustrative)' },
  { amount: 5000, impact: 'Helps equip a volunteer team with hand tools & stakes (illustrative)' },
  { amount: 15000, impact: 'Contributes toward restoring a small ridge plot & maintenance (illustrative)' },
  { amount: 30000, impact: 'Supports camp food, tools, and nursery expansion for a week (illustrative)' },
];

export function Stage2HomePage({
  onOpenProjectPage,
  onSelectGalleryIndex,
  onOpenVolunteer,
  onOpenDonate,
  onOpenContact,
  onOpenStatusLookup,
  donationConfig = null,
  projectsData = STAGE2_PROJECTS,
  galleryData = STAGE2_GALLERY_ITEMS,
  impactStatsData = DEMO_IMPACT_STATS,
  updatesData = LATEST_UPDATES,
  heroHeadline = 'Together, We Can Rewild Sri Lanka.',
  heroSlidesOverride = null,
  aboutCampImage = null,
  isLiveApi = false,
}) {
  const [showAllProjects, setShowAllProjects] = useState(false);
  const [galleryFilter, setGalleryFilter] = useState('All');
  const [donationFreq, setDonationFreq] = useState('one-time');
  const [currency, setCurrency] = useState('USD');
  const [selectedAmount, setSelectedAmount] = useState(50);
  const [customAmount, setCustomAmount] = useState('');
  const [heroIndex, setHeroIndex] = useState(0);
  const [portraitSlides, setPortraitSlides] = useState({});

  const heroSlides = useMemo(() => {
    if (Array.isArray(heroSlidesOverride) && heroSlidesOverride.length > 0) {
      return heroSlidesOverride.filter((item) => item?.src);
    }

    const folderSlides = (typeof __HERO_CAROUSEL_FILES__ !== 'undefined' ? __HERO_CAROUSEL_FILES__ : []).map(
      (src, index) => ({
        src,
        alt: `Rewild Sri Lanka highland reforestation scene ${index + 1}`,
      })
    );

    const defaults =
      folderSlides.length > 0
        ? folderSlides
        : [
            {
              src: '/uploads/hero-mountain.jpg',
              alt: 'Misty Sri Lankan central highland mountain forest at sunrise',
            },
            {
              src: '/uploads/project-ridge.jpg',
              alt: 'Regenerating montane cloud forest ridge in Sri Lanka',
            },
            {
              src: '/uploads/volunteers-planting.jpg',
              alt: 'Volunteers planting native tree saplings on a highland slope',
            },
          ];

    const seen = new Set(defaults.map((item) => item.src));
    const extras = (galleryData || [])
      .map((item) => ({
        src: item.imageUrl || item.image,
        alt: item.title || 'Rewild Sri Lanka reforestation photograph',
      }))
      .filter((item) => item.src && !seen.has(item.src) && seen.add(item.src));

    return [...defaults, ...extras];
  }, [galleryData, heroSlidesOverride]);

  useEffect(() => {
    if (heroSlides.length <= 1) return undefined;
    const timer = setInterval(() => {
      setHeroIndex((prev) => (prev + 1) % heroSlides.length);
    }, 5000);
    return () => clearInterval(timer);
  }, [heroSlides.length, heroIndex]);

  const stepHero = (delta) => {
    setHeroIndex((prev) => (prev + delta + heroSlides.length) % heroSlides.length);
  };

  const amountOptions = currency === 'LKR' ? LKR_DONATION_AMOUNTS : DONATION_AMOUNTS;

  const visibleProjects = showAllProjects ? projectsData : projectsData.slice(0, 3);
  const filteredGallery =
    galleryFilter === 'All'
      ? galleryData
      : galleryData.filter((item) => item.category === galleryFilter);

  const activeDonationAmount = customAmount ? Number(customAmount) || 0 : selectedAmount;

  const handleCurrencyChange = (nextCurrency) => {
    setCurrency(nextCurrency);
    setCustomAmount('');
    setSelectedAmount(nextCurrency === 'LKR' ? 5000 : 50);
  };

  const handleDonationSubmit = (event) => {
    event.preventDefault();
    const fallback = currency === 'LKR' ? 5000 : 50;
    onOpenDonate({
      amount: activeDonationAmount > 0 ? activeDonationAmount : fallback,
      currency,
      frequency: donationFreq,
    });
  };

  return (
    <>
      {/* 1. Hero Section */}
      <section className="hero" aria-label="Introduction">
        {heroSlides.map((slide, idx) => {
          const isActive = idx === heroIndex;
          const isPortrait = Boolean(portraitSlides[slide.src]);
          return (
            <div key={slide.src} className={`hero-slide ${isActive ? 'active' : ''}`}>
              {isPortrait && (
                <img
                  className="hero-bg-ambient"
                  src={IMAGES.heroMountain}
                  alt=""
                  aria-hidden="true"
                  decoding="async"
                />
              )}
              <img
                className={`hero-bg ${isActive ? 'active' : ''} ${isPortrait ? 'portrait' : ''}`}
                src={slide.src}
                alt={slide.alt}
                fetchPriority={idx === 0 ? 'high' : undefined}
                decoding="async"
                onLoad={(e) => {
                  const img = e.currentTarget;
                  if (img.naturalHeight > img.naturalWidth) {
                    setPortraitSlides((prev) =>
                      prev[slide.src] ? prev : { ...prev, [slide.src]: true }
                    );
                  }
                }}
              />
            </div>
          );
        })}
        <div className="hero-scrim" />

        {heroSlides.length > 1 && (
          <>
            <button
              type="button"
              className="hero-arrow hero-arrow-prev"
              aria-label="Previous background photo"
              onClick={() => stepHero(-1)}
            >
              ‹
            </button>
            <button
              type="button"
              className="hero-arrow hero-arrow-next"
              aria-label="Next background photo"
              onClick={() => stepHero(1)}
            >
              ›
            </button>
          </>
        )}

        <div className="container hero-content">
          <span className="hero-tag">Central Highlands · Mountain Reforestation Camp</span>
          <h1>{heroHeadline}</h1>
          <p>
            A community-driven highland conservation camp restoring native montane cloud forests,
            protecting mountain watersheds, and welcoming volunteers, schools, and supporters from
            across Sri Lanka and around the world.
          </p>
          <div className="hero-actions">
            <button
              type="button"
              className="btn btn-light"
              onClick={() => onOpenVolunteer('Individual')}
            >
              Become a Volunteer
            </button>
            <a href="#donate" className="btn btn-outline-light">
              Support Our Mission
            </a>
            {donationConfig?.methods?.bmacEnabled !== false && (
              <a
                href={
                  donationConfig?.methods?.bmacUrl ||
                  'https://buymeacoffee.com/rainforestprotectors'
                }
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-accent"
              >
                ☕ Buy Me a Coffee
              </a>
            )}
          </div>
        </div>

        {heroSlides.length > 1 && (
          <div className="hero-dots" role="tablist" aria-label="Hero background slides">
            {heroSlides.map((slide, idx) => (
              <button
                key={`${slide.src}-dot`}
                type="button"
                role="tab"
                aria-selected={idx === heroIndex}
                aria-label={`Show photo ${idx + 1}`}
                className={`hero-dot ${idx === heroIndex ? 'active' : ''}`}
                onClick={() => setHeroIndex(idx)}
              />
            ))}
          </div>
        )}
      </section>

      {/* 2. About the Camp (Stage 2 expanded camp story & daily life) */}
      <section id="about" className="section">
        <div className="container">
          <div className="about-grid">
            <div className="about-media">
              <img
                src={aboutCampImage || IMAGES.aboutCamp}
                alt="Rewild Sri Lanka mountain reforestation camp surrounded by highland trees"
                loading="lazy"
                decoding="async"
              />
              <div className="about-caption-card">
                <span>
                  <strong>Highland Basecamp</strong> · Nursery, tool hub &amp; volunteer lodging
                </span>
                <span className="demo-pill">Placeholder Visual</span>
              </div>
            </div>

            <div className="about-copy">
              <div className="eyebrow">About the Camp</div>
              <h2>Living &amp; Working to Restore Sri Lanka&apos;s Mountain Forests</h2>
              <p>
                Sri Lanka&apos;s central highlands act as the island&apos;s natural water tower—feeding
                major rivers while sheltering endemic trees, birds, and amphibians found nowhere
                else on Earth. Years of hillside clearing, fire-prone invasive grass, and soil
                erosion have broken up these vital forest corridors.
              </p>
              <p>
                Rewild Sri Lanka operates a practical, low-impact mountain basecamp where visiting
                volunteers, local students, and conservation coordinators work side by side. Every
                stage—from wild seed collection and biodegradable nursery potting to wet-season
                planting and mulching—takes place right on the mountain.
              </p>

              <div className="about-pillars">
                {CAMP_FACILITIES.map((facility) => (
                  <div key={facility.title} className="pillar-card">
                    <h3>{facility.title}</h3>
                    <p>{facility.detail}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="camp-rhythm-box">
            <div className="camp-rhythm-head">
              <div>
                <div className="eyebrow">Daily Field Rhythm</div>
                <h3>What a Typical Camp Day Looks Like</h3>
              </div>
              <span className="demo-pill">Sample Schedule · Finalized in Camp Guide</span>
            </div>
            <div className="rhythm-grid">
              {CAMP_DAILY_RHYTHM.map((slot) => (
                <div key={slot.time} className="rhythm-card">
                  <span className="rhythm-time">{slot.time}</span>
                  <h4>{slot.title}</h4>
                  <p>{slot.detail}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 3. Our Reforestation Projects (with links to dedicated Public Project Detail pages) */}
      <section id="projects" className="section section-muted">
        <div className="container">
          <div className="section-head">
            <div>
              <div className="eyebrow">Our Reforestation Projects</div>
              <h2>Mountain Sections Under Restoration</h2>
              <p className="section-lead">
                The mountain is divided into dedicated ecological zones—each managed as an
                independent project with its own species mix, progress record, and public page.
              </p>
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem', alignItems: 'center' }}>
              <span className="demo-pill">
                {isLiveApi ? 'Live Camp Records' : 'Demonstration Sections'}
              </span>
              <button
                type="button"
                className="btn btn-outline-dark btn-sm"
                onClick={() => setShowAllProjects((prev) => !prev)}
              >
                {showAllProjects
                  ? 'Show Featured (3)'
                  : `View All Projects (${projectsData.length})`}
              </button>
            </div>
          </div>

          <div className={`projects-grid ${showAllProjects ? 'expanded' : ''}`}>
            {visibleProjects.map((project) => {
              const projectKey = project.slug || project.id;
              return (
                <article key={projectKey} className="project-card">
                  <div className="project-image-wrap">
                    <img
                      src={project.coverImage || project.image}
                      alt={project.name}
                      loading="lazy"
                      decoding="async"
                    />
                    <span
                      className={`status-badge ${
                        project.status === 'Planning' ? 'planning' : ''
                      }`}
                    >
                      {project.status}
                    </span>
                  </div>

                  <div className="project-body">
                    <div className="project-location">{project.location}</div>
                    <h3>{project.name}</h3>
                    <p>{project.shortDescription}</p>

                    <div className="project-meta-row">
                      <span>
                        <strong>{project.treesPlanted.toLocaleString()}</strong> /{' '}
                        {project.targetTrees.toLocaleString()} trees
                      </span>
                      <strong>{project.progress}%</strong>
                    </div>
                    <div className="progress-track" aria-label={`${project.progress}% progress`}>
                      <div
                        className="progress-fill"
                        style={{ width: `${project.progress}%` }}
                      />
                    </div>

                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      onClick={() => onOpenProjectPage(projectKey)}
                    >
                      View Project Details →
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* 4. Our Impact (Stage 2 expanded with methodology pillars) */}
      <section id="impact" className="section section-forest">
        <div className="container">
          <div className="section-head">
            <div>
              <div className="eyebrow">Our Impact</div>
              <h2>Measurable Conservation Progress</h2>
              <p className="section-lead">
                Our goal is long-term ecological recovery, not just planting numbers. Below are
                illustrative metrics showing how section progress will be tracked transparently.
              </p>
            </div>
            <span className="demo-pill">
              {isLiveApi ? 'Synced With Camp Records' : 'Illustrative Demonstration Figures'}
            </span>
          </div>

          <div className="impact-grid">
            {impactStatsData.map((stat) => (
              <div key={stat.id} className="impact-card">
                <span className="impact-value">{stat.value}</span>
                <span className="impact-label">{stat.label}</span>
                <span className="impact-note">{stat.note}</span>
              </div>
            ))}
          </div>

          <div className="impact-pillars-grid">
            {IMPACT_PILLARS.map((pillar) => (
              <div key={pillar.title} className="impact-pillar-card">
                <h3>{pillar.title}</h3>
                <p>{pillar.detail}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 5. Volunteer Opportunities */}
      <section id="volunteer" className="section">
        <div className="container">
          <div className="section-head">
            <div>
              <div className="eyebrow">Volunteer Opportunities</div>
              <h2>Participate as an Individual, School, or Group</h2>
              <p className="section-lead">
                Whether you stay for a hands-on week or organize an educational group visit, your
                work strengthens the nursery and accelerates mountain canopy recovery.
              </p>
            </div>
          </div>

          <div className="volunteer-grid">
            {VOLUNTEER_PROGRAMS.map((program) => (
              <article key={program.id} className="volunteer-card">
                <span className="program-tag">{program.tag}</span>
                <h3>{program.title}</h3>
                <p>{program.description}</p>
                <ul className="volunteer-list">
                  {program.highlights.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
                <button
                  type="button"
                  className="btn btn-outline-dark btn-sm"
                  onClick={() => onOpenVolunteer(program.title)}
                >
                  Select Program
                </button>
              </article>
            ))}
          </div>

          <div className="volunteer-cta-bar">
            <div>
              <h3>Ready to join fieldwork in Sri Lanka&apos;s highlands?</h3>
              <p>
                Submit a volunteer application or send a quick question to our coordinators.
              </p>
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem' }}>
              {onOpenStatusLookup && (
                <button
                  type="button"
                  className="btn btn-outline-dark"
                  onClick={onOpenStatusLookup}
                >
                  Check Application Status
                </button>
              )}
              {onOpenContact && (
                <button
                  type="button"
                  className="btn btn-outline-dark"
                  onClick={onOpenContact}
                >
                  Ask a Question
                </button>
              )}
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => onOpenVolunteer('Individual')}
              >
                Apply to Volunteer
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 6. Gallery */}
      <section id="gallery" className="section section-muted">
        <div className="container">
          <div className="section-head">
            <div>
              <div className="eyebrow">Field Gallery</div>
              <h2>Life, Nurseries &amp; Restoration on the Mountain</h2>
              <p className="section-lead">
                Click any photograph to view full screen and step through mountain scenes. Final
                approved camp photos will replace placeholder imagery here.
              </p>
            </div>

            <div className="gallery-filters" role="group" aria-label="Filter gallery">
              {GALLERY_CATEGORIES.map((category) => (
                <button
                  key={category}
                  type="button"
                  className={`filter-chip ${galleryFilter === category ? 'active' : ''}`}
                  onClick={() => setGalleryFilter(category)}
                >
                  {category}
                </button>
              ))}
            </div>
          </div>

          <div className="gallery-grid">
            {filteredGallery.map((item) => {
              const itemKey = item._id || item.id;
              const globalIndex = galleryData.findIndex((g) => (g._id || g.id) === itemKey);
              return (
                <button
                  key={itemKey}
                  type="button"
                  className="gallery-item"
                  onClick={() => onSelectGalleryIndex(globalIndex)}
                >
                  <img
                    src={item.imageUrl || item.image}
                    alt={item.title}
                    loading="lazy"
                    decoding="async"
                  />
                  <div className="gallery-overlay">
                    <span>
                      {item.category} · {item.section}
                    </span>
                    <strong>{item.title}</strong>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* 7. Donations */}
      <section id="donate" className="section">
        <div className="container donation-layout">
          <div>
            <div className="eyebrow">Support Our Mission</div>
            <h2
              style={{
                margin: '0 0 0.75rem',
                fontSize: 'clamp(1.8rem, 3vw, 2.35rem)',
                lineHeight: 1.2,
                color: 'var(--forest-deep)',
              }}
            >
              Where Every Contribution Goes on the Mountain
            </h2>
            <p className="section-lead">
              Financial contributions sustain the native seed nursery, supply durable field tools,
              and keep volunteer facilities welcoming and operational across every planting season.
            </p>

            <div className="allocation-list">
              {DONATION_ALLOCATIONS.map((item) => (
                <div key={item.title} className="allocation-item">
                  <h3>{item.title}</h3>
                  <p>{item.detail}</p>
                </div>
              ))}
            </div>
          </div>

          <form className="donation-card" onSubmit={handleDonationSubmit}>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: '0.5rem',
                flexWrap: 'wrap',
                marginBottom: '1rem',
              }}
            >
              <strong style={{ fontSize: '1.15rem', color: 'var(--forest-deep)' }}>
                Choose Your Contribution
              </strong>
              {donationConfig ? (
                <div className="gallery-filters" role="group" aria-label="Currency">
                  {['USD', 'LKR'].map((cur) => (
                    <button
                      key={cur}
                      type="button"
                      className={`filter-chip ${currency === cur ? 'active' : ''}`}
                      onClick={() => handleCurrencyChange(cur)}
                    >
                      {cur}
                    </button>
                  ))}
                </div>
              ) : (
                <span className="demo-pill">Direct Support</span>
              )}
            </div>

            <div className="freq-toggle" role="group" aria-label="Donation frequency">
              <button
                type="button"
                className={`freq-btn ${donationFreq === 'one-time' ? 'active' : ''}`}
                onClick={() => setDonationFreq('one-time')}
              >
                One-Time Donation
              </button>
              <button
                type="button"
                className={`freq-btn ${donationFreq === 'monthly' ? 'active' : ''}`}
                onClick={() => setDonationFreq('monthly')}
              >
                Monthly (Future)
              </button>
            </div>

            <div className="amount-grid">
              {amountOptions.map((opt) => {
                const isSelected = !customAmount && selectedAmount === opt.amount;
                return (
                  <button
                    key={opt.amount}
                    type="button"
                    className={`amount-btn ${isSelected ? 'active' : ''}`}
                    onClick={() => {
                      setSelectedAmount(opt.amount);
                      setCustomAmount('');
                    }}
                  >
                    {currency === 'LKR'
                      ? `LKR ${opt.amount.toLocaleString()}`
                      : `$${opt.amount} USD`}
                    <span>{opt.impact}</span>
                  </button>
                );
              })}
            </div>

            <div className="custom-amount-wrap">
              <label htmlFor="custom-donation-s2">Or enter a custom amount ({currency})</label>
              <div className="custom-input-row">
                <span>{currency === 'LKR' ? 'LKR' : '$'}</span>
                <input
                  id="custom-donation-s2"
                  type="number"
                  min={currency === 'LKR' ? 500 : 5}
                  step="1"
                  placeholder="Enter custom amount"
                  value={customAmount}
                  onChange={(e) => setCustomAmount(e.target.value)}
                />
              </div>
            </div>

            <button type="submit" className="btn btn-accent" style={{ width: '100%' }}>
              Make a Donation
            </button>

            {donationConfig?.methods?.bmacEnabled !== false && (
              <a
                href={
                  donationConfig?.methods?.bmacUrl ||
                  'https://buymeacoffee.com/rainforestprotectors'
                }
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-outline-dark"
                style={{ width: '100%', marginTop: '0.65rem' }}
              >
                ☕ Support on Buy Me a Coffee →
              </a>
            )}

            <p className="donation-notice">
              {donationConfig?.configured ? (
                <>
                  <strong>{donationConfig.provider}:</strong> Secure hosted checkout (
                  {donationConfig.mode}). Contributions are confirmed only after gateway
                  verification.
                </>
              ) : (
                <>
                  Choose <strong>Buy Me a Coffee</strong>, <strong>PayPal</strong>, or{' '}
                  <strong>Bank Transfer</strong> in the next step to complete your contribution.
                </>
              )}
            </p>
          </form>
        </div>
      </section>

      {/* 8. Latest Updates */}
      <section id="updates" className="section section-muted">
        <div className="container">
          <div className="section-head">
            <div>
              <div className="eyebrow">Latest Updates</div>
              <h2>Field Notes &amp; Camp Announcements</h2>
              <p className="section-lead">
                Follow seasonal nursery milestones, volunteer workshops, and section restoration
                progress.
              </p>
            </div>
            <span className="demo-pill">Sample Updates</span>
          </div>

          <div className="updates-grid">
            {updatesData.map((update, idx) => (
              <article key={update.id || update._id || idx} className="update-card">
                <img src={update.image} alt={update.title} loading="lazy" decoding="async" />
                <div className="update-body">
                  <div className="update-meta">
                    {update.category} · {update.date}
                  </div>
                  <h3>{update.title}</h3>
                  <p>{update.excerpt}</p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}

