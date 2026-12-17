import { useEffect, useState } from 'react';
import { SiteLayout } from '../layouts/SiteLayout';
import { Stage2HomePage } from '../pages/Stage2HomePage';
import { ProjectDetailPage } from '../pages/ProjectDetailPage';
import { AdminDashboardPage } from '../pages/AdminDashboardPage';
import { Modal } from '../components/Modal';
import { CampChatbot } from '../components/CampChatbot';
import {
  createPayHereCheckout,
  fetchDonationConfig,
  fetchDonationStatus,
  fetchPublicOverview,
  lookupApplicationStatus,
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
  if (hash === '#/admin') return { view: 'admin', slug: null, query: '' };
  if (hash.startsWith('#/donate/return')) {
    const [, query = ''] = hash.split('?');
    return { view: 'donate-return', slug: null, query };
  }
  if (hash.startsWith('#/projects/')) {
    return { view: 'project', slug: hash.replace('#/projects/', ''), query: '' };
  }
  return { view: 'home', slug: null, query: '' };
}

function submitPayHereForm(checkoutUrl, fields) {
  const form = document.createElement('form');
  form.method = 'POST';
  form.action = checkoutUrl;
  Object.entries(fields).forEach(([key, value]) => {
    const input = document.createElement('input');
    input.type = 'hidden';
    input.name = key;
    input.value = String(value ?? '');
    form.appendChild(input);
  });
  document.body.appendChild(form);
  form.submit();
}

export default function Stage4App({ showChatbot = false }) {
  const [route, setRoute] = useState(parseHashRoute);
  const [overview, setOverview] = useState(null);
  const [donationConfig, setDonationConfig] = useState(null);
  const [apiOnline, setApiOnline] = useState(false);

  const [galleryIndex, setGalleryIndex] = useState(null);

  // Volunteer application state
  const [volunteerModal, setVolunteerModal] = useState({ open: false, program: 'Individual' });
  const [volunteerState, setVolunteerState] = useState({
    submitting: false,
    error: '',
    createdApp: null,
    whatsappUrl: '',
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

  // Application status lookup state
  const [statusModalOpen, setStatusModalOpen] = useState(false);
  const [statusQuery, setStatusQuery] = useState({ id: '', email: '' });
  const [statusLookupState, setStatusLookupState] = useState({
    loading: false,
    error: '',
    result: null,
  });

  // Prospect / contact modal state
  const [contactModalOpen, setContactModalOpen] = useState(false);
  const [contactState, setContactState] = useState({
    submitting: false,
    error: '',
    submitted: false,
    whatsappUrl: '',
  });
  const [contactForm, setContactForm] = useState({
    name: '',
    email: '',
    phone: '',
    organization: '',
    interestArea: 'General Inquiry',
    message: '',
  });

  // Donation checkout state
  const [donateModal, setDonateModal] = useState(null);
  const [donateMethod, setDonateMethod] = useState('online');
  const [donorForm, setDonorForm] = useState({
    donorName: '',
    donorEmail: '',
    phone: '',
    purpose: 'Seeds, Tools & Mountain Reforestation',
    projectRef: '',
  });
  const [donateState, setDonateState] = useState({
    submitting: false,
    error: '',
  });
  const [returnStatus, setReturnStatus] = useState({
    loading: false,
    error: '',
    donation: null,
  });

  const refreshOverview = async () => {
    try {
      const [data, cfg] = await Promise.all([fetchPublicOverview(), fetchDonationConfig()]);
      setOverview(data);
      setDonationConfig(cfg);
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

  useEffect(() => {
    if (route.view !== 'donate-return') return;
    const params = new URLSearchParams(route.query);
    const orderId = params.get('order_id');
    if (!orderId) {
      setReturnStatus({ loading: false, error: 'Missing contribution reference.', donation: null });
      return;
    }
    setReturnStatus({ loading: true, error: '', donation: null });
    fetchDonationStatus(orderId)
      .then((res) => setReturnStatus({ loading: false, error: '', donation: res.donation }))
      .catch((err) => setReturnStatus({ loading: false, error: err.message, donation: null }));
  }, [route]);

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
    setRoute({ view: 'project', slug, query: '' });
  };

  const openAdminPage = () => {
    window.location.hash = '#/admin';
    setRoute({ view: 'admin', slug: null, query: '' });
  };

  const navigateHome = (sectionHash = '#top') => {
    if (window.location.hash.startsWith('#/')) {
      window.location.hash = '';
    }
    setRoute({ view: 'home', slug: null, query: '' });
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
    setVolunteerState({ submitting: false, error: '', createdApp: null, whatsappUrl: '' });
    setVolunteerModal({ open: true, program: programName });
  };

  const openDonate = (selection = { amount: 50, currency: 'USD', frequency: 'one-time' }) => {
    setDonateState({ submitting: false, error: '' });
    const m = donationConfig?.methods;
    if (m?.onlineEnabled === false) {
      setDonateMethod(m?.paypalEnabled ? 'paypal' : m?.bankEnabled ? 'bank' : 'online');
    } else {
      setDonateMethod('online');
    }
    setDonateModal({
      amount: selection.amount || 50,
      currency: selection.currency || 'USD',
      frequency: selection.frequency || 'one-time',
    });
  };

  const handleApplicationSubmit = async (e) => {
    e.preventDefault();
    setVolunteerState({ submitting: true, error: '', createdApp: null, whatsappUrl: '' });
    try {
      const res = await submitVolunteerApplication({
        ...appForm,
        preferredProject: appForm.preferredProject || null,
      });
      setVolunteerState({
        submitting: false,
        error: '',
        createdApp: res.application,
        whatsappUrl: res.whatsappNotifyUrl || '',
      });
      setStatusQuery({
        id: res.application._id,
        email: res.application.email,
      });
    } catch (err) {
      setVolunteerState({
        submitting: false,
        error: err.message || 'Could not submit application.',
        createdApp: null,
        whatsappUrl: '',
      });
    }
  };

  const handleStatusLookup = async (e) => {
    e.preventDefault();
    setStatusLookupState({ loading: true, error: '', result: null });
    try {
      const res = await lookupApplicationStatus(statusQuery.id, statusQuery.email);
      setStatusLookupState({ loading: false, error: '', result: res.application });
    } catch (err) {
      setStatusLookupState({ loading: false, error: err.message, result: null });
    }
  };

  const handleContactSubmit = async (e) => {
    e.preventDefault();
    setContactState({ submitting: true, error: '', submitted: false, whatsappUrl: '' });
    try {
      const res = await submitProspectInquiry(contactForm);
      setContactState({
        submitting: false,
        error: '',
        submitted: true,
        whatsappUrl: res.whatsappNotifyUrl || '',
      });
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
        whatsappUrl: '',
      });
    }
  };

  const handleDonateCheckout = async (e) => {
    e.preventDefault();
    if (!donateModal) return;
    setDonateState({ submitting: true, error: '' });
    try {
      const res = await createPayHereCheckout({
        donorName: donorForm.donorName,
        donorEmail: donorForm.donorEmail,
        phone: donorForm.phone,
        amount: donateModal.amount,
        currency: donateModal.currency,
        frequency: donateModal.frequency === 'monthly' ? 'Monthly' : 'One-Time',
        purpose: donorForm.purpose,
        projectRef: donorForm.projectRef || null,
        returnOrigin: window.location.origin,
      });
      submitPayHereForm(res.checkoutUrl, res.fields);
    } catch (err) {
      setDonateState({
        submitting: false,
        error: err.message || 'Unable to start payment checkout.',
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
      onOpenDonate={() => openDonate({ amount: 50, currency: 'USD', frequency: 'one-time' })}
      onOpenContact={() => {
        setContactState({ submitting: false, error: '', submitted: false });
        setContactModalOpen(true);
      }}
      onOpenAdmin={openAdminPage}
      onNavigateHome={navigateHome}
      settings={overview?.settings}
    >
      {route.view === 'donate-return' ? (
        <section className="section">
          <div className="container" style={{ maxWidth: '680px' }}>
            <div className="donation-card">
              <div className="eyebrow">Contribution Verification</div>
              <h1 style={{ margin: '0 0 1rem', color: 'var(--forest-deep)' }}>
                Donation Status
              </h1>
              {returnStatus.loading && <p>Checking verification status with our server...</p>}
              {returnStatus.error && <div className="admin-error">{returnStatus.error}</div>}
              {returnStatus.donation && (
                <div>
                  <p>
                    <strong>Reference:</strong> <code>{returnStatus.donation.orderId}</code>
                  </p>
                  <p>
                    <strong>Amount:</strong> {returnStatus.donation.currency}{' '}
                    {Number(returnStatus.donation.amount).toLocaleString()}
                  </p>
                  <p>
                    <strong>Status:</strong>{' '}
                    <span className="program-tag">{returnStatus.donation.status}</span>
                  </p>
                  <p className="donation-notice">
                    {returnStatus.donation.status === 'Verified'
                      ? 'Your contribution has been confirmed by PayHere and recorded. Thank you for supporting Rewild Sri Lanka.'
                      : returnStatus.donation.status === 'Pending Verification'
                        ? 'Payment has not been confirmed by PayHere yet. Your record remains pending until verified by the payment provider.'
                        : 'This payment was cancelled or could not be completed.'}
                  </p>
                </div>
              )}
              <div style={{ marginTop: '1.25rem' }}>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => navigateHome('#top')}
                >
                  ← Return to Homepage
                </button>
              </div>
            </div>
          </div>
        </section>
      ) : activeProject ? (
        <ProjectDetailPage
          project={activeProject}
          allProjects={projectsList}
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
          onOpenContact={() => {
            setContactState({ submitting: false, error: '', submitted: false });
            setContactModalOpen(true);
          }}
          onOpenStatusLookup={() => {
            setStatusLookupState({ loading: false, error: '', result: null });
            setStatusModalOpen(true);
          }}
          donationConfig={donationConfig}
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

      {/* Complete Volunteer Application Modal + Confirmation */}
      <Modal
        isOpen={volunteerModal.open}
        onClose={() => setVolunteerModal({ open: false, program: 'Individual' })}
        title="Volunteer Application"
        eyebrow="Rewild Sri Lanka Camp"
      >
        {volunteerState.createdApp ? (
          <div>
            <p style={{ marginTop: 0, color: 'var(--text-main)' }}>
              Thank you, <strong>{volunteerState.createdApp.fullName}</strong>. Your{' '}
              <strong>{volunteerState.createdApp.applicationType}</strong> application has been
              received.
            </p>
            <div className="admin-detail-grid" style={{ marginBottom: '1rem' }}>
              <div>
                <strong>Reference ID:</strong> #{volunteerState.createdApp._id}
              </div>
              <div>
                <strong>Status:</strong> {volunteerState.createdApp.status}
              </div>
              <div>
                <strong>Arrival:</strong>{' '}
                {volunteerState.createdApp.arrivalDate || 'Flexible'} (
                {volunteerState.createdApp.duration})
              </div>
              <div>
                <strong>Participants:</strong> {volunteerState.createdApp.participantsCount}
              </div>
            </div>
            <p className="donation-notice">
              Save your Reference ID <strong>#{volunteerState.createdApp._id}</strong> to check
              review updates anytime using your email address.
            </p>
            <div
              style={{
                marginTop: '1.25rem',
                display: 'flex',
                flexWrap: 'wrap',
                justifyContent: 'flex-end',
                gap: '0.75rem',
              }}
            >
              {volunteerState.whatsappUrl && (
                <a
                  href={volunteerState.whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-outline-dark btn-sm"
                >
                  Send via WhatsApp to Camp Admin
                </a>
              )}
              <button
                type="button"
                className="btn btn-outline-dark btn-sm"
                onClick={() => {
                  setVolunteerModal({ open: false, program: 'Individual' });
                  setStatusModalOpen(true);
                }}
              >
                Check Application Status
              </button>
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
                <label htmlFor="s4-app-type">Application Type *</label>
                <select
                  id="s4-app-type"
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
                <label htmlFor="s4-full-name">Full Name *</label>
                <input
                  id="s4-full-name"
                  required
                  value={appForm.fullName}
                  onChange={(e) => setAppForm({ ...appForm, fullName: e.target.value })}
                />
              </div>

              <div className="form-field">
                <label htmlFor="s4-email">Email *</label>
                <input
                  id="s4-email"
                  type="email"
                  required
                  value={appForm.email}
                  onChange={(e) => setAppForm({ ...appForm, email: e.target.value })}
                />
              </div>

              <div className="form-field">
                <label htmlFor="s4-phone">Phone / WhatsApp *</label>
                <input
                  id="s4-phone"
                  required
                  value={appForm.phone}
                  onChange={(e) => setAppForm({ ...appForm, phone: e.target.value })}
                />
              </div>

              <div className="form-field">
                <label htmlFor="s4-country">Country *</label>
                <input
                  id="s4-country"
                  required
                  value={appForm.country}
                  onChange={(e) => setAppForm({ ...appForm, country: e.target.value })}
                />
              </div>

              {isGroupType && (
                <>
                  <div className="form-field">
                    <label htmlFor="s4-group-name">Group / Institution Name *</label>
                    <input
                      id="s4-group-name"
                      required
                      value={appForm.groupName}
                      onChange={(e) => setAppForm({ ...appForm, groupName: e.target.value })}
                    />
                  </div>
                  <div className="form-field">
                    <label htmlFor="s4-participants">Number of Participants *</label>
                    <input
                      id="s4-participants"
                      type="number"
                      min="2"
                      required
                      value={appForm.participantsCount}
                      onChange={(e) =>
                        setAppForm({ ...appForm, participantsCount: e.target.value })
                      }
                    />
                  </div>
                  <div className="form-field">
                    <label htmlFor="s4-contact-person">Group Contact Person</label>
                    <input
                      id="s4-contact-person"
                      value={appForm.contactPerson}
                      onChange={(e) =>
                        setAppForm({ ...appForm, contactPerson: e.target.value })
                      }
                    />
                  </div>
                  <div className="form-field">
                    <label htmlFor="s4-additional-info">Group Additional Information</label>
                    <input
                      id="s4-additional-info"
                      value={appForm.additionalInfo}
                      onChange={(e) =>
                        setAppForm({ ...appForm, additionalInfo: e.target.value })
                      }
                    />
                  </div>
                </>
              )}

              <div className="form-field">
                <label htmlFor="s4-arrival">Preferred Arrival Date</label>
                <input
                  id="s4-arrival"
                  type="date"
                  value={appForm.arrivalDate}
                  onChange={(e) => setAppForm({ ...appForm, arrivalDate: e.target.value })}
                />
              </div>

              <div className="form-field">
                <label htmlFor="s4-duration">Expected Duration</label>
                <select
                  id="s4-duration"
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
                <label htmlFor="s4-project">Preferred Mountain Section (optional)</label>
                <select
                  id="s4-project"
                  value={appForm.preferredProject}
                  onChange={(e) =>
                    setAppForm({ ...appForm, preferredProject: e.target.value })
                  }
                >
                  <option value="">Assign where most needed</option>
                  {projectsList
                    .filter((p) => p._id)
                    .map((p) => (
                      <option key={p._id} value={p._id}>
                        {p.name}
                      </option>
                    ))}
                </select>
              </div>

              <div className="form-field full">
                <label htmlFor="s4-experience">Relevant Experience or Skills</label>
                <input
                  id="s4-experience"
                  value={appForm.experience}
                  onChange={(e) => setAppForm({ ...appForm, experience: e.target.value })}
                />
              </div>

              <div className="form-field full">
                <label htmlFor="s4-motivation">Motivation</label>
                <textarea
                  id="s4-motivation"
                  rows="2"
                  value={appForm.motivation}
                  onChange={(e) => setAppForm({ ...appForm, motivation: e.target.value })}
                />
              </div>

              <div className="form-field full">
                <label htmlFor="s4-comments">Additional Comments</label>
                <textarea
                  id="s4-comments"
                  rows="2"
                  value={appForm.comments}
                  onChange={(e) => setAppForm({ ...appForm, comments: e.target.value })}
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

      {/* Application Status Lookup Modal */}
      <Modal
        isOpen={statusModalOpen}
        onClose={() => setStatusModalOpen(false)}
        title="Check Application Status"
        eyebrow="Applicant Portal"
      >
        <form onSubmit={handleStatusLookup}>
          {statusLookupState.error && <div className="admin-error">{statusLookupState.error}</div>}
          <div className="form-grid">
            <div className="form-field">
              <label htmlFor="lookup-id">Reference ID *</label>
              <input
                id="lookup-id"
                required
                placeholder="e.g. 4"
                value={statusQuery.id}
                onChange={(e) => setStatusQuery({ ...statusQuery, id: e.target.value })}
              />
            </div>
            <div className="form-field">
              <label htmlFor="lookup-email">Applicant Email *</label>
              <input
                id="lookup-email"
                type="email"
                required
                placeholder="you@example.com"
                value={statusQuery.email}
                onChange={(e) => setStatusQuery({ ...statusQuery, email: e.target.value })}
              />
            </div>
          </div>
          <div style={{ marginTop: '1rem', display: 'flex', justifyContent: 'flex-end' }}>
            <button
              type="submit"
              className="btn btn-primary btn-sm"
              disabled={statusLookupState.loading}
            >
              {statusLookupState.loading ? 'Checking...' : 'Check Status'}
            </button>
          </div>
        </form>

        {statusLookupState.result && (
          <div className="admin-panel" style={{ marginTop: '1.25rem' }}>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: '0.75rem',
              }}
            >
              <strong>{statusLookupState.result.fullName}</strong>
              <span className="program-tag" style={{ marginBottom: 0 }}>
                {statusLookupState.result.status}
              </span>
            </div>
            <div className="admin-detail-grid">
              <div>
                <strong>Reference:</strong> #{statusLookupState.result.id}
              </div>
              <div>
                <strong>Type:</strong> {statusLookupState.result.applicationType}
              </div>
              <div>
                <strong>Section:</strong> {statusLookupState.result.preferredProject}
              </div>
              <div>
                <strong>Arrival:</strong> {statusLookupState.result.arrivalDate || 'Flexible'} (
                {statusLookupState.result.duration})
              </div>
            </div>
            {statusLookupState.result.adminNotes && (
              <p className="donation-notice">
                <strong>Coordinator Note:</strong> {statusLookupState.result.adminNotes}
              </p>
            )}
          </div>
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
            <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'flex-end', gap: '0.65rem' }}>
              {contactState.whatsappUrl && (
                <a
                  href={contactState.whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-outline-dark btn-sm"
                >
                  Message on WhatsApp
                </a>
              )}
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

      {/* Operational Donation Modal (PayHere, PayPal, Bank Transfer) */}
      <Modal
        isOpen={Boolean(donateModal)}
        onClose={() => setDonateModal(null)}
        title="Complete Your Contribution"
        eyebrow="Support Rewild Sri Lanka"
      >
        {donateModal && (
          <div>
            <p style={{ marginTop: 0, color: 'var(--text-main)' }}>
              Contribution:{' '}
              <strong>
                {donateModal.currency === 'LKR'
                  ? `LKR ${Number(donateModal.amount).toLocaleString()}`
                  : `$${donateModal.amount} USD`}
              </strong>{' '}
              ({donateModal.frequency === 'monthly' ? 'Monthly (Future)' : 'One-Time'})
            </p>

            <div className="gallery-filters" role="group" aria-label="Payment method" style={{ marginBottom: '1rem' }}>
              {donationConfig?.methods?.onlineEnabled !== false && (
                <button
                  type="button"
                  className={`filter-chip ${donateMethod === 'online' ? 'active' : ''}`}
                  onClick={() => setDonateMethod('online')}
                >
                  Online Card (PayHere)
                </button>
              )}
              {donationConfig?.methods?.paypalEnabled && (
                <button
                  type="button"
                  className={`filter-chip ${donateMethod === 'paypal' ? 'active' : ''}`}
                  onClick={() => setDonateMethod('paypal')}
                >
                  PayPal
                </button>
              )}
              {donationConfig?.methods?.bankEnabled && (
                <button
                  type="button"
                  className={`filter-chip ${donateMethod === 'bank' ? 'active' : ''}`}
                  onClick={() => setDonateMethod('bank')}
                >
                  Bank Transfer
                </button>
              )}
              {donationConfig?.methods?.bmacEnabled !== false && (
                <button
                  type="button"
                  className={`filter-chip ${donateMethod === 'bmac' ? 'active' : ''}`}
                  onClick={() => setDonateMethod('bmac')}
                >
                  Buy Me a Coffee
                </button>
              )}
            </div>

            {donateMethod === 'bmac' && (
              <div>
                <p className="donation-notice">
                  Support our mountain reforestation camp directly through our official{' '}
                  <strong>Buy Me a Coffee</strong> page (cards, Apple Pay, Google Pay).
                </p>
                <div style={{ marginTop: '1.25rem', display: 'flex', justifyContent: 'flex-end', gap: '0.75rem' }}>
                  <button type="button" className="btn btn-outline-dark btn-sm" onClick={() => setDonateModal(null)}>
                    Close
                  </button>
                  <a
                    href={
                      donationConfig?.methods?.bmacUrl ||
                      'https://buymeacoffee.com/rainforestprotectors'
                    }
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn btn-accent btn-sm"
                  >
                    Support on Buy Me a Coffee →
                  </a>
                </div>
              </div>
            )}

            {donateMethod === 'paypal' && donationConfig?.methods?.paypalEnabled && (
              <div>
                <p className="donation-notice">
                  You will be redirected to PayPal to complete your contribution.
                  {donationConfig.methods.paypalEmail && (
                    <> PayPal account: <strong>{donationConfig.methods.paypalEmail}</strong>.</>
                  )}
                </p>
                <div style={{ marginTop: '1.25rem', display: 'flex', justifyContent: 'flex-end', gap: '0.75rem' }}>
                  <button type="button" className="btn btn-outline-dark btn-sm" onClick={() => setDonateModal(null)}>
                    Close
                  </button>
                  {donationConfig.methods.paypalMeUrl && (
                    <a
                      href={`${donationConfig.methods.paypalMeUrl.replace(/\/$/, '')}/${donateModal.amount}${donateModal.currency}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn btn-accent btn-sm"
                    >
                      Continue to PayPal →
                    </a>
                  )}
                </div>
              </div>
            )}

            {donateMethod === 'bank' && donationConfig?.methods?.bankEnabled && (
              <div>
                <div className="admin-panel" style={{ marginBottom: '1rem' }}>
                  <div className="admin-detail-grid">
                    {donationConfig.methods.bankName && (
                      <div><strong>Bank:</strong> {donationConfig.methods.bankName}</div>
                    )}
                    {donationConfig.methods.bankAccountName && (
                      <div><strong>Account Name:</strong> {donationConfig.methods.bankAccountName}</div>
                    )}
                    {donationConfig.methods.bankAccountNumber && (
                      <div><strong>Account Number:</strong> {donationConfig.methods.bankAccountNumber}</div>
                    )}
                    {donationConfig.methods.bankSwiftCode && (
                      <div><strong>Branch / SWIFT:</strong> {donationConfig.methods.bankSwiftCode}</div>
                    )}
                  </div>
                </div>
                {donationConfig.methods.bankInstructions && (
                  <p className="donation-notice">{donationConfig.methods.bankInstructions}</p>
                )}
                <div style={{ marginTop: '1.25rem', display: 'flex', flexWrap: 'wrap', justifyContent: 'flex-end', gap: '0.75rem' }}>
                  <a
                    href={`https://wa.me/${String(overview?.settings?.contactPhone || '+94 77 777 1348').replace(/[^0-9]/g, '')}?text=${encodeURIComponent(
                      `Hello Rewild Sri Lanka! I completed a bank transfer of ${donateModal.currency} ${donateModal.amount} (${donorForm.purpose}).`
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn btn-accent btn-sm"
                  >
                    Send Deposit Receipt via WhatsApp
                  </a>
                  <button type="button" className="btn btn-outline-dark btn-sm" onClick={() => setDonateModal(null)}>
                    Close
                  </button>
                </div>
              </div>
            )}

            {donateMethod === 'online' && (
              <form onSubmit={handleDonateCheckout}>
                {donateState.error && <div className="admin-error">{donateState.error}</div>}

                {!donationConfig?.configured && (
                  <p className="donation-notice">
                    Online card checkout is not active yet. Please use{' '}
                    <strong>Buy Me a Coffee</strong>, <strong>PayPal</strong>,{' '}
                    <strong>Bank Transfer</strong>, or coordinate directly via WhatsApp.
                  </p>
                )}

                <div className="form-grid">
                  <div className="form-field">
                    <label htmlFor="donor-name">Full Name *</label>
                    <input
                      id="donor-name"
                      required
                      value={donorForm.donorName}
                      onChange={(e) => setDonorForm({ ...donorForm, donorName: e.target.value })}
                    />
                  </div>
                  <div className="form-field">
                    <label htmlFor="donor-email">Email *</label>
                    <input
                      id="donor-email"
                      type="email"
                      required
                      value={donorForm.donorEmail}
                      onChange={(e) => setDonorForm({ ...donorForm, donorEmail: e.target.value })}
                    />
                  </div>
                  <div className="form-field">
                    <label htmlFor="donor-phone">Phone / WhatsApp</label>
                    <input
                      id="donor-phone"
                      value={donorForm.phone}
                      onChange={(e) => setDonorForm({ ...donorForm, phone: e.target.value })}
                    />
                  </div>
                  <div className="form-field">
                    <label htmlFor="donor-purpose">Allocation</label>
                    <select
                      id="donor-purpose"
                      value={donorForm.purpose}
                      onChange={(e) => setDonorForm({ ...donorForm, purpose: e.target.value })}
                    >
                      <option value="Seeds, Tools & Mountain Reforestation">
                        Seeds, Tools &amp; Mountain Reforestation
                      </option>
                      <option value="Native Seedlings & Nursery Care">
                        Native Seedlings &amp; Nursery Care
                      </option>
                      <option value="Camp Maintenance & Volunteer Meals">
                        Camp Maintenance &amp; Volunteer Meals
                      </option>
                    </select>
                  </div>
                </div>

                <div
                  style={{
                    marginTop: '1.25rem',
                    display: 'flex',
                    flexWrap: 'wrap',
                    justifyContent: 'flex-end',
                    gap: '0.75rem',
                  }}
                >
                  {!donationConfig?.configured && (
                    <a
                      href={`https://wa.me/${String(overview?.settings?.contactPhone || '+94 77 777 1348').replace(/[^0-9]/g, '')}?text=${encodeURIComponent(
                        `Hello Rewild Sri Lanka! I would like to support with ${donateModal.currency} ${donateModal.amount} (${donorForm.purpose}). Name: ${donorForm.donorName || 'Supporter'}`
                      )}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn btn-outline-dark btn-sm"
                    >
                      Coordinate via WhatsApp
                    </a>
                  )}
                  <button
                    type="button"
                    className="btn btn-outline-dark btn-sm"
                    onClick={() => setDonateModal(null)}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="btn btn-accent btn-sm"
                    disabled={donateState.submitting || !donationConfig?.configured}
                  >
                    {donateState.submitting
                      ? 'Redirecting to PayHere...'
                      : donationConfig?.configured
                        ? 'Proceed to PayHere Checkout'
                        : 'Checkout Inactive Until Configured'}
                  </button>
                </div>
              </form>
            )}
          </div>
        )}
      </Modal>

      {showChatbot && (
        <CampChatbot
          projects={projectsList}
          contactPhone={overview?.settings?.contactPhone || '+94 77 777 1348'}
          onOpenVolunteer={openVolunteer}
          onOpenStatusLookup={() => {
            setStatusLookupState({ loading: false, error: '', result: null });
            setStatusModalOpen(true);
          }}
          onOpenDonate={openDonate}
          onOpenContact={() => {
            setContactState({ submitting: false, error: '', submitted: false, whatsappUrl: '' });
            setContactModalOpen(true);
          }}
          onNavigateSection={(hash) => navigateHome(hash)}
        />
      )}
    </SiteLayout>
  );
}

