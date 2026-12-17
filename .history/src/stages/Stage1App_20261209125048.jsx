import { useState } from 'react';
import { SiteLayout } from '../layouts/SiteLayout';
import { HomePage } from '../pages/HomePage';
import { Modal } from '../components/Modal';

export default function Stage1App() {
  const [selectedProject, setSelectedProject] = useState(null);
  const [selectedGallery, setSelectedGallery] = useState(null);
  const [volunteerModal, setVolunteerModal] = useState({ open: false, program: 'Individual' });
  const [volunteerPreviewSubmitted, setVolunteerPreviewSubmitted] = useState(false);
  const [appType, setAppType] = useState('Individual');
  const [donateModal, setDonateModal] = useState(null);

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

  const isGroupType = appType !== 'Individual';

  return (
    <SiteLayout
      onOpenVolunteer={openVolunteer}
      onOpenDonate={() => openDonate({ amount: 50, frequency: 'one-time' })}
    >
      <HomePage
        onSelectProject={setSelectedProject}
        onSelectGalleryItem={setSelectedGallery}
        onOpenVolunteer={openVolunteer}
        onOpenDonate={openDonate}
      />

      <Modal
        isOpen={Boolean(selectedProject)}
        onClose={() => setSelectedProject(null)}
        title={selectedProject?.name || ''}
        eyebrow={selectedProject?.location}
      >
        {selectedProject && (
          <div>
            <img
              className="modal-hero-img"
              src={selectedProject.image}
              alt={selectedProject.name}
            />
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '1rem' }}>
              <span className="demo-pill">Status: {selectedProject.status}</span>
              <span className="demo-pill">Area: {selectedProject.area}</span>
              <span className="demo-pill">
                {selectedProject.treesPlanted.toLocaleString()} /{' '}
                {selectedProject.targetTrees.toLocaleString()} trees (demo)
              </span>
            </div>
            <p style={{ color: 'var(--text-muted)', marginTop: 0 }}>
              {selectedProject.shortDescription}
            </p>
            <h4 style={{ margin: '1rem 0 0.4rem', color: 'var(--forest-deep)' }}>
              Sample Section Objectives
            </h4>
            <ul style={{ margin: '0 0 1rem', paddingLeft: '1.2rem', color: 'var(--text-main)' }}>
              {selectedProject.objectives.map((obj) => (
                <li key={obj} style={{ marginBottom: '0.35rem' }}>
                  {obj}
                </li>
              ))}
            </ul>
            <p style={{ fontSize: '0.88rem', color: 'var(--text-muted)', marginBottom: 0 }}>
              <strong>Target Native Species:</strong> {selectedProject.species.join(', ')}
            </p>
          </div>
        )}
      </Modal>

      <Modal
        isOpen={Boolean(selectedGallery)}
        onClose={() => setSelectedGallery(null)}
        title={selectedGallery?.title || ''}
        eyebrow={selectedGallery?.category}
      >
        {selectedGallery && (
          <div>
            <img
              className="modal-hero-img"
              src={selectedGallery.image}
              alt={selectedGallery.title}
            />
            <p style={{ margin: 0, color: 'var(--text-muted)' }}>{selectedGallery.caption}</p>
          </div>
        )}
      </Modal>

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
              submitted or stored. Please reach out via email or WhatsApp to coordinate camp
              dates.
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
                <label htmlFor="app-type">Application Type</label>
                <select
                  id="app-type"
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
                <label htmlFor="full-name">Full Name</label>
                <input id="full-name" type="text" placeholder="Amaya Perera" required />
              </div>

              <div className="form-field">
                <label htmlFor="email">Email</label>
                <input id="email" type="email" placeholder="you@example.com" required />
              </div>

              {isGroupType && (
                <>
                  <div className="form-field">
                    <label htmlFor="org-name">Group / Institution Name</label>
                    <input id="org-name" type="text" placeholder="Hillside Nature Club" />
                  </div>
                  <div className="form-field">
                    <label htmlFor="participants">Number of Participants</label>
                    <input id="participants" type="number" min="2" defaultValue="8" />
                  </div>
                </>
              )}

              <div className="form-field">
                <label htmlFor="arrival">Preferred Arrival Date</label>
                <input id="arrival" type="date" />
              </div>

              <div className="form-field">
                <label htmlFor="duration">Expected Duration</label>
                <select id="duration" defaultValue="2 weeks">
                  <option value="1 week">1 week</option>
                  <option value="2 weeks">2 weeks</option>
                  <option value="1 month">1 month</option>
                  <option value="Custom">Custom group window</option>
                </select>
              </div>

              <div className="form-field full">
                <label htmlFor="motivation">Motivation &amp; Experience</label>
                <textarea
                  id="motivation"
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

