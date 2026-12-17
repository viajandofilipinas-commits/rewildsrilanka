import { useEffect, useState } from 'react';
import { SiteLayout } from '../layouts/SiteLayout';
import { Stage2HomePage } from '../pages/Stage2HomePage';
import { ProjectDetailPage } from '../pages/ProjectDetailPage';
import { Modal } from '../components/Modal';
import { STAGE2_GALLERY_ITEMS, STAGE2_PROJECTS } from '../data/stage2Data';

function getProjectIdFromHash() {
  const hash = window.location.hash;
  if (hash.startsWith('#/projects/')) {
    return hash.replace('#/projects/', '');
  }
  return null;
}

export default function Stage2App() {
  const [activeProjectId, setActiveProjectId] = useState(getProjectIdFromHash);
  const [galleryIndex, setGalleryIndex] = useState(null);
  const [volunteerModal, setVolunteerModal] = useState({ open: false, program: 'Individual' });
  const [volunteerPreviewSubmitted, setVolunteerPreviewSubmitted] = useState(false);
  const [appType, setAppType] = useState('Individual');
  const [donateModal, setDonateModal] = useState(null);

  useEffect(() => {
    const onHashChange = () => setActiveProjectId(getProjectIdFromHash());
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const activeProject = STAGE2_PROJECTS.find((p) => p.id === activeProjectId) || null;
  const activeGalleryItem =
    galleryIndex !== null ? STAGE2_GALLERY_ITEMS[galleryIndex] || null : null;

  const openProjectPage = (projectId) => {
    window.location.hash = `#/projects/${projectId}`;
    setActiveProjectId(projectId);
  };

  const navigateHome = (sectionHash = '#top') => {
    if (window.location.hash.startsWith('#/projects/')) {
      window.location.hash = '';
    }
    setActiveProjectId(null);
    requestAnimationFrame(() => {
      if (sectionHash && sectionHash !== '#top') {
        const el = document.querySelector(sectionHash);
        if (el) el.scrollIntoView({ behavior: 'smooth' });
      } else {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    });
  };

  const openVolunteer = (programName = 'Individual') => {
    const mappedType = programName.includes('School')
      ? 'School / Educational Institution'
      : programName.includes('Group') || programName.includes('Corporate')
        ? 'Group'
        : 'Individual';
    setAppType(mappedType);
    setVolunteerPreviewSubmitted(false);
    setVolunteerModal({ open: true, program: programName });
  };

  const openDonate = (selection = { amount: 50, frequency: 'one-time' }) => {
    setDonateModal(selection);
  };

  const stepGallery = (delta) => {
    if (galleryIndex === null) return;
    const total = STAGE2_GALLERY_ITEMS.length;
    setGalleryIndex((galleryIndex + delta + total) % total);
  };

  const isGroupType = appType !== 'Individual';

  return (
    <SiteLayout
      onOpenVolunteer={openVolunteer}
      onOpenDonate={() => openDonate({ amount: 50, frequency: 'one-time' })}
      onNavigateHome={navigateHome}
    >
      {activeProject ? (
        <ProjectDetailPage
          project={activeProject}
          onBackHome={navigateHome}
          onSelectProject={openProjectPage}
          onOpenVolunteer={openVolunteer}
          onOpenDonate={openDonate}
        />
      ) : (
        <Stage2HomePage
          onOpenProjectPage={openProjectPage}
          onSelectGalleryIndex={setGalleryIndex}
          onOpenVolunteer={openVolunteer}
          onOpenDonate={openDonate}
        />
      )}

      {/* Gallery Lightbox Modal with Prev / Next */}
      <Modal
        isOpen={Boolean(activeGalleryItem)}
        onClose={() => setGalleryIndex(null)}
        title={activeGalleryItem?.title || ''}
        eyebrow={
          activeGalleryItem
            ? `${activeGalleryItem.category} · ${activeGalleryItem.section}`
            : ''
        }
      >
        {activeGalleryItem && (
          <div>
            <img
              className="modal-hero-img"
              src={activeGalleryItem.image}
              alt={activeGalleryItem.title}
            />
            <p style={{ margin: '0 0 1rem', color: 'var(--text-muted)' }}>
              {activeGalleryItem.caption}
            </p>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <button
                type="button"
                className="btn btn-outline-dark btn-sm"
                onClick={() => stepGallery(-1)}
              >
                ← Previous
              </button>
              <span style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>
                {galleryIndex + 1} / {STAGE2_GALLERY_ITEMS.length}
              </span>
              <button
                type="button"
                className="btn btn-outline-dark btn-sm"
                onClick={() => stepGallery(1)}
              >
                Next →
              </button>
            </div>
          </div>
        )}
      </Modal>

      {/* Volunteer Application Preview Modal */}
      <Modal
        isOpen={volunteerModal.open}
        onClose={() => setVolunteerModal({ open: false, program: 'Individual' })}
        title="Volunteer Application"
        eyebrow="Rewild Sri Lanka Camp"
      >
        {volunteerPreviewSubmitted ? (
          <div>
            <p style={{ marginTop: 0, color: 'var(--text-main)' }}>
              Thank you for reviewing the <strong>Rewild Sri Lanka</strong> volunteer application
              form.
            </p>
            <p className="donation-notice">
              <strong>Online submissions are not active yet:</strong> No personal details were
              stored or emailed. Please contact our camp team directly to coordinate dates.
            </p>
            <div style={{ marginTop: '1.25rem', display: 'flex', justifyContent: 'flex-end' }}>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => setVolunteerModal({ open: false, program: 'Individual' })}
              >
                Close
              </button>
            </div>
          </div>
        ) : (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setVolunteerPreviewSubmitted(true);
            }}
          >
            <p style={{ marginTop: 0, color: 'var(--text-muted)', fontSize: '0.92rem' }}>
              Application preview for individuals, groups, schools, and organizations. Online
              intake is currently disabled.
            </p>

            <div className="form-grid">
              <div className="form-field full">
                <label htmlFor="s2-app-type">Application Type</label>
                <select
                  id="s2-app-type"
                  value={appType}
                  onChange={(e) => setAppType(e.target.value)}
                >
                  <option value="Individual">Individual</option>
                  <option value="Group">Group</option>
                  <option value="School / Educational Institution">
                    School / Educational Institution
                  </option>
                  <option value="Organization">Organization</option>
                </select>
              </div>

              <div className="form-field">
                <label htmlFor="s2-full-name">Full Name</label>
                <input id="s2-full-name" type="text" placeholder="Amaya Perera" required />
              </div>

              <div className="form-field">
                <label htmlFor="s2-email">Email</label>
                <input id="s2-email" type="email" placeholder="you@example.com" required />
              </div>

              {isGroupType && (
                <>
                  <div className="form-field">
                    <label htmlFor="s2-org-name">Group / Institution Name</label>
                    <input id="s2-org-name" type="text" placeholder="Hillside Nature Club" />
                  </div>
                  <div className="form-field">
                    <label htmlFor="s2-participants">Number of Participants</label>
                    <input id="s2-participants" type="number" min="2" defaultValue="8" />
                  </div>
                </>
              )}

              <div className="form-field">
                <label htmlFor="s2-arrival">Preferred Arrival Date</label>
                <input id="s2-arrival" type="date" />
              </div>

              <div className="form-field">
                <label htmlFor="s2-duration">Expected Duration</label>
                <select id="s2-duration" defaultValue="2 weeks">
                  <option value="1 week">1 week</option>
                  <option value="2 weeks">2 weeks</option>
                  <option value="1 month">1 month</option>
                  <option value="Custom">Custom group window</option>
                </select>
              </div>

              <div className="form-field full">
                <label htmlFor="s2-motivation">Motivation &amp; Experience</label>
                <textarea
                  id="s2-motivation"
                  rows="3"
                  placeholder="Share why you would like to join mountain reforestation fieldwork..."
                />
              </div>
            </div>

            <div
              style={{
                marginTop: '1.25rem',
                display: 'flex',
                justifyContent: 'flex-end',
                gap: '0.75rem',
              }}
            >
              <button
                type="button"
                className="btn btn-outline-dark btn-sm"
                onClick={() => setVolunteerModal({ open: false, program: 'Individual' })}
              >
                Cancel
              </button>
              <button type="submit" className="btn btn-primary btn-sm">
                Preview Submission Notice
              </button>
            </div>
          </form>
        )}
      </Modal>

      {/* Donation Notice Modal */}
      <Modal
        isOpen={Boolean(donateModal)}
        onClose={() => setDonateModal(null)}
        title="Support Rewild Sri Lanka"
        eyebrow="Contribution Summary"
      >
        {donateModal && (
          <div>
            <p style={{ marginTop: 0, color: 'var(--text-main)' }}>
              Selected contribution:{' '}
              <strong>${donateModal.amount} USD</strong> (
              {donateModal.frequency === 'monthly'
                ? 'Monthly support — coming soon'
                : 'One-time contribution'}
              ).
            </p>
            <p className="donation-notice">
              <strong>No payment has been simulated or processed.</strong> Online payment processing
              is not enabled yet and will be connected to a verified Sri Lankan payment provider.
            </p>
            <div style={{ marginTop: '1.25rem', display: 'flex', justifyContent: 'flex-end' }}>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => setDonateModal(null)}
              >
                Understood
              </button>
            </div>
          </div>
        )}
      </Modal>
    </SiteLayout>
  );
}

