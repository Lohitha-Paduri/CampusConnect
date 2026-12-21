import React, { useCallback, useEffect, useState } from 'react';
import AIAssistant from "./AIAssistant";
import {
  Routes, Route, Link, Navigate, useLocation, useNavigate, useParams, useSearchParams
} from 'react-router-dom';
import {
  GraduationCap, LayoutDashboard, BriefcaseBusiness, FileText, CalendarDays,
  Bell, UserRound, Building2, Users, Plus, Search, LogOut, Menu, X,
  ArrowUpRight, CheckCircle2, Clock3, XCircle, MapPin, Wallet,
  RefreshCw, ChevronRight, Sparkles, ShieldCheck, Upload, Briefcase,
  Mail, Phone, Activity, Layers3, Download, UsersRound, BarChart3,
  Trash2, Pencil, Power, FileSpreadsheet
} from 'lucide-react';
import api from './api';

/*
  CampusConnect UI
  API base URL and Authorization header are configured in ./api.js.
  This UI calls the backend routes already described in the project:
  /auth/*, /students/*, /companies*, /jobs*, /applications*,
  /interviews*, /notifications*, /admin/dashboard.
*/

const ROLE = {
  STUDENT: 'STUDENT',
  RECRUITER: 'RECRUITER',
  ADMIN: 'ADMIN'
};

const cx = (...values) => values.filter(Boolean).join(' ');
const arrayOf = (value) => Array.isArray(value) ? value : [];
const unwrapList = (data) => Array.isArray(data) ? data : arrayOf(data?.items || data?.results || data?.data);
const isJobActive = (job) => String(job?.status || (job?.is_active === false ? 'INACTIVE' : 'ACTIVE')).toUpperCase() === 'ACTIVE';
const toLocalDateTime = (value) => { const d = new Date(value); if (Number.isNaN(d.getTime())) return ''; return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16); };
const downloadBlob = (blob, filename) => { const url = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = url; a.download = filename; document.body.appendChild(a); a.click(); a.remove(); URL.revokeObjectURL(url); };
const displayDate = (value, withTime = false) => {
  if (!value) return '—';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleString(undefined, withTime
    ? { dateStyle: 'medium', timeStyle: 'short' }
    : { dateStyle: 'medium' });
};
const errorText = (error, fallback) =>
  error?.response?.data?.detail || error?.response?.data?.message || fallback;
const toArray = (value) => {
  if (Array.isArray(value)) return value;
  if (typeof value === 'string') {
    try { const parsed = JSON.parse(value); return Array.isArray(parsed) ? parsed : value.split(',').map(x => x.trim()).filter(Boolean); }
    catch { return value.split(',').map(x => x.trim()).filter(Boolean); }
  }
  return [];
};
const statusTone = (status = '') => {
  const value = String(status).toUpperCase();
  if (['APPROVED', 'SELECTED', 'SHORTLISTED', 'COMPLETED', 'ACTIVE', 'READ'].includes(value)) return 'green';
  if (['PENDING', 'UNDER_REVIEW', 'APPLIED', 'SCHEDULED', 'RESCHEDULED'].includes(value)) return 'amber';
  if (['REJECTED', 'CANCELLED', 'INACTIVE', 'WITHDRAWN'].includes(value)) return 'red';
  return 'blue';
};

function App() {
  const [user, setUser] = useState(null);
  const [checking, setChecking] = useState(true);
  const [mobileOpen, setMobileOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    const token = sessionStorage.getItem('token');
    if (!token) { setChecking(false); return; }
    api.get('/auth/me')
      .then(({ data }) => setUser(data?.user || data))
      .catch(() => { sessionStorage.removeItem('token'); setUser(null); })
      .finally(() => setChecking(false));
  }, []);

  useEffect(() => { setMobileOpen(false); }, [location.pathname]);

  const logout = () => {
    sessionStorage.removeItem('token');
    setUser(null);
    navigate('/login', { replace: true });
  };
  const onAuth = (loggedInUser) => {
    setUser(loggedInUser);
    navigate('/dashboard', { replace: true });
  };

  if (checking) return <div className="cc-loading"><div className="cc-spinner" />Loading CampusConnect...</div>;

  const navItems = user?.role === ROLE.STUDENT
    ? [
      ['/dashboard', 'Dashboard', LayoutDashboard],
      ['/jobs', 'Explore jobs', BriefcaseBusiness],
      ['/applications', 'Applications', FileText],
      ['/interviews', 'Interviews', CalendarDays],
      ['/profile', 'My profile', UserRound],
      ['/notifications', 'Notifications', Bell]
    ]
    : user?.role === ROLE.RECRUITER
      ? [
        ['/dashboard', 'Dashboard', LayoutDashboard],
        ['/company', 'Company', Building2],
        ['/jobs', 'Job openings', BriefcaseBusiness],
        ['/jobs/create', 'Post a job', Plus],
        ['/applicants', 'Applicants', Users],
        ['/interviews', 'Interviews', CalendarDays],
        ['/notifications', 'Notifications', Bell],
        ['/profile', 'Account', UserRound]
      ]
      : user?.role === ROLE.ADMIN
        ? [
          ['/dashboard', 'Dashboard', LayoutDashboard],
          ['/admin/students', 'Students', GraduationCap],
          ['/admin/users', 'Users', UsersRound],
          ['/admin/companies', 'Companies', Building2],
          ['/admin/jobs', 'Jobs', BriefcaseBusiness],
          ['/admin/applications', 'Applications', FileText],
          ['/interviews', 'Interviews', CalendarDays],
          ['/admin/reports', 'Reports', BarChart3],
          ['/notifications', 'Notifications', Bell],
          ['/profile', 'Account', UserRound]
        ]
        : [];

  return (
    <div className="cc-app">
      <style>{styles}</style>
      <header className="cc-topbar">
        <Link to="/" className="cc-brand">
          <span className="cc-brand-mark"><GraduationCap size={23} /></span>
          <span>Campus<span className="cc-brand-accent">Connect</span></span>
        </Link>
        <button className="cc-mobile-toggle" onClick={() => setMobileOpen(v => !v)} aria-label="Toggle navigation">
          {mobileOpen ? <X /> : <Menu />}
        </button>
        <nav className={cx('cc-nav', mobileOpen && 'open')}>
          {user ? (
            <>
              {navItems.map(([to, label, Icon]) => (
                <Link key={to} to={to} className={cx('cc-nav-link', location.pathname === to && 'active')}>
                  <Icon size={16} />{label}
                </Link>
              ))}
              <div className="cc-nav-user">
                <span className="cc-avatar">{(user.name || user.email || 'U').slice(0, 1).toUpperCase()}</span>
                <span><b>{user.name || 'User'}</b><small>{user.role}</small></span>
              </div>
              <button className="cc-icon-button" onClick={logout} title="Logout"><LogOut size={17} /></button>
            </>
          ) : (
            <>
              <Link to="/jobs" className="cc-nav-link">Browse jobs</Link>
              <Link to="/login" className="cc-nav-link">Sign in</Link>
              <Link to="/register" className="cc-button cc-button-primary">Get started</Link>
            </>
          )}
        </nav>
      </header>

      <main className="cc-main">
        <Routes>
          <Route path="/" element={<Home user={user} />} />
          <Route path="/login" element={user ? <Navigate to="/dashboard" replace /> : <AuthPage mode="login" onAuth={onAuth} />} />
          <Route path="/register" element={user ? <Navigate to="/dashboard" replace /> : <AuthPage mode="register" onAuth={onAuth} />} />
          <Route path="/dashboard" element={<Protected user={user}><Dashboard user={user} /></Protected>} />
          <Route path="/jobs" element={<Jobs user={user} />} />
          <Route path="/jobs/create" element={<RoleGate user={user} roles={[ROLE.RECRUITER]}><CreateJob user={user} /></RoleGate>} />
          <Route path="/jobs/:jobId/edit" element={<RoleGate user={user} roles={[ROLE.RECRUITER, ROLE.ADMIN]}><CreateJob user={user} edit /></RoleGate>} />
          <Route path="/applications" element={<RoleGate user={user} roles={[ROLE.STUDENT]}><Applications /></RoleGate>} />
          <Route path="/applicants" element={<RoleGate user={user} roles={[ROLE.RECRUITER]}><Applicants /></RoleGate>} />
          <Route path="/interviews" element={<RoleGate user={user} roles={[ROLE.STUDENT, ROLE.RECRUITER, ROLE.ADMIN]}><Interviews user={user} /></RoleGate>} />
          <Route path="/company" element={<RoleGate user={user} roles={[ROLE.RECRUITER]}><CompanyPage /></RoleGate>} />
          <Route path="/admin/companies" element={<RoleGate user={user} roles={[ROLE.ADMIN]}><AdminCompanies /></RoleGate>} />
          <Route path="/admin/students" element={<RoleGate user={user} roles={[ROLE.ADMIN]}><AdminStudents /></RoleGate>} />
          <Route path="/admin/users" element={<RoleGate user={user} roles={[ROLE.ADMIN]}><AdminUsers /></RoleGate>} />
          <Route path="/admin/jobs" element={<RoleGate user={user} roles={[ROLE.ADMIN]}><AdminJobs /></RoleGate>} />
          <Route path="/admin/applications" element={<RoleGate user={user} roles={[ROLE.ADMIN]}><AdminApplications /></RoleGate>} />
          <Route path="/admin/reports" element={<RoleGate user={user} roles={[ROLE.ADMIN]}><AdminReports /></RoleGate>} />
          <Route path="/notifications" element={<Protected user={user}><Notifications /></Protected>} />
          <Route path="/profile" element={<Protected user={user}><Profile user={user} /></Protected>} />
          <Route path="*" element={<div className="cc-container cc-empty"><h2>Page not found</h2><Link to="/dashboard">Return to dashboard</Link></div>} />
        </Routes>
      </main>
      <footer className="cc-footer">
        © {new Date().getFullYear()} CampusConnect
        <span>·</span> Campus Placement & Internship Management
      </footer>
      {user && <AIAssistant />}
    </div>
  );
}

function Protected({ user, children }) {
  return user ? children : <Navigate to="/login" replace />;
}
function RoleGate({ user, roles, children }) {
  if (!user) return <Navigate to="/login" replace />;
  return roles.includes(user.role) ? children : <Navigate to="/dashboard" replace />;
}

function Home({ user }) {
  return (
    <section className="cc-home cc-container">
      <div className="cc-home-copy">
        <div className="cc-eyebrow"><Sparkles size={15} /> YOUR CAREER, CONNECTED</div>
        <h1>Turn your campus journey into your <span>career launchpad.</span></h1>
        <p>Explore opportunities, connect with recruiters, track applications and manage every step of your placement journey in one workspace.</p>
        <div className="cc-home-actions">
          <Link to={user ? '/dashboard' : '/register'} className="cc-button cc-button-primary">{user ? 'Open dashboard' : 'Create your account'} <ArrowUpRight size={17} /></Link>
          <Link to="/jobs" className="cc-button cc-button-light">Explore opportunities</Link>
        </div>
        <div className="cc-home-trust">
          <span><CheckCircle2 size={16} /> Student-friendly</span>
          <span><ShieldCheck size={16} /> Role-based access</span>
          <span><Activity size={16} /> Track your progress</span>
        </div>
      </div>
      <div className="cc-home-visual">
        <div className="cc-visual-glow" />
        <div className="cc-preview-card">
          <div className="cc-preview-head"><span className="cc-preview-dot" /><span className="cc-preview-dot" /><span className="cc-preview-dot" /><small>MY PLACEMENT SNAPSHOT</small></div>
          <div className="cc-preview-welcome">Good things are<br /><b>in progress.</b></div>
          <div className="cc-preview-progress"><span style={{ width: '72%' }} /></div>
          <div className="cc-preview-stats"><div><b>12</b><small>Applications</small></div><div><b>04</b><small>Interviews</small></div><div><b>03</b><small>Shortlisted</small></div></div>
          <div className="cc-preview-opportunity"><span className="cc-preview-icon"><BriefcaseBusiness size={18} /></span><div><b>New opportunities</b><small>Find your next role</small></div><ArrowUpRight size={17} /></div>
        </div>
        <div className="cc-float-card"><span className="cc-float-icon"><GraduationCap /></span><div><b>Career ready</b><small>One step at a time</small></div></div>
      </div>
      <div className="cc-home-bottom">
        <div><b>01</b><span>Discover jobs & internships</span></div>
        <div><b>02</b><span>Apply and follow progress</span></div>
        <div><b>03</b><span>Prepare for interviews</span></div>
      </div>
    </section>
  );
}

function AuthPage({ mode, onAuth }) {
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'STUDENT' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const submit = async (event) => {
    event.preventDefault(); setError(''); setBusy(true);
    try {
      if (mode === 'register') await api.post('/auth/register', form);
      const { data } = await api.post('/auth/login', { email: form.email, password: form.password });
      if (!data?.access_token) throw new Error('The login response did not contain an access token.');
      sessionStorage.setItem('token', data.access_token);
      onAuth(data.user || { name: form.name, email: form.email, role: form.role });
    } catch (err) {
      setError(errorText(err, err.message || 'Unable to sign in. Check your details and API server.'));
    } finally { setBusy(false); }
  };
  return (
    <div className="cc-auth-wrap">
      <div className="cc-auth-aside"><div className="cc-auth-aside-content"><span className="cc-brand-mark"><GraduationCap size={25} /></span><h2>Your next chapter starts here.</h2><p>One place for students, recruiters and placement teams to move opportunities forward.</p><div className="cc-auth-points"><span><CheckCircle2 /> Manage applications</span><span><CheckCircle2 /> Connect with recruiters</span><span><CheckCircle2 /> Stay updated</span></div></div></div>
      <div className="cc-auth-card">
        <div className="cc-eyebrow">{mode === 'login' ? 'WELCOME BACK' : 'JOIN CAMPUSCONNECT'}</div>
        <h1>{mode === 'login' ? 'Sign in to your account' : 'Create your account'}</h1>
        <p className="cc-muted">{mode === 'login' ? 'Continue to your placement workspace.' : 'Create a student or recruiter account to get started.'}</p>
        <form onSubmit={submit} className="cc-form">
          {mode === 'register' && <>
            <Field label="Full name"><input required value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="Enter your full name" /></Field>
            <Field label="Account type"><select value={form.role} onChange={e => setForm({ ...form, role: e.target.value })}><option value="STUDENT">Student</option><option value="RECRUITER">Recruiter</option></select></Field>
          </>}
          <Field label="Email address"><input type="email" required value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} placeholder="you@example.com" /></Field>
          <Field label="Password"><input type="password" minLength="8" required value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} placeholder="At least 8 characters" /></Field>
          {error && <Alert type="error">{error}</Alert>}
          <button className="cc-button cc-button-primary cc-button-full" disabled={busy}>{busy ? 'Please wait…' : mode === 'login' ? 'Sign in' : 'Create account'} <ArrowUpRight size={17} /></button>
        </form>
        <p className="cc-auth-switch">{mode === 'login' ? <>New to CampusConnect? <Link to="/register">Create an account</Link></> : <>Already registered? <Link to="/login">Sign in</Link></>}</p>
      </div>
    </div>
  );
}

function Dashboard({ user }) {
  if (user.role === ROLE.STUDENT) return <StudentDashboard user={user} />;
  if (user.role === ROLE.RECRUITER) return <RecruiterDashboard user={user} />;
  return <AdminDashboard user={user} />;
}

function DashboardHeader({ eyebrow, title, subtitle, action, children }) {
  return <div className="cc-dashboard-header"><div><div className="cc-eyebrow">{eyebrow}</div><h1>{title}</h1><p>{subtitle}</p>{children}</div>{action}</div>;
}
function StatCard({ icon: Icon, label, value, note, color = 'blue' }) {
  return <div className="cc-stat-card"><span className={`cc-stat-icon ${color}`}><Icon size={20} /></span><div><small>{label}</small><strong>{value ?? '—'}</strong>{note && <em>{note}</em>}</div></div>;
}
function Panel({ title, subtitle, action, children, className = '' }) {
  return <section className={`cc-panel ${className}`}><div className="cc-panel-head"><div><h3>{title}</h3>{subtitle && <p>{subtitle}</p>}</div>{action}</div>{children}</section>;
}
function QuickAction({ icon: Icon, title, text, to, color = 'blue' }) {
  return <Link to={to} className="cc-quick-action"><span className={`cc-quick-icon ${color}`}><Icon size={19} /></span><span><b>{title}</b><small>{text}</small></span><ChevronRight size={17} /></Link>;
}
function StatusPill({ value }) {
  return <span className={`cc-status ${statusTone(value)}`}>{String(value || 'UNKNOWN').replaceAll('_', ' ')}</span>;
}
function Alert({ type = 'info', children }) {
  return <div className={`cc-alert ${type}`}>{children}</div>;
}
function LoadingBlock({ text = 'Loading information…' }) {
  return <div className="cc-loading-inline"><div className="cc-spinner" />{text}</div>;
}
function EmptyState({ icon: Icon = Layers3, title, text, action }) {
  return <div className="cc-empty"><span><Icon size={24} /></span><h3>{title}</h3><p>{text}</p>{action}</div>;
}
function Field({ label, children, hint, className = '' }) {
  return <label className={`cc-field ${className}`}><span>{label}</span>{children}{hint && <small>{hint}</small>}</label>;
}
function PageHeading({ eyebrow, title, subtitle, action }) {
  return <div className="cc-page-heading"><div><div className="cc-eyebrow">{eyebrow}</div><h1>{title}</h1><p>{subtitle}</p></div>{action}</div>;
}
function getItems(response) { return unwrapList(response?.data); }

function StudentDashboard({ user }) {
  const [apps, setApps] = useState([]);
  const [interviews, setInterviews] = useState([]);
  const [profile, setProfile] = useState(null);
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const load = useCallback(async () => {
    setLoading(true); setError('');
    const results = await Promise.allSettled([
      api.get('/applications/my'), api.get('/interviews/my'),
      api.get('/students/me'), api.get('/jobs')
    ]);
    if (results[0].status === 'fulfilled') setApps(getItems(results[0].value));
    if (results[1].status === 'fulfilled') setInterviews(getItems(results[1].value));
    if (results[2].status === 'fulfilled') setProfile(results[2].value.data?.profile || results[2].value.data);
    if (results[3].status === 'fulfilled') setJobs(getItems(results[3].value).slice(0, 4));
    if (results.every(r => r.status === 'rejected')) setError('Unable to load dashboard data. Check the API server and your login session.');
    setLoading(false);
  }, []);
  useEffect(() => { load(); }, [load]);
  const upcoming = interviews.filter(x => x.interview_date && new Date(x.interview_date) >= new Date()).slice(0, 3);
  const shortlisted = apps.filter(x => ['SHORTLISTED', 'SELECTED'].includes(String(x.application_status).toUpperCase())).length;
  const completion = profile ? ['college_name', 'degree', 'branch', 'cgpa', 'graduation_year'].filter(k => profile[k] !== null && profile[k] !== '').length * 20 : 0;
  return <div className="cc-container cc-page">
    <DashboardHeader eyebrow="STUDENT WORKSPACE" title={`Welcome back, ${(user.name || 'Student').split(' ')[0]} 👋`} subtitle="Your placement journey, all in one place." action={<button className="cc-button cc-button-light" onClick={load}><RefreshCw size={16} /> Refresh</button>}>
      <div className="cc-welcome-banner"><div><span className="cc-banner-label">YOUR NEXT STEP</span><h2>Small progress adds up to big opportunities.</h2><p>Keep your profile updated and explore roles that match your skills.</p><Link to="/jobs" className="cc-button cc-button-white">Explore jobs <ArrowUpRight size={16} /></Link></div><div className="cc-banner-art"><GraduationCap size={92} /></div></div>
    </DashboardHeader>
    {error && <Alert type="error">{error}</Alert>}
    {loading ? <LoadingBlock /> : <>
      <div className="cc-stats-grid">
        <StatCard icon={FileText} label="Applications sent" value={apps.length} note="Your submitted applications" color="blue" />
        <StatCard icon={StarIcon} label="Shortlisted" value={shortlisted} note="Moving to the next stage" color="purple" />
        <StatCard icon={CalendarDays} label="Interviews" value={interviews.length} note={`${upcoming.length} upcoming`} color="orange" />
        <StatCard icon={BriefcaseBusiness} label="Open opportunities" value={jobs.length} note="Recently listed roles" color="green" />
      </div>
      <div className="cc-dashboard-grid">
        <Panel title="Your placement activity" subtitle="A quick look at your application progress" action={<Link to="/applications" className="cc-text-link">View all <ArrowUpRight size={15} /></Link>}>
          {apps.length ? <div className="cc-activity-list">{apps.slice(0, 5).map(app => <div className="cc-activity-row" key={app.id}><span className="cc-activity-icon"><FileText size={17} /></span><div className="cc-grow"><b>{app.job_title || `Job application #${app.job_id}`}</b><small>Applied {displayDate(app.applied_at)}</small></div><StatusPill value={app.application_status} /></div>)}</div> : <EmptyState icon={FileText} title="No applications yet" text="Explore current openings and apply to your first role." action={<Link to="/jobs" className="cc-button cc-button-primary">Browse jobs</Link>} />}
        </Panel>
        <Panel title="Profile strength" subtitle="Complete your academic details to help recruiters understand your profile">
          <div className="cc-profile-progress"><div className="cc-progress-ring"><strong>{completion}%</strong></div><div><b>{completion >= 80 ? 'Looking good!' : 'Build a stronger profile'}</b><p>{completion >= 80 ? 'Your basic academic information is filled in.' : 'Add your college, branch, CGPA and graduation year.'}</p><Link to="/profile" className="cc-text-link">Update profile <ArrowUpRight size={15} /></Link></div></div>
          <div className="cc-progress-track"><span style={{ width: `${completion}%` }} /></div>
        </Panel>
        <Panel title="Upcoming interviews" subtitle="Stay prepared for your next conversation" action={<Link to="/interviews" className="cc-text-link">All interviews <ArrowUpRight size={15} /></Link>}>
          {upcoming.length ? upcoming.map(item => <div className="cc-interview-mini" key={item.id}><span className="cc-date-tile"><b>{new Date(item.interview_date).getDate()}</b><small>{new Date(item.interview_date).toLocaleString(undefined, { month: 'short' })}</small></span><div className="cc-grow"><b>{item.interview_round || 'Interview'}</b><small>{displayDate(item.interview_date, true)} · {item.interview_mode || 'Mode not specified'}</small></div><StatusPill value={item.interview_status || 'SCHEDULED'} /></div>) : <EmptyState icon={CalendarDays} title="Nothing scheduled" text="Your interview schedules will appear here." />}
        </Panel>
        <Panel title="Recommended next steps" subtitle="Keep your placement journey moving">
          <div className="cc-quick-list">
            <QuickAction icon={Search} title="Explore opportunities" text="Find roles that fit your goals" to="/jobs" />
            <QuickAction icon={UserRound} title="Update your profile" text="Keep your academic details current" to="/profile" color="purple" />
            <QuickAction icon={Bell} title="Check notifications" text="Don't miss important updates" to="/notifications" color="orange" />
          </div>
        </Panel>
      </div>
    </>}
  </div>;
}
function StarIcon(props) { return <Sparkles {...props} />; }

function RecruiterDashboard({ user }) {
  const [company, setCompany] = useState(null);
  const [jobs, setJobs] = useState([]);
  const [interviews, setInterviews] = useState([]);
  const [applicantCount, setApplicantCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const load = useCallback(async () => {
    setLoading(true); setError('');
    const results = await Promise.allSettled([api.get('/companies/me'), api.get('/jobs/mine'), api.get('/interviews/my')]);
    if (results[0].status === 'fulfilled') setCompany(results[0].value.data?.company || results[0].value.data);
    if (results[1].status === 'fulfilled') {
      const ownJobs = getItems(results[1].value);
      setJobs(ownJobs);
      const counts = await Promise.allSettled(ownJobs.map(job => api.get(`/applications/job/${job.id}`)));
      setApplicantCount(counts.reduce((sum, result) => sum + (result.status === 'fulfilled' ? getItems(result.value).length : 0), 0));
    }
    if (results[2].status === 'fulfilled') setInterviews(getItems(results[2].value));
    if (results.every(r => r.status === 'rejected')) setError('Unable to load recruiter information. Check your API server.');
    setLoading(false);
  }, []);
  useEffect(() => { load(); }, [load]);
  const approval = company?.approval_status || company?.status || 'NOT_REGISTERED';
  const isApproved = String(approval).toUpperCase() === 'APPROVED';
  return <div className="cc-container cc-page">
    <DashboardHeader eyebrow="RECRUITER WORKSPACE" title={`Hello, ${(user.name || 'Recruiter').split(' ')[0]} 👋`} subtitle="Build your talent pipeline and manage opportunities." action={<Link to="/jobs/create" className="cc-button cc-button-primary"><Plus size={17} /> Post a job</Link>}>
      <div className="cc-recruiter-banner"><div><span className="cc-banner-label">HIRING WORKSPACE</span><h2>Find the people who will shape what comes next.</h2><p>Create openings, review applicants and coordinate interviews.</p><div className="cc-banner-actions"><Link to="/jobs/create" className="cc-button cc-button-white"><Plus size={16} /> Create job</Link><Link to="/applicants" className="cc-button cc-button-outline-white">View applicants</Link></div></div><div className="cc-banner-art"><Users size={86} /></div></div>
    </DashboardHeader>
    {error && <Alert type="error">{error}</Alert>}
    {loading ? <LoadingBlock /> : <>
      <div className="cc-company-strip"><span className="cc-company-icon"><Building2 /></span><div className="cc-grow"><small>YOUR COMPANY</small><b>{company?.company_name || company?.name || 'Company not registered'}</b></div><StatusPill value={approval} /><Link to="/company" className="cc-text-link">Manage company <ChevronRight size={15} /></Link></div>
      {!isApproved && <Alert type="warning">{approval === 'NOT_REGISTERED' ? 'Register your company profile before posting jobs.' : `Your company approval is ${String(approval).toLowerCase()}. Job posting becomes available after admin approval.`} <Link to="/company">Open company profile</Link></Alert>}
      <div className="cc-stats-grid">
        <StatCard icon={BriefcaseBusiness} label="Job listings" value={jobs.length} note="Visible job records" color="blue" />
        <StatCard icon={Users} label="Applicants" value={applicantCount} note="Across your job openings" color="purple" />
        <StatCard icon={CalendarDays} label="Interviews" value={interviews.length} note="Interview schedules" color="orange" />
        <StatCard icon={ShieldCheck} label="Company status" value={isApproved ? 'Approved' : 'Pending'} note="Posting access depends on approval" color="green" />
      </div>
      <div className="cc-dashboard-grid">
        <Panel title="Hiring actions" subtitle="Everything you need to manage recruitment">
          <div className="cc-quick-list">
            <QuickAction icon={Plus} title="Post a new job" text={isApproved ? 'Create an opening for students' : 'Available after company approval'} to="/jobs/create" />
            <QuickAction icon={Users} title="Review applicants" text="View candidates and update application status" to="/applicants" color="purple" />
            <QuickAction icon={CalendarDays} title="Manage interviews" text="Schedule and track interview rounds" to="/interviews" color="orange" />
            <QuickAction icon={Building2} title="Company profile" text="Update your organization information" to="/company" color="green" />
          </div>
        </Panel>
        <Panel title="Recent job openings" subtitle="Job records returned by your jobs endpoint" action={<Link to="/jobs" className="cc-text-link">Browse jobs <ArrowUpRight size={15} /></Link>}>
          {jobs.length ? jobs.slice(0, 5).map(job => <div className="cc-activity-row" key={job.id}><span className="cc-activity-icon"><Briefcase size={17} /></span><div className="cc-grow"><b>{job.job_title}</b><small>{job.job_location || 'Location not specified'} · {job.job_type || 'Role'}</small></div><StatusPill value={isJobActive(job) ? 'ACTIVE' : 'INACTIVE'} /></div>) : <EmptyState icon={BriefcaseBusiness} title="No job records found" text="Once your company is approved, create your first job opening." action={<Link to="/jobs/create" className="cc-button cc-button-primary">Post a job</Link>} />}
        </Panel>
      </div>
    </>}
  </div>;
}

function AdminDashboard({ user }) {
  const [data, setData] = useState(null);
  const [companies, setCompanies] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const load = useCallback(async () => {
    setLoading(true); setError('');
    const results = await Promise.allSettled([api.get('/admin/dashboard'), api.get('/admin/companies')]);
    if (results[0].status === 'fulfilled') setData(results[0].value.data);
    if (results[1].status === 'fulfilled') setCompanies(getItems(results[1].value));
    if (results.every(r => r.status === 'rejected')) setError('Unable to load admin dashboard.');
    setLoading(false);
  }, []);
  useEffect(() => { load(); }, [load]);
  const pending = companies.filter(c => String(c.approval_status || c.status).toUpperCase() === 'PENDING');
  const metric = (key) => data?.[`total_${key}`] ?? data?.[key] ?? data?.[key.toLowerCase()] ?? '—';
  return <div className="cc-container cc-page">
    <DashboardHeader eyebrow="ADMIN CONTROL CENTER" title={`Welcome, ${(user.name || 'Administrator').split(' ')[0]}`} subtitle="Monitor platform activity and review organization requests." action={<button className="cc-button cc-button-light" onClick={load}><RefreshCw size={16} /> Refresh data</button>}>
      <div className="cc-admin-banner"><div><span className="cc-banner-label">PLATFORM OVERVIEW</span><h2>Keep the campus opportunity network running smoothly.</h2><p>Review company registrations and monitor the placement ecosystem.</p><Link to="/admin/companies" className="cc-button cc-button-white">Review companies <ArrowUpRight size={16} /></Link></div><div className="cc-banner-art"><ShieldCheck size={88} /></div></div>
    </DashboardHeader>
    {error && <Alert type="error">{error}</Alert>}
    {loading ? <LoadingBlock /> : <>
      <div className="cc-stats-grid">
        <StatCard icon={GraduationCap} label="Students" value={metric('students')} note="Registered student accounts" color="blue" />
        <StatCard icon={Users} label="Recruiters" value={metric('recruiters')} note="Recruiter accounts" color="purple" />
        <StatCard icon={Building2} label="Companies" value={metric('companies') ?? companies.length} note="Organization profiles" color="green" />
        <StatCard icon={BriefcaseBusiness} label="Jobs" value={metric('jobs')} note="Job records" color="orange" />
        <StatCard icon={FileText} label="Applications" value={metric('applications')} note="Submitted applications" color="blue" />
        <StatCard icon={CheckCircle2} label="Selected" value={metric('selected')} note="Successful outcomes" color="green" />
      </div>
      <div className="cc-dashboard-grid">
        <Panel title="Company approvals" subtitle="Review organizations requesting access" action={<Link to="/admin/companies" className="cc-text-link">Manage all <ArrowUpRight size={15} /></Link>}>
          <div className="cc-approval-summary"><div><strong>{pending.length}</strong><span>Pending review</span></div><div><strong>{companies.filter(c => String(c.approval_status || c.status).toUpperCase() === 'APPROVED').length}</strong><span>Approved</span></div><div><strong>{companies.length}</strong><span>Total companies</span></div></div>
          {pending.slice(0, 4).map(company => <div className="cc-activity-row" key={company.id || company.company_id}><span className="cc-activity-icon"><Building2 size={17} /></span><div className="cc-grow"><b>{company.company_name || company.name}</b><small>{company.industry || company.location || 'Company registration'}</small></div><StatusPill value="PENDING" /></div>)}
          {!pending.length && <EmptyState icon={CheckCircle2} title="No pending approvals" text="There are no company requests waiting for review." />}
        </Panel>
        <Panel title="Administration shortcuts" subtitle="Common platform management tasks">
          <div className="cc-quick-list">
            <QuickAction icon={Building2} title="Company approvals" text="Approve or reject company registrations" to="/admin/companies" />
            <QuickAction icon={UsersRound} title="Manage users" text="Activate or deactivate accounts" to="/admin/users" color="purple" />
            <QuickAction icon={FileText} title="Application oversight" text="Review and update application progress" to="/admin/applications" color="orange" />
            <QuickAction icon={BarChart3} title="Placement reports" text="Review application outcome totals" to="/admin/reports" color="green" />
          </div>
        </Panel>
      </div>
    </>}
  </div>;
}

function Jobs({ user }) {
  const [jobs, setJobs] = useState([]);
  const [search, setSearch] = useState('');
  const [jobType, setJobType] = useState('');
  const [eligibleOnly, setEligibleOnly] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busyId, setBusyId] = useState(null);
  const load = useCallback(async () => {
    setLoading(true); setError(''); setNotice('');
    try {
      const response = user?.role === ROLE.RECRUITER
        ? await api.get('/jobs/mine', { params: { ...(search.trim() ? { search: search.trim() } : {}), ...(jobType ? { job_type: jobType } : {}) } })
        : eligibleOnly && user?.role === ROLE.STUDENT
          ? await api.get('/jobs/eligible')
          : await api.get(user?.role === ROLE.ADMIN ? '/admin/jobs' : '/jobs', { params: { ...(search.trim() ? { search: search.trim() } : {}), ...(jobType ? { job_type: jobType } : {}) } });
      setJobs(getItems(response));
    } catch (err) { setError(errorText(err, 'Unable to load jobs.')); setJobs([]); }
    finally { setLoading(false); }
  }, [eligibleOnly, user?.role, search, jobType]);
  useEffect(() => { load(); }, [eligibleOnly, user?.role]);
  const apply = async (jobId) => {
    setBusyId(jobId); setNotice('');
    try { await api.post('/applications', { job_id: jobId }); setNotice('Application submitted successfully.'); }
    catch (err) { setNotice(errorText(err, 'Unable to submit application.')); }
    finally { setBusyId(null); }
  };
  const toggle = async (jobId) => {
    setBusyId(jobId);
    try { await api.patch(`/jobs/${jobId}/toggle`); await load(); setNotice('Job status updated.'); }
    catch (err) { setError(errorText(err, 'Unable to update job status.')); }
    finally { setBusyId(null); }
  };
  const removeJob = async jobId => {
    if (!window.confirm(`Delete job #${jobId}? This may be blocked if applications already reference it.`)) return;
    setBusyId(jobId); setError(''); setNotice('');
    try { await api.delete(`/jobs/${jobId}`); setNotice(`Job #${jobId} deleted.`); await load(); }
    catch (err) { setError(errorText(err, 'Unable to delete this job. Deactivate it if applications already exist.')); }
    finally { setBusyId(null); }
  };
  return <div className="cc-container cc-page">
    <PageHeading eyebrow="OPPORTUNITIES" title="Jobs & internships" subtitle="Discover roles and opportunities from registered companies." action={user?.role === ROLE.RECRUITER ? <Link to="/jobs/create" className="cc-button cc-button-primary"><Plus size={17} /> Post a job</Link> : null} />
    <div className="cc-filter-bar"><div className="cc-search-input"><Search size={17} /><input value={search} onChange={e => setSearch(e.target.value)} onKeyDown={e => e.key === 'Enter' && load()} placeholder="Search job title or description" /></div><select value={jobType} onChange={e => setJobType(e.target.value)}><option value="">All job types</option><option value="FULL_TIME">Full time</option><option value="INTERNSHIP">Internship</option><option value="PART_TIME">Part time</option></select><button className="cc-button cc-button-primary" onClick={load}>Search</button></div>
    {user?.role === ROLE.STUDENT && <label className="cc-check-row"><input type="checkbox" checked={eligibleOnly} onChange={e => setEligibleOnly(e.target.checked)} /> Show only jobs matching my eligibility</label>}
    {notice && <Alert type="success">{notice}</Alert>}{error && <Alert type="error">{error}</Alert>}
    {loading ? <LoadingBlock text="Finding opportunities…" /> : jobs.length ? <div className="cc-job-grid">{jobs.map(job => <article className="cc-job-card" key={job.id}><div className="cc-job-card-top"><span className="cc-job-logo"><Building2 size={21} /></span><StatusPill value={isJobActive(job) ? 'ACTIVE' : 'INACTIVE'} /></div><div className="cc-job-type">{String(job.job_type || 'JOB').replaceAll('_', ' ')}</div><h3>{job.job_title}</h3><p className="cc-job-company">{job.company_name || `Company #${job.company_id}`} · {job.job_location || job.company_location || 'Location not specified'}</p><p className="cc-job-description">{job.job_description}</p><div className="cc-job-meta"><span><MapPin size={14} />{job.job_location || 'Location not specified'}</span><span><Wallet size={14} />{job.salary_min || job.salary_max ? `${job.salary_min || 0} – ${job.salary_max || '—'}` : 'Salary not specified'}</span></div><div className="cc-job-meta"><span><Activity size={14} />Min CGPA: {job.minimum_cgpa ?? '—'}</span><span><Clock3 size={14} />Due: {displayDate(job.application_deadline)}</span></div>{toArray(job.required_skills).length > 0 && <div className="cc-tags">{toArray(job.required_skills).slice(0, 5).map(skill => <span key={skill}>{skill}</span>)}</div>}<div className="cc-job-actions">{user?.role === ROLE.STUDENT && <button className="cc-button cc-button-primary cc-button-full" disabled={busyId === job.id || !isJobActive(job)} onClick={() => apply(job.id)}>{busyId === job.id ? 'Please wait…' : 'Apply now'} <ArrowUpRight size={16} /></button>}{user?.role === ROLE.RECRUITER && <div className="cc-row-actions"><Link className="cc-button cc-button-light cc-button-small" to={`/jobs/${job.id}/edit`}><Pencil size={13} /> Edit</Link><Link className="cc-button cc-button-light cc-button-small" to={`/applicants?job=${job.id}`}>Applicants</Link><button className="cc-button cc-button-light cc-button-small" disabled={busyId === job.id} onClick={() => toggle(job.id)}>{busyId === job.id ? 'Updating…' : !isJobActive(job) ? 'Activate' : 'Deactivate'}</button><button className="cc-button cc-button-danger cc-button-small" disabled={busyId === job.id} onClick={() => removeJob(job.id)}><Trash2 size={13} /> Delete</button></div>}</div></article>)}</div> : <EmptyState icon={BriefcaseBusiness} title="No jobs found" text="Try changing your search filters or check again later." />}
  </div>;
}

function CreateJob({ user, edit = false }) {
  const navigate = useNavigate();
  const { jobId: currentJobId } = useParams();
  const [form, setForm] = useState({ company_id: '', job_title: '', job_type: 'FULL_TIME', job_description: '', required_skills: '', eligible_branches: '', minimum_cgpa: '0', eligible_graduation_year: String(new Date().getFullYear()), salary_min: '', salary_max: '', job_location: '', application_deadline: '' });
  const [company, setCompany] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  useEffect(() => {
    if (user?.role === ROLE.ADMIN) {
      api.get('/admin/companies').then(({ data }) => {
        const list = unwrapList(data);
        if (edit && currentJobId) {
          api.get(`/jobs/${currentJobId}`).then(({ data: jobData }) => {
            const job = jobData?.job || jobData;
            const c = list.find(x => Number(x.id) === Number(job.company_id));
            setCompany(c || null);
            setForm(old => ({ ...old, company_id: String(job.company_id) }));
          });
        }
      }).catch(err => setError(errorText(err, 'Unable to load company list.')));
      return;
    }
    api.get('/companies/me').then(({ data }) => {
      const c = data?.company || data;
      setCompany(c);
      if (c?.id || c?.company_id) setForm(old => ({ ...old, company_id: String(c.id || c.company_id) }));
    }).catch(err => setError(errorText(err, 'Register your company before posting a job.')));
  }, [user, edit, currentJobId]);
  useEffect(() => {
    if (!edit || !currentJobId) return;
    api.get(`/jobs/${currentJobId}`).then(({ data }) => {
      const job = data?.job || data;
      if (user?.role === ROLE.ADMIN) {
        api.get('/admin/companies').then(({ data: companyData }) => {
          const match = unwrapList(companyData).find(c => Number(c.id) === Number(job.company_id));
          if (match) setCompany(match);
        }).catch(() => { });
      }
      setForm(old => ({
        ...old,
        company_id: String(job.company_id ?? old.company_id),
        job_title: job.job_title || '',
        job_type: job.job_type || 'FULL_TIME',
        job_description: job.job_description || '',
        required_skills: toArray(job.required_skills).join(', '),
        eligible_branches: toArray(job.eligible_branches).join(', '),
        minimum_cgpa: String(job.minimum_cgpa ?? 0),
        eligible_graduation_year: String(job.eligible_graduation_year ?? new Date().getFullYear()),
        salary_min: String(job.salary_min ?? ''),
        salary_max: String(job.salary_max ?? ''),
        job_location: job.job_location || '',
        application_deadline: job.application_deadline ? String(job.application_deadline).slice(0, 10) : ''
      }));
    }).catch(err => setError(errorText(err, 'Unable to load this job for editing.')));
  }, [edit, currentJobId, user]);
  const change = e => setForm(old => ({ ...old, [e.target.name]: e.target.value }));
  const submit = async e => {
    e.preventDefault(); setLoading(true); setError(''); setNotice('');
    const payload = {
      company_id: Number(form.company_id),
      job_title: form.job_title.trim(),
      job_type: form.job_type,
      job_description: form.job_description.trim(),
      required_skills: form.required_skills.split(',').map(x => x.trim()).filter(Boolean),
      eligible_branches: form.eligible_branches.split(',').map(x => x.trim()).filter(Boolean),
      minimum_cgpa: Number(form.minimum_cgpa),
      eligible_graduation_year: Number(form.eligible_graduation_year),
      salary_min: form.salary_min === '' ? 0 : Number(form.salary_min),
      salary_max: form.salary_max === '' ? 0 : Number(form.salary_max),
      job_location: form.job_location.trim(),
      application_deadline: form.application_deadline
    };
    try {
      if (edit && currentJobId) await api.put(`/jobs/${currentJobId}`, payload);
      else await api.post('/jobs', payload);
      setNotice(edit ? 'Job updated successfully.' : 'Job created successfully.');
      setTimeout(() => navigate('/jobs'), 650);
    } catch (err) { setError(errorText(err, 'Unable to save job. Check company approval and all required fields.')); }
    finally { setLoading(false); }
  };
  const approved = String(company?.approval_status || company?.status || '').toUpperCase() === 'APPROVED';
  return <div className="cc-container cc-page cc-narrow">
    <PageHeading eyebrow="RECRUITER · JOB MANAGEMENT" title={edit ? 'Edit job opening' : 'Create a job opening'} subtitle="Share the role details so eligible students can discover and apply." action={<Link to="/jobs" className="cc-button cc-button-light">Back to jobs</Link>} />
    {company && <div className="cc-company-strip"><span className="cc-company-icon"><Building2 /></span><div className="cc-grow"><small>POSTING AS</small><b>{company.company_name || company.name}</b></div><StatusPill value={company.approval_status || company.status || 'UNKNOWN'} /></div>}
    {!approved && <Alert type="warning">Your company must be approved by an administrator before you can publish a job. <Link to="/company">Check company profile</Link>.</Alert>}
    {error && <Alert type="error">{error}</Alert>}{notice && <Alert type="success">{notice}</Alert>}
    <form className="cc-form-card" onSubmit={submit}>
      <div className="cc-form-section"><h3><BriefcaseBusiness size={18} /> Role information</h3><div className="cc-form-grid">
        {user?.role === ROLE.ADMIN ? <Field label="Company"><input name="company_id" type="number" required value={form.company_id} onChange={change} /></Field> : <Field label="Company"><input value={company?.company_name || company?.name || `Company #${form.company_id}`} readOnly /></Field>}
        <Field label="Job title"><input name="job_title" required value={form.job_title} onChange={change} placeholder="e.g. Python Developer" /></Field>
        <Field label="Job type"><select name="job_type" value={form.job_type} onChange={change}><option value="FULL_TIME">Full time</option><option value="INTERNSHIP">Internship</option><option value="PART_TIME">Part time</option></select></Field>
        <Field label="Job location"><input name="job_location" required value={form.job_location} onChange={change} placeholder="e.g. Hyderabad" /></Field>
        <Field label="Job description" className="cc-span-2"><textarea rows="5" required name="job_description" value={form.job_description} onChange={change} placeholder="Describe responsibilities, expectations and role details…" /></Field>
      </div></div>
      <div className="cc-form-section"><h3><GraduationCap size={18} /> Eligibility criteria</h3><div className="cc-form-grid">
        <Field label="Required skills" hint="Separate skills with commas" className="cc-span-2"><input name="required_skills" value={form.required_skills} onChange={change} placeholder="Python, FastAPI, MySQL, Git" /></Field>
        <Field label="Eligible branches" hint="Separate branches with commas"><input name="eligible_branches" value={form.eligible_branches} onChange={change} placeholder="CSE, IT, ECE" /></Field>
        <Field label="Minimum CGPA"><input name="minimum_cgpa" type="number" min="0" max="10" step="0.01" required value={form.minimum_cgpa} onChange={change} /></Field>
        <Field label="Eligible graduation year"><input name="eligible_graduation_year" type="number" required value={form.eligible_graduation_year} onChange={change} /></Field>
      </div></div>
      <div className="cc-form-section"><h3><Wallet size={18} /> Compensation & deadline</h3><div className="cc-form-grid">
        <Field label="Minimum salary (annual)"><input name="salary_min" type="number" min="0" value={form.salary_min} onChange={change} placeholder="e.g. 400000" /></Field>
        <Field label="Maximum salary (annual)"><input name="salary_max" type="number" min="0" value={form.salary_max} onChange={change} placeholder="e.g. 700000" /></Field>
        <Field label="Application deadline"><input name="application_deadline" type="date" required value={form.application_deadline} onChange={change} min={new Date().toISOString().slice(0, 10)} /></Field>
      </div></div>
      <div className="cc-form-actions"><button type="button" className="cc-button cc-button-light" onClick={() => navigate('/jobs')}>Cancel</button><button className="cc-button cc-button-primary" disabled={loading || !approved}>{loading ? 'Saving…' : edit ? 'Save changes' : 'Publish job'} <ArrowUpRight size={16} /></button></div>
    </form>
  </div>;
}

function Applications() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const load = useCallback(async () => {
    setLoading(true); setError('');
    try { const { data } = await api.get('/applications/my'); setItems(unwrapList(data)); }
    catch (err) { setError(errorText(err, 'Unable to load applications.')); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { load(); }, [load]);
  const withdraw = async id => {
    if (!window.confirm('Withdraw this application?')) return;
    try { await api.delete(`/applications/${id}`); await load(); }
    catch (err) { setError(errorText(err, 'Unable to withdraw application.')); }
  };
  return <div className="cc-container cc-page">
    <PageHeading eyebrow="STUDENT WORKSPACE" title="My applications" subtitle="Follow each application from submission to final decision." action={<Link to="/jobs" className="cc-button cc-button-primary">Find jobs <ArrowUpRight size={16} /></Link>} />
    {error && <Alert type="error">{error}</Alert>}
    {loading ? <LoadingBlock /> : items.length ? <div className="cc-table-wrap"><table className="cc-table"><thead><tr><th>Role</th><th>Application ID</th><th>Applied on</th><th>Status</th><th>Action</th></tr></thead><tbody>{items.map(item => <tr key={item.id}><td><b>{item.job_title || `Job #${item.job_id}`}</b><small>{item.company_name || ''}</small></td><td>#{item.id}</td><td>{displayDate(item.applied_at)}</td><td><StatusPill value={item.application_status} /></td><td>{!['WITHDRAWN', 'SELECTED', 'REJECTED'].includes(String(item.application_status).toUpperCase()) && <button className="cc-button cc-button-danger cc-button-small" onClick={() => withdraw(item.id)}><XCircle size={14} /> Withdraw</button>}</td></tr>)}</tbody></table></div> : <EmptyState icon={FileText} title="No applications yet" text="When you apply for a job, its progress will appear here." action={<Link to="/jobs" className="cc-button cc-button-primary">Explore jobs</Link>} />}
  </div>;
}

function Applicants() {
  const [searchParams] = useSearchParams();
  const [jobs, setJobs] = useState([]);
  const [selectedJob, setSelectedJob] = useState(searchParams.get('job') || '');
  const [applicants, setApplicants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadingApplicants, setLoadingApplicants] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(null);
  useEffect(() => {
    api.get('/jobs/mine').then(({ data }) => {
      const list = unwrapList(data);
      setJobs(list);
      const requested = searchParams.get('job');
      if (requested && list.some(job => String(job.id) === requested)) setSelectedJob(requested);
      else if (list.length) setSelectedJob(String(list[0].id));
    })
      .catch(err => setError(errorText(err, 'Unable to load job listings.')))
      .finally(() => setLoading(false));
  }, [searchParams]);
  const loadApplicants = useCallback(async () => {
    if (!selectedJob) return;
    setLoadingApplicants(true); setError('');
    try { const { data } = await api.get(`/applications/job/${selectedJob}`); setApplicants(unwrapList(data)); }
    catch (err) { setError(errorText(err, 'Unable to load applicants for this job. Ensure this job belongs to your company.')); setApplicants([]); }
    finally { setLoadingApplicants(false); }
  }, [selectedJob]);
  useEffect(() => { loadApplicants(); }, [loadApplicants]);
  const updateStatus = async (id, status) => {
    setBusy(id); setNotice(''); setError('');
    try { await api.patch(`/applications/${id}/status`, { status }); setNotice(`Application #${id} updated to ${status.replaceAll('_', ' ')}.`); await loadApplicants(); }
    catch (err) { setError(errorText(err, 'Unable to update application status. Check the status field expected by your API.')); }
    finally { setBusy(null); }
  };
  const downloadResume = async studentId => {
    try {
      const response = await api.get(`/students/${studentId}/resume`, { responseType: 'blob' });
      downloadBlob(response.data, `student-${studentId}-resume`);
    } catch (err) { setError(errorText(err, 'This student has not uploaded a resume.')); }
  };
  return <div className="cc-container cc-page">
    <PageHeading eyebrow="RECRUITER WORKSPACE" title="Applicants" subtitle="Review candidates for your job openings and update their application progress." />
    {error && <Alert type="error">{error}</Alert>}{notice && <Alert type="success">{notice}</Alert>}
    <div className="cc-filter-bar"><div className="cc-grow"><Field label="Choose a job"><select value={selectedJob} onChange={e => setSelectedJob(e.target.value)}><option value="">Select a job</option>{jobs.map(job => <option key={job.id} value={job.id}>{job.job_title} (#{job.id})</option>)}</select></Field></div><button className="cc-button cc-button-light" onClick={loadApplicants}><RefreshCw size={16} /> Refresh</button></div>
    {loading || loadingApplicants ? <LoadingBlock text="Loading applicants…" /> : applicants.length ? <div className="cc-table-wrap"><table className="cc-table"><thead><tr><th>Candidate</th><th>Application</th><th>Skills</th><th>Status</th><th>Update status</th></tr></thead><tbody>{applicants.map(app => <tr key={app.id}><td><b>{app.student_name || app.name || `Student #${app.student_id}`}</b><small>{app.student_email || app.email || ''}</small><small>{app.college_name || 'College not added'} · {app.branch || 'Branch not added'} · CGPA {app.cgpa ?? '—'}</small><button className="cc-button cc-button-light cc-button-small" onClick={() => downloadResume(app.student_id)}><Download size={13} /> Resume</button></td><td>#{app.id}<small>{displayDate(app.applied_at)}</small></td><td>{toArray(app.skills).join(', ') || '—'}</td><td><StatusPill value={app.application_status} /></td><td><select className="cc-inline-select" disabled={busy === app.id} value={app.application_status || 'APPLIED'} onChange={e => updateStatus(app.id, e.target.value)}><option value="APPLIED">Applied</option><option value="UNDER_REVIEW">Under review</option><option value="SHORTLISTED">Shortlisted</option><option value="REJECTED">Rejected</option><option value="SELECTED">Selected</option></select></td></tr>)}</tbody></table></div> : <EmptyState icon={Users} title="No applicants found" text={selectedJob ? 'No applications are available for this job yet.' : 'Create a job opening first to receive applications.'} action={!jobs.length && <Link to="/jobs/create" className="cc-button cc-button-primary">Post a job</Link>} />}
  </div>;
}

function Interviews({ user }) {
  const [items, setItems] = useState([]);
  const [applications, setApplications] = useState([]);
  const [form, setForm] = useState({ application_id: '', interview_round: 'Technical Round 1', interview_date: '', interview_mode: 'ONLINE', meeting_link: '', interview_location: '' });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const load = useCallback(async () => {
    setLoading(true); setError('');
    try { const { data } = await api.get('/interviews/my'); setItems(unwrapList(data)); }
    catch (err) { setError(errorText(err, 'Unable to load interviews.')); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { load(); }, [load]);
  useEffect(() => {
    if (![ROLE.RECRUITER, ROLE.ADMIN].includes(user?.role)) return;
    (user?.role === ROLE.ADMIN ? api.get('/admin/jobs') : api.get('/jobs/mine')).then(({ data }) => unwrapList(data)).then(async jobs => {
      const results = await Promise.allSettled(jobs.map(job => api.get(`/applications/job/${job.id}`)));
      const merged = results.filter(r => r.status === 'fulfilled').flatMap(r => unwrapList(r.value.data));
      setApplications(merged);
    }).catch(() => { });
  }, [user]);
  const schedule = async e => {
    e.preventDefault(); setBusy(true); setError(''); setNotice('');
    try {
      const payload = {
        ...form,
        application_id: Number(form.application_id),
        interview_date: new Date(form.interview_date).toISOString(),
        meeting_link: form.interview_mode === 'ONLINE' ? form.meeting_link : '',
        interview_location: form.interview_mode === 'OFFLINE' ? form.interview_location : ''
      };
      if (editingId) await api.put(`/interviews/${editingId}`, payload);
      else await api.post('/interviews', payload);
      setNotice(editingId ? 'Interview updated successfully.' : 'Interview scheduled successfully.');
      setEditingId(null);
      setForm({ application_id: '', interview_round: 'Technical Round 1', interview_date: '', interview_mode: 'ONLINE', meeting_link: '', interview_location: '' });
      await load();
    } catch (err) { setError(errorText(err, 'Unable to schedule interview.')); }
    finally { setBusy(false); }
  };
  const changeStatus = async (id, status) => {
    try { await api.patch(`/interviews/${id}/status`, { status }); await load(); }
    catch (err) { setError(errorText(err, 'Unable to update interview status.')); }
  };
  const editInterview = item => {
    setEditingId(item.id);
    setForm({
      application_id: String(item.application_id),
      interview_round: item.interview_round || '',
      interview_date: toLocalDateTime(item.interview_date),
      interview_mode: item.interview_mode || 'ONLINE',
      meeting_link: item.meeting_link || '',
      interview_location: item.interview_location || ''
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };
  const cancelInterview = async id => {
    if (!window.confirm('Cancel this interview?')) return;
    try { await api.delete(`/interviews/${id}`); await load(); }
    catch (err) { setError(errorText(err, 'Unable to cancel interview.')); }
  };
  return <div className="cc-container cc-page">
    <PageHeading eyebrow="INTERVIEW CENTER" title="Interviews" subtitle={user?.role === ROLE.RECRUITER ? 'Schedule interview rounds and coordinate with candidates.' : user?.role === ROLE.ADMIN ? 'Monitor interview schedules and update interview progress.' : 'View your upcoming interview schedules and details.'} />
    {error && <Alert type="error">{error}</Alert>}{notice && <Alert type="success">{notice}</Alert>}
    {[ROLE.RECRUITER, ROLE.ADMIN].includes(user?.role) && <form className="cc-form-card cc-interview-form" onSubmit={schedule}><div className="cc-form-section"><h3><CalendarDays size={18} /> {editingId ? 'Reschedule / edit interview' : 'Schedule an interview'}</h3><div className="cc-form-grid">
      <Field label="Application"><select required value={form.application_id} onChange={e => setForm({ ...form, application_id: e.target.value })}><option value="">Select applicant application</option>{applications.map(a => <option key={a.id} value={a.id}>#{a.id} · {a.student_name || `Student ${a.student_id}`} · {a.job_title || `Job ${a.job_id}`}</option>)}</select></Field>
      <Field label="Interview round"><input required value={form.interview_round} onChange={e => setForm({ ...form, interview_round: e.target.value })} placeholder="Technical Round 1" /></Field>
      <Field label="Date and time"><input type="datetime-local" required value={form.interview_date} onChange={e => setForm({ ...form, interview_date: e.target.value })} /></Field>
      <Field label="Interview mode"><select value={form.interview_mode} onChange={e => setForm({ ...form, interview_mode: e.target.value })}><option value="ONLINE">Online</option><option value="OFFLINE">Offline</option></select></Field>
      {form.interview_mode === 'ONLINE' ? <Field label="Meeting link"><input type="url" value={form.meeting_link} onChange={e => setForm({ ...form, meeting_link: e.target.value })} placeholder="https://…" /></Field> : <Field label="Interview location"><input value={form.interview_location} onChange={e => setForm({ ...form, interview_location: e.target.value })} placeholder="Office address" /></Field>}
    </div><button className="cc-button cc-button-primary" disabled={busy || !applications.length}>{busy ? 'Saving…' : editingId ? 'Save interview changes' : 'Schedule interview'} <ArrowUpRight size={16} /></button>{editingId && <button type="button" className="cc-button cc-button-light" onClick={() => { setEditingId(null); setForm({ application_id: '', interview_round: 'Technical Round 1', interview_date: '', interview_mode: 'ONLINE', meeting_link: '', interview_location: '' }); }}>Cancel edit</button>}{!applications.length && <small className="cc-muted">Applicants appear here after students apply to your jobs.</small>}</div></form>}
    {loading ? <LoadingBlock /> : items.length ? <div className="cc-interview-grid">{items.map(item => <article className="cc-interview-card" key={item.id}><div className="cc-interview-card-head"><span className="cc-job-logo"><CalendarDays /></span><StatusPill value={item.interview_status || 'SCHEDULED'} /></div><h3>{item.interview_round || 'Interview round'}</h3><p className="cc-muted">{item.student_name || item.job_title || `Application #${item.application_id}`}</p><div className="cc-interview-detail"><Clock3 size={16} />{displayDate(item.interview_date, true)}</div><div className="cc-interview-detail"><Layers3 size={16} />{item.interview_mode || 'Mode not specified'}</div>{item.meeting_link && <a className="cc-text-link" href={item.meeting_link} target="_blank" rel="noreferrer">Open meeting link <ArrowUpRight size={15} /></a>}{item.interview_location && <p className="cc-interview-detail"><MapPin size={16} />{item.interview_location}</p>}{[ROLE.RECRUITER, ROLE.ADMIN].includes(user?.role) && <div className="cc-interview-actions"><button className="cc-button cc-button-light cc-button-small" onClick={() => editInterview(item)}><Pencil size={13} /> Edit</button><button className="cc-button cc-button-light cc-button-small" onClick={() => changeStatus(item.id, 'COMPLETED')}>Mark completed</button><button className="cc-button cc-button-danger cc-button-small" onClick={() => cancelInterview(item.id)}>Cancel</button></div>}</article>)}</div> : <EmptyState icon={CalendarDays} title="No interviews scheduled" text={user?.role === ROLE.RECRUITER ? 'Schedule the first interview after receiving an application.' : 'Your scheduled interview rounds will appear here.'} />}
  </div>;
}

function CompanyPage() {
  const [form, setForm] = useState({ company_name: '', email: '', website: '', description: '', industry: '', location: '' });
  const [company, setCompany] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  useEffect(() => {
    api.get('/companies/me').then(({ data }) => { const c = data?.company || data; setCompany(c); if (c && (c.company_name || c.name)) setForm(old => ({ ...old, company_name: c.company_name || c.name || '', email: c.email || '', website: c.website || '', description: c.description || '', industry: c.industry || '', location: c.location || '' })); })
      .catch(() => { }).finally(() => setLoading(false));
  }, []);
  const change = e => setForm({ ...form, [e.target.name]: e.target.value });
  const submit = async e => {
    e.preventDefault(); setSaving(true); setError(''); setNotice('');
    try {
      if (company?.id || company?.company_id) await api.put(`/companies/${company.id || company.company_id}`, form);
      else await api.post('/companies', form);
      setNotice(company ? 'Company details updated successfully.' : 'Company registration submitted. Wait for administrator approval.');
      const { data } = await api.get('/companies/me'); setCompany(data?.company || data);
    }
    catch (err) { setError(errorText(err, 'Unable to submit company details.')); }
    finally { setSaving(false); }
  };
  return <div className="cc-container cc-page cc-narrow">
    <PageHeading eyebrow="RECRUITER WORKSPACE" title="Company profile" subtitle="Register your organization and keep its information up to date." />
    {loading ? <LoadingBlock /> : <>
      {company && <div className="cc-company-strip"><span className="cc-company-icon"><Building2 /></span><div className="cc-grow"><small>REGISTRATION STATUS</small><b>{company.company_name || company.name}</b></div><StatusPill value={company.approval_status || company.status || 'PENDING'} /></div>}
      {error && <Alert type="error">{error}</Alert>}{notice && <Alert type="success">{notice}</Alert>}
      <form className="cc-form-card" onSubmit={submit}><div className="cc-form-section"><h3><Building2 size={18} /> Organization details</h3><div className="cc-form-grid">
        <Field label="Company name"><input required name="company_name" value={form.company_name} onChange={change} /></Field>
        <Field label="Company email"><input type="email" required name="email" value={form.email} onChange={change} /></Field>
        <Field label="Website"><input type="url" name="website" value={form.website} onChange={change} placeholder="https://company.com" /></Field>
        <Field label="Industry"><input name="industry" value={form.industry} onChange={change} placeholder="e.g. Information Technology" /></Field>
        <Field label="Location"><input name="location" value={form.location} onChange={change} placeholder="City, State" /></Field>
        <Field label="Company description" className="cc-span-2"><textarea rows="4" name="description" value={form.description} onChange={change} placeholder="Briefly describe your organization…" /></Field>
      </div></div><div className="cc-form-actions"><button className="cc-button cc-button-primary" disabled={saving}>{saving ? 'Submitting…' : company ? 'Submit company details' : 'Register company'} <ArrowUpRight size={16} /></button></div></form>
    </>}
  </div>;
}

function AdminCompanies() {
  const [companies, setCompanies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(null);
  const load = useCallback(async () => {
    setLoading(true); setError('');
    try { const { data } = await api.get('/admin/companies'); setCompanies(unwrapList(data)); }
    catch (err) { setError(errorText(err, 'Unable to load companies.')); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { load(); }, [load]);
  const approve = async id => {
    setBusy(id); setError(''); setNotice('');
    try { await api.patch(`/companies/${id}/approve`); setNotice(`Company #${id} approved successfully.`); await load(); }
    catch (err) { setError(errorText(err, 'Unable to approve company.')); }
    finally { setBusy(null); }
  };
  const reject = async id => {
    if (!window.confirm(`Reject company registration #${id}?`)) return;
    setBusy(id); setError(''); setNotice('');
    try { await api.patch(`/companies/${id}/reject`); setNotice(`Company #${id} rejected.`); await load(); }
    catch (err) { setError(errorText(err, 'Unable to reject company.')); }
    finally { setBusy(null); }
  };
  return <div className="cc-container cc-page">
    <PageHeading eyebrow="ADMIN CONTROL CENTER" title="Company approvals" subtitle="Review company registrations before recruiters publish job openings." action={<button className="cc-button cc-button-light" onClick={load}><RefreshCw size={16} /> Refresh</button>} />
    {error && <Alert type="error">{error}</Alert>}{notice && <Alert type="success">{notice}</Alert>}
    {loading ? <LoadingBlock /> : companies.length ? <div className="cc-table-wrap"><table className="cc-table"><thead><tr><th>Company</th><th>Industry</th><th>Location</th><th>Email</th><th>Status</th><th>Action</th></tr></thead><tbody>{companies.map(c => { const id = c.id || c.company_id; const status = c.approval_status || c.status || 'PENDING'; return <tr key={id}><td><b>{c.company_name || c.name}</b><small>Company #{id}</small></td><td>{c.industry || '—'}</td><td>{c.location || '—'}</td><td>{c.email || '—'}</td><td><StatusPill value={status} /></td><td>{String(status).toUpperCase() === 'PENDING' ? <div className="cc-row-actions"><button className="cc-button cc-button-primary cc-button-small" disabled={busy === id} onClick={() => approve(id)}>{busy === id ? 'Saving…' : <><CheckCircle2 size={14} /> Approve</>}</button><button className="cc-button cc-button-danger cc-button-small" disabled={busy === id} onClick={() => reject(id)}><XCircle size={13} /> Reject</button></div> : '—'}</td></tr>; })}</tbody></table></div> : <EmptyState icon={Building2} title="No company registrations" text="Company registrations will appear here for review." />}
  </div>;
}


function AdminStudents() {
  const [items, setItems] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const load = useCallback(async () => {
    setLoading(true); setError('');
    try { const { data } = await api.get('/admin/students'); setItems(unwrapList(data)); }
    catch (err) { setError(errorText(err, 'Unable to load student records.')); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { load(); }, [load]);
  const downloadResume = async id => {
    try {
      const response = await api.get(`/students/${id}/resume`, { responseType: 'blob' });
      downloadBlob(response.data, `student-${id}-resume`);
    } catch (err) { setError(errorText(err, 'Resume is not available for this student.')); }
  };
  const filtered = items.filter(s => `${s.name} ${s.email} ${s.college_name} ${s.branch}`.toLowerCase().includes(search.toLowerCase()));
  return <div className="cc-container cc-page">
    <PageHeading eyebrow="ADMIN CONTROL CENTER" title="Student directory" subtitle="Review registered students and their academic information." action={<button className="cc-button cc-button-light" onClick={load}><RefreshCw size={16} /> Refresh</button>} />
    {error && <Alert type="error">{error}</Alert>}
    <div className="cc-filter-bar"><div className="cc-search-input"><Search size={17} /><input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search name, email, college or branch" /></div><span className="cc-muted">{filtered.length} students</span></div>
    {loading ? <LoadingBlock /> : filtered.length ? <div className="cc-table-wrap"><table className="cc-table"><thead><tr><th>Student</th><th>College / Degree</th><th>Branch</th><th>CGPA</th><th>Graduation</th><th>Resume</th></tr></thead><tbody>{filtered.map(s => <tr key={s.id}><td><b>{s.name}</b><small>{s.email} · {s.phone || 'No phone'}</small></td><td>{s.college_name || '—'}<small>{s.degree || '—'}</small></td><td>{s.branch || '—'}</td><td>{s.cgpa ?? '—'}</td><td>{s.graduation_year || '—'}</td><td><button className="cc-button cc-button-light cc-button-small" onClick={() => downloadResume(s.id)}><Download size={13} /> Resume</button></td></tr>)}</tbody></table></div> : <EmptyState icon={GraduationCap} title="No students found" text="Student accounts will appear here after registration." />}
  </div>;
}

function AdminUsers() {
  const [items, setItems] = useState([]);
  const [search, setSearch] = useState('');
  const [role, setRole] = useState('');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const load = useCallback(async () => {
    setLoading(true); setError('');
    try { const { data } = await api.get('/admin/users'); setItems(unwrapList(data)); }
    catch (err) { setError(errorText(err, 'Unable to load user accounts.')); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { load(); }, [load]);
  const toggle = async id => {
    setBusy(id); setError(''); setNotice('');
    try { const { data } = await api.patch(`/admin/users/${id}/toggle`); setNotice(data?.message || 'User status updated.'); await load(); }
    catch (err) { setError(errorText(err, 'Unable to update this account.')); }
    finally { setBusy(null); }
  };
  const filtered = items.filter(u => (!role || u.role === role) && `${u.name} ${u.email}`.toLowerCase().includes(search.toLowerCase()));
  return <div className="cc-container cc-page">
    <PageHeading eyebrow="ADMIN CONTROL CENTER" title="User management" subtitle="Review student, recruiter and administrator accounts. You can activate or deactivate accounts." action={<button className="cc-button cc-button-light" onClick={load}><RefreshCw size={16} /> Refresh</button>} />
    {error && <Alert type="error">{error}</Alert>}{notice && <Alert type="success">{notice}</Alert>}
    <div className="cc-filter-bar"><div className="cc-search-input"><Search size={17} /><input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search by name or email" /></div><select value={role} onChange={e => setRole(e.target.value)}><option value="">All roles</option><option value="STUDENT">Students</option><option value="RECRUITER">Recruiters</option><option value="ADMIN">Admins</option></select><span className="cc-muted">{filtered.length} accounts</span></div>
    {loading ? <LoadingBlock /> : filtered.length ? <div className="cc-table-wrap"><table className="cc-table"><thead><tr><th>User</th><th>Role</th><th>Registered</th><th>Account status</th><th>Action</th></tr></thead><tbody>{filtered.map(u => <tr key={u.id}><td><b>{u.name}</b><small>{u.email} · {u.phone || 'No phone'}</small></td><td><StatusPill value={u.role} /></td><td>{displayDate(u.created_at)}</td><td><StatusPill value={u.is_active ? 'ACTIVE' : 'INACTIVE'} /></td><td><button className={`cc-button cc-button-small ${u.is_active ? 'cc-button-danger' : 'cc-button-primary'}`} disabled={busy === u.id} onClick={() => toggle(u.id)}><Power size={13} /> {busy === u.id ? 'Updating…' : u.is_active ? 'Deactivate' : 'Activate'}</button></td></tr>)}</tbody></table></div> : <EmptyState icon={UsersRound} title="No accounts found" text="Try another search or role filter." />}
  </div>;
}

function AdminJobs() {
  const [items, setItems] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const load = useCallback(async () => {
    setLoading(true); setError('');
    try { const { data } = await api.get('/admin/jobs'); setItems(unwrapList(data)); }
    catch (err) { setError(errorText(err, 'Unable to load job records.')); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { load(); }, [load]);
  const toggle = async id => {
    setBusy(id); setError(''); setNotice('');
    try { await api.patch(`/jobs/${id}/toggle`); setNotice(`Job #${id} status updated.`); await load(); }
    catch (err) { setError(errorText(err, 'Unable to update job status.')); }
    finally { setBusy(null); }
  };
  const remove = async id => {
    if (!window.confirm(`Delete job #${id}? This may be blocked if applications already reference it.`)) return;
    setBusy(id); setError(''); setNotice('');
    try { await api.delete(`/jobs/${id}`); setNotice(`Job #${id} deleted.`); await load(); }
    catch (err) { setError(errorText(err, 'Unable to delete this job. Consider deactivating it instead.')); }
    finally { setBusy(null); }
  };
  const filtered = items.filter(j => `${j.job_title} ${j.company_name} ${j.job_location}`.toLowerCase().includes(search.toLowerCase()));
  return <div className="cc-container cc-page">
    <PageHeading eyebrow="ADMIN CONTROL CENTER" title="Job management" subtitle="Monitor published and inactive openings across all companies." action={<button className="cc-button cc-button-light" onClick={load}><RefreshCw size={16} /> Refresh</button>} />
    {error && <Alert type="error">{error}</Alert>}{notice && <Alert type="success">{notice}</Alert>}
    <div className="cc-filter-bar"><div className="cc-search-input"><Search size={17} /><input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search job title, company or location" /></div><span className="cc-muted">{filtered.length} jobs</span></div>
    {loading ? <LoadingBlock /> : filtered.length ? <div className="cc-table-wrap"><table className="cc-table"><thead><tr><th>Opening</th><th>Company</th><th>Type</th><th>Deadline</th><th>Status</th><th>Actions</th></tr></thead><tbody>{filtered.map(j => <tr key={j.id}><td><b>{j.job_title}</b><small>Job #{j.id} · Recruiter #{j.recruiter_id}</small></td><td>{j.company_name || `Company #${j.company_id}`}</td><td>{String(j.job_type || '').replaceAll('_', ' ')}</td><td>{displayDate(j.application_deadline)}</td><td><StatusPill value={isJobActive(j) ? 'ACTIVE' : 'INACTIVE'} /></td><td><div className="cc-row-actions"><Link className="cc-button cc-button-light cc-button-small" to={`/jobs/${j.id}/edit`}><Pencil size={13} /> Edit</Link><button className="cc-button cc-button-light cc-button-small" disabled={busy === j.id} onClick={() => toggle(j.id)}><Power size={13} /> {isJobActive(j) ? 'Deactivate' : 'Activate'}</button><button className="cc-button cc-button-danger cc-button-small" disabled={busy === j.id} onClick={() => remove(j.id)}><Trash2 size={13} /> Delete</button></div></td></tr>)}</tbody></table></div> : <EmptyState icon={BriefcaseBusiness} title="No job records" text="Job openings will appear here when recruiters publish them." />}
  </div>;
}


function AdminApplications() {
  const [items, setItems] = useState([]);
  const [status, setStatus] = useState('');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const load = useCallback(async () => {
    setLoading(true); setError('');
    try { const { data } = await api.get('/admin/applications'); setItems(unwrapList(data)); }
    catch (err) { setError(errorText(err, 'Unable to load applications.')); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { load(); }, [load]);
  const updateStatus = async (id, nextStatus) => {
    setBusy(id); setError(''); setNotice('');
    try { await api.patch(`/applications/${id}/status`, { status: nextStatus }); setNotice(`Application #${id} updated.`); await load(); }
    catch (err) { setError(errorText(err, 'Unable to update application status.')); }
    finally { setBusy(null); }
  };
  const filtered = items.filter(a => (!status || a.application_status === status) && `${a.student_name} ${a.student_email} ${a.job_title} ${a.company_name}`.toLowerCase().includes(search.toLowerCase()));
  return <div className="cc-container cc-page">
    <PageHeading eyebrow="ADMIN CONTROL CENTER" title="Application oversight" subtitle="Monitor student applications and their current recruitment stage." action={<button className="cc-button cc-button-light" onClick={load}><RefreshCw size={16} /> Refresh</button>} />
    {error && <Alert type="error">{error}</Alert>}{notice && <Alert type="success">{notice}</Alert>}
    <div className="cc-filter-bar"><div className="cc-search-input"><Search size={17} /><input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search student, job or company" /></div><select value={status} onChange={e => setStatus(e.target.value)}><option value="">All statuses</option><option value="APPLIED">Applied</option><option value="UNDER_REVIEW">Under review</option><option value="SHORTLISTED">Shortlisted</option><option value="REJECTED">Rejected</option><option value="SELECTED">Selected</option></select><span className="cc-muted">{filtered.length} applications</span></div>
    {loading ? <LoadingBlock /> : filtered.length ? <div className="cc-table-wrap"><table className="cc-table"><thead><tr><th>Student</th><th>Job opening</th><th>Company</th><th>Recruiter</th><th>Applied</th><th>Status</th><th>Update</th></tr></thead><tbody>{filtered.map(a => <tr key={a.id}><td><b>{a.student_name}</b><small>{a.student_email}</small></td><td>{a.job_title || `Job #${a.job_id}`}</td><td>{a.company_name || '—'}</td><td>#{a.recruiter_id}</td><td>{displayDate(a.applied_at)}</td><td><StatusPill value={a.application_status} /></td><td><select className="cc-inline-select" disabled={busy === a.id} value={a.application_status || 'APPLIED'} onChange={e => updateStatus(a.id, e.target.value)}><option value="APPLIED">Applied</option><option value="UNDER_REVIEW">Under review</option><option value="SHORTLISTED">Shortlisted</option><option value="REJECTED">Rejected</option><option value="SELECTED">Selected</option></select></td></tr>)}</tbody></table></div> : <EmptyState icon={FileText} title="No applications found" text="Applications will appear here when students apply for jobs." />}
  </div>;
}

function AdminReports() {
  const [report, setReport] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const load = useCallback(async () => {
    setLoading(true); setError('');
    try { const { data } = await api.get('/admin/reports'); setReport(unwrapList(data?.application_reports)); }
    catch (err) { setError(errorText(err, 'Unable to load placement reports.')); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { load(); }, [load]);
  const total = report.reduce((sum, row) => sum + Number(row.total || 0), 0);
  const tone = status => status === 'SELECTED' ? 'green' : status === 'REJECTED' ? 'red' : status === 'SHORTLISTED' ? 'purple' : 'blue';
  return <div className="cc-container cc-page">
    <PageHeading eyebrow="ADMIN CONTROL CENTER" title="Placement reports" subtitle="View the application pipeline grouped by current application status." action={<button className="cc-button cc-button-light" onClick={load}><RefreshCw size={16} /> Refresh</button>} />
    {error && <Alert type="error">{error}</Alert>}
    {loading ? <LoadingBlock /> : <>
      <div className="cc-stats-grid"><StatCard icon={FileSpreadsheet} label="Total applications" value={total} note="Across all current statuses" color="blue" /><StatCard icon={CheckCircle2} label="Selected" value={report.find(x => x.application_status === 'SELECTED')?.total || 0} note="Selected candidates" color="green" /><StatCard icon={Users} label="Shortlisted" value={report.find(x => x.application_status === 'SHORTLISTED')?.total || 0} note="Advanced candidates" color="purple" /><StatCard icon={Clock3} label="Under review" value={report.find(x => x.application_status === 'UNDER_REVIEW')?.total || 0} note="Pending review" color="orange" /></div>
      <section className="cc-panel"><div className="cc-panel-head"><div><h3>Application status distribution</h3><p>Counts returned by the admin reports endpoint.</p></div></div>
        {report.length ? <div className="cc-report-bars">{report.map(row => <div className="cc-report-row" key={row.application_status}><div className="cc-report-label"><b>{String(row.application_status).replaceAll('_', ' ')}</b><strong>{row.total}</strong></div><div className="cc-report-track"><span className={tone(row.application_status)} style={{ width: `${total ? Number(row.total) / total * 100 : 0}%` }} /></div></div>)}</div> : <EmptyState icon={BarChart3} title="No report data yet" text="Application statistics will appear after students apply for jobs." />}
      </section>
    </>}
  </div>;
}

function Notifications() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const load = useCallback(async () => {
    setLoading(true); setError('');
    try { const { data } = await api.get('/notifications'); setItems(unwrapList(data)); }
    catch (err) { setError(errorText(err, 'Unable to load notifications.')); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { load(); }, [load]);
  const mark = async id => { try { await api.patch(`/notifications/${id}/read`); await load(); } catch (err) { setError(errorText(err, 'Unable to update notification.')); } };
  const markAll = async () => { try { await api.patch('/notifications/read-all'); await load(); } catch (err) { setError(errorText(err, 'Unable to update notifications.')); } };
  const remove = async id => { try { await api.delete(`/notifications/${id}`); await load(); } catch (err) { setError(errorText(err, 'Unable to delete notification.')); } };
  const unread = items.filter(n => !n.is_read).length;
  return <div className="cc-container cc-page">
    <PageHeading eyebrow="UPDATES CENTER" title="Notifications" subtitle="Important updates about applications, interviews and your account." action={unread > 0 && <button className="cc-button cc-button-light" onClick={markAll}>Mark all as read</button>} />
    {error && <Alert type="error">{error}</Alert>}
    {loading ? <LoadingBlock /> : items.length ? <div className="cc-notice-list">{items.map(n => <article key={n.id} className={cx('cc-notice', n.is_read && 'read')}><span className="cc-notice-icon"><Bell size={18} /></span><div className="cc-grow"><div className="cc-notice-title">{n.title || 'CampusConnect update'} {!n.is_read && <i>NEW</i>}</div><p>{n.message}</p><small>{displayDate(n.created_at, true)}</small></div>{!n.is_read && <button className="cc-button cc-button-light cc-button-small" onClick={() => mark(n.id)}>Mark read</button>}</article>)}</div> : <EmptyState icon={Bell} title="You're all caught up" text="New updates will appear here." />}
  </div>;
}

function Profile({ user }) {
  const [form, setForm] = useState({ college_name: '', degree: '', branch: '', cgpa: '', graduation_year: '', skills: '' });
  const [loading, setLoading] = useState(user?.role === ROLE.STUDENT);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [resumeAvailable, setResumeAvailable] = useState(false);
  useEffect(() => {
    if (user?.role !== ROLE.STUDENT) return;
    api.get('/students/me').then(({ data }) => {
      const p = data?.profile || data || {};
      setForm({ college_name: p.college_name || '', degree: p.degree || '', branch: p.branch || '', cgpa: p.cgpa ?? '', graduation_year: p.graduation_year ?? '', skills: toArray(p.skills).join(', ') });
      setResumeAvailable(Boolean(p.resume_file_path));
    }).catch(err => setError(errorText(err, 'Unable to load student profile.'))).finally(() => setLoading(false));
  }, [user]);
  const save = async e => {
    e.preventDefault(); setSaving(true); setMessage(''); setError('');
    try {
      await api.put('/students/me', { ...form, cgpa: form.cgpa === '' ? null : Number(form.cgpa), graduation_year: form.graduation_year === '' ? null : Number(form.graduation_year), skills: form.skills.split(',').map(x => x.trim()).filter(Boolean) });
      setMessage('Profile saved successfully.');
    } catch (err) { setError(errorText(err, 'Unable to save profile.')); }
    finally { setSaving(false); }
  };
  const downloadResume = async () => {
    try {
      const response = await api.get(`/students/${user.id}/resume`, { responseType: 'blob' });
      downloadBlob(response.data, 'my-resume');
    } catch (err) { setError(errorText(err, 'Unable to download resume.')); }
  };
  const upload = async e => {
    const file = e.target.files?.[0]; if (!file) return;
    const data = new FormData(); data.append('file', file);
    try { await api.post('/students/resume', data); setResumeAvailable(true); setMessage('Resume uploaded successfully.'); }
    catch (err) { setError(errorText(err, 'Resume upload failed.')); }
    finally { e.target.value = ''; }
  };
  if (user?.role !== ROLE.STUDENT) return <div className="cc-container cc-page cc-narrow"><PageHeading eyebrow="ACCOUNT SETTINGS" title="Account profile" subtitle="Your account information." /><div className="cc-profile-card"><span className="cc-profile-avatar">{(user?.name || 'U').slice(0, 1).toUpperCase()}</span><h2>{user?.name}</h2><StatusPill value={user?.role} /><div className="cc-profile-info"><span><Mail size={16} />{user?.email}</span>{user?.phone && <span><Phone size={16} />{user.phone}</span>}</div></div></div>;
  return <div className="cc-container cc-page cc-narrow">
    <PageHeading eyebrow="STUDENT ACCOUNT" title="My profile" subtitle="Keep your academic information current so recruiters can assess your eligibility." />
    {error && <Alert type="error">{error}</Alert>}{message && <Alert type="success">{message}</Alert>}
    {loading ? <LoadingBlock /> : <form className="cc-form-card" onSubmit={save}><div className="cc-form-section"><h3><GraduationCap size={18} /> Academic details</h3><div className="cc-form-grid">
      <Field label="College name"><input required value={form.college_name} onChange={e => setForm({ ...form, college_name: e.target.value })} /></Field>
      <Field label="Degree"><input value={form.degree} onChange={e => setForm({ ...form, degree: e.target.value })} placeholder="B.Tech" /></Field>
      <Field label="Branch"><input value={form.branch} onChange={e => setForm({ ...form, branch: e.target.value })} placeholder="CSE" /></Field>
      <Field label="CGPA"><input type="number" min="0" max="10" step="0.01" value={form.cgpa} onChange={e => setForm({ ...form, cgpa: e.target.value })} /></Field>
      <Field label="Graduation year"><input type="number" value={form.graduation_year} onChange={e => setForm({ ...form, graduation_year: e.target.value })} /></Field>
      <Field label="Skills" hint="Separate skills with commas" className="cc-span-2"><textarea rows="3" value={form.skills} onChange={e => setForm({ ...form, skills: e.target.value })} placeholder="Python, SQL, React…" /></Field>
    </div><button className="cc-button cc-button-primary" disabled={saving}>{saving ? 'Saving…' : 'Save profile'} <CheckCircle2 size={16} /></button></div><div className="cc-form-section"><h3><Upload size={18} /> Resume</h3><p className="cc-muted">Upload your latest resume in PDF, DOC or DOCX format.</p><input className="cc-file-input" type="file" accept=".pdf,.doc,.docx" onChange={upload} />{resumeAvailable && <button type="button" className="cc-button cc-button-light cc-button-small" onClick={downloadResume}><Download size={14} /> Download current resume</button>}</div></form>}
  </div>;
}

const styles = `
@import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700;800&family=Manrope:wght@400;500;600;700;800&display=swap');
:root{--cc-ink:#17243a;--cc-muted:#718096;--cc-line:#e7edf5;--cc-bg:#f5f7fb;--cc-blue:#4263eb;--cc-blue-dark:#304bd1;--cc-purple:#805ad5;--cc-green:#169b70;--cc-orange:#dd8b32}
*{box-sizing:border-box}body{margin:0;background:var(--cc-bg);color:var(--cc-ink);font-family:'DM Sans',sans-serif}.cc-app{min-height:100vh;display:flex;flex-direction:column}.cc-main{flex:1}.cc-topbar{height:76px;background:#fff;border-bottom:1px solid var(--cc-line);display:flex;align-items:center;justify-content:space-between;padding:0 max(4vw,24px);position:sticky;top:0;z-index:50}.cc-brand{display:flex;align-items:center;gap:10px;text-decoration:none;color:var(--cc-ink);font:800 21px Manrope,sans-serif;letter-spacing:-.8px}.cc-brand-accent{color:var(--cc-blue)}.cc-brand-mark{width:40px;height:40px;border-radius:13px;background:#eaf0ff;color:var(--cc-blue);display:grid;place-items:center}.cc-nav{display:flex;align-items:center;gap:7px}.cc-nav-link{display:flex;align-items:center;gap:7px;padding:10px 12px;text-decoration:none;color:#65738a;font-size:13px;font-weight:700;border-radius:10px;white-space:nowrap}.cc-nav-link:hover,.cc-nav-link.active{color:var(--cc-blue);background:#eef2ff}.cc-nav-user{display:flex;align-items:center;gap:9px;padding:0 8px 0 13px;border-left:1px solid var(--cc-line);margin-left:7px}.cc-nav-user b,.cc-nav-user small{display:block}.cc-nav-user b{font-size:12px}.cc-nav-user small{font-size:10px;color:var(--cc-muted);margin-top:2px}.cc-avatar{width:34px;height:34px;border-radius:50%;display:grid;place-items:center;background:#e8edff;color:var(--cc-blue);font-weight:800}.cc-icon-button,.cc-mobile-toggle{border:0;background:#f1f4f9;color:#526078;width:37px;height:37px;border-radius:11px;display:grid;place-items:center;cursor:pointer}.cc-mobile-toggle{display:none}.cc-container{width:min(1160px,92%);margin:0 auto}.cc-page{padding:42px 0 72px}.cc-narrow{max-width:850px}.cc-page-heading,.cc-dashboard-header{display:flex;align-items:flex-start;justify-content:space-between;gap:22px;margin-bottom:28px}.cc-page-heading h1,.cc-dashboard-header h1{font:800 clamp(27px,3vw,36px) Manrope,sans-serif;letter-spacing:-1.3px;margin:7px 0}.cc-page-heading p,.cc-dashboard-header>div>p{color:var(--cc-muted);margin:0;font-size:14px}.cc-eyebrow{display:flex;align-items:center;gap:7px;color:var(--cc-blue);font-size:10px;font-weight:800;letter-spacing:1.5px}.cc-button{display:inline-flex;align-items:center;justify-content:center;gap:8px;border:0;border-radius:10px;padding:11px 16px;text-decoration:none;font:700 13px 'DM Sans';cursor:pointer;transition:.18s ease;white-space:nowrap}.cc-button:hover{transform:translateY(-1px)}.cc-button:disabled{opacity:.55;cursor:not-allowed;transform:none}.cc-button-primary{background:var(--cc-blue);color:white;box-shadow:0 6px 14px #4263eb2b}.cc-button-primary:hover{background:var(--cc-blue-dark);color:white}.cc-button-light{background:#fff;border:1px solid var(--cc-line);color:#53627a}.cc-button-white{background:white;color:var(--cc-blue)}.cc-button-outline-white{background:transparent;border:1px solid #ffffff70;color:white}.cc-button-danger{background:#fff0f0;color:#c44d4d}.cc-button-small{padding:7px 10px;font-size:11px}.cc-button-full{width:100%}.cc-welcome-banner,.cc-recruiter-banner,.cc-admin-banner{width:100%;margin-top:25px;border-radius:20px;padding:27px 32px;display:flex;align-items:center;justify-content:space-between;overflow:hidden;position:relative;color:#fff;background:linear-gradient(115deg,#405be0,#6678f0 58%,#8b72e9)}.cc-recruiter-banner{background:linear-gradient(115deg,#213b67,#276b9c 65%,#39a4a0)}.cc-admin-banner{background:linear-gradient(115deg,#26344e,#4a527c 65%,#7969b6)}.cc-welcome-banner h2,.cc-recruiter-banner h2,.cc-admin-banner h2{font:800 23px Manrope;margin:9px 0 6px;max-width:570px;letter-spacing:-.5px}.cc-welcome-banner p,.cc-recruiter-banner p,.cc-admin-banner p{font-size:13px;color:#ffffffd9;margin:0 0 17px}.cc-banner-label{font-size:9px;font-weight:800;letter-spacing:1.6px;color:#ffffffb9}.cc-banner-art{width:150px;height:130px;display:grid;place-items:center;color:#ffffffb5;background:#ffffff18;border:1px solid #ffffff30;border-radius:35px;transform:rotate(8deg);margin-right:30px}.cc-banner-actions{display:flex;gap:9px;flex-wrap:wrap}.cc-stats-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:15px;margin:24px 0}.cc-stat-card{background:#fff;border:1px solid var(--cc-line);border-radius:15px;padding:18px;display:flex;align-items:center;gap:13px;box-shadow:0 4px 18px #263b5b08}.cc-stat-icon{width:43px;height:43px;border-radius:13px;display:grid;place-items:center;flex-shrink:0}.cc-stat-icon.blue{background:#edf1ff;color:#4b63e8}.cc-stat-icon.purple{background:#f2edff;color:#855fd2}.cc-stat-icon.orange{background:#fff4e8;color:#d88731}.cc-stat-icon.green{background:#e8f8f1;color:#159b70}.cc-stat-card small,.cc-stat-card strong,.cc-stat-card em{display:block}.cc-stat-card small{font-size:11px;color:var(--cc-muted);font-weight:700}.cc-stat-card strong{font:800 25px Manrope;margin:3px 0}.cc-stat-card em{font-size:10px;color:#99a4b4;font-style:normal}.cc-dashboard-grid{display:grid;grid-template-columns:1fr 1fr;gap:17px}.cc-panel{background:#fff;border:1px solid var(--cc-line);border-radius:16px;padding:21px;min-width:0}.cc-panel-head{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;margin-bottom:17px}.cc-panel-head h3{font:800 15px Manrope;margin:0 0 4px}.cc-panel-head p{font-size:11px;color:var(--cc-muted);margin:0}.cc-text-link{display:inline-flex;align-items:center;gap:5px;color:var(--cc-blue);font-size:11px;font-weight:800;text-decoration:none;white-space:nowrap}.cc-activity-row{display:flex;align-items:center;gap:11px;padding:12px 0;border-bottom:1px solid #f0f3f8}.cc-activity-row:last-child{border-bottom:0}.cc-activity-icon{width:35px;height:35px;display:grid;place-items:center;border-radius:11px;background:#f0f3ff;color:var(--cc-blue);flex-shrink:0}.cc-grow{flex:1;min-width:0}.cc-grow b,.cc-grow small{display:block}.cc-grow b{font-size:12px;overflow:hidden;text-overflow:ellipsis}.cc-grow small{font-size:10px;color:var(--cc-muted);margin-top:4px}.cc-status{display:inline-flex;align-items:center;border-radius:30px;padding:5px 9px;font-size:9px;font-weight:800;letter-spacing:.2px;white-space:nowrap;background:#edf2ff;color:#4a62d9}.cc-status.green{background:#e7f8f0;color:#16875f}.cc-status.amber{background:#fff5e6;color:#b87922}.cc-status.red{background:#fff0f0;color:#c44e4e}.cc-quick-list{display:flex;flex-direction:column}.cc-quick-action{display:flex;align-items:center;gap:12px;padding:12px 0;border-bottom:1px solid #f0f3f8;text-decoration:none;color:var(--cc-ink)}.cc-quick-action:last-child{border-bottom:0}.cc-quick-action>span:nth-child(2){flex:1}.cc-quick-action b,.cc-quick-action small{display:block}.cc-quick-action b{font-size:12px}.cc-quick-action small{font-size:10px;color:var(--cc-muted);margin-top:3px}.cc-quick-action>svg{color:#9aa6b8}.cc-quick-icon{width:37px;height:37px;border-radius:11px;display:grid;place-items:center;background:#edf1ff;color:var(--cc-blue)}.cc-quick-icon.purple{background:#f2edff;color:#855fd2}.cc-quick-icon.orange{background:#fff4e8;color:#d88731}.cc-quick-icon.green{background:#e8f8f1;color:#159b70}.cc-profile-progress{display:flex;align-items:center;gap:16px}.cc-progress-ring{width:78px;height:78px;border-radius:50%;display:grid;place-items:center;background:conic-gradient(var(--cc-blue) 0 72%,#edf0f6 72%);position:relative;flex-shrink:0}.cc-progress-ring:before{content:'';position:absolute;inset:7px;background:white;border-radius:50%}.cc-progress-ring strong{position:relative;font:800 17px Manrope}.cc-profile-progress b{font-size:12px}.cc-profile-progress p{font-size:10px;color:var(--cc-muted);margin:5px 0}.cc-progress-track{height:6px;background:#edf0f6;border-radius:10px;margin-top:17px;overflow:hidden}.cc-progress-track span{display:block;height:100%;background:linear-gradient(90deg,#4263eb,#9a76e8);border-radius:10px}.cc-interview-mini{display:flex;align-items:center;gap:11px;padding:10px 0;border-bottom:1px solid #f0f3f8}.cc-date-tile{width:42px;height:46px;border-radius:10px;background:#fff2e6;color:#ce7925;display:flex;flex-direction:column;align-items:center;justify-content:center}.cc-date-tile b{font:800 18px Manrope}.cc-date-tile small{font-size:9px;font-weight:800;text-transform:uppercase}.cc-empty{text-align:center;padding:27px 12px;color:var(--cc-muted)}.cc-empty>span{width:48px;height:48px;display:grid;place-items:center;border-radius:15px;background:#f0f3fa;color:#8794a9;margin:0 auto 12px}.cc-empty h3{font:800 14px Manrope;color:var(--cc-ink);margin:0 0 6px}.cc-empty p{font-size:11px;margin:0 auto 14px;max-width:320px}.cc-company-strip{display:flex;align-items:center;gap:13px;background:#fff;border:1px solid var(--cc-line);border-radius:14px;padding:14px 17px;margin:18px 0}.cc-company-icon{width:42px;height:42px;border-radius:12px;background:#edf2ff;color:var(--cc-blue);display:grid;place-items:center}.cc-company-strip small,.cc-company-strip b{display:block}.cc-company-strip small{font-size:9px;color:var(--cc-muted);font-weight:800;letter-spacing:1px}.cc-company-strip b{font-size:13px;margin-top:3px}.cc-alert{padding:12px 15px;border-radius:11px;margin:12px 0;font-size:12px;line-height:1.55}.cc-alert a{font-weight:800;color:inherit;margin-left:5px}.cc-alert.error{background:#fff0f0;color:#b84b4b}.cc-alert.warning{background:#fff7e8;color:#99651c}.cc-alert.success{background:#e9f8f0;color:#147b56}.cc-alert.info{background:#edf3ff;color:#3658bd}.cc-approval-summary{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-bottom:8px}.cc-approval-summary>div{background:#f7f8fc;border-radius:10px;padding:12px}.cc-approval-summary strong,.cc-approval-summary span{display:block}.cc-approval-summary strong{font:800 21px Manrope}.cc-approval-summary span{font-size:9px;color:var(--cc-muted);margin-top:3px}.cc-page-heading{align-items:center}.cc-filter-bar{display:flex;gap:10px;align-items:center;background:#fff;border:1px solid var(--cc-line);border-radius:13px;padding:11px;margin-bottom:18px}.cc-search-input{display:flex;align-items:center;gap:9px;flex:1;color:#9aa6b8;padding:0 7px}.cc-search-input input{border:0;outline:0;width:100%;font:13px 'DM Sans';color:var(--cc-ink)}.cc-filter-bar select,.cc-field input,.cc-field select,.cc-field textarea,.cc-inline-select{border:1px solid #e1e7f0;border-radius:9px;background:white;padding:10px 11px;font:12px 'DM Sans';color:var(--cc-ink);width:100%;outline:none}.cc-filter-bar>select{width:170px}.cc-field input:focus,.cc-field select:focus,.cc-field textarea:focus,.cc-filter-bar select:focus{border-color:#8093f4;box-shadow:0 0 0 3px #4263eb14}.cc-check-row{display:flex;align-items:center;gap:8px;color:#66748a;font-size:12px;margin:0 0 17px}.cc-job-grid{display:grid;grid-template-columns:repeat(2,1fr);gap:16px}.cc-job-card,.cc-interview-card{background:#fff;border:1px solid var(--cc-line);border-radius:16px;padding:20px;transition:.2s}.cc-job-card:hover,.cc-interview-card:hover{transform:translateY(-2px);box-shadow:0 12px 28px #24385b0c}.cc-job-card-top,.cc-interview-card-head{display:flex;align-items:center;justify-content:space-between}.cc-job-logo{width:42px;height:42px;border-radius:12px;background:#edf1ff;color:var(--cc-blue);display:grid;place-items:center}.cc-job-type{font-size:9px;font-weight:800;color:var(--cc-blue);letter-spacing:1px;margin-top:17px}.cc-job-card h3,.cc-interview-card h3{font:800 17px Manrope;margin:5px 0}.cc-job-company{font-size:11px;color:var(--cc-muted);margin:0 0 12px}.cc-job-description{font-size:12px;color:#68768b;line-height:1.6;min-height:38px}.cc-job-meta{display:flex;justify-content:space-between;gap:8px;margin-top:10px;color:#718096;font-size:10px}.cc-job-meta span{display:flex;align-items:center;gap:5px}.cc-tags{display:flex;flex-wrap:wrap;gap:6px;margin-top:14px}.cc-tags span{font-size:9px;font-weight:700;padding:5px 8px;background:#f1f4fa;border-radius:6px;color:#64728a}.cc-job-actions{margin-top:17px}.cc-table-wrap{overflow:auto;background:#fff;border:1px solid var(--cc-line);border-radius:14px}.cc-table{width:100%;border-collapse:collapse;min-width:720px}.cc-table th{text-align:left;background:#f8f9fc;color:#7a879a;font-size:9px;letter-spacing:.8px;text-transform:uppercase;padding:14px 16px}.cc-table td{padding:14px 16px;border-top:1px solid #eff2f7;font-size:11px;color:#526078}.cc-table td b,.cc-table td small{display:block}.cc-table td b{color:var(--cc-ink);font-size:12px}.cc-table td small{font-size:10px;color:#98a3b4;margin-top:4px}.cc-inline-select{min-width:140px;padding:7px;font-size:10px}.cc-form-card{background:#fff;border:1px solid var(--cc-line);border-radius:16px;padding:24px}.cc-form-section{padding-bottom:21px;margin-bottom:21px;border-bottom:1px solid #eff2f7}.cc-form-section:last-of-type{border-bottom:0}.cc-form-section h3{display:flex;align-items:center;gap:9px;font:800 14px Manrope;margin:0 0 18px}.cc-form-section h3 svg{color:var(--cc-blue)}.cc-form-grid{display:grid;grid-template-columns:1fr 1fr;gap:15px}.cc-field{display:flex;flex-direction:column;gap:7px;min-width:0}.cc-field>span{font-size:11px;font-weight:800;color:#536178}.cc-field small{font-size:10px;color:#9aa5b5}.cc-field textarea{resize:vertical}.cc-span-2{grid-column:span 2}.cc-form-actions{display:flex;justify-content:flex-end;gap:9px}.cc-interview-form{margin-bottom:24px}.cc-interview-form .cc-form-section{margin:0;padding:0;border:0}.cc-interview-form .cc-form-section>button{margin-top:17px}.cc-interview-grid{display:grid;grid-template-columns:repeat(2,1fr);gap:15px}.cc-interview-card h3{margin-top:15px}.cc-interview-detail{display:flex;align-items:center;gap:8px;color:#718096;font-size:11px;margin-top:10px}.cc-interview-detail svg{color:#8a97ab}.cc-interview-actions{display:flex;gap:8px;margin-top:16px}.cc-notice-list{display:flex;flex-direction:column;gap:10px}.cc-notice{display:flex;align-items:flex-start;gap:13px;background:#fff;border:1px solid var(--cc-line);border-radius:13px;padding:17px}.cc-notice.read{opacity:.7}.cc-notice-icon{width:38px;height:38px;display:grid;place-items:center;background:#edf1ff;color:var(--cc-blue);border-radius:11px}.cc-notice-title{font-size:12px;font-weight:800}.cc-notice-title i{font-size:8px;color:var(--cc-blue);font-style:normal;background:#edf1ff;padding:3px 6px;border-radius:5px;margin-left:5px}.cc-notice p{font-size:11px;color:#64728a;margin:5px 0}.cc-notice small{font-size:9px;color:#9aa5b5}.cc-profile-card{background:#fff;border:1px solid var(--cc-line);border-radius:16px;padding:30px;text-align:center}.cc-profile-avatar{width:70px;height:70px;border-radius:22px;background:#eaf0ff;color:var(--cc-blue);font:800 27px Manrope;display:grid;place-items:center;margin:0 auto 14px}.cc-profile-card h2{font:800 20px Manrope}.cc-profile-info{display:flex;justify-content:center;gap:20px;flex-wrap:wrap;margin-top:18px;color:#6c7a90;font-size:12px}.cc-profile-info span{display:flex;align-items:center;gap:7px}.cc-file-input{font-size:12px}.cc-auth-wrap{width:min(1000px,92%);min-height:650px;margin:45px auto 65px;background:white;border-radius:22px;overflow:hidden;display:grid;grid-template-columns:.85fr 1.15fr;box-shadow:0 18px 55px #23385b12}.cc-auth-aside{background:linear-gradient(145deg,#304bd1,#6677ec 65%,#8b72e9);padding:45px;color:white;display:flex;align-items:center}.cc-auth-aside .cc-brand-mark{background:#ffffff22;color:white}.cc-auth-aside h2{font:800 31px Manrope;line-height:1.2;margin:27px 0 12px}.cc-auth-aside p{font-size:13px;line-height:1.7;color:#ffffffcf}.cc-auth-points{display:flex;flex-direction:column;gap:13px;margin-top:35px}.cc-auth-points span{display:flex;align-items:center;gap:9px;font-size:12px}.cc-auth-points svg{width:17px}.cc-auth-card{padding:55px 60px;align-self:center}.cc-auth-card h1{font:800 27px Manrope;letter-spacing:-.8px;margin:9px 0}.cc-muted{color:var(--cc-muted);font-size:12px}.cc-auth-card>.cc-muted{margin-bottom:25px}.cc-form{display:flex;flex-direction:column;gap:14px}.cc-auth-switch{text-align:center;color:var(--cc-muted);font-size:11px;margin-top:22px}.cc-auth-switch a{color:var(--cc-blue);font-weight:800;text-decoration:none}.cc-home{min-height:calc(100vh - 135px);padding:70px 0 30px;display:grid;grid-template-columns:1.1fr .9fr;align-items:center;column-gap:55px}.cc-home-copy h1{font:800 clamp(38px,5vw,58px)/1.12 Manrope;letter-spacing:-2.3px;margin:17px 0}.cc-home-copy h1 span{color:var(--cc-blue)}.cc-home-copy>p{font-size:15px;line-height:1.8;color:var(--cc-muted);max-width:570px}.cc-home-actions{display:flex;gap:10px;margin-top:25px;flex-wrap:wrap}.cc-home-trust{display:flex;gap:18px;flex-wrap:wrap;margin-top:30px}.cc-home-trust span{display:flex;align-items:center;gap:6px;color:#728097;font-size:10px;font-weight:700}.cc-home-trust svg{color:var(--cc-green)}.cc-home-visual{position:relative;display:grid;place-items:center;min-height:420px}.cc-visual-glow{position:absolute;width:350px;height:350px;border-radius:50%;background:radial-gradient(circle,#dce4ff 0,#e8edff88 45%,transparent 70%)}.cc-preview-card{position:relative;width:min(360px,90%);padding:21px;background:#fff;border:1px solid var(--cc-line);border-radius:20px;box-shadow:0 22px 65px #324a8b1a;transform:rotate(2deg)}.cc-preview-head{display:flex;align-items:center;gap:5px;border-bottom:1px solid #eff2f7;padding-bottom:14px}.cc-preview-dot{width:7px;height:7px;border-radius:50%;background:#dbe1ec}.cc-preview-head small{margin-left:auto;color:#9aa5b5;font-size:8px;font-weight:800;letter-spacing:1px}.cc-preview-welcome{font:700 22px Manrope;margin:20px 0}.cc-preview-welcome b{color:var(--cc-blue)}.cc-preview-progress{height:7px;background:#edf0f7;border-radius:9px;overflow:hidden}.cc-preview-progress span{height:100%;display:block;background:linear-gradient(90deg,#4263eb,#8a73e8);border-radius:9px}.cc-preview-stats{display:grid;grid-template-columns:repeat(3,1fr);padding:22px 0;border-bottom:1px solid #eff2f7}.cc-preview-stats b,.cc-preview-stats small{display:block}.cc-preview-stats b{font:800 22px Manrope}.cc-preview-stats small{font-size:9px;color:var(--cc-muted)}.cc-preview-opportunity{display:flex;align-items:center;gap:10px;padding-top:15px}.cc-preview-icon{width:38px;height:38px;display:grid;place-items:center;border-radius:11px;background:#edf1ff;color:var(--cc-blue)}.cc-preview-opportunity div{flex:1}.cc-preview-opportunity b,.cc-preview-opportunity small{display:block}.cc-preview-opportunity b{font-size:11px}.cc-preview-opportunity small{font-size:9px;color:var(--cc-muted);margin-top:3px}.cc-preview-opportunity>svg{color:var(--cc-blue)}.cc-float-card{position:absolute;bottom:45px;right:-3px;background:white;box-shadow:0 12px 35px #24385b18;border:1px solid var(--cc-line);border-radius:13px;padding:12px;display:flex;align-items:center;gap:9px}.cc-float-icon{width:35px;height:35px;display:grid;place-items:center;border-radius:10px;background:#eaf8f2;color:var(--cc-green)}.cc-float-card b,.cc-float-card small{display:block}.cc-float-card b{font-size:10px}.cc-float-card small{font-size:9px;color:var(--cc-muted);margin-top:3px}.cc-home-bottom{grid-column:1/-1;display:grid;grid-template-columns:repeat(3,1fr);gap:15px;margin-top:25px;padding-top:25px;border-top:1px solid var(--cc-line)}.cc-home-bottom>div{display:flex;align-items:center;gap:12px;color:#65738a;font-size:11px;font-weight:700}.cc-home-bottom b{font:800 19px Manrope;color:#b4c0d4}.cc-footer{text-align:center;padding:22px;border-top:1px solid var(--cc-line);color:#9aa5b5;font-size:10px;background:#fff}.cc-footer span{padding:0 5px}.cc-loading,.cc-loading-inline{display:flex;align-items:center;justify-content:center;gap:12px;color:#718096;font-size:13px;padding:70px}.cc-loading{min-height:70vh}.cc-spinner{width:20px;height:20px;border:2px solid #dfe5f0;border-top-color:var(--cc-blue);border-radius:50%;animation:ccspin .8s linear infinite}@keyframes ccspin{to{transform:rotate(360deg)}}.cc-loading-inline{padding:35px}.cc-auth-card .cc-field input,.cc-auth-card .cc-field select{padding:12px}.cc-auth-card .cc-field>span{font-size:11px}.cc-auth-card .cc-button{margin-top:5px}
@media(max-width:1100px){.cc-nav{gap:1px}.cc-nav-link{padding:9px 8px;font-size:11px}.cc-nav-user{display:none}.cc-stats-grid{grid-template-columns:repeat(2,1fr)}}
@media(max-width:760px){.cc-topbar{height:66px;padding:0 4%}.cc-mobile-toggle{display:grid}.cc-nav{display:none;position:absolute;top:65px;left:0;right:0;background:white;padding:14px 4%;border-bottom:1px solid var(--cc-line);box-shadow:0 12px 20px #20305012;align-items:stretch;flex-direction:column}.cc-nav.open{display:flex}.cc-nav-link{font-size:13px;padding:11px}.cc-nav-user{display:flex;border:0;margin:4px 0}.cc-icon-button{width:100%;display:flex;justify-content:center}.cc-page{padding:28px 0 50px}.cc-page-heading,.cc-dashboard-header{align-items:flex-start;flex-direction:column}.cc-dashboard-header>.cc-button,.cc-page-heading>.cc-button{align-self:flex-start}.cc-welcome-banner,.cc-recruiter-banner,.cc-admin-banner{padding:22px}.cc-banner-art{width:80px;height:80px;margin-right:0}.cc-banner-art svg{width:52px}.cc-welcome-banner h2,.cc-recruiter-banner h2,.cc-admin-banner h2{font-size:19px}.cc-dashboard-grid,.cc-job-grid,.cc-interview-grid{grid-template-columns:1fr}.cc-stats-grid{gap:9px}.cc-stat-card{padding:13px;gap:9px}.cc-stat-icon{width:36px;height:36px}.cc-stat-card strong{font-size:20px}.cc-stat-card small{font-size:10px}.cc-stat-card em{font-size:9px}.cc-home{padding-top:48px;grid-template-columns:1fr;gap:15px}.cc-home-copy h1{font-size:40px}.cc-home-visual{min-height:370px}.cc-home-bottom{margin-top:0}.cc-home-bottom>div{font-size:9px;gap:6px}.cc-auth-wrap{grid-template-columns:1fr;margin:20px auto 45px}.cc-auth-aside{padding:25px}.cc-auth-aside h2{font-size:23px;margin:15px 0 8px}.cc-auth-points{display:none}.cc-auth-card{padding:30px 24px}.cc-auth-card h1{font-size:23px}.cc-form-grid{grid-template-columns:1fr}.cc-span-2{grid-column:auto}.cc-filter-bar{flex-wrap:wrap}.cc-search-input{flex-basis:100%;padding:8px}.cc-filter-bar>select{flex:1;width:auto}.cc-filter-bar>.cc-button{flex:1}.cc-company-strip{flex-wrap:wrap}.cc-company-strip .cc-text-link{margin-left:auto}.cc-notice{flex-wrap:wrap}.cc-notice>.cc-button{margin-left:50px}.cc-home-trust{gap:10px}.cc-float-card{right:0;bottom:22px}}
@media(max-width:430px){.cc-stats-grid{grid-template-columns:1fr 1fr}.cc-stat-card{align-items:flex-start;flex-direction:column}.cc-home-copy h1{font-size:34px}.cc-home-bottom{grid-template-columns:1fr}.cc-banner-art{display:none}.cc-form-card{padding:17px}.cc-form-actions{flex-direction:column-reverse}.cc-form-actions .cc-button{width:100%}}
`;

export default App;
