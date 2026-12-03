import { AdminIcon } from './AdminIcons.jsx';

export function formatIstClock(msOrSec, isSeconds = false) {
  if (!msOrSec) return 'Unavailable';
  const date = new Date(isSeconds ? msOrSec * 1000 : msOrSec);
  if (Number.isNaN(date.getTime())) return 'Unavailable';
  return new Intl.DateTimeFormat('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
    timeZone: 'Asia/Kolkata'
  }).format(date) + ' IST';
}

export function formatIstDateTime(ms) {
  if (!ms) return 'Unavailable';
  const date = new Date(ms);
  if (Number.isNaN(date.getTime())) return 'Unavailable';
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
    timeZone: 'Asia/Kolkata'
  }).format(date) + ' IST';
}

export function formatAge(seconds) {
  if (seconds == null || !Number.isFinite(seconds)) return 'Unavailable';
  if (seconds < 60) return `${seconds}s old`;
  const mins = Math.floor(seconds / 60);
  if (mins < 60) return `${mins}m ${seconds % 60}s old`;
  const hrs = Math.floor(mins / 60);
  return `${hrs}h ${mins % 60}m old`;
}

export function toLocalInputValue(ms) {
  const date = new Date(ms || Date.now());
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function Pill({ children, tone = 'neutral', mark = '' }) {
  return (
    <span className={`pill ${tone}`}>
      {mark && <span className="mark">{mark}</span>}
      {children}
    </span>
  );
}

export function DotPill({ children, tone = 'good' }) {
  return (
    <span className={`pill ${tone}`}>
      <i className="dot" />
      {children}
    </span>
  );
}

export function RouteBadge({ number, mode = 'bus', onClick }) {
  const cls = mode === 'aqua' ? 'route-badge aqua' : mode === 'purple' ? 'route-badge purple' : 'route-badge';
  if (onClick) {
    return (
      <button type="button" className={cls} onClick={onClick} title={`Inspect route ${number}`}>
        {number}
      </button>
    );
  }
  return <span className={cls}>{number}</span>;
}

export function BoxIcon({ icon, dark = false }) {
  return (
    <span className={`boxicon ${dark ? 'dark' : ''}`}>
      <AdminIcon name={icon} size={16} />
    </span>
  );
}

export function PageHead({ title, subtitle, eyebrow, actions }) {
  return (
    <div className="pagehead">
      <div>
        {eyebrow && <p className="up eyebrow">{eyebrow}</p>}
        <h1>{title}</h1>
        {subtitle && <p>{subtitle}</p>}
      </div>
      {actions && <div className="actions">{actions}</div>}
    </div>
  );
}

export function StatTile({ title, value, unit, sub, icon, tag, dark = false }) {
  return (
    <div className={`tile ${dark ? 'dark' : ''}`}>
      <div className="tile-top">
        <span>{title}</span>
        <BoxIcon icon={icon} dark={dark} />
      </div>
      <div className="tile-value">
        {value}
        {unit && <small>{unit}</small>}
      </div>
      <div className="tile-foot">
        <span>{sub}</span>
        {tag}
      </div>
    </div>
  );
}

export function Panel({ title, subtitle, action, foot, children, className = '' }) {
  return (
    <section className={`panel flush ${className}`}>
      {(title || action) && (
        <header className="panel-head">
          <div>
            {title && <h2>{title}</h2>}
            {subtitle && <p>{subtitle}</p>}
          </div>
          {action}
        </header>
      )}
      {children}
      {foot && <footer className="panel-foot">{foot}</footer>}
    </section>
  );
}

export function KvList({ pairs }) {
  return (
    <div>
      {pairs.map(([k, v]) => (
        <div key={k} className="kv">
          <span>{k}</span>
          <strong>{v}</strong>
        </div>
      ))}
    </div>
  );
}

export function NoticeBox({ tone = '', icon = 'info', children, action }) {
  return (
    <div className={`notice ${tone}`}>
      <AdminIcon name={icon} size={15} />
      <div className="grow">{children}</div>
      {action}
    </div>
  );
}

export function BarLine({ label, value, pct, color }) {
  return (
    <div className="barline">
      <span>{label}</span>
      <span className="bartrack">
        <i style={{ width: `${Math.max(0, Math.min(100, pct))}%`, ...(color ? { background: color } : {}) }} />
      </span>
      <b>{value}</b>
    </div>
  );
}

export function Progression({ stepIndex }) {
  const steps = ['Draft notice', 'Review and publish', 'Published'];
  return (
    <div className="progression">
      {steps.map((label, idx) => (
        <span key={label} style={{ display: 'inline-flex', alignItems: 'center', gap: 8, border: 'none', padding: 0, background: 'transparent' }}>
          <span className={stepIndex === idx ? 'on' : ''}>{label}</span>
          {idx < steps.length - 1 && <AdminIcon name="chevron" size={12} />}
        </span>
      ))}
    </div>
  );
}

export function PhonePreview({ notice, onSeeAffectedRoute }) {
  const badgeTone =
    notice.state === 'published' ? 'good' : notice.state === 'scheduled' ? 'violet' : notice.state === 'expired' ? 'bad' : 'warn';
  const stateLabel =
    notice.state === 'published'
      ? 'Published'
      : notice.state === 'pending_review'
        ? 'Ready for review'
        : notice.state === 'scheduled'
          ? 'Scheduled'
          : notice.state === 'expired'
            ? 'Expired'
            : notice.state === 'archived'
              ? 'Archived'
              : 'Draft';

  const scope = [
    notice.operator,
    notice.line,
    notice.routes?.length ? `Routes ${notice.routes.join(', ')}` : '',
    notice.direction
  ]
    .filter(Boolean)
    .join(' · ');

  return (
    <div className="phone-preview">
      <div className="phone-screen-top">
        <span>IST</span>
        <span>● ▮▮</span>
      </div>
      <div className="flex">
        <span className="brandmark" style={{ width: 26, height: 26, borderRadius: 8 }}>
          <AdminIcon name="brand" size={15} />
        </span>
        <b className="small">Pace Pune</b>
      </div>
      <h3>Service alerts</h3>
      <div className="phone-preview-card">
        <div className="spread" style={{ marginBottom: 4 }}>
          <Pill tone={badgeTone}>{stateLabel}</Pill>
          <span className="mini muted">
            {notice.severity === 'high' ? '▲ High' : notice.severity === 'moderate' ? '◆ Mod' : '● Info'}
          </span>
        </div>
        <h3>{notice.title || 'Service update headline'}</h3>
        <p>{notice.body || 'Rider-facing message preview appears here.'}</p>
        {scope && (
          <p style={{ marginTop: 6, fontSize: 9.2, fontWeight: 680, color: '#1b5441' }}>
            {scope}
            {notice.firstStop ? ` · ${notice.firstStop}` : ''}
          </p>
        )}
        <button
          type="button"
          className="btn lime"
          style={{ height: 29, fontSize: 10, width: '100%', marginTop: 9 }}
          onClick={onSeeAffectedRoute}
          disabled={!onSeeAffectedRoute}
        >
          See affected route →
        </button>
      </div>
      <div className="phone-home" />
    </div>
  );
}

export function statePill(state) {
  switch (state) {
    case 'published':
      return <DotPill tone="good">Published</DotPill>;
    case 'scheduled':
      return <Pill tone="violet" mark="◇">Scheduled</Pill>;
    case 'pending_review':
      return <Pill tone="warn" mark="▲">Pending review</Pill>;
    case 'expired':
      return <Pill tone="bad" mark="×">Expired</Pill>;
    case 'archived':
      return <Pill tone="neutral" mark="○">Archived</Pill>;
    default:
      return <Pill tone="neutral" mark="○">Draft</Pill>;
  }
}

export function severityPill(severity) {
  if (severity === 'high') return <Pill tone="warn" mark="▲">High impact</Pill>;
  if (severity === 'moderate') return <Pill tone="warn" mark="◆">Moderate</Pill>;
  return <Pill tone="good" mark="●">Advisory</Pill>;
}

export function feedStatusPill(fleet) {
  if (fleet.loading) return <Pill tone="neutral" mark="○">Connecting</Pill>;
  if (fleet.status === 'healthy') return <DotPill tone="good">Fresh · {fleet.feedAgeSeconds}s</DotPill>;
  if (fleet.status === 'empty') return <Pill tone="neutral" mark="○">Empty (0)</Pill>;
  if (fleet.status === 'stale') return <Pill tone="warn" mark="▲">Stale · {fleet.feedAgeSeconds}s</Pill>;
  return <Pill tone="bad" mark="×">Unavailable</Pill>;
}
