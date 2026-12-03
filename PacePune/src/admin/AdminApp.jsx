import { IS_HOSTED_DEMO } from '../data/hostedDemo.js';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Component } from 'react';
import { AdminIcon } from './AdminIcons.jsx';
import {
  createAdminNotice,
  fetchAdminNotices,
  fetchAdminSession,
  loginStaff,
  logoutStaff,
  transitionAdminNotice,
  updateAdminNotice
} from './adminApi.js';
import { DataHealthScreen, ReportsScreen, RolesAccessScreen } from './AdminMetaScreens.jsx';
import {
  NoticeDetailScreen,
  NoticeDraftScreen,
  NoticeReviewScreen,
  NoticesListScreen
} from './NoticesScreens.jsx';
import { LiveFleetScreen, OverviewScreen, RoutesStopsScreen } from './OperationsScreens.jsx';
import { IncidentDetailScreen, IncidentsScreen, RoutePerformanceScreen } from './OpsExtraScreens.jsx';
import {
  AccessEquityScreen,
  CityMovementScreen,
  CommutePlannerScreen,
  ScenarioCompareScreen
} from './PlanningScreens.jsx';
import { Pill, feedStatusPill, formatIstClock } from './ui.jsx';
import { fetchCatalogueSnapshot, fetchFleetSnapshot, fetchPublicNotices } from '../utils/transitReadAdapter.js';
import { buildTrafficDelayPredictions, fetchTomTomTrafficIncidents } from '../utils/trafficPredictor.js';

const SIDE_GROUPS = [
  [
    'OPERATIONS',
    [
      ['overview', 'Overview', 'home'],
      ['live', 'Live fleet', 'map'],
      ['route', 'Route performance', 'clock'],
      ['routes', 'Routes & stops', 'route'],
      ['incidents', 'Incidents', 'alert']
    ]
  ],
  [
    'PLANNING',
    [
      ['planner', 'Commute planner', 'swap'],
      ['movement', 'City movement', 'users'],
      ['access', 'Access & equity', 'walk']
    ]
  ],
  [
    'ADMINISTRATION',
    [
      ['feeds', 'Data health', 'wifi'],
      ['reports', 'Reports', 'download'],
      ['roles', 'Roles & access', 'lock']
    ]
  ]
];

const PAGE_META = {
  overview: { title: 'Network overview', group: 'Operations', nav: 'overview' },
  live: { title: 'Live fleet', group: 'Operations', nav: 'live' },
  route: { title: 'Route performance', group: 'Operations', nav: 'route' },
  routes: { title: 'Routes and stops', group: 'Operations', nav: 'routes' },
  incidents: { title: 'Incidents', group: 'Operations', nav: 'incidents' },
  incident: { title: 'Incident detail', group: 'Operations', nav: 'incidents' },
  notices: { title: 'Draft rider alert', group: 'Operations', nav: 'incidents' },
  'notice-detail': { title: 'Alert detail', group: 'Operations', nav: 'incidents' },
  'notice-draft': { title: 'Draft rider alert', group: 'Operations', nav: 'incidents' },
  'notice-review': { title: 'Review and publish', group: 'Operations', nav: 'incidents' },
  'notice-published': { title: 'Published notice', group: 'Operations', nav: 'incidents' },
  planner: { title: 'Commute planner', group: 'Planning', nav: 'planner' },
  compare: { title: 'Scenario comparison', group: 'Planning', nav: 'planner' },
  movement: { title: 'City movement', group: 'Planning', nav: 'movement' },
  access: { title: 'Access and equity', group: 'Planning', nav: 'access' },
  feeds: { title: 'Data health', group: 'Administration', nav: 'feeds' },
  reports: { title: 'Reports and boundaries', group: 'Administration', nav: 'reports' },
  roles: { title: 'Roles and access', group: 'Administration', nav: 'roles' }
};

function initialScreenFromUrl() {
  const screen = new URLSearchParams(window.location.search).get('screen');
  return screen && PAGE_META[screen] ? screen : 'overview';
}

class AdminErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }
  static getDerivedStateFromError(error) {
    return { error };
  }
  render() {
    if (this.state.error) {
      return (
        <div className="panel contents" style={{ margin: 24 }}>
          <h2 className="heading">Workspace render error</h2>
          <p className="mini muted" style={{ marginTop: 6 }}>{this.state.error.message || String(this.state.error)}</p>
          <button type="button" className="btn primary" style={{ marginTop: 12 }} onClick={() => this.setState({ error: null })}>
            Retry view
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

export default function AdminApp() {
  const [page, setPage] = useState(initialScreenFromUrl);
  const [navContext, setNavContext] = useState({});
  const [now, setNow] = useState(Date.now);

  const [fleet, setFleet] = useState({
    loading: true,
    ok: false,
    status: 'connecting',
    source: 'reclaim-city',
    vehicles: [],
    totalCount: 0,
    recentCount: 0,
    feedTime: 0,
    feedAgeSeconds: null,
    fetchedAt: 0,
    error: ''
  });

  const [catalogue, setCatalogue] = useState({
    source: 'bundled',
    fetchedAt: Date.now(),
    services: [],
    busRouteCount: 0,
    metroLineCount: 2,
    directionCount: 0,
    stopCount: 0,
    hasTimings: false
  });

  const [auth, setAuth] = useState({ loading: true, staff: null, accounts: [] });
  const [notices, setNotices] = useState([]);
  const [tomtom, setTomtom] = useState({
    loading: true,
    ok: false,
    status: 'connecting',
    incidents: [],
    fetchedAt: 0,
    error: ''
  });
  const [officeWindow, setOfficeWindow] = useState('live');
  const [loginModalPin, setLoginModalPin] = useState('');
  const [loginModalId, setLoginModalId] = useState('arjun');
  const [loginError, setLoginError] = useState('');

  const navigate = useCallback((nextPage, ctx = {}) => {
    setNavContext(ctx);
    setPage(nextPage);
    const url = new URL(window.location.href);
    url.searchParams.set('screen', nextPage);
    window.history.replaceState({}, '', url);
    window.scrollTo(0, 0);
  }, []);

  const refreshFleet = useCallback(async () => {
    const snap = await fetchFleetSnapshot();
    setFleet({ ...snap, loading: false });
  }, []);

  const refreshCatalogue = useCallback(async () => {
    const cat = await fetchCatalogueSnapshot();
    setCatalogue(cat);
  }, []);

  const refreshTomTom = useCallback(async (force = false) => {
    const res = await fetchTomTomTrafficIncidents(force);
    setTomtom({ ...res, loading: false });
  }, []);

  const refreshNotices = useCallback(async (authenticatedStaff) => {
    if (authenticatedStaff) {
      try {
        const res = await fetchAdminNotices();
        setNotices(res.notices || []);
        return;
      } catch {
        // Fallback to public active notices if session expired
      }
    }
    const pub = await fetchPublicNotices();
    setNotices(pub.notices || []);
  }, []);

  // Load session + catalogue + initial notices
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const session = await fetchAdminSession();
        if (!active) return;
        setAuth({ loading: false, staff: session.staff, accounts: session.accounts || [] });
        await refreshNotices(session.staff);
      } catch {
        if (!active) return;
        setAuth({ loading: false, staff: null, accounts: [] });
      }
    })();
    refreshCatalogue();
    refreshTomTom();
    const ttTimer = setInterval(() => refreshTomTom(false), 60_000);
    return () => { active = false; clearInterval(ttTimer); };
  }, [refreshCatalogue, refreshNotices, refreshTomTom]);

  // Poll live fleet every 2s (same cadence as rider app, skipping overlaps)
  useEffect(() => {
    let active = true;
    let inFlight = false;
    async function poll() {
      if (inFlight) return;
      inFlight = true;
      try {
        const snap = await fetchFleetSnapshot();
        if (active) setFleet({ ...snap, loading: false });
      } finally {
        inFlight = false;
      }
    }
    poll();
    const timer = setInterval(poll, 2000);
    const clock = setInterval(() => setNow(Date.now()), 5000);
    return () => {
      active = false;
      clearInterval(timer);
      clearInterval(clock);
    };
  }, []);

  const handleRefreshAll = useCallback(async () => {
    await Promise.all([refreshFleet(), refreshCatalogue(), refreshNotices(auth.staff), refreshTomTom(true)]);
  }, [refreshFleet, refreshCatalogue, refreshNotices, refreshTomTom, auth.staff]);

  const trafficForecast = useMemo(
    () =>
      buildTrafficDelayPredictions({
        tomtomIncidents: tomtom.incidents,
        vehicles: fleet.vehicles,
        windowId: officeWindow,
        nowMs: now
      }),
    [tomtom.incidents, fleet.vehicles, officeWindow, now]
  );

  const handleSwitchStaff = useCallback(async (staffId, pin) => {
    const res = await loginStaff(staffId, pin);
    setAuth((prev) => ({ ...prev, staff: res.staff }));
    await refreshNotices(res.staff);
    return res.staff;
  }, [refreshNotices]);

  const handleLogout = useCallback(async () => {
    logoutStaff();
    setAuth((prev) => ({ ...prev, staff: null }));
    await refreshNotices(null);
  }, [refreshNotices]);

  const handleSaveNotice = useCallback(async (id, payload) => {
    const res = id ? await updateAdminNotice(id, payload) : await createAdminNotice(payload);
    await refreshNotices(auth.staff);
    return res.notice;
  }, [auth.staff, refreshNotices]);

  const handleTransitionNotice = useCallback(async (id, action, note) => {
    const res = await transitionAdminNotice(id, action, note);
    await refreshNotices(auth.staff);
    return res.notice;
  }, [auth.staff, refreshNotices]);

  const meta = PAGE_META[page] || PAGE_META.overview;
  const activeNoticeCount = notices.filter((n) => n.state === 'published' || n.state === 'pending_review').length;

  useEffect(() => {
    document.title = `${meta.title} · Pace Pune`;
  }, [meta.title]);

  return (
    <div className="workspace">
      <aside className="sidebar">
        <button type="button" className="brand" onClick={() => navigate('overview')}>
          <span className="brandmark">
            <AdminIcon name="brand" size={24} />
          </span>
          <div>
            <strong>Pace Pune</strong>
            <small>Operations workspace</small>
          </div>
        </button>

        <nav aria-label="Main navigation">
          {SIDE_GROUPS.map(([groupLabel, items]) => (
            <div key={groupLabel} className="nav-group">
              <div className="nav-label">{groupLabel}</div>
              {items.map(([id, label, iconName]) => {
                const selected = meta.nav === id;
                return (
                  <button
                    key={id}
                    type="button"
                    className={`navlink ${selected ? 'selected' : ''}`}
                    aria-current={selected ? 'page' : undefined}
                    onClick={() => navigate(id)}
                  >
                    <AdminIcon name={iconName} size={16} />
                    <span>{label}</span>
                    {id === 'incidents' && activeNoticeCount > 0 && (
                      <small className="num">{activeNoticeCount}</small>
                    )}
                  </button>
                );
              })}
            </div>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <a className="navlink" href="/" target="_blank" rel="noreferrer">
            <AdminIcon name="forward" size={16} />
            <span>Open Rider App</span>
          </a>
          <button type="button" className="workspace-tag" onClick={() => navigate('roles')}>
            <span className="mini-square">
              <AdminIcon name="user" size={13} />
            </span>
            <span>
              {auth.staff ? auth.staff.name : 'Sign in required'}
              <small>{auth.staff ? auth.staff.roleLabel : 'Click to authenticate'}</small>
            </span>
          </button>
        </div>
      </aside>

      <div className="shell-main">
        <header className="masthead">
          <div className="crumb">
            <AdminIcon name="pin" size={15} />
            <b>Pune region</b>
            <AdminIcon name="chevron" size={11} />
            <span>{meta.group}</span>
            <AdminIcon name="chevron" size={11} />
            <span>{meta.title}</span>
          </div>

          <div className="mast-actions">
            {feedStatusPill(fleet)}
            <Pill tone="outlined">
              Catalogue: {catalogue.source}
            </Pill>
            <span className="mast-block">
              <AdminIcon name="clock" size={14} />
              {formatIstClock(now)}
            </span>
            <button
              type="button"
              className="avatar"
              title={auth.staff ? `${auth.staff.name} (${auth.staff.roleLabel})` : 'Staff sign in'}
              onClick={() => navigate('roles')}
            >
              {auth.staff ? auth.staff.initials : 'IN'}
            </button>
          </div>
        </header>

        <main className={`desk desk-${page}`}>
          {IS_HOSTED_DEMO && <p className="pill lime">Public demo · Notice changes stay in this browser</p>}
          <AdminErrorBoundary key={page}>
          {page === 'overview' && (
            <OverviewScreen
              fleet={fleet}
              catalogue={catalogue}
              notices={notices}
              tomtom={tomtom}
              trafficForecast={trafficForecast}
              officeWindow={officeWindow}
              setOfficeWindow={setOfficeWindow}
              navigate={navigate}
              onRefreshFeeds={handleRefreshAll}
            />
          )}
          {page === 'live' && (
            <LiveFleetScreen
              fleet={fleet}
              catalogue={catalogue}
              tomtom={tomtom}
              trafficForecast={trafficForecast}
              navigate={navigate}
              initialContext={navContext}
              onRefreshFeeds={refreshFleet}
            />
          )}
          {page === 'route' && (
            <RoutePerformanceScreen
              fleet={fleet}
              catalogue={catalogue}
              notices={notices}
              trafficForecast={trafficForecast}
              navigate={navigate}
              initialContext={navContext}
            />
          )}
          {page === 'routes' && (
            <RoutesStopsScreen
              fleet={fleet}
              catalogue={catalogue}
              navigate={navigate}
              initialContext={navContext}
            />
          )}
          {page === 'incidents' && (
            <IncidentsScreen
              fleet={fleet}
              notices={notices}
              tomtom={tomtom}
              trafficForecast={trafficForecast}
              navigate={navigate}
            />
          )}
          {page === 'incident' && (
            <IncidentDetailScreen
              fleet={fleet}
              catalogue={catalogue}
              notices={notices}
              navigate={navigate}
              initialContext={navContext}
            />
          )}
          {page === 'notices' && (
            <NoticesListScreen
              notices={notices}
              staff={auth.staff}
              navigate={navigate}
            />
          )}
          {page === 'notice-detail' && (
            <NoticeDetailScreen
              notices={notices}
              staff={auth.staff}
              navigate={navigate}
              initialContext={navContext}
              onTransitionNotice={handleTransitionNotice}
            />
          )}
          {page === 'notice-draft' && (
            <NoticeDraftScreen
              key={navContext?.noticeId || navContext?.prefillRoute || 'new'}
              catalogue={catalogue}
              notices={notices}
              staff={auth.staff}
              navigate={navigate}
              initialContext={navContext}
              onSaveNotice={handleSaveNotice}
            />
          )}
          {page === 'notice-review' && (
            <NoticeReviewScreen
              notices={notices}
              staff={auth.staff}
              navigate={navigate}
              initialContext={navContext}
              onTransitionNotice={handleTransitionNotice}
            />
          )}
          {page === 'notice-published' && (
            <NoticeDetailScreen
              notices={notices}
              staff={auth.staff}
              navigate={navigate}
              initialContext={navContext}
              onTransitionNotice={handleTransitionNotice}
              publishedView
            />
          )}
          {page === 'planner' && (
            <CommutePlannerScreen
              catalogue={catalogue}
              navigate={navigate}
              initialContext={navContext}
            />
          )}
          {page === 'compare' && (
            <ScenarioCompareScreen
              navigate={navigate}
              initialContext={navContext}
            />
          )}
          {page === 'movement' && (
            <CityMovementScreen navigate={navigate} />
          )}
          {page === 'access' && (
            <AccessEquityScreen navigate={navigate} />
          )}
          {page === 'feeds' && (
            <DataHealthScreen
              fleet={fleet}
              catalogue={catalogue}
              notices={notices}
              tomtom={tomtom}
              staff={auth.staff}
              navigate={navigate}
              onRefreshFeeds={handleRefreshAll}
              onRefreshTomTom={() => refreshTomTom(true)}
            />
          )}
          {page === 'reports' && (
            <ReportsScreen
              fleet={fleet}
              catalogue={catalogue}
              notices={notices}
              staff={auth.staff}
              navigate={navigate}
            />
          )}
          {page === 'roles' && (
            <RolesAccessScreen
              staff={auth.staff}
              accounts={auth.accounts}
              notices={notices}
              onSwitchStaff={handleSwitchStaff}
              onLogout={handleLogout}
              navigate={navigate}
            />
          )}
          </AdminErrorBoundary>
        </main>
      </div>

      {!auth.loading && !auth.staff && page !== 'roles' && (
        <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Staff sign in">
          <div className="modal-card">
            <div className="flex" style={{ marginBottom: 10 }}>
              <span className="brandmark"><AdminIcon name="lock" size={20} /></span>
              <div>
                <h2 className="heading">{IS_HOSTED_DEMO ? 'Explore PacePune Admin' : 'Staff sign in'}</h2>
                <p className="mini muted">{IS_HOSTED_DEMO ? 'Choose a sample staff role. Notice changes stay in this browser.' : 'Separate operator session for PacePune Admin Workspace'}</p>
              </div>
            </div>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                setLoginError('');
                try {
                  await handleSwitchStaff(loginModalId, loginModalPin);
                  setLoginModalPin('');
                } catch (err) {
                  setLoginError(err.message || 'Invalid credentials');
                }
              }}
            >
              <label className="form-field">
                Staff member
                <select value={loginModalId} onChange={(e) => { setLoginModalId(e.target.value); setLoginError(''); }}>
                  {auth.accounts.map((acc) => (
                    <option key={acc.id} value={acc.id}>{acc.name} · {acc.roleLabel}</option>
                  ))}
                </select>
              </label>
              {!IS_HOSTED_DEMO && <label className="form-field field-space">
                Staff PIN
                <input
                  type="password"
                  inputMode="numeric"
                  autoFocus
                  value={loginModalPin}
                  onChange={(e) => setLoginModalPin(e.target.value)}
                  placeholder="Enter 4-digit PIN"
                />
                <small>
                  Arjun (Lead): <code>5678</code> · Nisha (Dispatcher): <code>1234</code> · Devika (Planner): <code>2468</code> · Meera (Observer): <code>0000</code>
                </small>
              </label>}
              {loginError && <p className="mini" style={{ color: 'var(--red)', marginTop: 8 }}>{loginError}</p>}
              <div className="actions field-space" style={{ justifyContent: 'flex-end' }}>
                <button type="button" className="btn" onClick={() => navigate('roles')}>
                  View roles matrix
                </button>
                <button type="submit" className="btn primary" disabled={!IS_HOSTED_DEMO && !loginModalPin}>
                  {IS_HOSTED_DEMO ? 'Open demo workspace' : 'Sign in'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
