import { useEffect, useState } from 'react';
import { BrandLogo } from '../components/BrandLogo';
import { compressImageFile, formatBytes } from '../utils/imageCompress';
import {
  adminDelete,
  adminGet,
  adminPatch,
  adminPost,
  adminPut,
  connectWhatsAppQr,
  disconnectWhatsAppQr,
  downloadDonationsCsv,
  fetchAdminMe,
  getWhatsAppQrStatus,
  getStoredToken,
  loginAdmin,
  setStoredToken,
  sendWhatsAppTest,
  uploadAdminImage,
} from '../services/api';

const ADMIN_TABS = [
  { id: 'dashboard', label: 'Dashboard' },
  { id: 'applications', label: 'Volunteer Applications' },
  { id: 'volunteers', label: 'Volunteers' },
  { id: 'projects', label: 'Reforestation Projects' },
  { id: 'donations', label: 'Donations' },
  { id: 'prospects', label: 'Prospects / Contacts' },
  { id: 'gallery', label: 'Content & Gallery' },
  { id: 'settings', label: 'Settings' },
];

const APP_STATUSES = ['New', 'Under Review', 'Approved', 'Rejected', 'Completed', 'Cancelled'];
const PROJECT_STATUSES = ['Planning', 'Active', 'In Progress', 'Completed', 'On Hold'];
const DONATION_STATUSES = ['Recorded', 'Pending Verification', 'Verified', 'Cancelled'];
const PROSPECT_STATUSES = ['New', 'Contacted', 'Qualified', 'Archived'];
const GALLERY_CATEGORIES = ['Landscapes', 'Volunteers', 'Nursery', 'Reforestation', 'Camp'];

export function AdminDashboardPage({ onExitAdmin, onDataMutated }) {
  const [adminUser, setAdminUser] = useState(null);
  const [checkingAuth, setCheckingAuth] = useState(Boolean(getStoredToken()));
  const [loginEmail, setLoginEmail] = useState('admin@rewildsrilanka.org');
  const [loginPassword, setLoginPassword] = useState('RewildAdmin2026!');
  const [loginError, setLoginError] = useState('');
  const [activeTab, setActiveTab] = useState('dashboard');
  const [notice, setNotice] = useState('');

  const [dashboard, setDashboard] = useState(null);
  const [applications, setApplications] = useState([]);
  const [appFilter, setAppFilter] = useState('All');
  const [selectedApp, setSelectedApp] = useState(null);
  const [volunteers, setVolunteers] = useState([]);
  const [projects, setProjects] = useState([]);
  const [donations, setDonations] = useState([]);
  const [donationReport, setDonationReport] = useState(null);
  const [prospects, setProspects] = useState([]);
  const [gallery, setGallery] = useState([]);
  const [settings, setSettings] = useState(null);
  const [emailLogs, setEmailLogs] = useState([]);
  const [mediaUsage, setMediaUsage] = useState(null);
  const [galleryTabFilter, setGalleryTabFilter] = useState('All');
  const [carouselUrlDraft, setCarouselUrlDraft] = useState('');
  const [carouselCaptionDraft, setCarouselCaptionDraft] = useState('');
  const [whatsappQrStatus, setWhatsappQrStatus] = useState({ status: 'DISCONNECTED', qr: '', user: '' });
  const [whatsappQrAvailable, setWhatsappQrAvailable] = useState(null);
  const [whatsappQrBusy, setWhatsappQrBusy] = useState(false);
  const [whatsappQrError, setWhatsappQrError] = useState('');
  const [whatsappTestStatus, setWhatsappTestStatus] = useState('');
  const [appNotesDraft, setAppNotesDraft] = useState('');

  // Inline create/edit form states
  const [volunteerForm, setVolunteerForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    country: '',
    volunteerType: 'Individual',
    assignedProject: '',
    arrivalDate: '',
    hoursLogged: 0,
    status: 'Scheduled',
  });
  const [projectForm, setProjectForm] = useState({
    id: '',
    name: '',
    location: '',
    shortDescription: '',
    fullDescription: '',
    coverImage: '/uploads/project-ridge.jpg',
    startDate: '',
    status: 'Active',
    area: '5.0 ha',
    treesPlanted: 0,
    targetTrees: 5000,
    progress: 0,
    speciesText: '',
    objectivesText: '',
    isPublished: true,
  });
  const [updateForm, setUpdateForm] = useState({
    projectId: '',
    title: '',
    note: '',
    treesPlanted: '',
    progress: '',
  });
  const [donationForm, setDonationForm] = useState({
    donorName: '',
    donorEmail: '',
    amount: 50,
    frequency: 'One-Time',
    purpose: 'Seeds & Native Seedlings',
    projectRef: '',
    status: 'Recorded',
    paymentReference: '',
    notes: '',
  });
  const [prospectForm, setProspectForm] = useState({
    name: '',
    email: '',
    phone: '',
    organization: '',
    interestArea: 'General Inquiry',
    message: '',
  });
  const [galleryForm, setGalleryForm] = useState({
    title: '',
    category: 'Reforestation',
    section: 'Central Highlands',
    caption: '',
    imageUrl: '/uploads/project-ridge.jpg',
  });

  const flashNotice = (msg) => {
    setNotice(msg);
    setTimeout(() => setNotice(''), 3500);
  };

  const loadAllAdminData = async () => {
    const [dashRes, appRes, volRes, projRes, donRes, repRes, prosRes, galRes, setRes, logRes, usageRes] =
      await Promise.all([
        adminGet('/dashboard'),
        adminGet('/applications'),
        adminGet('/volunteers'),
        adminGet('/projects'),
        adminGet('/donations'),
        adminGet('/donations/report'),
        adminGet('/prospects'),
        adminGet('/gallery'),
        adminGet('/settings'),
        adminGet('/email-logs'),
        adminGet('/media/usage').catch(() => null),
      ]);
    setDashboard(dashRes);
    setApplications(appRes.applications || []);
    setVolunteers(volRes.volunteers || []);
    setProjects(projRes.projects || []);
    setDonations(donRes.donations || []);
    setDonationReport(repRes || null);
    setProspects(prosRes.prospects || []);
    setGallery(galRes.items || []);
    setSettings(setRes.settings || {});
    setEmailLogs(logRes.logs || []);
    setMediaUsage(usageRes);
    if (onDataMutated) onDataMutated();
  };

  useEffect(() => {
    const token = getStoredToken();
    if (!token) {
      setCheckingAuth(false);
      return;
    }
    fetchAdminMe()
      .then((res) => {
        setAdminUser(res.admin);
        return loadAllAdminData();
      })
      .catch(() => {
        setStoredToken('');
        setAdminUser(null);
      })
      .finally(() => setCheckingAuth(false));
  }, []);

  useEffect(() => {
    if (!adminUser || activeTab !== 'settings') return undefined;

    let active = true;
    const refreshStatus = async () => {
      try {
        const status = await getWhatsAppQrStatus();
        if (active) {
          setWhatsappQrStatus(status);
          setWhatsappQrAvailable(true);
          setWhatsappQrError('');
        }
      } catch (error) {
        if (active) {
          setWhatsappQrAvailable(false);
          setWhatsappQrError(`WhatsApp API status check failed: ${error.message}`);
        }
      }
    };

    refreshStatus();
    const intervalId = window.setInterval(refreshStatus, 2000);
    return () => {
      active = false;
      window.clearInterval(intervalId);
    };
  }, [adminUser, activeTab]);

  const handleWhatsAppQrConnect = async () => {
    setWhatsappQrBusy(true);
    setWhatsappQrError('');
    try {
      setWhatsappQrStatus(await connectWhatsAppQr());
      setWhatsappQrAvailable(true);
    } catch (error) {
      setWhatsappQrError(error.message || 'Could not start WhatsApp QR connection.');
    } finally {
      setWhatsappQrBusy(false);
    }
  };

  const handleWhatsAppQrDisconnect = async () => {
    setWhatsappQrBusy(true);
    setWhatsappQrError('');
    try {
      setWhatsappQrStatus(await disconnectWhatsAppQr());
    } catch (error) {
      setWhatsappQrError(error.message || 'Could not disconnect WhatsApp.');
    } finally {
      setWhatsappQrBusy(false);
    }
  };

  const handleWhatsAppTest = async () => {
    setWhatsappQrBusy(true);
    setWhatsappQrError('');
    setWhatsappTestStatus('');
    try {
      const recipient = settings?.donationConfig?.adminWhatsappNumbers || '';
      const result = await sendWhatsAppTest(recipient);
      setWhatsappTestStatus(
        `${result.status || 'Test message submitted.'}${
          result.recipient ? ` — recipient: ${result.recipient}` : ''
        }`
      );
      await loadAllAdminData();
    } catch (error) {
      setWhatsappQrError(error.message || 'Could not send the WhatsApp test message.');
      await getWhatsAppQrStatus().then(setWhatsappQrStatus).catch(() => {});
    } finally {
      setWhatsappQrBusy(false);
    }
  };

  const whatsappSenderDigits = String(whatsappQrStatus.sender || '').replace(/\D/g, '');
  const whatsappRecipientDigits = String(settings?.donationConfig?.adminWhatsappNumbers || '')
    .split(',')[0]
    .replace(/\D/g, '');
  const whatsappConnectionName =
    whatsappQrStatus.user && whatsappQrStatus.user !== whatsappQrStatus.sender
      ? whatsappQrStatus.user
      : adminUser?.name;
  const senderMatchesRecipient =
    whatsappSenderDigits && whatsappRecipientDigits && whatsappSenderDigits === whatsappRecipientDigits;

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoginError('');
    try {
      const res = await loginAdmin(loginEmail, loginPassword);
      setStoredToken(res.token);
      setAdminUser(res.admin);
      await loadAllAdminData();
    } catch (err) {
      setLoginError(err.message || 'Unable to sign in.');
    }
  };

  const handleLogout = () => {
    setStoredToken('');
    setAdminUser(null);
  };

  const handleImageFileUpload = async (file, onUrl) => {
    if (!file) return;
    try {
      const compressed = await compressImageFile(file);
      const { url } = await uploadAdminImage(compressed);
      await onUrl(url);
      const usage = await adminGet('/media/usage').catch(() => null);
      if (usage) setMediaUsage(usage);
      flashNotice(
        compressed.size < file.size
          ? `Compressed (${formatBytes(file.size)} → ${formatBytes(compressed.size)}) and uploaded.`
          : `Image uploaded (${formatBytes(compressed.size)}).`
      );
    } catch (err) {
      flashNotice(err.message);
    }
  };

  const saveHeroSlides = async (nextSlides, message) => {
    const updatedSettings = {
      ...(settings || {}),
      donationConfig: {
        ...((settings || {}).donationConfig || {}),
        heroSlides: nextSlides,
      },
    };
    const res = await adminPut('/settings', updatedSettings);
    setSettings(res.settings || updatedSettings);
    if (onDataMutated) onDataMutated();
    flashNotice(message);
  };

  if (checkingAuth) {
    return <div className="admin-loading">Checking administrator session...</div>;
  }

  if (!adminUser) {
    return (
      <div className="admin-login-shell">
        <div className="admin-login-card">
          <div style={{ marginBottom: '1.25rem' }}>
            <BrandLogo variant="light" />
          </div>
          <h1>Camp Administration</h1>
          <p>
            Sign in with your administrator credentials to manage volunteer applications,
            reforestation sections, volunteers, donations, and inquiries.
          </p>
          {loginError && <div className="admin-error">{loginError}</div>}
          <form onSubmit={handleLogin} className="admin-login-form">
            <div className="form-field">
              <label htmlFor="admin-email">Administrator Email</label>
              <input
                id="admin-email"
                type="email"
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
                placeholder="admin@rewildsrilanka.org"
                required
              />
            </div>
            <div className="form-field">
              <label htmlFor="admin-password">Password</label>
              <input
                id="admin-password"
                type="password"
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
                required
              />
            </div>
            <button type="submit" className="btn btn-primary" style={{ width: '100%' }}>
              Sign In to Dashboard
            </button>
            <button
              type="button"
              className="btn btn-outline-dark btn-sm"
              style={{ width: '100%' }}
              onClick={onExitAdmin}
            >
              ← Return to Public Website
            </button>
          </form>
        </div>
      </div>
    );
  }

  const filteredApplications =
    appFilter === 'All'
      ? applications
      : applications.filter((a) => a.status === appFilter);

  const resetProjectForm = () =>
    setProjectForm({
      id: '',
      name: '',
      location: '',
      shortDescription: '',
      fullDescription: '',
      coverImage: '/uploads/project-ridge.jpg',
      startDate: '',
      status: 'Active',
      area: '5.0 ha',
      treesPlanted: 0,
      targetTrees: 5000,
      progress: 0,
      speciesText: '',
      objectivesText: '',
      isPublished: true,
    });

  return (
    <div className="admin-shell">
      <header className="admin-topbar">
        <div className="admin-topbar-left">
          <BrandLogo variant="dark" compact />
          <div>
            <strong>Rewild Sri Lanka · Administration</strong>
            <small>{adminUser.email}</small>
          </div>
        </div>
        <div className="admin-topbar-actions">
          <button type="button" className="btn btn-outline-light btn-sm" onClick={onExitAdmin}>
            View Public Site
          </button>
          <button type="button" className="btn btn-light btn-sm" onClick={handleLogout}>
            Sign Out
          </button>
        </div>
      </header>

      <div className="admin-body">
        <aside className="admin-sidebar" aria-label="Administration sections">
          {ADMIN_TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              className={`admin-nav-btn ${activeTab === tab.id ? 'active' : ''}`}
              onClick={() => setActiveTab(tab.id)}
            >
              {tab.label}
            </button>
          ))}
        </aside>

        <main className="admin-content">
          {notice && <div className="admin-toast">{notice}</div>}

          {/* 1. DASHBOARD */}
          {activeTab === 'dashboard' && dashboard && (
            <div>
              <h2>Overview</h2>
              <div className="admin-kpi-grid">
                <div className="admin-kpi-card">
                  <span>Total Applications</span>
                  <strong>{dashboard.stats.totalApplications}</strong>
                </div>
                <div className="admin-kpi-card">
                  <span>Pending Review</span>
                  <strong>{dashboard.stats.pendingApplications}</strong>
                </div>
                <div className="admin-kpi-card">
                  <span>Registered Volunteers</span>
                  <strong>{dashboard.stats.approvedVolunteers}</strong>
                </div>
                <div className="admin-kpi-card">
                  <span>Active Projects</span>
                  <strong>{dashboard.stats.activeProjects}</strong>
                </div>
                <div className="admin-kpi-card">
                  <span>Recorded Donations</span>
                  <strong>${dashboard.stats.totalDonationsAmount.toLocaleString()}</strong>
                </div>
                <div className="admin-kpi-card">
                  <span>New Prospects</span>
                  <strong>{dashboard.stats.newProspects}</strong>
                </div>
              </div>

              <div className="admin-panel" style={{ marginTop: '1.5rem' }}>
                <h3>Recent Activities</h3>
                <div className="admin-activity-list">
                  {dashboard.recentActivities.map((act) => (
                    <div key={act.id} className="admin-activity-item">
                      <span className="program-tag" style={{ marginBottom: 0 }}>
                        {act.kind}
                      </span>
                      <div>
                        <strong>{act.title}</strong>
                        <small>{act.detail}</small>
                      </div>
                      <span className="admin-date">
                        {new Date(act.date).toLocaleDateString()}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* 2. VOLUNTEER APPLICATIONS */}
          {activeTab === 'applications' && (
            <div>
              <div className="admin-section-head">
                <h2>Volunteer Applications</h2>
                <div className="gallery-filters">
                  {['All', ...APP_STATUSES].map((st) => (
                    <button
                      key={st}
                      type="button"
                      className={`filter-chip ${appFilter === st ? 'active' : ''}`}
                      onClick={() => setAppFilter(st)}
                    >
                      {st}
                    </button>
                  ))}
                </div>
              </div>

              <div className="admin-panel table-wrap">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>Applicant</th>
                      <th>Type</th>
                      <th>Country</th>
                      <th>Arrival / Duration</th>
                      <th>Status</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredApplications.map((app) => (
                      <tr key={app._id}>
                        <td>
                          <strong>{app.fullName}</strong>
                          <small>{app.email}</small>
                        </td>
                        <td>
                          {app.applicationType}
                          {app.participantsCount > 1 && ` (${app.participantsCount})`}
                        </td>
                        <td>{app.country}</td>
                        <td>
                          {app.arrivalDate || 'Flexible'} · {app.duration}
                        </td>
                        <td>
                          <select
                            value={app.status}
                            onChange={async (e) => {
                              await adminPatch(`/applications/${app._id}`, {
                                status: e.target.value,
                              });
                              await loadAllAdminData();
                              flashNotice(`Application marked ${e.target.value}.`);
                            }}
                          >
                            {APP_STATUSES.map((s) => (
                              <option key={s} value={s}>
                                {s}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="admin-actions-cell">
                          <button
                            type="button"
                            className="btn btn-outline-dark btn-sm"
                            onClick={() => {
                              setSelectedApp(app);
                              setAppNotesDraft(app.adminNotes || '');
                            }}
                          >
                            Details
                          </button>
                          <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            onClick={async () => {
                              await adminPost(`/applications/${app._id}/register-volunteer`, {});
                              await loadAllAdminData();
                              flashNotice('Applicant approved and registered as volunteer.');
                            }}
                          >
                            Approve &amp; Register
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {selectedApp && (
                <div className="admin-panel" style={{ marginTop: '1.25rem' }}>
                  <div className="admin-section-head">
                    <h3>Application Details — {selectedApp.fullName}</h3>
                    <button
                      type="button"
                      className="btn btn-outline-dark btn-sm"
                      onClick={() => setSelectedApp(null)}
                    >
                      Close
                    </button>
                  </div>
                  <div className="admin-detail-grid">
                    <div><strong>Reference ID:</strong> #{selectedApp._id}</div>
                    <div><strong>Email:</strong> {selectedApp.email}</div>
                    <div><strong>Phone / WhatsApp:</strong> {selectedApp.phone}</div>
                    <div><strong>Country:</strong> {selectedApp.country}</div>
                    <div><strong>Type:</strong> {selectedApp.applicationType}</div>
                    {selectedApp.groupName && (
                      <div><strong>Group / School:</strong> {selectedApp.groupName}</div>
                    )}
                    {selectedApp.contactPerson && (
                      <div><strong>Contact Person:</strong> {selectedApp.contactPerson}</div>
                    )}
                    <div><strong>Participants:</strong> {selectedApp.participantsCount}</div>
                    <div><strong>Experience:</strong> {selectedApp.experience || '—'}</div>
                    <div><strong>Motivation:</strong> {selectedApp.motivation || '—'}</div>
                    <div><strong>Comments:</strong> {selectedApp.comments || '—'}</div>
                    {selectedApp.additionalInfo && (
                      <div><strong>Group Info:</strong> {selectedApp.additionalInfo}</div>
                    )}
                  </div>
                  <div className="form-field" style={{ marginTop: '1rem' }}>
                    <label>Coordinator Notes (shown to applicant on status lookup)</label>
                    <textarea
                      rows="2"
                      value={appNotesDraft}
                      onChange={(e) => setAppNotesDraft(e.target.value)}
                    />
                  </div>
                  <div style={{ marginTop: '1rem', display: 'flex', gap: '0.65rem', flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      onClick={async () => {
                        const res = await adminPatch(`/applications/${selectedApp._id}`, {
                          adminNotes: appNotesDraft,
                        });
                        setSelectedApp(res.application);
                        await loadAllAdminData();
                        flashNotice('Coordinator notes saved.');
                      }}
                    >
                      Save Notes
                    </button>
                    <button
                      type="button"
                      className="btn btn-outline-dark btn-sm"
                      onClick={async () => {
                        await adminDelete(`/applications/${selectedApp._id}`);
                        setSelectedApp(null);
                        await loadAllAdminData();
                        flashNotice('Application deleted.');
                      }}
                    >
                      Delete Application
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* 3. VOLUNTEERS */}
          {activeTab === 'volunteers' && (
            <div>
              <h2>Volunteers</h2>
              <form
                className="admin-panel form-grid"
                onSubmit={async (e) => {
                  e.preventDefault();
                  await adminPost('/volunteers', {
                    ...volunteerForm,
                    assignedProject: volunteerForm.assignedProject || null,
                    hoursLogged: Number(volunteerForm.hoursLogged) || 0,
                  });
                  setVolunteerForm({
                    fullName: '',
                    email: '',
                    phone: '',
                    country: '',
                    volunteerType: 'Individual',
                    assignedProject: '',
                    arrivalDate: '',
                    hoursLogged: 0,
                    status: 'Scheduled',
                  });
                  await loadAllAdminData();
                  flashNotice('Volunteer registered.');
                }}
              >
                <div className="form-field">
                  <label>Full Name</label>
                  <input
                    required
                    value={volunteerForm.fullName}
                    onChange={(e) =>
                      setVolunteerForm({ ...volunteerForm, fullName: e.target.value })
                    }
                  />
                </div>
                <div className="form-field">
                  <label>Email</label>
                  <input
                    required
                    type="email"
                    value={volunteerForm.email}
                    onChange={(e) =>
                      setVolunteerForm({ ...volunteerForm, email: e.target.value })
                    }
                  />
                </div>
                <div className="form-field">
                  <label>Country</label>
                  <input
                    value={volunteerForm.country}
                    onChange={(e) =>
                      setVolunteerForm({ ...volunteerForm, country: e.target.value })
                    }
                  />
                </div>
                <div className="form-field">
                  <label>Assigned Section</label>
                  <select
                    value={volunteerForm.assignedProject}
                    onChange={(e) =>
                      setVolunteerForm({ ...volunteerForm, assignedProject: e.target.value })
                    }
                  >
                    <option value="">General Camp</option>
                    {projects.map((p) => (
                      <option key={p._id} value={p._id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-field">
                  <label>Hours Logged</label>
                  <input
                    type="number"
                    min="0"
                    value={volunteerForm.hoursLogged}
                    onChange={(e) =>
                      setVolunteerForm({ ...volunteerForm, hoursLogged: e.target.value })
                    }
                  />
                </div>
                <div className="form-field">
                  <label>Status</label>
                  <select
                    value={volunteerForm.status}
                    onChange={(e) =>
                      setVolunteerForm({ ...volunteerForm, status: e.target.value })
                    }
                  >
                    {['Scheduled', 'Active', 'Completed', 'Inactive'].map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-field full">
                  <button type="submit" className="btn btn-primary btn-sm" style={{ width: 'fit-content' }}>
                    Register Volunteer
                  </button>
                </div>
              </form>

              <div className="admin-panel table-wrap" style={{ marginTop: '1.25rem' }}>
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>Name</th>
                      <th>Section</th>
                      <th>Hours</th>
                      <th>Status</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {volunteers.map((vol) => (
                      <tr key={vol._id}>
                        <td>
                          <strong>{vol.fullName}</strong>
                          <small>{vol.email} · {vol.country}</small>
                        </td>
                        <td>{vol.assignedProject?.name || 'General Camp'}</td>
                        <td>
                          <input
                            type="number"
                            min="0"
                            style={{ width: '80px' }}
                            defaultValue={vol.hoursLogged}
                            onBlur={async (e) => {
                              const val = Number(e.target.value) || 0;
                              if (val !== vol.hoursLogged) {
                                await adminPut(`/volunteers/${vol._id}`, { hoursLogged: val });
                                await loadAllAdminData();
                                flashNotice('Volunteer hours updated.');
                              }
                            }}
                          />
                        </td>
                        <td>
                          <select
                            value={vol.status}
                            onChange={async (e) => {
                              await adminPut(`/volunteers/${vol._id}`, { status: e.target.value });
                              await loadAllAdminData();
                              flashNotice('Volunteer status updated.');
                            }}
                          >
                            {['Scheduled', 'Active', 'Completed', 'Inactive'].map((s) => (
                              <option key={s} value={s}>
                                {s}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td>
                          <button
                            type="button"
                            className="btn btn-outline-dark btn-sm"
                            onClick={async () => {
                              await adminDelete(`/volunteers/${vol._id}`);
                              await loadAllAdminData();
                              flashNotice('Volunteer removed.');
                            }}
                          >
                            Delete
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* 4. REFORESTATION PROJECTS */}
          {activeTab === 'projects' && (
            <div>
              <h2>Reforestation Projects</h2>
              <form
                className="admin-panel form-grid"
                onSubmit={async (e) => {
                  e.preventDefault();
                  const payload = {
                    name: projectForm.name,
                    location: projectForm.location,
                    shortDescription: projectForm.shortDescription,
                    fullDescription: projectForm.fullDescription,
                    coverImage: projectForm.coverImage,
                    startDate: projectForm.startDate,
                    status: projectForm.status,
                    area: projectForm.area,
                    treesPlanted: Number(projectForm.treesPlanted) || 0,
                    targetTrees: Number(projectForm.targetTrees) || 1000,
                    progress: Math.min(100, Math.max(0, Number(projectForm.progress) || 0)),
                    species: projectForm.speciesText
                      .split(',')
                      .map((s) => s.trim())
                      .filter(Boolean),
                    objectives: projectForm.objectivesText
                      .split('\n')
                      .map((s) => s.trim())
                      .filter(Boolean),
                    isPublished: projectForm.isPublished,
                  };
                  if (projectForm.id) {
                    await adminPut(`/projects/${projectForm.id}`, payload);
                    flashNotice('Project updated.');
                  } else {
                    await adminPost('/projects', payload);
                    flashNotice('Project created.');
                  }
                  resetProjectForm();
                  await loadAllAdminData();
                }}
              >
                <div className="form-field">
                  <label>Project / Section Name</label>
                  <input
                    required
                    value={projectForm.name}
                    onChange={(e) => setProjectForm({ ...projectForm, name: e.target.value })}
                  />
                </div>
                <div className="form-field">
                  <label>Mountain Section / Location</label>
                  <input
                    required
                    value={projectForm.location}
                    onChange={(e) => setProjectForm({ ...projectForm, location: e.target.value })}
                  />
                </div>
                <div className="form-field">
                  <label>Status</label>
                  <select
                    value={projectForm.status}
                    onChange={(e) => setProjectForm({ ...projectForm, status: e.target.value })}
                  >
                    {PROJECT_STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-field">
                  <label>Area Restored</label>
                  <input
                    value={projectForm.area}
                    onChange={(e) => setProjectForm({ ...projectForm, area: e.target.value })}
                  />
                </div>
                <div className="form-field">
                  <label>Trees Planted</label>
                  <input
                    type="number"
                    min="0"
                    value={projectForm.treesPlanted}
                    onChange={(e) =>
                      setProjectForm({ ...projectForm, treesPlanted: e.target.value })
                    }
                  />
                </div>
                <div className="form-field">
                  <label>Progress %</label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    value={projectForm.progress}
                    onChange={(e) => setProjectForm({ ...projectForm, progress: e.target.value })}
                  />
                </div>
                <div className="form-field">
                  <label>Cover Photo URL</label>
                  <input
                    value={projectForm.coverImage}
                    onChange={(e) =>
                      setProjectForm({ ...projectForm, coverImage: e.target.value })
                    }
                  />
                </div>
                <div className="form-field">
                  <label>Or Upload Cover Photo</label>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) =>
                      handleImageFileUpload(e.target.files?.[0], (url) =>
                        setProjectForm({ ...projectForm, coverImage: url })
                      )
                    }
                  />
                </div>
                <div className="form-field full">
                  <label>Short Description</label>
                  <textarea
                    rows="2"
                    required
                    value={projectForm.shortDescription}
                    onChange={(e) =>
                      setProjectForm({ ...projectForm, shortDescription: e.target.value })
                    }
                  />
                </div>
                <div className="form-field full">
                  <label>Tree Species (comma-separated)</label>
                  <input
                    value={projectForm.speciesText}
                    onChange={(e) =>
                      setProjectForm({ ...projectForm, speciesText: e.target.value })
                    }
                  />
                </div>
                <div className="form-field full" style={{ flexDirection: 'row', gap: '0.75rem' }}>
                  <button type="submit" className="btn btn-primary btn-sm">
                    {projectForm.id ? 'Update Project' : 'Create Project'}
                  </button>
                  {projectForm.id && (
                    <button
                      type="button"
                      className="btn btn-outline-dark btn-sm"
                      onClick={resetProjectForm}
                    >
                      Cancel Edit
                    </button>
                  )}
                </div>
              </form>

              <form
                className="admin-panel form-grid"
                style={{ marginTop: '1.25rem' }}
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (!updateForm.projectId) return;
                  await adminPost(`/projects/${updateForm.projectId}/updates`, {
                    title: updateForm.title,
                    note: updateForm.note,
                    treesPlanted:
                      updateForm.treesPlanted !== '' ? Number(updateForm.treesPlanted) : undefined,
                    progress:
                      updateForm.progress !== '' ? Number(updateForm.progress) : undefined,
                  });
                  setUpdateForm({ projectId: '', title: '', note: '', treesPlanted: '', progress: '' });
                  await loadAllAdminData();
                  flashNotice('Project progress update recorded.');
                }}
              >
                <div className="form-field full">
                  <strong>Post Field Update &amp; Record Progress</strong>
                </div>
                <div className="form-field">
                  <label>Project</label>
                  <select
                    required
                    value={updateForm.projectId}
                    onChange={(e) => setUpdateForm({ ...updateForm, projectId: e.target.value })}
                  >
                    <option value="">Select section...</option>
                    {projects.map((p) => (
                      <option key={p._id} value={p._id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-field">
                  <label>Update Headline</label>
                  <input
                    required
                    value={updateForm.title}
                    onChange={(e) => setUpdateForm({ ...updateForm, title: e.target.value })}
                  />
                </div>
                <div className="form-field">
                  <label>Updated Trees Planted (optional)</label>
                  <input
                    type="number"
                    min="0"
                    value={updateForm.treesPlanted}
                    onChange={(e) =>
                      setUpdateForm({ ...updateForm, treesPlanted: e.target.value })
                    }
                  />
                </div>
                <div className="form-field">
                  <label>Updated Progress % (optional)</label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    value={updateForm.progress}
                    onChange={(e) => setUpdateForm({ ...updateForm, progress: e.target.value })}
                  />
                </div>
                <div className="form-field full">
                  <label>Field Notes</label>
                  <textarea
                    rows="2"
                    required
                    value={updateForm.note}
                    onChange={(e) => setUpdateForm({ ...updateForm, note: e.target.value })}
                  />
                </div>
                <div className="form-field full">
                  <button type="submit" className="btn btn-accent btn-sm" style={{ width: 'fit-content' }}>
                    Record Update
                  </button>
                </div>
              </form>

              <div className="admin-panel table-wrap" style={{ marginTop: '1.25rem' }}>
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>Project</th>
                      <th>Status</th>
                      <th>Progress</th>
                      <th>Published</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {projects.map((p) => (
                      <tr key={p._id}>
                        <td>
                          <strong>{p.name}</strong>
                          <small>{p.location}</small>
                        </td>
                        <td>{p.status}</td>
                        <td>
                          {p.treesPlanted.toLocaleString()} trees · {p.progress}%
                        </td>
                        <td>{p.isPublished ? 'Published' : 'Archived'}</td>
                        <td className="admin-actions-cell">
                          <button
                            type="button"
                            className="btn btn-outline-dark btn-sm"
                            onClick={() =>
                              setProjectForm({
                                id: p._id,
                                name: p.name,
                                location: p.location,
                                shortDescription: p.shortDescription,
                                fullDescription: p.fullDescription || '',
                                coverImage: p.coverImage || '',
                                startDate: p.startDate || '',
                                status: p.status,
                                area: p.area || '',
                                treesPlanted: p.treesPlanted,
                                targetTrees: p.targetTrees,
                                progress: p.progress,
                                speciesText: (p.species || []).join(', '),
                                objectivesText: (p.objectives || []).join('\n'),
                                isPublished: p.isPublished,
                              })
                            }
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            className="btn btn-outline-dark btn-sm"
                            onClick={async () => {
                              await adminPut(`/projects/${p._id}`, {
                                isPublished: !p.isPublished,
                              });
                              await loadAllAdminData();
                              flashNotice(p.isPublished ? 'Project archived.' : 'Project published.');
                            }}
                          >
                            {p.isPublished ? 'Archive' : 'Publish'}
                          </button>
                          <button
                            type="button"
                            className="btn btn-outline-dark btn-sm"
                            onClick={async () => {
                              await adminDelete(`/projects/${p._id}`);
                              await loadAllAdminData();
                              flashNotice('Project deleted.');
                            }}
                          >
                            Delete
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* 5. DONATIONS */}
          {activeTab === 'donations' && (
            <div>
              <div className="admin-section-head">
                <h2>Donation Records &amp; Reporting</h2>
                <button
                  type="button"
                  className="btn btn-outline-dark btn-sm"
                  onClick={async () => {
                    try {
                      await downloadDonationsCsv();
                      flashNotice('CSV report downloaded.');
                    } catch (err) {
                      flashNotice(err.message);
                    }
                  }}
                >
                  Export CSV Report
                </button>
              </div>

              {donationReport?.byStatus?.length > 0 && (
                <div className="admin-kpi-grid" style={{ marginBottom: '1.25rem' }}>
                  {donationReport.byStatus.map((row, idx) => (
                    <div key={`${row.status}-${row.currency}-${idx}`} className="admin-kpi-card">
                      <span>
                        {row.status} ({row.currency}) · {row.count} record(s)
                      </span>
                      <strong>
                        {row.currency === 'LKR'
                          ? `LKR ${Number(row.total).toLocaleString()}`
                          : `$${Number(row.total).toLocaleString()}`}
                      </strong>
                    </div>
                  ))}
                </div>
              )}

              <form
                className="admin-panel form-grid"
                onSubmit={async (e) => {
                  e.preventDefault();
                  await adminPost('/donations', {
                    ...donationForm,
                    amount: Number(donationForm.amount) || 0,
                    projectRef: donationForm.projectRef || null,
                  });
                  setDonationForm({
                    donorName: '',
                    donorEmail: '',
                    amount: 50,
                    frequency: 'One-Time',
                    purpose: 'Seeds & Native Seedlings',
                    projectRef: '',
                    status: 'Recorded',
                    paymentReference: '',
                    notes: '',
                  });
                  await loadAllAdminData();
                  flashNotice('Donation record added.');
                }}
              >
                <div className="form-field">
                  <label>Donor / Organization Name</label>
                  <input
                    required
                    value={donationForm.donorName}
                    onChange={(e) =>
                      setDonationForm({ ...donationForm, donorName: e.target.value })
                    }
                  />
                </div>
                <div className="form-field">
                  <label>Amount (USD)</label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={donationForm.amount}
                    onChange={(e) => setDonationForm({ ...donationForm, amount: e.target.value })}
                  />
                </div>
                <div className="form-field">
                  <label>Purpose</label>
                  <input
                    value={donationForm.purpose}
                    onChange={(e) => setDonationForm({ ...donationForm, purpose: e.target.value })}
                  />
                </div>
                <div className="form-field">
                  <label>Reference / Receipt Note</label>
                  <input
                    value={donationForm.paymentReference}
                    onChange={(e) =>
                      setDonationForm({ ...donationForm, paymentReference: e.target.value })
                    }
                  />
                </div>
                <div className="form-field full">
                  <button type="submit" className="btn btn-primary btn-sm" style={{ width: 'fit-content' }}>
                    Add Donation Record
                  </button>
                </div>
              </form>

              <div className="admin-panel table-wrap" style={{ marginTop: '1.25rem' }}>
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>Donor</th>
                      <th>Amount</th>
                      <th>Purpose</th>
                      <th>Date</th>
                      <th>Status</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {donations.map((d) => (
                      <tr key={d._id}>
                        <td>
                          <strong>{d.donorName}</strong>
                          <small>{d.paymentReference || d.donorEmail || 'Manual entry'}</small>
                        </td>
                        <td>
                          <strong>${d.amount}</strong> {d.currency}
                        </td>
                        <td>{d.purpose}</td>
                        <td>{d.donatedAt}</td>
                        <td>
                          <select
                            value={d.status}
                            onChange={async (e) => {
                              await adminPut(`/donations/${d._id}`, { status: e.target.value });
                              await loadAllAdminData();
                              flashNotice('Donation status updated.');
                            }}
                          >
                            {DONATION_STATUSES.map((s) => (
                              <option key={s} value={s}>
                                {s}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td>
                          <button
                            type="button"
                            className="btn btn-outline-dark btn-sm"
                            onClick={async () => {
                              await adminDelete(`/donations/${d._id}`);
                              await loadAllAdminData();
                              flashNotice('Donation record deleted.');
                            }}
                          >
                            Delete
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* 6. PROSPECTS / CONTACTS */}
          {activeTab === 'prospects' && (
            <div>
              <h2>Prospects &amp; Contacts</h2>
              <form
                className="admin-panel form-grid"
                onSubmit={async (e) => {
                  e.preventDefault();
                  await adminPost('/prospects', prospectForm);
                  setProspectForm({
                    name: '',
                    email: '',
                    phone: '',
                    organization: '',
                    interestArea: 'General Inquiry',
                    message: '',
                  });
                  await loadAllAdminData();
                  flashNotice('Prospect saved.');
                }}
              >
                <div className="form-field">
                  <label>Name</label>
                  <input
                    required
                    value={prospectForm.name}
                    onChange={(e) => setProspectForm({ ...prospectForm, name: e.target.value })}
                  />
                </div>
                <div className="form-field">
                  <label>Email</label>
                  <input
                    required
                    type="email"
                    value={prospectForm.email}
                    onChange={(e) => setProspectForm({ ...prospectForm, email: e.target.value })}
                  />
                </div>
                <div className="form-field">
                  <label>Interest Area</label>
                  <select
                    value={prospectForm.interestArea}
                    onChange={(e) =>
                      setProspectForm({ ...prospectForm, interestArea: e.target.value })
                    }
                  >
                    {[
                      'Volunteering',
                      'School Visit',
                      'Group / Corporate',
                      'Donation / Sponsorship',
                      'General Inquiry',
                    ].map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-field">
                  <label>Message / Notes</label>
                  <input
                    value={prospectForm.message}
                    onChange={(e) => setProspectForm({ ...prospectForm, message: e.target.value })}
                  />
                </div>
                <div className="form-field full">
                  <button type="submit" className="btn btn-primary btn-sm" style={{ width: 'fit-content' }}>
                    Add Contact
                  </button>
                </div>
              </form>

              <div className="admin-panel table-wrap" style={{ marginTop: '1.25rem' }}>
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>Contact</th>
                      <th>Interest</th>
                      <th>Message</th>
                      <th>Status</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {prospects.map((p) => (
                      <tr key={p._id}>
                        <td>
                          <strong>{p.name}</strong>
                          <small>{p.email} {p.phone ? `· ${p.phone}` : ''}</small>
                        </td>
                        <td>{p.interestArea}</td>
                        <td style={{ maxWidth: '280px' }}>{p.message || '—'}</td>
                        <td>
                          <select
                            value={p.status}
                            onChange={async (e) => {
                              await adminPut(`/prospects/${p._id}`, { status: e.target.value });
                              await loadAllAdminData();
                              flashNotice('Prospect status updated.');
                            }}
                          >
                            {PROSPECT_STATUSES.map((s) => (
                              <option key={s} value={s}>
                                {s}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td>
                          <button
                            type="button"
                            className="btn btn-outline-dark btn-sm"
                            onClick={async () => {
                              await adminDelete(`/prospects/${p._id}`);
                              await loadAllAdminData();
                              flashNotice('Prospect deleted.');
                            }}
                          >
                            Delete
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* 7. CONTENT & GALLERY */}
          {activeTab === 'gallery' && (
            <div>
              <h2>Photo &amp; Media Manager</h2>

              {/* Storage Quota Meter */}
              {mediaUsage && (
                <div
                  className={`storage-meter ${mediaUsage.warningLevel || 'ok'}`}
                  style={{ marginBottom: '1.25rem' }}
                >
                  <div className="storage-meter-head">
                    <strong>
                      Photo Storage ({mediaUsage.storageMode === 'r2' ? 'Cloudflare R2' : mediaUsage.storageMode === 'd1' ? 'Cloudflare D1' : 'Server Disk'}):{' '}
                      {formatBytes(mediaUsage.usedBytes)} / {formatBytes(mediaUsage.limitBytes)} ({mediaUsage.percent}%)
                    </strong>
                    <span>{mediaUsage.count} uploaded file(s) · Auto-compressed before upload</span>
                  </div>
                  <div className="progress-track" style={{ marginBottom: '0.45rem' }}>
                    <div
                      className="progress-fill"
                      style={{
                        width: `${mediaUsage.percent}%`,
                        background:
                          mediaUsage.warningLevel === 'critical'
                            ? '#b42318'
                            : mediaUsage.warningLevel === 'warning'
                              ? '#b54708'
                              : 'var(--green-natural)',
                      }}
                    />
                  </div>
                  {mediaUsage.warningLevel !== 'ok' && (
                    <small style={{ fontWeight: 600 }}>
                      {mediaUsage.warningLevel === 'critical'
                        ? 'Storage is almost full! Delete unused photos or enable Cloudflare R2 before uploading more.'
                        : 'Photo storage is filling up (75%+). Consider removing unused photos or enabling Cloudflare R2.'}
                    </small>
                  )}
                </div>
              )}

              {/* 1. Hero Background Carousel (Collapsible) */}
              <details className="admin-accordion" open>
                <summary>
                  <span>Hero Background Carousel (Auto-rotates every 5s)</span>
                  <span className="demo-pill">
                    {(settings?.donationConfig?.heroSlides || []).length || 'Default'} slides
                  </span>
                </summary>
                <div className="admin-accordion-body">
                  <div className="form-grid" style={{ marginBottom: '1rem' }}>
                    <div className="form-field">
                      <label>Upload New Carousel Photo (auto-compressed)</label>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          e.target.value = '';
                          handleImageFileUpload(file, async (url) => {
                            const current = settings?.donationConfig?.heroSlides || [];
                            const next = [
                              ...current,
                              { src: url, alt: carouselCaptionDraft || 'Rewild Sri Lanka mountain forest' },
                            ];
                            setCarouselCaptionDraft('');
                            await saveHeroSlides(next, 'Carousel photo added.');
                          });
                        }}
                      />
                    </div>
                    <div className="form-field">
                      <label>Caption / Alt Text (optional)</label>
                      <input
                        placeholder="e.g. Morning mist over North Ridge"
                        value={carouselCaptionDraft}
                        onChange={(e) => setCarouselCaptionDraft(e.target.value)}
                      />
                    </div>
                    <div className="form-field">
                      <label>Or Add Carousel Photo by URL</label>
                      <input
                        placeholder="https://... or /uploads/carousel/..."
                        value={carouselUrlDraft}
                        onChange={(e) => setCarouselUrlDraft(e.target.value)}
                      />
                    </div>
                    <div className="form-field" style={{ justifyContent: 'flex-end' }}>
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        style={{ width: 'fit-content' }}
                        onClick={async () => {
                          const url = carouselUrlDraft.trim();
                          if (!url) return;
                          const current = settings?.donationConfig?.heroSlides || [];
                          const next = [
                            ...current,
                            { src: url, alt: carouselCaptionDraft || 'Rewild Sri Lanka mountain forest' },
                          ];
                          setCarouselUrlDraft('');
                          setCarouselCaptionDraft('');
                          await saveHeroSlides(next, 'Carousel photo URL added.');
                        }}
                      >
                        Add URL to Carousel
                      </button>
                    </div>
                  </div>

                  {(settings?.donationConfig?.heroSlides || []).length === 0 ? (
                    <p style={{ margin: 0, fontSize: '0.88rem', color: 'var(--text-muted)' }}>
                      Currently using default carousel photos from <code>public/uploads/carousel/</code> and published gallery items. Upload a photo above to customize the carousel order directly from Admin.
                    </p>
                  ) : (
                    <div className="admin-gallery-grid">
                      {(settings?.donationConfig?.heroSlides || []).map((slide, idx) => (
                        <div key={`${slide.src}-${idx}`} className="admin-gallery-card">
                          <img src={slide.src} alt={slide.alt || `Slide ${idx + 1}`} />
                          <div style={{ padding: '0.8rem' }}>
                            <div className="project-location">Slide #{idx + 1}</div>
                            <strong style={{ display: 'block', marginBottom: '0.45rem', fontSize: '0.9rem' }}>
                              {slide.alt || 'Hero Slide'}
                            </strong>
                            <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }}>
                              <button
                                type="button"
                                className="btn btn-outline-dark btn-sm"
                                disabled={idx === 0}
                                onClick={async () => {
                                  const list = [...(settings?.donationConfig?.heroSlides || [])];
                                  [list[idx - 1], list[idx]] = [list[idx], list[idx - 1]];
                                  await saveHeroSlides(list, 'Slide moved left.');
                                }}
                              >
                                ←
                              </button>
                              <button
                                type="button"
                                className="btn btn-outline-dark btn-sm"
                                disabled={idx === (settings?.donationConfig?.heroSlides || []).length - 1}
                                onClick={async () => {
                                  const list = [...(settings?.donationConfig?.heroSlides || [])];
                                  [list[idx + 1], list[idx]] = [list[idx], list[idx + 1]];
                                  await saveHeroSlides(list, 'Slide moved right.');
                                }}
                              >
                                →
                              </button>
                              <button
                                type="button"
                                className="btn btn-outline-dark btn-sm"
                                onClick={async () => {
                                  const list = (settings?.donationConfig?.heroSlides || []).filter(
                                    (_, i) => i !== idx
                                  );
                                  await saveHeroSlides(list, 'Carousel photo removed.');
                                }}
                              >
                                Delete
                              </button>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </details>

              {/* 2. Section & Gallery Photos (Collapsible) */}
              <details className="admin-accordion">
                <summary>
                  <span>Section &amp; Gallery Photos (About Camp, Landscapes, Volunteers, Nursery, Reforestation, Camp)</span>
                  <span className="demo-pill">{gallery.length} photos</span>
                </summary>
                <div className="admin-accordion-body">
                  {/* About Camp Cover Photo */}
                  <div className="admin-panel" style={{ marginBottom: '1.25rem', display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '1rem' }}>
                    <img
                      src={settings?.donationConfig?.aboutCampImage || '/uploads/about-camp.jpg'}
                      alt="About the Camp"
                      style={{ width: '130px', height: '85px', objectFit: 'cover', borderRadius: '8px' }}
                    />
                    <div style={{ flex: 1, minWidth: '200px' }}>
                      <div className="project-location">Homepage Section</div>
                      <strong>About the Camp Cover Photo</strong>
                      <div style={{ marginTop: '0.45rem' }}>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            e.target.value = '';
                            handleImageFileUpload(file, async (url) => {
                              const nextSettings = {
                                ...(settings || {}),
                                donationConfig: {
                                  ...((settings || {}).donationConfig || {}),
                                  aboutCampImage: url,
                                },
                              };
                              const res = await adminPut('/settings', nextSettings);
                              setSettings(res.settings || nextSettings);
                              if (onDataMutated) onDataMutated();
                            });
                          }}
                        />
                      </div>
                    </div>
                  </div>

                  {/* Add Gallery Photo */}
                  <form
                    className="admin-panel form-grid"
                    onSubmit={async (e) => {
                      e.preventDefault();
                      await adminPost('/gallery', { ...galleryForm, isPublished: true });
                      setGalleryForm({
                        title: '',
                        category: 'Reforestation',
                        section: 'Central Highlands',
                        caption: '',
                        imageUrl: '/uploads/project-ridge.jpg',
                      });
                      await loadAllAdminData();
                      flashNotice('Gallery photo added.');
                    }}
                  >
                    <div className="form-field">
                      <label>Photo Title</label>
                      <input
                        required
                        value={galleryForm.title}
                        onChange={(e) => setGalleryForm({ ...galleryForm, title: e.target.value })}
                      />
                    </div>
                    <div className="form-field">
                      <label>Section / Category</label>
                      <select
                        value={galleryForm.category}
                        onChange={(e) => setGalleryForm({ ...galleryForm, category: e.target.value })}
                      >
                        {GALLERY_CATEGORIES.map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="form-field">
                      <label>Mountain Section Label</label>
                      <input
                        value={galleryForm.section}
                        onChange={(e) => setGalleryForm({ ...galleryForm, section: e.target.value })}
                      />
                    </div>
                    <div className="form-field">
                      <label>Upload Photograph (auto-compressed)</label>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) =>
                          handleImageFileUpload(e.target.files?.[0], (url) =>
                            setGalleryForm({ ...galleryForm, imageUrl: url })
                          )
                        }
                      />
                    </div>
                    <div className="form-field full">
                      <label>Image URL</label>
                      <input
                        required
                        value={galleryForm.imageUrl}
                        onChange={(e) => setGalleryForm({ ...galleryForm, imageUrl: e.target.value })}
                      />
                    </div>
                    <div className="form-field full">
                      <label>Caption</label>
                      <input
                        value={galleryForm.caption}
                        onChange={(e) => setGalleryForm({ ...galleryForm, caption: e.target.value })}
                      />
                    </div>
                    <div className="form-field full">
                      <button type="submit" className="btn btn-primary btn-sm" style={{ width: 'fit-content' }}>
                        Add to Gallery
                      </button>
                    </div>
                  </form>

                  <div className="gallery-filters" style={{ marginTop: '1.25rem' }}>
                    {['All', ...GALLERY_CATEGORIES].map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        className={`filter-chip ${galleryTabFilter === cat ? 'active' : ''}`}
                        onClick={() => setGalleryTabFilter(cat)}
                      >
                        {cat}
                      </button>
                    ))}
                  </div>

                  <div className="admin-gallery-grid" style={{ marginTop: '1rem' }}>
                    {gallery
                      .filter((item) => galleryTabFilter === 'All' || item.category === galleryTabFilter)
                      .map((item) => (
                        <div key={item._id} className="admin-gallery-card">
                          <img src={item.imageUrl} alt={item.title} />
                          <div style={{ padding: '0.85rem' }}>
                            <div className="project-location">{item.category}</div>
                            <strong style={{ display: 'block', marginBottom: '0.45rem' }}>
                              {item.title}
                            </strong>
                            <label
                              style={{
                                display: 'block',
                                fontSize: '0.78rem',
                                color: 'var(--text-muted)',
                                marginBottom: '0.5rem',
                              }}
                            >
                              Replace photo:
                              <input
                                type="file"
                                accept="image/*"
                                style={{ marginTop: '0.25rem', width: '100%' }}
                                onChange={(e) => {
                                  const file = e.target.files?.[0];
                                  e.target.value = '';
                                  handleImageFileUpload(file, async (url) => {
                                    await adminPut(`/gallery/${item._id}`, { imageUrl: url });
                                    await loadAllAdminData();
                                  });
                                }}
                              />
                            </label>
                            <div style={{ display: 'flex', gap: '0.5rem' }}>
                              <button
                                type="button"
                                className="btn btn-outline-dark btn-sm"
                                onClick={async () => {
                                  await adminPut(`/gallery/${item._id}`, {
                                    isPublished: !item.isPublished,
                                  });
                                  await loadAllAdminData();
                                }}
                              >
                                {item.isPublished ? 'Hide' : 'Show'}
                              </button>
                              <button
                                type="button"
                                className="btn btn-outline-dark btn-sm"
                                onClick={async () => {
                                  await adminDelete(`/gallery/${item._id}`);
                                  await loadAllAdminData();
                                  flashNotice('Photo deleted.');
                                }}
                              >
                                Delete
                              </button>
                            </div>
                          </div>
                        </div>
                      ))}
                  </div>
                </div>
              </details>

              {/* 3. Project Cover Photos (Collapsible) */}
              <details className="admin-accordion">
                <summary>
                  <span>Reforestation Project Cover Photos</span>
                  <span className="demo-pill">{projects.length} projects</span>
                </summary>
                <div className="admin-accordion-body">
                  <div className="admin-gallery-grid">
                    {projects.map((p) => (
                      <div key={p._id} className="admin-gallery-card">
                        <img src={p.coverImage || '/uploads/project-ridge.jpg'} alt={p.name} />
                        <div style={{ padding: '0.85rem' }}>
                          <div className="project-location">{p.status}</div>
                          <strong style={{ display: 'block', marginBottom: '0.45rem' }}>
                            {p.name}
                          </strong>
                          <label style={{ display: 'block', fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                            Replace cover photo (auto-compressed):
                            <input
                              type="file"
                              accept="image/*"
                              style={{ marginTop: '0.25rem', width: '100%' }}
                              onChange={(e) => {
                                const file = e.target.files?.[0];
                                e.target.value = '';
                                handleImageFileUpload(file, async (url) => {
                                  await adminPut(`/projects/${p._id}`, { coverImage: url });
                                  await loadAllAdminData();
                                });
                              }}
                            />
                          </label>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </details>
            </div>
          )}

          {/* 8. SETTINGS */}
          {activeTab === 'settings' && settings && (
            <div>
              <h2>Camp Settings</h2>
              <details className="admin-panel" style={{ marginBottom: '1.25rem' }}>
                <summary style={{ cursor: 'pointer' }}>
                  <strong>WhatsApp QR Connection</strong>
                  <span style={{ display: 'block', marginTop: '0.35rem', color: 'var(--text-muted)' }}>
                    {whatsappQrStatus.status === 'CONNECTED'
                      ? `Connected as ${whatsappConnectionName || whatsappQrStatus.user || 'WhatsApp'}${
                          whatsappQrStatus.sender ? ` (${whatsappQrStatus.sender})` : ''
                        }${whatsappRecipientDigits ? ` — alerts to +${whatsappRecipientDigits}` : ''}`
                      : whatsappQrStatus.status === 'QR_READY'
                        ? 'QR code ready to scan'
                        : whatsappQrStatus.status === 'CONNECTING'
                          ? 'Connecting'
                          : whatsappQrAvailable === false
                            ? 'API unavailable'
                            : 'Not connected'}
                  </span>
                </summary>
                <div className="admin-section-head" style={{ marginTop: '1rem' }}>
                  <div>
                    <p style={{ margin: '0.35rem 0 0', color: 'var(--text-muted)' }}>
                      The QR account sends messages. The alert number below is where those messages
                      are delivered; they can be different accounts. QR pairing requires the Node
                      API and is not available in a Cloudflare Pages-only deployment.
                    </p>
                  </div>
                  {whatsappQrStatus.status === 'CONNECTED' ? (
                    <button
                      type="button"
                      className="btn btn-outline-dark btn-sm"
                      onClick={handleWhatsAppQrDisconnect}
                      disabled={whatsappQrBusy}
                    >
                      Disconnect WhatsApp
                    </button>
                  ) : (
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      onClick={handleWhatsAppQrConnect}
                      disabled={whatsappQrAvailable !== true || whatsappQrBusy || whatsappQrStatus.status === 'CONNECTING' || whatsappQrStatus.status === 'QR_READY'}
                    >
                      {whatsappQrBusy || whatsappQrStatus.status === 'CONNECTING'
                        ? 'Connecting...'
                        : whatsappQrStatus.status === 'QR_READY'
                          ? 'Waiting for QR scan...'
                          : 'Connect WhatsApp'}
                    </button>
                  )}
                </div>

                {whatsappQrAvailable === false && (
                  <p className="admin-error" style={{ margin: '1rem 0 0' }}>
                    The WhatsApp QR API could not be reached. Cloudflare Pages needs the deployed
                    Node API URL configured at build time, and the Node service must allow this
                    site's origin and share the admin <code>AUTH_SECRET</code>.
                    {whatsappQrError && <> Details: {whatsappQrError}</>}
                  </p>
                )}
                {whatsappQrStatus.status === 'QR_READY' && whatsappQrStatus.qr && (
                  <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '1.25rem', marginTop: '1rem' }}>
                    <img
                      src={whatsappQrStatus.qr}
                      alt="WhatsApp pairing QR code"
                      width="240"
                      height="240"
                      style={{ width: 'min(240px, 100%)', height: 'auto', background: '#fff', padding: '0.5rem', borderRadius: '8px' }}
                    />
                    <p style={{ maxWidth: '420px', margin: 0, color: 'var(--text-muted)' }}>
                      On your phone, open WhatsApp, choose <strong>Linked devices</strong>, tap
                      <strong> Link a device</strong>, then scan this code from the account that
                      should send alerts. The recipient is configured separately below. Keep the
                      Node server running while pairing.
                    </p>
                  </div>
                )}
                {whatsappQrStatus.status === 'CONNECTED' && (
                  <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '0.75rem', marginTop: '1rem' }}>
                    <p style={{ margin: 0, color: 'var(--forest-deep)' }}>
                      Connected as {whatsappConnectionName || whatsappQrStatus.user || 'WhatsApp'}
                      {whatsappQrStatus.sender ? ` (${whatsappQrStatus.sender})` : ''}. This linked
                      account sends alerts to the recipient configured below
                      {whatsappRecipientDigits ? ` (+${whatsappRecipientDigits})` : ''}.
                    </p>
                    <button
                      type="button"
                      className="btn btn-outline-dark btn-sm"
                      onClick={handleWhatsAppTest}
                      disabled={whatsappQrBusy || !whatsappRecipientDigits}
                    >
                      {whatsappQrBusy ? 'Sending...' : 'Send Test Message'}
                    </button>
                  </div>
                )}
                {whatsappQrStatus.status === 'CONNECTED' && senderMatchesRecipient === false && (
                  <p style={{ margin: '0.75rem 0 0', padding: '0.7rem 0.85rem', background: 'var(--green-soft)', color: 'var(--forest-deep)', borderRadius: 'var(--radius-sm)' }}>
                    Alerts will be sent from {whatsappQrStatus.sender} to +{whatsappRecipientDigits}.
                    Different sender and recipient numbers are supported. Use “Send Test Message”
                    to confirm the recipient before relying on alerts.
                  </p>
                )}
                {whatsappQrStatus.status === 'CONNECTED' && !whatsappRecipientDigits && (
                  <p className="admin-error" style={{ margin: '0.75rem 0 0' }}>
                    Set the WhatsApp alert recipient in Settings before sending a test or alerts.
                  </p>
                )}
                {whatsappTestStatus && (
                  <p style={{ margin: '0.75rem 0 0', color: 'var(--forest-deep)' }}>
                    {whatsappTestStatus}
                  </p>
                )}
                {whatsappQrStatus.status === 'DISCONNECTED' && whatsappQrAvailable !== false && (
                  <p style={{ margin: '1rem 0 0', color: 'var(--text-muted)' }}>
                    Not connected. {whatsappQrStatus.lastError || 'Start pairing to display a QR code.'}
                  </p>
                )}
                {whatsappQrError && <p className="admin-error" style={{ margin: '1rem 0 0' }}>{whatsappQrError}</p>}
              </details>
              <form
                className="admin-panel form-grid"
                onSubmit={async (e) => {
                  e.preventDefault();
                  await adminPut('/settings', settings);
                  await loadAllAdminData();
                  flashNotice('Camp settings saved.');
                }}
              >
                <div className="form-field">
                  <label>Camp Name</label>
                  <input
                    value={settings.campName || ''}
                    onChange={(e) => setSettings({ ...settings, campName: e.target.value })}
                  />
                </div>
                <div className="form-field">
                  <label>Tagline</label>
                  <input
                    value={settings.tagline || ''}
                    onChange={(e) => setSettings({ ...settings, tagline: e.target.value })}
                  />
                </div>
                <div className="form-field full">
                  <label>Hero Headline</label>
                  <input
                    value={settings.heroHeadline || ''}
                    onChange={(e) => setSettings({ ...settings, heroHeadline: e.target.value })}
                  />
                </div>
                <div className="form-field">
                  <label>Contact Email</label>
                  <input
                    value={settings.contactEmail || ''}
                    onChange={(e) => setSettings({ ...settings, contactEmail: e.target.value })}
                  />
                </div>
                <div className="form-field">
                  <label>Public Contact Phone / WhatsApp (Footer)</label>
                  <input
                    value={settings.contactPhone || ''}
                    onChange={(e) => setSettings({ ...settings, contactPhone: e.target.value })}
                  />
                  <small style={{ color: 'var(--text-muted)' }}>
                    Displayed on the website; it does not set the WhatsApp alert recipient.
                  </small>
                </div>
                <div className="form-field">
                  <label>WhatsApp Alert Recipient Number(s)</label>
                  <input
                    placeholder="Country code and number(s)"
                    value={settings.donationConfig?.adminWhatsappNumbers ?? ''}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        donationConfig: {
                          ...(settings.donationConfig || {}),
                          adminWhatsappNumbers: e.target.value,
                        },
                      })
                    }
                  />
                  <small style={{ color: 'var(--text-muted)' }}>
                    Enter country code and number without spaces. New application and donation
                    alerts will be sent here from the WhatsApp account linked above. Save Settings
                    to apply.
                  </small>
                </div>
                <div className="form-field">
                  <label>CallMeBot API Key (required for automatic WhatsApp)</label>
                  <input
                    placeholder="Optional CallMeBot key"
                    value={settings.donationConfig?.callmebotApiKey || ''}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        donationConfig: {
                          ...(settings.donationConfig || {}),
                          callmebotApiKey: e.target.value,
                        },
                      })
                    }
                  />
                </div>
                <div className="form-field">
                  <label>Camp Address</label>
                  <input
                    value={settings.address || ''}
                    onChange={(e) => setSettings({ ...settings, address: e.target.value })}
                  />
                </div>
                <div className="form-field">
                  <label>Restored Area Display</label>
                  <input
                    value={settings.restoredAreasNote || ''}
                    onChange={(e) =>
                      setSettings({ ...settings, restoredAreasNote: e.target.value })
                    }
                  />
                </div>

                <div className="form-field full" style={{ marginTop: '0.75rem', paddingTop: '1rem', borderTop: '1px solid var(--border-subtle)' }}>
                  <h3 style={{ margin: '0 0 0.35rem', color: 'var(--forest-deep)' }}>
                    Donation Payment Methods
                  </h3>
                  <p style={{ margin: 0, fontSize: '0.88rem', color: 'var(--text-muted)' }}>
                    Configure Bank Transfer, PayPal, and Online Card Payments. Changes here appear immediately in the public donation modal.
                  </p>
                </div>

                {/* Bank Transfer */}
                <div className="form-field full">
                  <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <input
                      type="checkbox"
                      checked={Boolean(settings.donationConfig?.bankEnabled)}
                      onChange={(e) =>
                        setSettings({
                          ...settings,
                          donationConfig: {
                            ...(settings.donationConfig || {}),
                            bankEnabled: e.target.checked,
                          },
                        })
                      }
                    />
                    Enable Bank Transfer / Deposit
                  </label>
                </div>
                <div className="form-field">
                  <label>Bank Name</label>
                  <input
                    placeholder="e.g. Commercial Bank of Ceylon"
                    value={settings.donationConfig?.bankName || ''}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        donationConfig: { ...(settings.donationConfig || {}), bankName: e.target.value },
                      })
                    }
                  />
                </div>
                <div className="form-field">
                  <label>Account Holder Name</label>
                  <input
                    placeholder="e.g. Rewild Sri Lanka"
                    value={settings.donationConfig?.bankAccountName || ''}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        donationConfig: { ...(settings.donationConfig || {}), bankAccountName: e.target.value },
                      })
                    }
                  />
                </div>
                <div className="form-field">
                  <label>Account Number</label>
                  <input
                    placeholder="e.g. 1000-0000-0000"
                    value={settings.donationConfig?.bankAccountNumber || ''}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        donationConfig: { ...(settings.donationConfig || {}), bankAccountNumber: e.target.value },
                      })
                    }
                  />
                </div>
                <div className="form-field">
                  <label>Branch &amp; SWIFT / BIC Code</label>
                  <input
                    placeholder="e.g. Kandy Branch · CCEYLKLX"
                    value={settings.donationConfig?.bankSwiftCode || ''}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        donationConfig: { ...(settings.donationConfig || {}), bankSwiftCode: e.target.value },
                      })
                    }
                  />
                </div>
                <div className="form-field full">
                  <label>Deposit Reference Instructions</label>
                  <input
                    placeholder="e.g. Include your name as reference and send receipt via WhatsApp."
                    value={settings.donationConfig?.bankInstructions || ''}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        donationConfig: { ...(settings.donationConfig || {}), bankInstructions: e.target.value },
                      })
                    }
                  />
                </div>

                {/* PayPal */}
                <div className="form-field full" style={{ marginTop: '0.5rem', paddingTop: '0.85rem', borderTop: '1px solid var(--border-subtle)' }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <input
                      type="checkbox"
                      checked={Boolean(settings.donationConfig?.paypalEnabled)}
                      onChange={(e) =>
                        setSettings({
                          ...settings,
                          donationConfig: {
                            ...(settings.donationConfig || {}),
                            paypalEnabled: e.target.checked,
                          },
                        })
                      }
                    />
                    Enable PayPal Donations
                  </label>
                  <small style={{ color: 'var(--text-muted)' }}>
                    Tip: In PayPal, go to <strong>paypal.me</strong> to claim your short link (e.g. https://paypal.me/rewildsrilanka). Donors will be sent directly to that link with their chosen amount.
                  </small>
                </div>
                <div className="form-field">
                  <label>PayPal.me Link</label>
                  <input
                    placeholder="https://paypal.me/rewildsrilanka"
                    value={settings.donationConfig?.paypalMeUrl || ''}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        donationConfig: { ...(settings.donationConfig || {}), paypalMeUrl: e.target.value },
                      })
                    }
                  />
                </div>
                <div className="form-field">
                  <label>PayPal Email (optional fallback)</label>
                  <input
                    type="email"
                    placeholder="donations@rewildsrilanka.org"
                    value={settings.donationConfig?.paypalEmail || ''}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        donationConfig: { ...(settings.donationConfig || {}), paypalEmail: e.target.value },
                      })
                    }
                  />
                </div>

                {/* Buy Me a Coffee */}
                <div className="form-field full" style={{ marginTop: '0.5rem', paddingTop: '0.85rem', borderTop: '1px solid var(--border-subtle)' }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <input
                      type="checkbox"
                      checked={settings.donationConfig?.bmacEnabled !== false}
                      onChange={(e) =>
                        setSettings({
                          ...settings,
                          donationConfig: {
                            ...(settings.donationConfig || {}),
                            bmacEnabled: e.target.checked,
                          },
                        })
                      }
                    />
                    Enable Buy Me a Coffee
                  </label>
                </div>
                <div className="form-field full">
                  <label>Buy Me a Coffee URL</label>
                  <input
                    placeholder="https://buymeacoffee.com/rainforestprotectors"
                    value={
                      settings.donationConfig?.bmacUrl ??
                      'https://buymeacoffee.com/rainforestprotectors'
                    }
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        donationConfig: { ...(settings.donationConfig || {}), bmacUrl: e.target.value },
                      })
                    }
                  />
                </div>

                {/* Online Card Payment (PayHere Sri Lanka) */}
                <div className="form-field full" style={{ marginTop: '0.5rem', paddingTop: '0.85rem', borderTop: '1px solid var(--border-subtle)' }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <input
                      type="checkbox"
                      checked={settings.donationConfig?.onlineEnabled !== false}
                      onChange={(e) =>
                        setSettings({
                          ...settings,
                          donationConfig: {
                            ...(settings.donationConfig || {}),
                            onlineEnabled: e.target.checked,
                          },
                        })
                      }
                    />
                    Enable Online Card Payment — PayHere (Recommended for Sri Lanka)
                  </label>
                  <small style={{ color: 'var(--text-muted)', display: 'block', marginTop: '0.35rem', lineHeight: 1.5 }}>
                    <strong>How to get your PayHere credentials:</strong> 1) Sign up at <strong>payhere.lk</strong> (Lite plan: LKR 0/mo, 3.30%/tx, supports LKR &amp; USD). 2) Go to <strong>Integrations → Domains &amp; Credentials</strong>, add your domain, and paste your <strong>Merchant ID</strong> and <strong>Merchant Secret</strong> below.
                  </small>
                </div>
                <div className="form-field">
                  <label>PayHere Merchant ID</label>
                  <input
                    placeholder="e.g. 1211149"
                    value={settings.donationConfig?.payhereMerchantId || ''}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        donationConfig: { ...(settings.donationConfig || {}), payhereMerchantId: e.target.value },
                      })
                    }
                  />
                </div>
                <div className="form-field">
                  <label>PayHere Merchant Secret</label>
                  <input
                    type="password"
                    placeholder="Paste Merchant Secret from payhere.lk"
                    value={settings.donationConfig?.payhereMerchantSecret || ''}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        donationConfig: { ...(settings.donationConfig || {}), payhereMerchantSecret: e.target.value },
                      })
                    }
                  />
                </div>
                <div className="form-field">
                  <label>PayHere Mode</label>
                  <select
                    value={settings.donationConfig?.payhereSandbox === false ? 'live' : 'sandbox'}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        donationConfig: {
                          ...(settings.donationConfig || {}),
                          payhereSandbox: e.target.value === 'sandbox',
                        },
                      })
                    }
                  >
                    <option value="sandbox">Sandbox (Testing)</option>
                    <option value="live">Live (Production)</option>
                  </select>
                </div>

                <div className="form-field full">
                  <button type="submit" className="btn btn-primary btn-sm" style={{ width: 'fit-content' }}>
                    Save Settings
                  </button>
                </div>
              </form>

              <div className="admin-panel table-wrap" style={{ marginTop: '1.25rem' }}>
                <h3>Recent Notification Logs (Email &amp; WhatsApp)</h3>
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>Channel</th>
                      <th>Recipient</th>
                      <th>Subject</th>
                      <th>Delivery Status</th>
                      <th>Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {emailLogs.map((log) => (
                      <tr key={log.id}>
                        <td style={{ textTransform: 'uppercase', fontSize: '0.78rem', fontWeight: 700 }}>
                          {log.channel || 'email'}
                        </td>
                        <td>{log.recipient}</td>
                        <td>{log.subject}</td>
                        <td>{log.status}</td>
                        <td>{new Date(log.created_at).toLocaleString()}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}

