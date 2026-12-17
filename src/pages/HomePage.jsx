import { useState } from 'react';
import {
  DEMO_IMPACT_STATS,
  DEMO_PROJECTS,
  DONATION_ALLOCATIONS,
  DONATION_AMOUNTS,
  GALLERY_ITEMS,
  IMAGES,
  LATEST_UPDATES,
  VOLUNTEER_PROGRAMS,
} from '../data/demoData';

const GALLERY_CATEGORIES = ['All', 'Landscapes', 'Volunteers', 'Nursery', 'Reforestation', 'Camp'];

export function HomePage({
  onSelectProject,
  onSelectGalleryItem,
  onOpenVolunteer,
  onOpenDonate,
}) {
  const [showAllProjects, setShowAllProjects] = useState(false);
  const [galleryFilter, setGalleryFilter] = useState('All');
  const [donationFreq, setDonationFreq] = useState('one-time');
  const [selectedAmount, setSelectedAmount] = useState(50);
  const [customAmount, setCustomAmount] = useState('');

  const visibleProjects = showAllProjects ? DEMO_PROJECTS : DEMO_PROJECTS.slice(0, 3);
  const filteredGallery =
    galleryFilter === 'All'
      ? GALLERY_ITEMS
      : GALLERY_ITEMS.filter((item) => item.category === galleryFilter);

  const activeDonationAmount = customAmount ? Number(customAmount) || 0 : selectedAmount;

  const handleDonationSubmit = (event) => {
    event.preventDefault();
    onOpenDonate({
      amount: activeDonationAmount > 0 ? activeDonationAmount : 50,
      frequency: donationFreq,
    });
  };

  return (
    <>
      {/* 1. Hero Section */}
      <section className="hero" aria-label="Introduction">
        <img
          className="hero-bg"
          src={IMAGES.heroMountain}
          alt="Misty Sri Lankan central highland mountain forest at sunrise"
        />
        <div className="hero-scrim" />
        <div className="container hero-content">
          <span className="hero-tag">Central Highlands · Mountain Reforestation Camp</span>
          <h1>Together, We Can Rewild Sri Lanka.</h1>
          <p>
            Join our mountain conservation camp to restore degraded highland slopes, cultivate
            native tree nurseries, and protect vital Sri Lankan watersheds alongside local
            communities and fellow volunteers.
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
          </div>
        </div>
      </section>

      {/* 2. About the Camp */}
      <section id="about" className="section">
        <div className="container about-grid">
          <div className="about-media">
            <img
              src={IMAGES.aboutCamp}
              alt="Rewild Sri Lanka mountain reforestation camp surrounded by highland trees"
            />
            <div className="about-caption-card">
              <span>
                <strong>Highland Basecamp</strong> · Field operations, seedling nursery &amp;
                volunteer lodging
              </span>
              <span className="demo-pill">Concept Visual</span>
            </div>
          </div>

          <div className="about-copy">
            <div className="eyebrow">About the Camp</div>
            <h2>Restoring Mountain Ecosystems One Section at a Time</h2>
            <p>
              Sri Lanka&apos;s central mountains are home to rare cloud forests and headwater
              streams that sustain biodiversity and downstream communities. Decades of clearing,
              erosion, and invasive grasses have fragmented these slopes—leaving soils vulnerable
              during intense monsoon rains.
            </p>
            <p>
              Rewild Sri Lanka exists to bridge dedicated conservation fieldwork with open
              community participation. From our highland camp, volunteers, schools, and local
              stewards grow native saplings from wild-collected seed and guide each mountain
              section back toward self-sustaining forest cover.
            </p>

            <div className="about-pillars">
              <div className="pillar-card">
                <h3>Native Seed Propagation</h3>
                <p>Growing highland tree species adapted to local elevation, wind, and soil.</p>
              </div>
              <div className="pillar-card">
                <h3>Watershed Protection</h3>
                <p>Rebuilding streamside buffers that filter runoff and safeguard mountain springs.</p>
              </div>
              <div className="pillar-card">
                <h3>Hands-On Community</h3>
                <p>Welcoming individuals, schools, and partner groups for meaningful field stays.</p>
              </div>
              <div className="pillar-card">
                <h3>Long-Term Stewardship</h3>
                <p>Tracking sapling survival with ongoing mulching, clearing, and seasonal care.</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. Our Reforestation Projects */}
      <section id="projects" className="section section-muted">
        <div className="container">
          <div className="section-head">
            <div>
              <div className="eyebrow">Our Reforestation Projects</div>
              <h2>Mountain Sections Under Restoration</h2>
              <p className="section-lead">
                Our hillside is divided into distinct ecological sections, each managed with its
                own native planting plan, species mix, and progress tracking.
              </p>
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem', alignItems: 'center' }}>
              <span className="demo-pill">Demonstration Project Data</span>
              <button
                type="button"
                className="btn btn-outline-dark btn-sm"
                onClick={() => setShowAllProjects((prev) => !prev)}
              >
                {showAllProjects ? 'Show Featured (3)' : `View All Projects (${DEMO_PROJECTS.length})`}
              </button>
            </div>
          </div>

          <div className={`projects-grid ${showAllProjects ? 'expanded' : ''}`}>
            {visibleProjects.map((project) => (
              <article key={project.id} className="project-card">
                <div className="project-image-wrap">
                  <img src={project.image} alt={project.name} />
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
                      {project.targetTrees.toLocaleString()} trees (demo)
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
                    className="btn btn-outline-dark btn-sm"
                    onClick={() => onSelectProject(project)}
                  >
                    Inspect Section Preview
                  </button>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* 4. Our Impact */}
      <section id="impact" className="section section-forest">
        <div className="container">
          <div className="section-head">
            <div>
              <div className="eyebrow">Our Impact</div>
              <h2>Measurable Conservation Progress</h2>
              <p className="section-lead">
                Transparent reporting sits at the heart of our camp. These illustrative metrics
                preview how verified field records will be shared openly.
              </p>
            </div>
            <span className="demo-pill">Illustrative Demonstration Figures</span>
          </div>

          <div className="impact-grid">
            {DEMO_IMPACT_STATS.map((stat) => (
              <div key={stat.id} className="impact-card">
                <span className="impact-value">{stat.value}</span>
                <span className="impact-label">{stat.label}</span>
                <span className="impact-note">{stat.note}</span>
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
              <h2>Ways to Join the Work on the Mountain</h2>
              <p className="section-lead">
                Whether you travel solo for two weeks or organize a school field trip, your time in
                the nursery and on the slopes directly accelerates forest recovery.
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
              <h3>Ready to get your hands in highland soil?</h3>
              <p>
                Preview the volunteer application flow for individuals, groups, schools, or
                organizations.
              </p>
            </div>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => onOpenVolunteer('Individual')}
            >
              Apply to Volunteer
            </button>
          </div>
        </div>
      </section>

      {/* 6. Gallery */}
      <section id="gallery" className="section section-muted">
        <div className="container">
          <div className="section-head">
            <div>
              <div className="eyebrow">Field Gallery</div>
              <h2>Life &amp; Restoration Across the Camp</h2>
              <p className="section-lead">
                Snapshots of Sri Lankan mountain landscapes, nurseries, and community planting
                activities across the camp.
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
            {filteredGallery.map((item) => (
              <button
                key={item.id}
                type="button"
                className="gallery-item"
                onClick={() => onSelectGalleryItem(item)}
              >
                <img src={item.image} alt={item.title} />
                <div className="gallery-overlay">
                  <span>{item.category}</span>
                  <strong>{item.title}</strong>
                </div>
              </button>
            ))}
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
              How Financial Contributions Keep the Forest Growing
            </h2>
            <p className="section-lead">
              Every contribution helps maintain camp operations, supply native seedlings, and keep
              volunteer programs accessible and effective throughout Sri Lanka&apos;s planting
              seasons.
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
                marginBottom: '1rem',
              }}
            >
              <strong style={{ fontSize: '1.15rem', color: 'var(--forest-deep)' }}>
                Choose Your Contribution
              </strong>
              <span className="demo-pill">Direct Support</span>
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
              {DONATION_AMOUNTS.map((opt) => {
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
                    ${opt.amount} USD
                    <span>{opt.impact}</span>
                  </button>
                );
              })}
            </div>

            <div className="custom-amount-wrap">
              <label htmlFor="custom-donation">Or enter a custom amount (USD)</label>
              <div className="custom-input-row">
                <span>$</span>
                <input
                  id="custom-donation"
                  type="number"
                  min="5"
                  step="1"
                  placeholder="Enter custom amount"
                  value={customAmount}
                  onChange={(e) => setCustomAmount(e.target.value)}
                />
              </div>
            </div>

            <button
              type="submit"
              className="btn btn-accent"
              style={{ width: '100%' }}
            >
              Make a Donation
            </button>

            <p className="donation-notice">
              <strong>Note:</strong> Online payment processing is not active yet. No card details
              are collected and no donation is processed here.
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
            {LATEST_UPDATES.map((update) => (
              <article key={update.id} className="update-card">
                <img src={update.image} alt={update.title} />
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

