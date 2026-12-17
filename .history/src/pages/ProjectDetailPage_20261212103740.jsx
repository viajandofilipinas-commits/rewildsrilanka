import { useEffect, useState } from 'react';
import { STAGE2_PROJECTS } from '../data/stage2Data';

export function ProjectDetailPage({
  project,
  allProjects = STAGE2_PROJECTS,
  onBackHome,
  onSelectProject,
  onOpenVolunteer,
  onOpenDonate,
}) {
  const mainImg = project.coverImage || project.image;
  const photos = project.additionalImages?.length
    ? project.additionalImages
    : [{ src: mainImg, caption: project.shortDescription }];
  const [activePhotoIndex, setActivePhotoIndex] = useState(0);

  useEffect(() => {
    setActivePhotoIndex(0);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [project.slug, project.id]);

  const activePhoto = photos[activePhotoIndex] || photos[0];
  const currentKey = project.slug || project.id;
  const otherProjects = allProjects
    .filter((p) => (p.slug || p.id) !== currentKey)
    .slice(0, 3);

  return (
    <article className="section" style={{ paddingTop: '2.5rem' }}>
      <div className="container">
        <div className="detail-breadcrumb">
          <button
            type="button"
            className="btn btn-outline-dark btn-sm"
            onClick={() => onBackHome('#projects')}
          >
            ← Back to Reforestation Projects
          </button>
          <span className="demo-pill">Mountain Section Profile · Sample Data</span>
        </div>

        <header className="detail-header">
          <div className="eyebrow">{project.location}</div>
          <h1>{project.name}</h1>
          <p className="section-lead">{project.shortDescription}</p>
        </header>

        <div className="detail-layout">
          <div>
            <div className="detail-main-media">
              <img src={activePhoto.src} alt={activePhoto.caption} />
              <span
                className={`status-badge ${project.status === 'Planning' ? 'planning' : ''}`}
              >
                {project.status}
              </span>
            </div>
            <p className="detail-photo-caption">{activePhoto.caption}</p>

            {photos.length > 1 && (
              <div className="detail-thumbs" role="group" aria-label="Project photographs">
                {photos.map((photo, idx) => (
                  <button
                    key={`${project.id}-thumb-${idx}`}
                    type="button"
                    className={`detail-thumb-btn ${idx === activePhotoIndex ? 'active' : ''}`}
                    onClick={() => setActivePhotoIndex(idx)}
                  >
                    <img src={photo.src} alt={photo.caption} />
                  </button>
                ))}
              </div>
            )}

            <div className="detail-block">
              <h2>Ecological Context &amp; Restoration Approach</h2>
              <p>{project.fullDescription}</p>
            </div>

            <div className="detail-block">
              <h2>Section Objectives</h2>
              <ul className="detail-objectives">
                {project.objectives.map((objective) => (
                  <li key={objective}>{objective}</li>
                ))}
              </ul>
            </div>

            <div className="detail-block">
              <h2>Activities &amp; Field Updates</h2>
              <div className="timeline-list">
                {(project.updates || []).length === 0 ? (
                  <p style={{ color: 'var(--text-muted)' }}>No field updates posted yet.</p>
                ) : (
                  project.updates.map((upd, idx) => (
                    <div key={`${upd.title}-${idx}`} className="timeline-item">
                      <span className="timeline-date">{upd.date}</span>
                      <h3>{upd.title}</h3>
                      <p>{upd.note}</p>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>

          <aside className="detail-sidebar">
            <div className="detail-stat-card">
              <h3>Section Progress</h3>
              <div className="project-meta-row" style={{ marginTop: '0.85rem' }}>
                <span>
                  <strong>{project.treesPlanted.toLocaleString()}</strong> /{' '}
                  {project.targetTrees.toLocaleString()} trees (demo)
                </span>
                <strong>{project.progress}%</strong>
              </div>
              <div className="progress-track">
                <div className="progress-fill" style={{ width: `${project.progress}%` }} />
              </div>

              <dl className="detail-specs">
                <div>
                  <dt>Current Status</dt>
                  <dd>{project.status}</dd>
                </div>
                <div>
                  <dt>Restored Area</dt>
                  <dd>{project.area} (demo)</dd>
                </div>
                <div>
                  <dt>Start Date</dt>
                  <dd>{project.startDate}</dd>
                </div>
                <div>
                  <dt>Volunteers Involved</dt>
                  <dd>{project.volunteersCount} (demo)</dd>
                </div>
              </dl>

              <div className="detail-cta-stack">
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => onOpenVolunteer('Individual')}
                >
                  Volunteer for This Section
                </button>
                <button
                  type="button"
                  className="btn btn-accent"
                  onClick={() => onOpenDonate({ amount: 50, frequency: 'one-time' })}
                >
                  Support This Section
                </button>
              </div>
            </div>

            <div className="detail-stat-card">
              <h3>Native Species Mix</h3>
              <div className="species-tags">
                {project.species.map((sp) => (
                  <span key={sp} className="species-tag">
                    {sp}
                  </span>
                ))}
              </div>
            </div>
          </aside>
        </div>

        <section className="detail-more-sections">
          <div className="section-head" style={{ marginBottom: '1.5rem' }}>
            <div>
              <div className="eyebrow">Explore Other Mountain Sections</div>
              <h2>Continue Viewing Projects</h2>
            </div>
          </div>
          <div className="projects-grid">
            {otherProjects.map((item) => {
              const key = item.slug || item.id;
              return (
                <article key={key} className="project-card">
                  <div className="project-image-wrap">
                    <img
                      src={item.coverImage || item.image}
                      alt={item.name}
                      loading="lazy"
                      decoding="async"
                    />
                    <span
                      className={`status-badge ${item.status === 'Planning' ? 'planning' : ''}`}
                    >
                      {item.status}
                    </span>
                  </div>
                  <div className="project-body">
                    <div className="project-location">{item.location}</div>
                    <h3>{item.name}</h3>
                    <p>{item.shortDescription}</p>
                    <button
                      type="button"
                      className="btn btn-outline-dark btn-sm"
                      onClick={() => onSelectProject(key)}
                    >
                      View Project Page →
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      </div>
    </article>
  );
}

