import { useEffect, useState } from 'react';
import { SiteLayout } from '../layouts/SiteLayout';
import { Stage2HomePage } from '../pages/Stage2HomePage';
import { ProjectDetailPage } from '../pages/ProjectDetailPage';
import { AdminDashboardPage } from '../pages/AdminDashboardPage';
import { Modal } from '../components/Modal';
import {
  fetchPublicOverview,
  submitProspectInquiry,
  submitVolunteerApplication,
} from '../services/api';
import {
  DEMO_IMPACT_STATS,
  LATEST_UPDATES,
  STAGE2_GALLERY_ITEMS,
  STAGE2_PROJECTS,
} from '../data/stage2Data';

function parseHashRoute() {
  const hash = window.location.hash;
  if (hash === '#/admin') return { view: 'admin', slug: null };
  if (hash.startsWith('#/projects/')) {
    return { view: 'project', slug: hash.replace('#/projects/', '') };
  }
  return { view: 'home', slug: null };
}

export default function Stage3App() {
  const [route, setRoute] = useState(parseHashRoute);
  const [overview, setOverview] = useState(null);
  const [apiOnline, setApiOnline] = useState(false);

  const [galleryIndex, setGalleryIndex] = useState(null);
  const [volunteerModal, setVolunteerModal] = useState({ open: false, program: 'Individual' });
  const [volunteerState, setVolunteerState] = useState({
    submitting: false,
    error: '',
    createdApp: null,
  });
  const [appForm, setAppForm] = useState({
    applicationType: 'Individual',
    fullName: '',
    email: '',
    phone: '',
    country: '',
    groupName: '',
    participantsCount: 1,
    contactPerson: '',
    additionalInfo: '',
    arrivalDate: '',
    duration: '2 weeks',
    experience: '',
    motivation: '',
    comments: '',
    preferredProject: '',
  });

  const [contactModalOpen, setContactModalOpen] = useState(false);
  const [contactState, setContactState] = useState({
    submitting: false,
    error: '',
    submitted: false,
  });
  const [contactForm, setContactForm] = useState({
    name: '',
    email: '',
    phone: '',
    organization: '',
    interestArea: 'General Inquiry',
    message: '',
  });

  const [donateModal, setDonateModal] = useState(null);

  const refreshOverview = async () => {
    try {
      const data = await fetchPublicOverview();
      setOverview(data);
      setApiOnline(true);
    } catch {
      setApiOnline(false);
    }
  };

  useEffect(() => {
    refreshOverview();
    const onHash = () => setRoute(parseHashRoute());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  const projectsList = overview?.projects?.length ? overview.projects : STAGE2_PROJECTS;
  const galleryList = overview?.gallery?.length ? overview.gallery : STAGE2_GALLERY_ITEMS;
  const updatesList = overview?.settings?.updates?.length
    ? overview.settings.updates
    : LATEST_UPDATES;

  const impactStatsList = overview?.impact
    ? [
        {
          id: 'trees',
          value: overview.impact.treesPlanted.toLocaleString(),
          label: 'Native Trees Planted',
          note: 'Live camp records',
        },
        {
          id: 'projects',
          value: String(overview.impact.activeProjects).padStart(2, '0'),
          label: 'Active Mountain Sections',
          note: 'Live camp records',
        },
        {
          id: 'volunteers',
          value: String(overview.impact.volunteersInvolved),
          label: 'Volunteers Involved',
          note: 'Live camp records',
        },
        {
          id: 'hours',
          value: overview.impact.volunteerHours.toLocaleString(),
          label: 'Volunteer Field Hours',
          note: 'Live camp records',
        },
        {
          id: 'area',
          value: overview.impact.restoredArea,
          label: 'Restored Mountain Area',
          note: 'Live camp records',
        },
      ]
    : DEMO_IMPACT_STATS;

  const activeProject =
    route.view === 'project'
      ? projectsList.find((p) => (p.slug || p.id) === route.slug) || null
      : null;

  const activeGalleryItem = galleryIndex !== null ? galleryList[galleryIndex] || null : null;

  const openProjectPage = (slug) => {
    window.location.hash = `#/projects/${slug}`;
    setRoute({ view: 'project', slug });
  };

  const openAdminPage = () => {
    window.location.hash = '#/admin';
    setRoute({ view: 'admin', slug: null });
  };

  const navigateHome = (sectionHash = '#top') => {
    if (window.location.hash.startsWith('#/')) {
      window.location.hash = '';
    }
    setRoute({ view: 'home', slug: null });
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
      : programName.includes('Corporate')
        ? 'Organization'
        : programName.includes('Group')
          ? 'Group'
          : 'Individual';
    setAppForm((prev) => ({
      ...prev,
      applicationType: mappedType,
      participantsCount: mappedType === 'Individual' ? 1 : Math.max(2, prev.participantsCount),
    }));
    setVolunteerState({ submitting: false, error: '', createdApp: null });
    setVolunteerModal({ open: true, program: programName });
  };

  const handleApplicationSubmit = async (e) => {
    e.preventDefault();
    setVolunteerState({ submitting: true, error: '', createdApp: null });
    try {
      const res = await submitVolunteerApplication({
        ...appForm,
        preferredProject: appForm.preferredProject || null,
      });
      setVolunteerState({ submitting: false, error: '', createdApp: res.application });
    } catch (err) {
      setVolunteerState({
        submitting: false,
        error: err.message || 'Could not submit application. Please verify the API server is running.',
        createdApp: null,
      });
    }
  };

  const handleContactSubmit = async (e) => {
    e.preventDefault();
    setContactState({ submitting: true, error: '', submitted: false });
    try {
      await submitProspectInquiry(contactForm);
      setContactState({ submitting: false, error: '', submitted: true });
      setContactForm({
        name: '',
        email: '',
        phone: '',
        organization: '',
        interestArea: 'General Inquiry',
        message: '',
      });
    } catch (err) {
      setContactState({
        submitting: false,
        error: err.message || 'Could not send inquiry.',
        submitted: false,
      });
    }
  };

  const stepGallery = (delta) => {
    if (galleryIndex === null) return;
    const total = galleryList.length;
    setGalleryIndex((galleryIndex + delta + total) % total);
  };

  if (route.view === 'admin') {
    return (
      <AdminDashboardPage
        onExitAdmin={() => navigateHome('#top')}
        onDataMutated={refreshOverview}
      />
    );
  }

  const isGroupType = appForm.applicationType !== 'Individual';

  return (
    <SiteLayout
      onOpenVolunteer={openVolunteer}
      onOpenDonate={() => setDonateModal({ amount: 50, frequency: 'one-time' })}
      onOpenContact={() => {
        setContactState({ submitting: false, error: '', submitted: false });
        setContactModalOpen(true);
      }}
      onOpenAdmin={openAdminPage}
      onNavigateHome={navigateHome}
      settings={overview?.settings}
    >
      {activeProject ? (
        <ProjectDetailPage
          project={activeProject}
          allProjects={projectsList}
          onBackHome={navigateHome}
          onSelectProject={openProjectPage}
          onOpenVolunteer={openVolunteer}
          onOpenDonate={setDonateModal}
        />
      ) : (
        <Stage2HomePage
          onOpenProjectPage={openProjectPage}
          onSelectGalleryIndex={setGalleryIndex}
          onOpenVolunteer={openVolunteer}
          onOpenDonate={setDonateModal}
          onOpenContact={() => {
            setContactState({ submitting: false, error: '', submitted: false });
            setContactModalOpen(true);
          }}
          projectsData={projectsList}
          galleryData={galleryList}
          impactStatsData={impactStatsList}
          updatesData={updatesList}
          heroHeadline={overview?.settings?.heroHeadline || 'Together, We Can Rewild Sri Lanka.'}
          isLiveApi={apiOnline}
        />
      )}

      {/* Gallery Lightbox */}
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
              src={activeGalleryItem.imageUrl || activeGalleryItem.image}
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
                {galleryIndex + 1} / {galleryList.length}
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

      {/* Persistent Volunteer Application Modal */}
      <Modal
        isOpen={volunteerModal.open}
        onClose={() => setVolunteerModal({ open: false, program: 'Individual' })}
        title="Apply to Volunteer"
        eyebrow="Rewild Sri Lanka Camp"
      >
        {volunteerState.createdApp ? (
          <div>
            <p style={{ marginTop: 0, color: 'var(--text-main)' }}>
              Thank you, <strong>{volunteerState.createdApp.fullName}</strong>. Your volunteer
              application has been saved and assigned status{' '}
              <strong>{volunteerState.createdApp.status}</strong>.
            </p>
            <p className="donation-notice">
              Reference ID: <code>{volunteerState.createdApp._id}</code>. Our camp coordinators
              will review your dates and follow up via email or WhatsApp.
            </p>
            <div style={{ marginTop: '1.25rem', display: 'flex', justifyContent: 'flex-end' }}>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => setVolunteerModal({ open: false, program: 'Individual' })}
              >
                Done
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleApplicationSubmit}>
            {volunteerState.error && <div className="admin-error">{volunteerState.error}</div>}
            <div className="form-grid">
              <div className="form-field full">
                <label htmlFor="s3-app-type">Application Type</label>
                <select
                  id="s3-app-type"
                  value={appForm.applicationType}
                  onChange={(e) =>
                    setAppForm({ ...appForm, applicationType: e.target.value })
                  }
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
                <label htmlFor="s3-full-name">Full Name *</label>
                <input
                  id="s3-full-name"
                  required
                  value={appForm.fullName}
                  onChange={(e) => setAppForm({ ...appForm, fullName: e.target.value })}
                />
              </div>

              <div className="form-field">
                <label htmlFor="s3-email">Email *</label>
                <input
                  id="s3-email"
                  type="email"
                  required
                  value={appForm.email}
                  onChange={(e) => setAppForm({ ...appForm, email: e.target.value })}
                />
              </div>

              <div className="form-field">
                <label htmlFor="s3-phone">Phone / WhatsApp *</label>
                <input
                  id="s3-phone"
                  required
                  value={appForm.phone}
                  onChange={(e) => setAppForm({ ...appForm, phone: e.target.value })}
                />
              </div>

              <div className="form-field">
                <label htmlFor="s3-country">Country *</label>
                <input
                  id="s3-country"
                  required
                  value={appForm.country}
                  onChange={(e) => setAppForm({ ...appForm, country: e.target.value })}
                />
              </div>

              {isGroupType && (
                <>
                  <div className="form-field">
                    <label htmlFor="s3-group-name">Group / Institution Name</label>
                    <input
                      id="s3-group-name"
                      value={appForm.groupName}
                      onChange={(e) => setAppForm({ ...appForm, groupName: e.target.value })}
                    />
                  </div>
                  <div className="form-field">
                    <label htmlFor="s3-participants">Participants</label>
                    <input
                      id="s3-participants"
                      type="number"
                      min="2"
                      value={appForm.participantsCount}
                      onChange={(e) =>
                        setAppForm({ ...appForm, participantsCount: e.target.value })
                      }
                    />
                  </div>
                  <div className="form-field full">
                    <label htmlFor="s3-contact-person">Group Contact Person</label>
                    <input
                      id="s3-contact-person"
                      value={appForm.contactPerson}
                      onChange={(e) =>
                        setAppForm({ ...appForm, contactPerson: e.target.value })
                      }
                    />
                  </div>
                </>
              )}

              <div className="form-field">
                <label htmlFor="s3-arrival">Preferred Arrival Date</label>
                <input
                  id="s3-arrival"
                  type="date"
                  value={appForm.arrivalDate}
                  onChange={(e) => setAppForm({ ...appForm, arrivalDate: e.target.value })}
                />
              </div>

              <div className="form-field">
                <label htmlFor="s3-duration">Expected Duration</label>
                <select
                  id="s3-duration"
                  value={appForm.duration}
                  onChange={(e) => setAppForm({ ...appForm, duration: e.target.value })}
                >
                  <option value="1 week">1 week</option>
                  <option value="2 weeks">2 weeks</option>
                  <option value="1 month">1 month</option>
                  <option value="Custom">Custom window</option>
                </select>
              </div>

              <div className="form-field full">
                <label htmlFor="s3-experience">Relevant Experience or Skills</label>
                <input
                  id="s3-experience"
                  value={appForm.experience}
                  onChange={(e) => setAppForm({ ...appForm, experience: e.target.value })}
                />
              </div>

              <div className="form-field full">
                <label htmlFor="s3-motivation">Motivation</label>
                <textarea
                  id="s3-motivation"
                  rows="3"
                  value={appForm.motivation}
                  onChange={(e) => setAppForm({ ...appForm, motivation: e.target.value })}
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
              <button
                type="submit"
                className="btn btn-primary btn-sm"
                disabled={volunteerState.submitting}
              >
                {volunteerState.submitting ? 'Submitting...' : 'Submit Application'}
              </button>
            </div>
          </form>
        )}
      </Modal>

      {/* Contact / Prospect Modal */}
      <Modal
        isOpen={contactModalOpen}
        onClose={() => setContactModalOpen(false)}
        title="Contact Camp Coordinators"
        eyebrow="Inquiries & Group Visits"
      >
        {contactState.submitted ? (
          <div>
            <p style={{ marginTop: 0 }}>
              Thank you for contacting <strong>Rewild Sri Lanka</strong>. Our coordinators have
              received your message and will respond shortly.
            </p>
            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => setContactModalOpen(false)}
              >
                Close
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleContactSubmit}>
            {contactState.error && <div className="admin-error">{contactState.error}</div>}
            <div className="form-grid">
              <div className="form-field">
                <label>Name *</label>
                <input
                  required
                  value={contactForm.name}
                  onChange={(e) => setContactForm({ ...contactForm, name: e.target.value })}
                />
              </div>
              <div className="form-field">
                <label>Email *</label>
                <input
                  type="email"
                  required
                  value={contactForm.email}
                  onChange={(e) => setContactForm({ ...contactForm, email: e.target.value })}
                />
              </div>
              <div className="form-field">
                <label>Phone / WhatsApp</label>
                <input
                  value={contactForm.phone}
                  onChange={(e) => setContactForm({ ...contactForm, phone: e.target.value })}
                />
              </div>
              <div className="form-field">
                <label>Interest Area</label>
                <select
                  value={contactForm.interestArea}
                  onChange={(e) =>
                    setContactForm({ ...contactForm, interestArea: e.target.value })
                  }
                >
                  <option value="Volunteering">Volunteering</option>
                  <option value="School Visit">School Visit</option>
                  <option value="Group / Corporate">Group / Corporate</option>
                  <option value="Donation / Sponsorship">Donation / Sponsorship</option>
                  <option value="General Inquiry">General Inquiry</option>
                </select>
              </div>
              <div className="form-field full">
                <label>Message</label>
                <textarea
                  rows="3"
                  value={contactForm.message}
                  onChange={(e) => setContactForm({ ...contactForm, message: e.target.value })}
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
                onClick={() => setContactModalOpen(false)}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="btn btn-primary btn-sm"
                disabled={contactState.submitting}
              >
                {contactState.submitting ? 'Sending...' : 'Send Inquiry'}
              </button>
            </div>
          </form>
        )}
      </Modal>

      {/* Donation Info Modal (no payment simulation) */}
      <Modal
        isOpen={Boolean(donateModal)}
        onClose={() => setDonateModal(null)}
        title="Support Rewild Sri Lanka"
        eyebrow="Contribution Summary"
      >
        {donateModal && (
          <div>
            <p style={{ marginTop: 0, color: 'var(--text-main)' }}>
              Selected contribution: <strong>${donateModal.amount} USD</strong> (
              {donateModal.frequency === 'monthly'
                ? 'Monthly support — coming soon'
                : 'One-time contribution'}
              ).
            </p>
            <p className="donation-notice">
              <strong>No payment has been simulated or processed.</strong> Online payment processing
              is not active yet and will be connected to a verified Sri Lankan payment gateway.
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

