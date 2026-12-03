import { useMemo, useState } from 'react';
import { AdminIcon } from './AdminIcons.jsx';
import { Pune3DMap } from '../components/Pune3DMap.jsx';
import {
  DotPill,
  KvList,
  NoticeBox,
  PageHead,
  Panel,
  Pill,
  RouteBadge,
  StatTile,
  formatIstClock,
  formatIstDateTime,
  severityPill,
  statePill
} from './ui.jsx';

function HeadwayChart({ scheduledMin = 8 }) {
  const series = [8, 8.8, 7.9, 10.2, 9.6, 11.5, 10.7, 12, 13.6, 18, 16.8, 15.1, 14.7, 13.1];
  const labels = ['08:00', '08:15', '08:30', '08:45', '09:00', '09:15'];
  const max = Math.max(18, scheduledMin * 2);
  const w = 690;
  const h = 152;
  const left = 32;
  const right = 14;
  const top = 12;
  const bottom = 24;
  const yy = (v) => top + (h - top - bottom) * (1 - v / max);
  const xx = (i, n) => left + ((w - left - right) * i) / (n - 1);

  const observedPath = series
    .map((v, i) => `${i ? 'L' : 'M'}${xx(i, series.length).toFixed(1)},${yy(v).toFixed(1)}`)
    .join(' ');
  const areaPath = `${observedPath} L${xx(series.length - 1, series.length)},${h - bottom} L${left},${h - bottom} Z`;
  const schedY = yy(scheduledMin).toFixed(1);

  return (
    <div className="chart">
      <svg viewBox={`0 0 ${w} ${h}`} role="img" aria-label="Observed versus scheduled headway chart">
        {[0, 1, 2, 3].map((i) => {
          const val = (max / 3) * i;
          const y = yy(val);
          return (
            <g key={i}>
              <line x1={left} y1={y} x2={w - right} y2={y} className="chartrule" />
              <text x="1" y={y + 3}>{Math.round(val)}m</text>
            </g>
          );
        })}
        <path d={areaPath} fill="#1d7254" opacity="0.1" />
        <line x1={left} y1={schedY} x2={w - right} y2={schedY} stroke="#829e8b" strokeWidth="2" strokeDasharray="5 4" />
        <path d={observedPath} fill="none" stroke="#1d7254" strokeWidth="2.8" strokeLinejoin="round" strokeLinecap="round" />
        {labels.map((lbl, i) => (
          <text
            key={lbl}
            x={xx(i, labels.length)}
            y={h - 5}
            textAnchor={i === 0 ? 'start' : i === labels.length - 1 ? 'end' : 'middle'}
          >
            {lbl}
          </text>
        ))}
      </svg>
    </div>
  );
}

export function RoutePerformanceScreen({ fleet, catalogue, notices, trafficForecast, navigate, initialContext }) {
  const busServices = useMemo(
    () => catalogue.services.filter((s) => s.mode === 'bus'),
    [catalogue.services]
  );

  const uniqueRouteNumbers = useMemo(() => {
    const nums = [...new Set(busServices.map((s) => s.number))];
    return nums.sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
  }, [busServices]);

  const [selectedRoute, setSelectedRoute] = useState(
    initialContext?.routeQuery && uniqueRouteNumbers.includes(initialContext.routeQuery)
      ? initialContext.routeQuery
      : uniqueRouteNumbers.includes('165')
        ? '165'
        : uniqueRouteNumbers[0] || '165'
  );

  const directions = useMemo(
    () => busServices.filter((s) => s.number === selectedRoute),
    [busServices, selectedRoute]
  );
  const [dirIndex, setDirIndex] = useState(0);
  const activeService = directions[dirIndex] || directions[0] || null;

  const reportingBuses = useMemo(
    () => fleet.vehicles.filter((v) => v.routeNumber === selectedRoute),
    [fleet.vehicles, selectedRoute]
  );
  const freshBuses = reportingBuses.filter((v) => v.fixAgeSeconds <= 180);
  const coveragePct = reportingBuses.length
    ? Math.round((freshBuses.length / reportingBuses.length) * 100)
    : 0;

  const relatedNotice = useMemo(
    () => notices.find((n) => n.routes?.includes(selectedRoute)) || null,
    [notices, selectedRoute]
  );

  const corridorPrediction = useMemo(
    () => (trafficForecast?.corridors || []).find((c) => c.routes.includes(selectedRoute)) || null,
    [trafficForecast, selectedRoute]
  );

  const freqMatch = activeService?.timing?.freq?.match(/(\d+)/);
  const scheduledHeadway = freqMatch ? Number(freqMatch[1]) : 8;

  return (
    <div>
      <PageHead
        title={`Route ${selectedRoute} performance`}
        subtitle={
          activeService
            ? `${activeService.from} → ${activeService.to} · ${activeService.operator} service pattern.`
            : 'Inspect headway, trip coverage, and live GPS reporting by route.'
        }
        actions={
          <>
            <select
              aria-label="Select route"
              value={selectedRoute}
              onChange={(e) => { setSelectedRoute(e.target.value); setDirIndex(0); }}
              style={{
                height: 33,
                padding: '0 10px',
                borderRadius: 9,
                border: '1px solid var(--line)',
                background: '#fcfefa',
                fontSize: 11,
                fontWeight: 680
              }}
            >
              {uniqueRouteNumbers.slice(0, 80).map((num) => (
                <option key={num} value={num}>Route {num}</option>
              ))}
            </select>
            <button type="button" className="btn" onClick={() => navigate('live', { routeFilter: selectedRoute })}>
              <AdminIcon name="map" size={14} /> Back to live fleet
            </button>
            <button
              type="button"
              className="btn primary"
              onClick={() =>
                relatedNotice
                  ? navigate('incident', { incidentId: relatedNotice.id, routeQuery: selectedRoute })
                  : navigate('incidents', { routeQuery: selectedRoute })
              }
            >
              <AdminIcon name="alert" size={14} /> Open related incident
            </button>
          </>
        }
      />

      <div className="grid four">
        <StatTile
          dark
          title="Excess wait (illustrative)"
          value="2.8"
          unit="min"
          icon="clock"
          sub="Sample AM-peak benchmark"
          tag={<Pill tone="warn" mark="▲">+0.6 min</Pill>}
        />
        <StatTile
          title="Predicted office delay"
          value={corridorPrediction ? `+${corridorPrediction.totalDelayMin}` : '+4'}
          unit="min"
          icon="route"
          sub={corridorPrediction ? `${trafficForecast?.phase} (${corridorPrediction.officeDelayMin}m + ${corridorPrediction.tomtomDelayMin}m TomTom)` : `Target ${scheduledHeadway} min headway`}
          tag={<Pill tone={corridorPrediction?.level === 'high' ? 'bad' : 'warn'} mark="▲">Traffic model</Pill>}
        />
        <StatTile
          title="Scheduled trips"
          value={activeService?.timing?.trips != null ? String(activeService.timing.trips) : '—'}
          icon="bus"
          sub={activeService?.timing?.freq || 'Timetable lookup'}
          tag={<Pill tone={activeService?.timing ? 'good' : 'neutral'}>{activeService?.timing ? 'Catalogue' : 'Unavailable'}</Pill>}
        />
        <StatTile
          title="Live GPS reporting"
          value={fleet.status === 'unavailable' ? '—' : `${reportingBuses.length}`}
          unit={reportingBuses.length ? `(${coveragePct}% fresh)` : ''}
          icon="wifi"
          sub={fleet.status === 'unavailable' ? 'Feed unavailable' : `${freshBuses.length} fixes ≤ 180s`}
          tag={
            <button type="button" className="link" onClick={() => navigate('feeds')}>
              Check sources <AdminIcon name="chevron" size={13} />
            </button>
          }
        />
      </div>

      <div className="gap-top split sidebar-wide">
        <Panel
          title={`Headway on Route ${selectedRoute}`}
          subtitle={`Observed minutes between vehicles · scheduled headway ${scheduledHeadway} min (illustrative peak curve)`}
          action={
            directions.length > 1 ? (
              <div className="tabs">
                {directions.map((d, i) => (
                  <button
                    key={d.key}
                    type="button"
                    className={`tab ${i === dirIndex ? 'on' : ''}`}
                    onClick={() => setDirIndex(i)}
                  >
                    Dir #{i + 1}
                  </button>
                ))}
              </div>
            ) : (
              <Pill tone="neutral">AM peak</Pill>
            )
          }
          foot={
            <>
              <div className="legend">
                <span><i style={{ '--key': '#1d7254' }} /> Observed (sample)</span>
                <span><i style={{ '--key': '#829e8b' }} /> Scheduled ({scheduledHeadway} min)</span>
              </div>
              <span className="mini muted">Historical headway stream pending backend aggregation</span>
            </>
          }
        >
          <HeadwayChart scheduledMin={scheduledHeadway} />
        </Panel>

        <Panel
          title="Corridor"
          subtitle={activeService ? `${activeService.from} → ${activeService.to}` : 'Selected pattern'}
          action={
            <button type="button" className="link" onClick={() => navigate('routes', { routeQuery: selectedRoute })}>
              Stops <AdminIcon name="chevron" size={13} />
            </button>
          }
        >
          <div className="panel-body">
            {activeService ? (
              <Pune3DMap
                activeRoute={{
                  legs: [{ mode: 'bus', coords: activeService.stops.map((s) => s.coords) }]
                }}
                height="210px"
                compact
              />
            ) : (
              <p className="mini muted">Select a route to preview its corridor.</p>
            )}
          </div>
        </Panel>
      </div>

      <div className="gap-top split">
        <Panel
          title="Stop sequence"
          subtitle={activeService ? `Scheduled stop order · ${activeService.stops.length} stops` : 'No stops loaded'}
          action={
            <button type="button" className="link" onClick={() => navigate('routes', { routeQuery: selectedRoute })}>
              Full stop table <AdminIcon name="chevron" size={13} />
            </button>
          }
        >
          <div className="panel-body">
            {activeService ? (
              <div className="timeline-h">
                {activeService.stops.slice(0, 12).map((stop, idx) => {
                  const isWarn = relatedNotice && (relatedNotice.firstStop === stop.name || relatedNotice.lastStop === stop.name);
                  return (
                    <div key={stop.id + idx} className="stop">
                      <i className={isWarn ? 'warn' : ''} />
                      <span>{stop.name}</span>
                      <small>{idx === 0 ? 'Board' : idx === activeService.stops.length - 1 ? 'Terminus' : isWarn ? 'Notice active' : `#${idx + 1}`}</small>
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="mini muted">No stop sequence available.</p>
            )}
          </div>
        </Panel>

        <Panel title="Metric definition" subtitle="Passenger wait">
          <div className="panel-body">
            <NoticeBox icon="info">
              Excess wait is the difference between observed and scheduled expected wait. Live GPS coverage determines whether observed gaps can be shown without sample bias.
            </NoticeBox>
            <div className="actions field-space">
              <button
                type="button"
                className="btn"
                onClick={() => navigate('notice-draft', { prefillRoute: selectedRoute })}
              >
                <AdminIcon name="edit" size={14} /> Draft service notice
              </button>
            </div>
          </div>
        </Panel>
      </div>
    </div>
  );
}

export function IncidentsScreen({ fleet, notices, tomtom, trafficForecast, navigate }) {
  const [tab, setTab] = useState('Open');

  const incidents = useMemo(() => {
    const list = notices.map((n) => ({
      id: n.id,
      title: n.title,
      corridor: n.firstStop
        ? `${n.firstStop}${n.lastStop && n.lastStop !== n.firstStop ? ` → ${n.lastStop}` : ''}`
        : n.direction || n.operator,
      routes: n.routes?.length ? n.routes : n.line ? [n.line] : ['PMPML'],
      severity: n.severity || 'moderate',
      state: n.state,
      detectedAt: n.createdAt,
      notice: n,
      tomtom: null,
      isOpen: n.state === 'draft' || n.state === 'pending_review' || n.state === 'published' || n.state === 'scheduled'
    }));

    if (tomtom?.ok && tomtom.incidents?.length) {
      tomtom.incidents.slice(0, 12).forEach((tt) => {
        list.unshift({
          id: `TT-${String(tt.id).slice(-5)}`,
          title: tt.description,
          corridor: tt.from && tt.to ? `${tt.from} → ${tt.to}` : tt.roadNumbers?.join(', ') || 'Pune road network (TomTom v5)',
          routes: tt.roadNumbers?.length ? tt.roadNumbers.slice(0, 2) : ['TomTom'],
          severity: tt.severity,
          state: tt.delayMinutes ? `+${tt.delayMinutes}m delay` : 'Live traffic',
          detectedAt: tomtom.fetchedAt || Date.now(),
          notice: null,
          tomtom: tt,
          isOpen: true
        });
      });
    }

    if (fleet.status !== 'healthy' && !fleet.loading) {
      list.unshift({
        id: 'FEED-GPS',
        title: fleet.status === 'stale' ? 'Stale PMPML GPS snapshot' : 'Missing live GPS fixes',
        corridor: 'Reclaim City vehicle feed',
        routes: ['Feed'],
        severity: fleet.status === 'unavailable' ? 'high' : 'moderate',
        state: 'monitoring',
        detectedAt: fleet.fetchedAt || Date.now(),
        notice: null,
        tomtom: null,
        isOpen: true
      });
    }
    return list;
  }, [notices, fleet, tomtom]);

  const filtered = useMemo(() => {
    if (tab === 'Open') return incidents.filter((i) => i.isOpen);
    if (tab === 'Resolved') return incidents.filter((i) => !i.isOpen);
    return incidents;
  }, [incidents, tab]);

  const openCount = incidents.filter((i) => i.isOpen).length;
  const highCount = incidents.filter((i) => i.isOpen && i.severity === 'high').length;
  const reviewCount = notices.filter((n) => n.state === 'pending_review' || n.state === 'draft').length;
  const publishedNotices = notices.filter((n) => n.state === 'published');
  const resolvedCount = notices.filter((n) => n.state === 'expired' || n.state === 'archived').length;

  const handoverEvents = useMemo(
    () =>
      notices
        .flatMap((n) => (n.auditLog || []).map((a) => ({ ...a, noticeId: n.id, noticeTitle: n.title })))
        .sort((a, b) => b.timestamp - a.timestamp)
        .slice(0, 4),
    [notices]
  );

  const priorityIncident = incidents.find((i) => i.isOpen && i.severity === 'high') || incidents[0];

  return (
    <div>
      <PageHead
        title="Incidents"
        subtitle="Prioritize service issues, assign an owner, and review rider impact before publishing alerts."
        actions={
          <>
            <button type="button" className="btn" onClick={() => navigate('live')}>
              <AdminIcon name="map" size={14} /> View live fleet
            </button>
            <button
              type="button"
              className="btn primary"
              onClick={() =>
                priorityIncident
                  ? navigate('incident', { incidentId: priorityIncident.id })
                  : navigate('notice-draft')
              }
            >
              <AdminIcon name="alert" size={14} /> Open priority incident
            </button>
          </>
        }
      />

      <div className="grid four">
        <div
          className="tile dark clickable"
          role="button"
          tabIndex={0}
          onClick={() =>
            priorityIncident
              ? navigate('incident', { incidentId: priorityIncident.id })
              : navigate('notice-draft')
          }
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              if (priorityIncident) navigate('incident', { incidentId: priorityIncident.id });
              else navigate('notice-draft');
            }
          }}
        >
          <div className="tile-top">
            <span>Open</span>
            <span className="boxicon dark"><AdminIcon name="alert" size={16} /></span>
          </div>
          <div className="tile-value">{openCount}</div>
          <div className="tile-foot">
            <span>Current shift · View detail</span>
            <Pill tone="warn" mark="▲">{highCount} priority</Pill>
          </div>
        </div>
        <StatTile
          title="Under review"
          value={String(reviewCount)}
          icon="edit"
          sub="Draft awaiting approval"
          tag={
            <button type="button" className="link" onClick={() => navigate('notices')}>
              Review <AdminIcon name="chevron" size={13} />
            </button>
          }
        />
        <StatTile
          title="Published"
          value={String(publishedNotices.length)}
          icon="check"
          sub="Active rider alerts"
          tag={<DotPill tone="good">Live</DotPill>}
        />
        <StatTile
          title="Resolved"
          value={String(resolvedCount)}
          icon="checkcircle"
          sub="Expired or archived"
          tag={<Pill tone="neutral" mark="○">Closed</Pill>}
        />
      </div>

      <div className="gap-top">
        <Panel
          title="Active queue"
          subtitle="Sorted by rider impact · synced with Service Notices"
          action={
            <div className="tabs">
              {['Open', 'Resolved', 'All'].map((t) => (
                <button key={t} type="button" className={`tab ${tab === t ? 'on' : ''}`} onClick={() => setTab(t)}>
                  {t}
                </button>
              ))}
            </div>
          }
        >
          <table className="table airy row-height">
            <thead>
              <tr>
                <th>Incident</th>
                <th>Affected routes</th>
                <th>Impact</th>
                <th>First detected</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((inc) => (
                <tr
                  key={inc.id}
                  className="clickable"
                  onClick={() =>
                    inc.id === 'FEED-GPS'
                      ? navigate('feeds')
                      : inc.tomtom
                        ? navigate('notice-draft', {
                            prefillRoute: inc.tomtom.roadNumbers?.[0] || '165',
                            prefillDirection: inc.corridor
                          })
                        : navigate('incident', { incidentId: inc.id })
                  }
                >
                  <td>
                    <strong>{inc.title}</strong>
                    <small>{inc.id} · {inc.corridor}</small>
                  </td>
                  <td>
                    <div className="flex" style={{ flexWrap: 'wrap' }}>
                      {inc.routes.map((r) => (
                        <RouteBadge
                          key={r}
                          number={r}
                          onClick={(e) => {
                            e?.stopPropagation?.();
                            if (!['Feed', 'PMPML', 'TomTom'].includes(r)) navigate('route', { routeQuery: r });
                          }}
                        />
                      ))}
                    </div>
                  </td>
                  <td>{severityPill(inc.severity)}</td>
                  <td>{formatIstClock(inc.detectedAt)}</td>
                  <td>
                    {inc.notice ? statePill(inc.state) : <Pill tone={inc.tomtom ? 'warn' : 'neutral'} mark={inc.tomtom ? '▲' : '○'}>{inc.state}</Pill>}
                  </td>
                  <td>
                    <button
                      type="button"
                      className="link"
                      onClick={(e) => {
                        e.stopPropagation();
                        if (inc.id === 'FEED-GPS') navigate('feeds');
                        else if (inc.tomtom) {
                          navigate('notice-draft', {
                            prefillRoute: inc.tomtom.roadNumbers?.[0] || '165',
                            prefillDirection: inc.corridor
                          });
                        } else navigate('incident', { incidentId: inc.id });
                      }}
                    >
                      {inc.id === 'FEED-GPS' ? 'Inspect' : inc.tomtom ? 'Draft alert' : 'Open'} <AdminIcon name="chevron" size={13} />
                    </button>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={6} style={{ textAlign: 'center', padding: 24, color: 'var(--muted)' }}>
                    No incidents in this view.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </Panel>
      </div>

      <div className="gap-top split">
        <Panel title="Shift handover" subtitle="Recent operational actions from notice audit log">
          <div className="panel-body">
            <div className="history">
              {handoverEvents.map((evt) => (
                <div key={evt.id} className="event">
                  <i />
                  <div>
                    <strong>{evt.noticeId} · {evt.action.replace(/_/g, ' ')}</strong>
                    <small>{evt.actorName} · {evt.actorRole}</small>
                  </div>
                  <small>{formatIstClock(evt.timestamp)}</small>
                </div>
              ))}
            </div>
          </div>
        </Panel>

        <Panel
          title="Published alerts"
          subtitle="Rider communication active now"
          action={
            <button type="button" className="link" onClick={() => navigate('notices')}>
              All notices <AdminIcon name="chevron" size={13} />
            </button>
          }
        >
          <div className="panel-body">
            {publishedNotices.length ? (
              publishedNotices.map((n) => (
                <button
                  key={n.id}
                  type="button"
                  className="listrow listrow-btn"
                  onClick={() => navigate('notice-detail', { noticeId: n.id })}
                >
                  <span className="boxicon"><AdminIcon name="bell" size={16} /></span>
                  <div className="grow">
                    <strong>{n.title}</strong>
                    <small>Published at {formatIstDateTime(n.publishedAt || n.updatedAt)}</small>
                  </div>
                  <DotPill tone="good">Active</DotPill>
                </button>
              ))
            ) : (
              <p className="mini muted">No published rider alerts right now.</p>
            )}
          </div>
        </Panel>
      </div>
    </div>
  );
}

export function IncidentDetailScreen({ fleet, catalogue, notices, navigate, initialContext }) {
  const notice = notices.find((n) => n.id === initialContext?.incidentId) || notices[0] || null;
  const primaryRoute = notice?.routes?.[0] || initialContext?.routeQuery || '165';
  const matchedService = useMemo(
    () => catalogue.services.find((s) => s.number === primaryRoute) || null,
    [catalogue.services, primaryRoute]
  );
  const reportingOnRoute = useMemo(
    () => fleet.vehicles.filter((v) => v.routeNumber === primaryRoute),
    [fleet.vehicles, primaryRoute]
  );

  return (
    <div>
      <PageHead
        title={notice ? notice.title : `Route ${primaryRoute} incident`}
        subtitle={
          notice
            ? `${notice.id} · Detected ${formatIstDateTime(notice.createdAt)} · ${notice.direction || notice.operator}`
            : 'Corridor operational investigation'
        }
        actions={
          <>
            <button type="button" className="btn" onClick={() => navigate('incidents')}>
              <AdminIcon name="arrow" size={14} /> Incident queue
            </button>
            <button
              type="button"
              className="btn primary"
              onClick={() =>
                notice
                  ? navigate('notice-draft', { noticeId: notice.id, fromIncident: true, incidentId: notice.id })
                  : navigate('notice-draft', { prefillRoute: primaryRoute, fromIncident: true })
              }
            >
              <AdminIcon name="edit" size={14} /> Draft rider alert
            </button>
          </>
        }
      />

      <div className="focus-banner spread">
        <div>
          <small className="up muted">
            {fleet.status === 'healthy' ? `${reportingOnRoute.length} live buses reporting on Route ${primaryRoute}` : `Live feed ${fleet.status}`}
          </small>
          <h2>{notice ? notice.title : `Service investigation · Route ${primaryRoute}`}</h2>
          <p className="muted">{notice?.body || 'Verify affected direction and stop scope before publishing a rider alert.'}</p>
        </div>
        {severityPill(notice?.severity || 'high')}
      </div>

      <div className="gap-top split narrow">
        <div className="stack">
          <Panel
            title="Affected corridor"
            subtitle={matchedService ? `${matchedService.from} → ${matchedService.to}` : `Route ${primaryRoute}`}
            foot={
              <>
                <div className="flex">
                  {(notice?.routes?.length ? notice.routes : [primaryRoute]).map((r) => (
                    <RouteBadge key={r} number={r} onClick={() => navigate('route', { routeQuery: r })} />
                  ))}
                </div>
                <button type="button" className="link" onClick={() => navigate('route', { routeQuery: primaryRoute })}>
                  Route performance <AdminIcon name="chevron" size={13} />
                </button>
              </>
            }
          >
            <div className="panel-body">
              <Pune3DMap
                activeRoute={
                  matchedService
                    ? { legs: [{ mode: matchedService.mode === 'bus' ? 'bus' : matchedService.mode, coords: matchedService.stops.map((s) => s.coords) }] }
                    : null
                }
                liveBuses={matchedService ? [] : reportingOnRoute}
                height="270px"
                compact
              />
            </div>
          </Panel>

          <Panel title="Stop impacts" subtitle="Before publishing, confirm affected direction and stop scope.">
            <table className="table green">
              <thead>
                <tr>
                  <th>Stop</th>
                  <th>Scope</th>
                  <th>Evidence</th>
                </tr>
              </thead>
              <tbody>
                {(matchedService?.stops?.slice(0, 6) || []).map((st, idx) => (
                  <tr key={st.id + idx}>
                    <td>
                      <strong>{st.name}</strong>
                      <small>{notice?.direction || matchedService?.to}</small>
                    </td>
                    <td>{idx === 0 ? 'Origin / boarding' : idx === matchedService.stops.length - 1 ? 'Terminus' : 'En route'}</td>
                    <td>
                      {reportingOnRoute.length > 0 ? (
                        <DotPill tone="good">Live fleet</DotPill>
                      ) : (
                        <Pill tone="neutral" mark="○">Catalogue only</Pill>
                      )}
                    </td>
                  </tr>
                ))}
                {!matchedService && (
                  <tr>
                    <td colSpan={3} style={{ padding: 18, color: 'var(--muted)' }}>
                      Select a route in Routes & stops to inspect stop-level impacts.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </Panel>
        </div>

        <div className="stack">
          <Panel title="Incident ownership" subtitle="Operational handoff">
            <div className="panel-body">
              <KvList
                pairs={[
                  ['Owner', notice?.createdBy?.name || 'Nisha Kulkarni'],
                  ['Status', notice ? notice.state.replace(/_/g, ' ') : 'Investigating'],
                  ['Updated', notice ? formatIstDateTime(notice.updatedAt) : formatIstClock(Date.now())],
                  ['Rider alert', notice?.state === 'published' ? 'Published' : 'Draft / Pending']
                ]}
              />
            </div>
          </Panel>

          <Panel title="Activity" subtitle="Most recent first">
            <div className="panel-body">
              <div className="history">
                {(notice?.auditLog || []).map((evt) => (
                  <div key={evt.id} className="event">
                    <i />
                    <div>
                      <strong>{evt.action.replace(/_/g, ' ')}</strong>
                      <small>{evt.actorName} · {evt.note}</small>
                    </div>
                    <small>{formatIstClock(evt.timestamp)}</small>
                  </div>
                ))}
              </div>
            </div>
          </Panel>

          <Panel title="Next action" subtitle="Service desk">
            <div className="panel-body">
              <NoticeBox icon="info">
                Use the verified route and direction scope in the rider notice.
              </NoticeBox>
              <div className="actions field-space">
                <button
                  type="button"
                  className="btn primary"
                  onClick={() =>
                    notice
                      ? navigate('notice-draft', { noticeId: notice.id, fromIncident: true, incidentId: notice.id })
                      : navigate('notice-draft', { prefillRoute: primaryRoute, fromIncident: true })
                  }
                >
                  <AdminIcon name="edit" size={14} /> Draft rider alert
                </button>
                <button type="button" className="btn" onClick={() => navigate('feeds')}>
                  <AdminIcon name="wifi" size={14} /> Data health
                </button>
              </div>
            </div>
          </Panel>
        </div>
      </div>
    </div>
  );
}
