import { IS_HOSTED_DEMO } from '../data/hostedDemo.js';
import { useEffect, useMemo, useState } from 'react';
import { AdminIcon } from './AdminIcons.jsx';
import {
  NoticeBox,
  PageHead,
  Panel,
  PhonePreview,
  Pill,
  Progression,
  RouteBadge,
  StatTile,
  KvList,
  formatIstDateTime,
  severityPill,
  statePill,
  toLocalInputValue
} from './ui.jsx';

export function NoticesListScreen({ notices, staff, navigate }) {
  const [tab, setTab] = useState('All');

  const counts = useMemo(() => ({
    published: notices.filter((n) => n.state === 'published').length,
    pending: notices.filter((n) => n.state === 'pending_review').length,
    scheduled: notices.filter((n) => n.state === 'scheduled').length,
    closed: notices.filter((n) => n.state === 'expired' || n.state === 'archived').length
  }), [notices]);

  const filtered = useMemo(() => {
    if (tab === 'Published') return notices.filter((n) => n.state === 'published');
    if (tab === 'Pending review') return notices.filter((n) => n.state === 'pending_review' || n.state === 'draft');
    if (tab === 'Scheduled') return notices.filter((n) => n.state === 'scheduled');
    if (tab === 'Expired / Archived') return notices.filter((n) => n.state === 'expired' || n.state === 'archived');
    return notices;
  }, [notices, tab]);

  const combinedAudit = useMemo(
    () =>
      notices
        .flatMap((n) => (n.auditLog || []).map((a) => ({ ...a, noticeId: n.id, noticeTitle: n.title })))
        .sort((a, b) => b.timestamp - a.timestamp)
        .slice(0, 6),
    [notices]
  );

  const canDraft = Boolean(staff?.permissions?.draftNotices);

  return (
    <div>
      <PageHead
        title="Draft rider alert"
        subtitle="Draft, review, schedule, publish, and expire targeted rider alerts with role-enforced audit history."
        actions={
          <>
            <a className="btn" href="/?screen=alerts" target="_blank" rel="noreferrer">
              <AdminIcon name="forward" size={14} /> Open Rider Alerts
            </a>
            <button
              type="button"
              className="btn primary"
              disabled={!canDraft}
              title={!canDraft ? `${staff?.roleLabel || 'Current role'} cannot draft rider alerts` : ''}
              onClick={() => navigate('notice-draft', { noticeId: null })}
            >
              <AdminIcon name="edit" size={14} /> Draft rider alert
            </button>
          </>
        }
      />

      {!canDraft && (
        <div style={{ marginBottom: 12 }}>
          <NoticeBox
            icon="lock"
            action={
              <button type="button" className="link" onClick={() => navigate('roles')}>
                Switch staff role <AdminIcon name="chevron" size={13} />
              </button>
            }
          >
            <strong>Read-only role ({staff?.roleLabel}).</strong> You can inspect notices and audit history, while creating or publishing requires Dispatcher or Operations lead permissions.
          </NoticeBox>
        </div>
      )}

      <div className="grid four">
        <StatTile
          dark
          title="Published to riders"
          value={String(counts.published)}
          icon="bell"
          sub="Live on /api/notices"
          tag={<Pill tone="lime">Active</Pill>}
        />
        <StatTile
          title="Awaiting review"
          value={String(counts.pending)}
          icon="edit"
          sub="Submitted by dispatchers"
          tag={<Pill tone="warn" mark="▲">Needs lead</Pill>}
        />
        <StatTile
          title="Scheduled"
          value={String(counts.scheduled)}
          icon="clock"
          sub="Future effective window"
          tag={<Pill tone="violet" mark="◇">Queued</Pill>}
        />
        <StatTile
          title="Expired & archived"
          value={String(counts.closed)}
          icon="checkcircle"
          sub="Excluded from public feed"
          tag={<Pill tone="neutral" mark="○">Closed</Pill>}
        />
      </div>

      <div className="gap-top">
        <Panel
          title="Notice queue"
          subtitle="Click any notice to inspect, approve, schedule, or expire"
          action={
            <div className="tabs">
              {['All', 'Published', 'Pending review', 'Scheduled', 'Expired / Archived'].map((t) => (
                <button
                  key={t}
                  type="button"
                  className={`tab ${tab === t ? 'on' : ''}`}
                  onClick={() => setTab(t)}
                >
                  {t}
                </button>
              ))}
            </div>
          }
        >
          <table className="table airy row-height">
            <thead>
              <tr>
                <th>Notice</th>
                <th>Target scope</th>
                <th>Severity</th>
                <th>Effective window</th>
                <th>State</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((n) => (
                <tr
                  key={n.id}
                  className="clickable"
                  onClick={() => navigate('notice-detail', { noticeId: n.id })}
                >
                  <td>
                    <strong>{n.title}</strong>
                    <small>{n.id} · Updated by {n.updatedBy?.name || 'Staff'}</small>
                  </td>
                  <td>
                    <div className="flex" style={{ flexWrap: 'wrap' }}>
                      {n.routes?.length
                        ? n.routes.map((r) => <RouteBadge key={r} number={r} />)
                        : <Pill tone={n.line === 'Aqua Line' ? 'good' : 'violet'}>{n.line || n.operator}</Pill>}
                    </div>
                    <small>{n.direction || 'All directions'}{n.firstStop ? ` · ${n.firstStop}` : ''}</small>
                  </td>
                  <td>{severityPill(n.severity)}</td>
                  <td>
                    <strong>{formatIstDateTime(n.startsAt)}</strong>
                    <small>Ends {formatIstDateTime(n.endsAt)}</small>
                  </td>
                  <td>{statePill(n.state)}</td>
                  <td>
                    <button
                      type="button"
                      className="link"
                      onClick={(e) => {
                        e.stopPropagation();
                        navigate(n.state === 'draft' ? 'notice-draft' : n.state === 'pending_review' ? 'notice-review' : 'notice-detail', { noticeId: n.id });
                      }}
                    >
                      Open <AdminIcon name="chevron" size={13} />
                    </button>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={6} style={{ textAlign: 'center', padding: 24, color: 'var(--muted)' }}>
                    No notices in this lifecycle filter.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </Panel>
      </div>

      <div className="gap-top split">
        <Panel title="Recent audit activity" subtitle="All staff actions persisted on server">
          <div className="panel-body">
            <div className="history">
              {combinedAudit.map((evt) => (
                <div key={evt.id} className="event">
                  <i />
                  <div>
                    <strong>{evt.noticeId} · {evt.action.replace(/_/g, ' ')}</strong>
                    <small>{evt.actorName} ({evt.actorRole}) — {evt.note}</small>
                  </div>
                  <small>{formatIstDateTime(evt.timestamp)}</small>
                </div>
              ))}
            </div>
          </div>
        </Panel>

        <Panel title="Public rider endpoint" subtitle="How notices reach PacePune riders">
          <div className="panel-body">
            <KvList
              pairs={[
                ['Public read endpoint', 'GET /api/notices'],
                ['Currently active', `${counts.published} notice(s)`],
                ['Expiry enforcement', 'Automatic on read + manual expire'],
                ['Rider integration', 'Explore → Service alerts']
              ]}
            />
            <div className="divider" />
            <a className="link" href="/?screen=alerts" target="_blank" rel="noreferrer">
              Verify live Rider Alerts screen <AdminIcon name="forward" size={13} />
            </a>
          </div>
        </Panel>
      </div>
    </div>
  );
}

export function NoticeDraftScreen({ catalogue, notices, staff, navigate, initialContext, onSaveNotice }) {
  const existing = initialContext?.noticeId ? notices.find((n) => n.id === initialContext.noticeId) : null;
  const now = Date.now();

  const [title, setTitle] = useState(existing?.title || '');
  const [body, setBody] = useState(existing?.body || '');
  const [titleMr, setTitleMr] = useState(existing?.titleMr || '');
  const [bodyMr, setBodyMr] = useState(existing?.bodyMr || '');
  const [titleHi, setTitleHi] = useState(existing?.titleHi || '');
  const [bodyHi, setBodyHi] = useState(existing?.bodyHi || '');
  const [showBilingual, setShowBilingual] = useState(Boolean(existing?.titleMr || existing?.titleHi));
  const [severity, setSeverity] = useState(existing?.severity || 'high');
  const [operator, setOperator] = useState(existing?.operator || initialContext?.prefillOperator || 'PMPML');
  const [line, setLine] = useState(existing?.line || initialContext?.prefillLine || '');
  const [routesInput, setRoutesInput] = useState(
    existing?.routes?.join(', ') || initialContext?.prefillRoute || ''
  );
  const [direction, setDirection] = useState(
    existing?.direction || initialContext?.prefillDirection || 'Both directions'
  );
  const [firstStop, setFirstStop] = useState(existing?.firstStop || initialContext?.prefillFirstStop || '');
  const [lastStop, setLastStop] = useState(existing?.lastStop || initialContext?.prefillLastStop || '');
  const [startsStr, setStartsStr] = useState(toLocalInputValue(existing?.startsAt || now));
  const [endsStr, setEndsStr] = useState(toLocalInputValue(existing?.endsAt || now + 2 * 3_600_000));
  const [publicLink, setPublicLink] = useState(existing?.publicLink || '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!existing && initialContext?.prefillRoute) {
      setRoutesInput(initialContext.prefillRoute);
    }
  }, [existing, initialContext?.prefillRoute]);

  const parsedRoutes = useMemo(
    () => routesInput.split(',').map((s) => s.trim()).filter(Boolean),
    [routesInput]
  );

  const primaryRouteStops = useMemo(() => {
    const firstRoute = parsedRoutes[0];
    if (!firstRoute && !line) return [];
    const svc = catalogue.services.find(
      (s) => (firstRoute && s.number === firstRoute) || (line && s.number === line)
    );
    return svc?.stops || [];
  }, [catalogue.services, parsedRoutes, line]);

  const quickRoutes = useMemo(() => {
    const nums = [];
    for (const s of catalogue.services) {
      if (s.mode === 'bus' && !nums.includes(s.number)) nums.push(s.number);
      if (nums.length >= 10) break;
    }
    return nums;
  }, [catalogue.services]);

  const previewNotice = {
    state: existing?.state || 'draft',
    severity,
    operator,
    line,
    routes: parsedRoutes,
    direction,
    firstStop,
    lastStop,
    title,
    body
  };

  const canDraft = Boolean(staff?.permissions?.draftNotices);

  async function handleSubmit(action) {
    setError('');
    const startsAt = new Date(startsStr).getTime();
    const endsAt = new Date(endsStr).getTime();
    if (!title.trim() || !body.trim()) {
      setError('Public headline and message are required.');
      return;
    }
    if (!Number.isFinite(startsAt) || !Number.isFinite(endsAt) || endsAt <= startsAt) {
      setError('End time must be after start time.');
      return;
    }
    setBusy(true);
    try {
      const saved = await onSaveNotice(
        existing?.id || null,
        {
          title,
          body,
          titleMr,
          bodyMr,
          titleHi,
          bodyHi,
          severity,
          operator,
          line,
          routes: parsedRoutes,
          direction,
          firstStop,
          lastStop,
          startsAt,
          endsAt,
          publicLink,
          action
        }
      );
      if (action === 'submit_review') navigate('notice-review', { noticeId: saved.id });
      else navigate('notice-detail', { noticeId: saved.id });
    } catch (err) {
      setError(err.message || 'Could not save notice.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <PageHead
        title="Draft rider alert"
        subtitle={
          existing
            ? `${existing.id} · ${existing.title}`
            : 'Target an operator, line, route, direction, or stop with an effective window.'
        }
        actions={
          <>
            <button
              type="button"
              className="btn"
              onClick={() =>
                initialContext?.fromIncident && (existing?.id || initialContext?.incidentId)
                  ? navigate('incident', { incidentId: existing?.id || initialContext.incidentId })
                  : navigate('notices')
              }
            >
              <AdminIcon name="arrow" size={14} />{' '}
              {initialContext?.fromIncident ? 'Back to incident' : 'Back to queue'}
            </button>
            <button
              type="button"
              className="btn primary"
              disabled={!canDraft || busy}
              onClick={() => handleSubmit('submit_review')}
            >
              Continue to review <AdminIcon name="forward" size={14} />
            </button>
          </>
        }
      />

      <Progression stepIndex={0} />

      {!canDraft && (
        <div style={{ marginBottom: 12 }}>
          <NoticeBox tone="warn" icon="lock">
            <strong>{staff?.roleLabel} role is read-only.</strong> Switch to Dispatcher or Operations lead in Roles & Access to save changes.
          </NoticeBox>
        </div>
      )}

      {error && (
        <div style={{ marginBottom: 12 }}>
          <NoticeBox tone="bad" icon="alert">{error}</NoticeBox>
        </div>
      )}

      <div className="split form">
        <Panel
          title="Rider message & targeting"
          subtitle="Bilingual fields appear automatically for Hindi/Marathi riders"
          foot={
            <>
              <span className="mini muted">Protected staff write · server validates timestamps & permissions</span>
              <div className="actions">
                <button type="button" className="btn" disabled={!canDraft || busy} onClick={() => handleSubmit('draft')}>
                  Save draft
                </button>
                <button type="button" className="btn primary" disabled={!canDraft || busy} onClick={() => handleSubmit('submit_review')}>
                  Review notice <AdminIcon name="forward" size={14} />
                </button>
              </div>
            </>
          }
        >
          <div className="panel-body">
            <label className="form-field">
              Public headline
              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Delays on Nagar Road corridor"
              />
            </label>

            <label className="form-field field-space">
              Public message
              <textarea
                value={body}
                onChange={(e) => setBody(e.target.value)}
                placeholder="Clear, concise guidance for riders at affected stops..."
              />
            </label>

            <div className="field-space">
              <button
                type="button"
                className="link"
                onClick={() => setShowBilingual((v) => !v)}
              >
                {showBilingual ? 'Hide Marathi & Hindi translations' : '+ Add Marathi & Hindi translations'}
              </button>
            </div>

            {showBilingual && (
              <div className="field-grid field-space">
                <label className="form-field">
                  Marathi headline (मराठी)
                  <input value={titleMr} onChange={(e) => setTitleMr(e.target.value)} placeholder="ऐच्छिक मराठी शीर्षक" />
                </label>
                <label className="form-field">
                  Hindi headline (हिन्दी)
                  <input value={titleHi} onChange={(e) => setTitleHi(e.target.value)} placeholder="वैकल्पिक हिन्दी शीर्षक" />
                </label>
                <label className="form-field">
                  Marathi message
                  <textarea value={bodyMr} onChange={(e) => setBodyMr(e.target.value)} />
                </label>
                <label className="form-field">
                  Hindi message
                  <textarea value={bodyHi} onChange={(e) => setBodyHi(e.target.value)} />
                </label>
              </div>
            )}

            <div className="field-grid field-space">
              <label className="form-field">
                Severity
                <select value={severity} onChange={(e) => setSeverity(e.target.value)}>
                  <option value="high">High impact (▲)</option>
                  <option value="moderate">Moderate delay / detour (◆)</option>
                  <option value="info">Service advisory (●)</option>
                </select>
              </label>
              <label className="form-field">
                Operator
                <select value={operator} onChange={(e) => setOperator(e.target.value)}>
                  <option value="PMPML">PMPML</option>
                  <option value="Pune Metro">Pune Metro</option>
                  <option value="Multimodal">Multimodal (Bus + Metro)</option>
                </select>
              </label>
            </div>

            <div className="divider" />
            <h2 className="heading">Scope and effective window</h2>

            <div className="field-grid field-space">
              <label className="form-field">
                Target PMPML route numbers
                <input
                  value={routesInput}
                  onChange={(e) => setRoutesInput(e.target.value)}
                  placeholder="Comma-separated, e.g. 165, 167"
                />
                <div className="chip-select">
                  {quickRoutes.map((num) => {
                    const active = parsedRoutes.includes(num);
                    return (
                      <button
                        key={num}
                        type="button"
                        className={`chip-btn ${active ? 'on' : ''}`}
                        onClick={() => {
                          const next = active ? parsedRoutes.filter((r) => r !== num) : [...parsedRoutes, num];
                          setRoutesInput(next.join(', '));
                        }}
                      >
                        {num}
                      </button>
                    );
                  })}
                </div>
              </label>

              <label className="form-field">
                Metro line (optional)
                <select value={line} onChange={(e) => setLine(e.target.value)}>
                  <option value="">None / Bus only</option>
                  <option value="Aqua Line">Aqua Line</option>
                  <option value="Purple Line">Purple Line</option>
                </select>
              </label>
            </div>

            <div className="field-grid field-space">
              <label className="form-field">
                Direction
                <input
                  value={direction}
                  onChange={(e) => setDirection(e.target.value)}
                  placeholder="e.g. Towards EON IT Park or Both directions"
                />
              </label>
              <label className="form-field">
                Public operator link (optional)
                <input
                  type="url"
                  value={publicLink}
                  onChange={(e) => setPublicLink(e.target.value)}
                  placeholder="https://aplipmpml.app/home"
                />
              </label>
            </div>

            <div className="field-grid field-space">
              <label className="form-field">
                First affected stop
                <input
                  list="route-stops-list"
                  value={firstStop}
                  onChange={(e) => setFirstStop(e.target.value)}
                  placeholder="Stop name"
                />
              </label>
              <label className="form-field">
                Last affected stop
                <input
                  list="route-stops-list"
                  value={lastStop}
                  onChange={(e) => setLastStop(e.target.value)}
                  placeholder="Stop name"
                />
              </label>
              <datalist id="route-stops-list">
                {primaryRouteStops.map((st) => (
                  <option key={st.id} value={st.name} />
                ))}
              </datalist>
            </div>

            <div className="field-grid field-space">
              <label className="form-field">
                Effective start (local/IST)
                <input type="datetime-local" value={startsStr} onChange={(e) => setStartsStr(e.target.value)} />
              </label>
              <label className="form-field">
                Effective end / expiry (local/IST)
                <input type="datetime-local" value={endsStr} onChange={(e) => setEndsStr(e.target.value)} />
              </label>
            </div>
          </div>
        </Panel>

        <div className="stack">
          <Panel title="Rider app preview" subtitle="Live card as seen in PacePune Service alerts">
            <div className="panel-body">
              <PhonePreview
                notice={previewNotice}
                onSeeAffectedRoute={() =>
                  navigate('routes', {
                    routeQuery: previewNotice.routes?.[0] || previewNotice.line || ''
                  })
                }
              />
            </div>
          </Panel>

          <Panel title="Publishing rules" subtitle="Role-based approval flow">
            <div className="panel-body">
              <KvList
                pairs={[
                  ['Current staff', `${staff?.name || '—'} (${staff?.roleLabel || '—'})`],
                  ['Can draft / submit', staff?.permissions?.draftNotices ? 'Yes' : 'No (403)'],
                  ['Can publish / schedule', staff?.permissions?.publishNotices ? 'Yes (Operations lead)' : 'Approval required'],
                  ['Rider delivery', 'GET /api/notices while within window']
                ]}
              />
            </div>
          </Panel>
        </div>
      </div>
    </div>
  );
}

export function NoticeReviewScreen({ notices, staff, navigate, initialContext, onTransitionNotice }) {
  const notice = notices.find((n) => n.id === initialContext?.noticeId) || notices[0];
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  if (!notice) {
    return (
      <Panel title="Notice not found">
        <div className="panel-body">
          <button type="button" className="btn" onClick={() => navigate('notices')}>Back to queue</button>
        </div>
      </Panel>
    );
  }

  const canPublish = Boolean(staff?.permissions?.publishNotices);
  const isFutureStart = Number(notice.startsAt) > Date.now() + 30_000;

  async function act(action) {
    setError('');
    setBusy(true);
    try {
      const updated = await onTransitionNotice(notice.id, action, note);
      if (action === 'publish' || action === 'schedule') {
        navigate('notice-published', { noticeId: updated.id });
      } else {
        navigate('notice-detail', { noticeId: updated.id });
      }
    } catch (err) {
      setError(err.message || 'Action rejected by server.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <PageHead
        title={`Review ${notice.id}`}
        subtitle="Verify scope, effective window, and approval permissions before publishing to riders."
        actions={
          <>
            <button type="button" className="btn" onClick={() => navigate('notice-draft', { noticeId: notice.id })}>
              <AdminIcon name="edit" size={14} /> Edit notice
            </button>
            <button
              type="button"
              className="btn primary"
              disabled={!canPublish || busy}
              onClick={() => act(isFutureStart ? 'schedule' : 'publish')}
            >
              <AdminIcon name="check" size={14} /> {isFutureStart ? 'Approve & schedule' : 'Approve & publish'}
            </button>
          </>
        }
      />

      <Progression stepIndex={1} />

      {error && (
        <div style={{ marginBottom: 12 }}>
          <NoticeBox tone="bad" icon="alert">{error}</NoticeBox>
        </div>
      )}

      {!canPublish && (
        <div style={{ marginBottom: 12 }}>
          <NoticeBox
            tone="warn"
            icon="lock"
            action={
              <button type="button" className="link" onClick={() => navigate('roles')}>
                Switch to Operations lead <AdminIcon name="chevron" size={13} />
              </button>
            }
          >
            <strong>Operations lead approval required.</strong> Signed in as <b>{staff?.name} ({staff?.roleLabel})</b>. Dispatchers can draft and submit for review, while only an Operations lead can publish or schedule to the live rider feed.
          </NoticeBox>
        </div>
      )}

      <div className="split form">
        <div className="stack">
          <Panel title="Publication checklist" subtitle="Automated pre-flight validation">
            <div className="panel-body">
              <div className="listrow">
                <span className="boxicon"><AdminIcon name="checkcircle" size={16} /></span>
                <div className="grow">
                  <strong>Rider headline & message</strong>
                  <small>{notice.title}</small>
                </div>
                <Pill tone="good" mark="✓">Checked</Pill>
              </div>
              <div className="listrow">
                <span className="boxicon"><AdminIcon name="route" size={16} /></span>
                <div className="grow">
                  <strong>Target scope</strong>
                  <small>{notice.operator} · {notice.routes?.length ? `Routes ${notice.routes.join(', ')}` : notice.line || 'General'} · {notice.direction}</small>
                </div>
                <Pill tone="good" mark="✓">Checked</Pill>
              </div>
              <div className="listrow">
                <span className="boxicon"><AdminIcon name="clock" size={16} /></span>
                <div className="grow">
                  <strong>Effective window & expiry</strong>
                  <small>{formatIstDateTime(notice.startsAt)} → {formatIstDateTime(notice.endsAt)}</small>
                </div>
                <Pill tone={notice.endsAt > Date.now() ? 'good' : 'bad'} mark={notice.endsAt > Date.now() ? '✓' : '×'}>
                  {notice.endsAt > Date.now() ? 'Valid' : 'Expired'}
                </Pill>
              </div>
              <div className="listrow">
                <span className="boxicon"><AdminIcon name="user" size={16} /></span>
                <div className="grow">
                  <strong>Approver authorization</strong>
                  <small>{staff?.name} · {staff?.roleLabel}</small>
                </div>
                {canPublish ? <Pill tone="good" mark="✓">Authorized</Pill> : <Pill tone="warn" mark="▲">Needs Lead</Pill>}
              </div>
            </div>
          </Panel>

          <Panel title="Approval decision" subtitle={IS_HOSTED_DEMO ? 'Action writes to this browser’s demo audit trail' : 'Action writes directly to server audit trail'}>
            <div className="panel-body">
              <label className="form-field">
                Audit note (optional)
                <input
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="e.g. Verified headway gap on Live Fleet"
                />
              </label>
              <div className="actions field-space">
                <button type="button" className="btn" onClick={() => navigate('notice-draft', { noticeId: notice.id })}>
                  Back to draft
                </button>
                {isFutureStart ? (
                  <button type="button" className="btn primary" disabled={!canPublish || busy} onClick={() => act('schedule')}>
                    Approve & schedule
                  </button>
                ) : (
                  <button type="button" className="btn primary" disabled={!canPublish || busy} onClick={() => act('publish')}>
                    Approve & publish now
                  </button>
                )}
              </div>
            </div>
          </Panel>
        </div>

        <Panel title="Rider app preview" subtitle="Exact card rendered on rider devices">
          <div className="panel-body">
            <PhonePreview
              notice={{ ...notice, state: isFutureStart ? 'scheduled' : 'published' }}
              onSeeAffectedRoute={() =>
                navigate('routes', {
                  routeQuery: notice.routes?.[0] || notice.line || ''
                })
              }
            />
          </div>
        </Panel>
      </div>
    </div>
  );
}

export function NoticeDetailScreen({ notices, staff, navigate, initialContext, onTransitionNotice, publishedView = false }) {
  const notice = notices.find((n) => n.id === initialContext?.noticeId) || notices[0];
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [showRiderModal, setShowRiderModal] = useState(false);

  if (!notice) {
    return (
      <Panel title="Notice not found">
        <div className="panel-body">
          <button type="button" className="btn" onClick={() => navigate('notices')}>Back to queue</button>
        </div>
      </Panel>
    );
  }

  const canPublish = Boolean(staff?.permissions?.publishNotices);
  const canDraft = Boolean(staff?.permissions?.draftNotices);

  async function runTransition(action) {
    setError('');
    setBusy(true);
    try {
      await onTransitionNotice(notice.id, action);
    } catch (err) {
      setError(err.message || 'Transition failed.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <PageHead
        title={publishedView ? `Published · ${notice.id}` : `${notice.id} · ${notice.title}`}
        subtitle={`Created ${formatIstDateTime(notice.createdAt)} by ${notice.createdBy?.name || 'Staff'}`}
        actions={
          <>
            <button type="button" className="btn" onClick={() => navigate('notices')}>
              <AdminIcon name="arrow" size={14} /> Notice queue
            </button>
            {canDraft && (
              <button type="button" className="btn" onClick={() => navigate('notice-draft', { noticeId: notice.id })}>
                <AdminIcon name="edit" size={14} /> Edit
              </button>
            )}
            <button
              type="button"
              className="btn primary"
              onClick={() => setShowRiderModal(true)}
            >
              <AdminIcon name="bell" size={14} /> Preview as rider
            </button>
            <a className="btn lime" href="/?screen=alerts" target="_blank" rel="noreferrer">
              <AdminIcon name="forward" size={14} /> Open Rider Alerts ↗
            </a>
          </>
        }
      />

      {publishedView && <Progression stepIndex={2} />}

      {notice.state === 'published' && (
        <div style={{ marginBottom: 12 }}>
          <NoticeBox
            tone="good"
            icon="checkcircle"
            action={
              <div className="actions">
                <button type="button" className="link" onClick={() => setShowRiderModal(true)}>
                  Preview as rider <AdminIcon name="chevron" size={13} />
                </button>
                <a className="link" href="/?screen=alerts" target="_blank" rel="noreferrer">
                  Open in new tab <AdminIcon name="forward" size={13} />
                </a>
              </div>
            }
          >
            <strong>{IS_HOSTED_DEMO ? 'Visible in this browser’s rider demo.' : 'Live on public rider endpoint (GET /api/notices).'}</strong> Notice is visible until {formatIstDateTime(notice.endsAt)}.
          </NoticeBox>
        </div>
      )}

      {error && (
        <div style={{ marginBottom: 12 }}>
          <NoticeBox tone="bad" icon="alert">{error}</NoticeBox>
        </div>
      )}

      <div className="split form">
        <div className="stack">
          <Panel
            title={notice.title}
            subtitle={notice.body}
            action={statePill(notice.state)}
            foot={
              <>
                <div className="actions">
                  {notice.routes?.map((r) => (
                    <RouteBadge key={r} number={r} onClick={() => navigate('routes', { routeQuery: r })} />
                  ))}
                  {notice.routes?.length > 0 && (
                    <button
                      type="button"
                      className="link"
                      onClick={() => navigate('live', { routeFilter: notice.routes[0] })}
                    >
                      View route on live fleet <AdminIcon name="chevron" size={13} />
                    </button>
                  )}
                </div>
                <div className="actions">
                  {notice.state === 'draft' && canDraft && (
                    <button type="button" className="btn primary" disabled={busy} onClick={() => navigate('notice-review', { noticeId: notice.id })}>
                      Review & submit
                    </button>
                  )}
                  {notice.state === 'pending_review' && (
                    <button type="button" className="btn primary" onClick={() => navigate('notice-review', { noticeId: notice.id })}>
                      Open approval review
                    </button>
                  )}
                  {(notice.state === 'published' || notice.state === 'scheduled') && (
                    <button type="button" className="btn danger" disabled={!canPublish || busy} onClick={() => runTransition('expire')}>
                      Expire now
                    </button>
                  )}
                  {notice.state !== 'archived' && (
                    <button type="button" className="btn" disabled={!canPublish || busy} onClick={() => runTransition('archive')}>
                      Archive
                    </button>
                  )}
                  {(notice.state === 'expired' || notice.state === 'archived') && canPublish && (
                    <button type="button" className="btn" disabled={busy} onClick={() => runTransition('reopen_draft')}>
                      Reopen as draft
                    </button>
                  )}
                </div>
              </>
            }
          >
            <div className="panel-body">
              <KvList
                pairs={[
                  ['Notice ID', notice.id],
                  ['Severity', notice.severity],
                  ['Operator / line', [notice.operator, notice.line].filter(Boolean).join(' · ')],
                  ['Direction', notice.direction || 'All directions'],
                  ['Affected stops', notice.firstStop ? `${notice.firstStop}${notice.lastStop && notice.lastStop !== notice.firstStop ? ` → ${notice.lastStop}` : ''}` : 'All stops on target route'],
                  ['Effective start', formatIstDateTime(notice.startsAt)],
                  ['Effective end', formatIstDateTime(notice.endsAt)],
                  ['Approved by', notice.approvedBy ? `${notice.approvedBy.name} (${notice.approvedBy.role})` : 'Pending approval']
                ]}
              />
            </div>
          </Panel>

          <Panel title="Audit trail" subtitle="Server-recorded staff lifecycle events">
            <div className="panel-body">
              <div className="history">
                {(notice.auditLog || []).map((evt) => (
                  <div key={evt.id} className="event">
                    <i />
                    <div>
                      <strong>{evt.action.replace(/_/g, ' ')}</strong>
                      <small>{evt.actorName} ({evt.actorRole}) · {evt.note}</small>
                    </div>
                    <small>{formatIstDateTime(evt.timestamp)}</small>
                  </div>
                ))}
              </div>
            </div>
          </Panel>
        </div>

        <Panel title="Rider app preview" subtitle="As rendered in Service alerts">
          <div className="panel-body">
            <PhonePreview
              notice={notice}
              onSeeAffectedRoute={() =>
                navigate('routes', {
                  routeQuery: notice.routes?.[0] || notice.line || ''
                })
              }
            />
            <div className="actions field-space" style={{ justifyContent: 'center' }}>
              <button type="button" className="btn" onClick={() => setShowRiderModal(true)}>
                <AdminIcon name="bell" size={14} /> View live Rider Alerts screen
              </button>
            </div>
          </div>
        </Panel>
      </div>

      {showRiderModal && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="Rider Alerts live preview"
          onClick={() => setShowRiderModal(false)}
        >
          <div
            className="modal-card"
            style={{ maxWidth: 440, padding: 14 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="spread" style={{ marginBottom: 10 }}>
              <div>
                <h2 className="heading">Rider App · Service alerts</h2>
                <p className="mini muted">Live rider view from /?screen=alerts</p>
              </div>
              <div className="actions">
                <a className="btn" href="/?screen=alerts" target="_blank" rel="noreferrer">
                  New tab ↗
                </a>
                <button type="button" className="btn primary" onClick={() => setShowRiderModal(false)}>
                  Close
                </button>
              </div>
            </div>
            <div
              style={{
                border: '6px solid #10231b',
                borderRadius: 28,
                overflow: 'hidden',
                height: 640,
                background: '#f2f6f1'
              }}
            >
              <iframe
                src={`/?screen=alerts&preview=${Date.now()}`}
                title="PacePune Rider Alerts live view"
                style={{ width: '100%', height: '100%', border: 'none' }}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
