import { useMemo, useState } from 'react';
import { AdminIcon } from './AdminIcons.jsx';
import { Pune3DMap } from '../components/Pune3DMap.jsx';
import { BarLine, KvList, NoticeBox, PageHead, Panel, Pill, RouteBadge, StatTile } from './ui.jsx';
import { PLACES } from '../data/puneTransitData.js';
import { buildPlans } from '../features/rider/model.js';

export function CommutePlannerScreen({ catalogue, navigate, initialContext }) {
  const [fromId, setFromId] = useState(initialContext?.fromId || 'shivajinagar');
  const [toId, setToId] = useState(initialContext?.toId || 'eon');
  const [maxWalkMin, setMaxWalkMin] = useState('12');
  const [feederHeadway, setFeederHeadway] = useState('10');

  const placeList = useMemo(() => {
    const map = new Map(PLACES.map((p) => [p.id, p]));
    if (initialContext?.fromStop?.id && !map.has(initialContext.fromStop.id)) {
      map.set(initialContext.fromStop.id, initialContext.fromStop);
    }
    if (initialContext?.toStop?.id && !map.has(initialContext.toStop.id)) {
      map.set(initialContext.toStop.id, initialContext.toStop);
    }
    return [...map.values()];
  }, [initialContext]);

  const fromPlace = placeList.find((p) => p.id === fromId) || placeList[0];
  const toPlace = placeList.find((p) => p.id === toId) || placeList[1];

  const plans = useMemo(() => buildPlans(fromPlace, toPlace, catalogue.services), [fromPlace, toPlace, catalogue.services]);
  const [selectedPlanId, setSelectedPlanId] = useState('');
  const activePlan = plans.find((p) => p.id === selectedPlanId) || plans[0] || null;

  return (
    <div>
      <PageHead
        title="Commute planner"
        subtitle="Test real local transit routing across PMPML and Pune Metro or open a modeled feeder comparison."
        actions={
          <>
            <button type="button" className="btn" onClick={() => navigate('access')}>
              <AdminIcon name="walk" size={14} /> Access & equity
            </button>
            <button
              type="button"
              className="btn primary"
              onClick={() => navigate('compare', { fromPlace, toPlace, feederHeadway: Number(feederHeadway) })}
            >
              Compare scenarios <AdminIcon name="forward" size={14} />
            </button>
          </>
        }
      />

      <div className="split form">
        <div className="stack">
          <Panel
            title="Corridor query"
            subtitle={`Uses ${catalogue.source} catalogue + local multi-modal planner`}
            foot={
              <>
                <span className="mini muted">{plans.length} itinerary option(s) generated</span>
                <button
                  type="button"
                  className="btn primary"
                  onClick={() => navigate('compare', { fromPlace, toPlace, feederHeadway: Number(feederHeadway) })}
                >
                  Compare scenarios <AdminIcon name="forward" size={14} />
                </button>
              </>
            }
          >
            <div className="panel-body">
              <div className="field-grid">
                <label className="form-field">
                  Origin
                  <select value={fromId} onChange={(e) => { setFromId(e.target.value); setSelectedPlanId(''); }}>
                    {placeList.map((p) => (
                      <option key={p.id} value={p.id}>{p.name}{p.area ? ` · ${p.area}` : ''}</option>
                    ))}
                  </select>
                </label>
                <label className="form-field">
                  Destination
                  <select value={toId} onChange={(e) => { setToId(e.target.value); setSelectedPlanId(''); }}>
                    {placeList.map((p) => (
                      <option key={p.id} value={p.id}>{p.name}{p.area ? ` · ${p.area}` : ''}</option>
                    ))}
                  </select>
                </label>
                <label className="form-field">
                  Max walk filter (display)
                  <select value={maxWalkMin} onChange={(e) => setMaxWalkMin(e.target.value)}>
                    <option value="8">Up to 8 minutes</option>
                    <option value="12">Up to 12 minutes</option>
                    <option value="20">Up to 20 minutes</option>
                  </select>
                </label>
                <label className="form-field">
                  Scenario B feeder headway
                  <select value={feederHeadway} onChange={(e) => setFeederHeadway(e.target.value)}>
                    <option value="6">Every 6 minutes (high frequency)</option>
                    <option value="10">Every 10 minutes (proposed)</option>
                    <option value="15">Every 15 minutes</option>
                  </select>
                </label>
              </div>

              <div className="divider" />
              <h2 className="heading">Generated transit options</h2>
              <div className="field-space">
                {plans.length ? (
                  <table className="table">
                    <thead>
                      <tr>
                        <th>Mode</th>
                        <th>Est. duration</th>
                        <th>Walk</th>
                        <th>Fare</th>
                        <th>Inspect</th>
                      </tr>
                    </thead>
                    <tbody>
                      {plans.map((p) => (
                        <tr
                          key={p.id}
                          className={`clickable ${p.id === activePlan?.id ? 'selected' : ''}`}
                          onClick={() => setSelectedPlanId(p.id)}
                        >
                          <td>
                            <strong>{p.modeLabel}</strong>
                            <small>{p.summary}</small>
                          </td>
                          <td><strong>{p.durationMin} min</strong></td>
                          <td>{p.walkMin} min</td>
                          <td>{p.fareText}</td>
                          <td>
                            {p.legs.find((l) => l.routeNumber)?.routeNumber ? (
                              <button
                                type="button"
                                className="link"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  navigate('routes', { routeQuery: p.legs.find((l) => l.routeNumber).routeNumber });
                                }}
                              >
                                Route <AdminIcon name="chevron" size={12} />
                              </button>
                            ) : (
                              <span className="muted">Demo</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                ) : (
                  <NoticeBox icon="info">
                    Choose two distinct stops at least 25 m apart to compute transit options.
                  </NoticeBox>
                )}
              </div>
            </div>
          </Panel>
        </div>

        <div className="stack">
          <Panel title="Route geometry" subtitle={`${fromPlace?.name} → ${toPlace?.name}`}>
            <div className="panel-body">
              <Pune3DMap activeRoute={activePlan} height="240px" compact />
            </div>
          </Panel>

          <Panel title="Selected itinerary legs" subtitle={activePlan ? activePlan.modeLabel : 'Select a route'}>
            <div className="panel-body">
              {activePlan ? (
                activePlan.legs.map((leg, i) => (
                  <div key={i} className="listrow">
                    <span className="boxicon">
                      <AdminIcon name={leg.mode === 'bus' ? 'bus' : leg.mode === 'walk' ? 'walk' : 'route'} size={15} />
                    </span>
                    <div className="grow">
                      <strong>{leg.title}</strong>
                      <small>{leg.detail}</small>
                    </div>
                    {leg.routeNumber && (
                      <RouteBadge
                        number={leg.routeNumber}
                        onClick={() => navigate('routes', { routeQuery: leg.routeNumber })}
                      />
                    )}
                  </div>
                ))
              ) : (
                <p className="mini muted">No itinerary selected.</p>
              )}
            </div>
          </Panel>
        </div>
      </div>
    </div>
  );
}

export function ScenarioCompareScreen({ navigate, initialContext }) {
  const fromName = initialContext?.fromPlace?.name || 'Shivajinagar';
  const toName = initialContext?.toPlace?.name || 'EON IT Park';
  const feederMin = initialContext?.feederHeadway || 10;
  const baselineMin = 52;
  const modeledMedian = feederMin <= 6 ? 43 : feederMin <= 10 ? 46 : 49;
  const delta = modeledMedian - baselineMin;

  return (
    <div>
      <PageHead
        title="Scenario comparison"
        subtitle={`${fromName} → ${toName} · Modeled feeder sensitivity estimate.`}
        actions={
          <>
            <button type="button" className="btn" onClick={() => navigate('planner')}>
              <AdminIcon name="arrow" size={14} /> Edit commute brief
            </button>
            <button type="button" className="btn primary" onClick={() => navigate('reports')}>
              <AdminIcon name="download" size={14} /> Open reports
            </button>
          </>
        }
      />

      <div style={{ marginBottom: 12 }}>
        <NoticeBox tone="warn" icon="info">
          <strong>Illustrative planning model.</strong> Travel-time distributions below are modeled planning fixtures for operator scenario review, not live observed passenger telemetry.
        </NoticeBox>
      </div>

      <div className="focus-banner spread">
        <div>
          <small className="up muted">Modeled result · Scenario B ({feederMin}-min feeder)</small>
          <h2>{Math.abs(delta)} minutes faster at the median</h2>
          <p className="muted">
            Comparing published timetable baseline against a {feederMin}-minute Ramwadi feeder connection.
          </p>
        </div>
        <Pill tone="lime" mark="◇">Estimated</Pill>
      </div>

      <div className="gap-top">
        <Panel title="Outcome comparison" subtitle="Baseline vs proposed feeder frequency">
          <table className="table airy">
            <thead>
              <tr>
                <th>Measure</th>
                <th>A · Baseline</th>
                <th>B · {feederMin}-min feeder</th>
                <th>Change</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td><strong>Median journey</strong><small>50th percentile modeled</small></td>
                <td>{baselineMin} min</td>
                <td>{modeledMedian} min</td>
                <td><Pill tone="good">{delta} min</Pill></td>
              </tr>
              <tr>
                <td><strong>P90 journey</strong><small>90th percentile modeled</small></td>
                <td>71 min</td>
                <td>{modeledMedian + 14} min</td>
                <td><Pill tone="good">{modeledMedian + 14 - 71} min</Pill></td>
              </tr>
              <tr>
                <td><strong>Additional peak vehicles</strong><small>Relative to baseline</small></td>
                <td>—</td>
                <td>{feederMin <= 6 ? '5' : feederMin <= 10 ? '3' : '2'}</td>
                <td><Pill tone="warn">+{feederMin <= 6 ? 5 : feederMin <= 10 ? 3 : 2} buses</Pill></td>
              </tr>
            </tbody>
          </table>
        </Panel>
      </div>

      <div className="gap-top split">
        <Panel title="Time budget breakdown" subtitle="Modeled Scenario B components" action={<Pill tone="violet" mark="◇">Modeled</Pill>}>
          <div className="panel-body">
            <BarLine label="Walk and access" value="10 min" pct={28} />
            <BarLine label="Metro and bus" value="25 min" pct={70} />
            <BarLine label="Wait and transfer" value={`${modeledMedian - 35} min`} pct={32} color="#2f8f8f" />
          </div>
        </Panel>
        <Panel title="Connected operational views" subtitle="Inspect real underlying routes">
          <div className="panel-body">
            <div className="actions">
              <button type="button" className="btn" onClick={() => navigate('routes', { routeQuery: '167' })}>
                Inspect Route 167 stops
              </button>
              <button type="button" className="btn" onClick={() => navigate('routes', { routeQuery: '165' })}>
                Inspect Route 165 stops
              </button>
              <button type="button" className="btn" onClick={() => navigate('access')}>
                Access & equity
              </button>
            </div>
          </div>
        </Panel>
      </div>
    </div>
  );
}

const ZONES = ['Shivajinagar', 'Viman Nagar', 'Kharadi', 'Hadapsar', 'Wagholi'];
const OD_MATRIX = [
  [null, 620, 990, 420, 125],
  [540, null, 1120, 260, 170],
  [700, 920, null, 780, 420],
  [410, 340, 980, null, 215],
  ['suppressed', 190, 870, 230, null]
];

export function CityMovementScreen({ navigate }) {
  const [period, setPeriod] = useState('Weekday AM');

  return (
    <div>
      <PageHead
        title="City movement"
        subtitle="Aggregate origin–destination planning fixtures for Pune transit corridors."
        actions={
          <>
            <button type="button" className="btn" onClick={() => navigate('access')}>
              <AdminIcon name="walk" size={14} /> Access & equity
            </button>
            <button type="button" className="btn primary" onClick={() => navigate('planner')}>
              <AdminIcon name="route" size={14} /> Test in planner
            </button>
          </>
        }
      />

      <div style={{ marginBottom: 12 }}>
        <NoticeBox tone="warn" icon="info">
          <strong>Illustrative planning fixture.</strong> Origin–destination flow counts are demonstration data until automated fare-validation / ridership ingestion is configured.
        </NoticeBox>
      </div>

      <div className="grid four">
        <StatTile dark title="Modeled journeys" value={period === 'Weekday AM' ? '33.8k' : '94.2k'} icon="users" sub="Illustrative zone estimate" tag={<Pill tone="lime" mark="◇">Fixture</Pill>} />
        <StatTile title="Largest corridor" value="1,120" icon="route" sub="Viman Nagar → Kharadi" tag={<Pill tone="neutral">{period}</Pill>} />
        <StatTile title="Transfer share" value="26" unit="%" icon="swap" sub="Within modeled sample" tag={<Pill tone="violet" mark="◇">Derived</Pill>} />
        <StatTile title="Analyzed zones" value="5" icon="map" sub="Privacy threshold ≥ 20 trips" tag={<Pill tone="neutral">Aggregated</Pill>} />
      </div>

      <div className="gap-top split narrow">
        <Panel
          title="Origin–destination matrix"
          subtitle="Click any corridor below to inspect real routes serving it"
          action={
            <div className="tabs">
              {['Weekday AM', 'All day'].map((p) => (
                <button key={p} type="button" className={`tab ${period === p ? 'on' : ''}`} onClick={() => setPeriod(p)}>
                  {p}
                </button>
              ))}
            </div>
          }
        >
          <div className="panel-body">
            <table className="od-heat">
              <thead>
                <tr>
                  <th>Origin ↓ / Dest →</th>
                  {ZONES.map((z) => <th key={z}>{z}</th>)}
                </tr>
              </thead>
              <tbody>
                {OD_MATRIX.map((row, i) => (
                  <tr key={ZONES[i]}>
                    <th>{ZONES[i]}</th>
                    {row.map((val, j) => {
                      const scaled = typeof val === 'number' && period === 'All day' ? Math.round(val * 2.6) : val;
                      const level = val === null || val === 'suppressed' ? 0 : val < 260 ? 1 : val < 600 ? 2 : val < 920 ? 3 : 4;
                      return (
                        <td key={j} className={`level-${level}`}>
                          {scaled === null ? '—' : scaled === 'suppressed' ? 'Supp.' : scaled.toLocaleString('en-IN')}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>

        <Panel title="Top corridors" subtitle="Jump to live operations for these corridors">
          <div className="panel-body">
            {[
              ['Viman Nagar → Kharadi', '1,120 modeled trips', '167'],
              ['Shivajinagar → Kharadi', '990 modeled trips', '165'],
              ['Hadapsar → Kharadi', '980 modeled trips', '149'],
              ['Shivajinagar → Swargate', '700 modeled trips', '2']
            ].map(([corridor, desc, routeNo]) => (
              <button
                key={corridor}
                type="button"
                className="listrow listrow-btn"
                onClick={() => navigate('routes', { routeQuery: routeNo })}
              >
                <RouteBadge number={routeNo} />
                <div className="grow">
                  <strong>{corridor}</strong>
                  <small>{desc}</small>
                </div>
                <span className="link">Route <AdminIcon name="chevron" size={12} /></span>
              </button>
            ))}
          </div>
        </Panel>
      </div>
    </div>
  );
}

export function AccessEquityScreen({ navigate }) {
  const [walkTarget, setWalkTarget] = useState('10');

  const bars = walkTarget === '10'
    ? [
        ['Shivajinagar', 88],
        ['Viman Nagar', 79],
        ['Kharadi', 73],
        ['Hadapsar', 62],
        ['Wagholi', 49]
      ]
    : [
        ['Shivajinagar', 95],
        ['Viman Nagar', 90],
        ['Kharadi', 85],
        ['Hadapsar', 77],
        ['Wagholi', 64]
      ];

  const equityZones = useMemo(() => {
    const scale = walkTarget === '10' ? 1 : 1.38;
    return [
      {
        id: 'shiv',
        name: 'Shivajinagar',
        coords: [73.8475, 18.5322],
        radiusKm: 1.25 * scale,
        badge: `Shivajinagar · ${walkTarget === '10' ? '88%' : '95%'}`,
        badgeTone: 'dark',
        badgeOffset: [0, -26]
      },
      { id: 'yerawada', name: 'Yerawada', coords: [73.8907, 18.5469], radiusKm: 1.0 * scale },
      { id: 'viman', name: 'Viman Nagar', coords: [73.9171, 18.5621], radiusKm: 1.05 * scale },
      { id: 'ramwadi', name: 'Ramwadi', coords: [73.9136, 18.5529], radiusKm: 0.95 * scale },
      { id: 'kharadi', name: 'Kharadi', coords: [73.9412, 18.5535], radiusKm: 1.05 * scale },
      {
        id: 'hadapsar',
        name: 'Hadapsar',
        coords: [73.9260, 18.5020],
        radiusKm: 1.2 * scale,
        badge: `Hadapsar · ${walkTarget === '10' ? '62%' : '77%'}`,
        badgeTone: 'light',
        badgeOffset: [0, 22]
      },
      {
        id: 'wagholi',
        name: 'Wagholi',
        coords: [73.9780, 18.5780],
        radiusKm: 0.95 * scale,
        review: true,
        badge: 'Wagholi · review',
        badgeTone: 'warn',
        badgeOffset: [0, -28]
      }
    ];
  }, [walkTarget]);

  return (
    <div>
      <PageHead
        title="Access and equity"
        subtitle="Compare who can reach frequent public transport within a short walk."
        actions={
          <>
            <button type="button" className="btn" onClick={() => navigate('movement')}>
              <AdminIcon name="map" size={14} /> Open city movement
            </button>
            <button type="button" className="btn primary" onClick={() => navigate('planner')}>
              <AdminIcon name="route" size={14} /> Model a commute
            </button>
          </>
        }
      />

      <div className="grid four">
        <StatTile dark title="Residents within target" value={walkTarget === '10' ? '72' : '84'} unit="%" icon="users" sub="Of residents in study area" tag={<Pill tone="lime" mark="◇">Estimated</Pill>} />
        <StatTile title="Residents outside target" value={walkTarget === '10' ? '342k' : '195k'} icon="walk" sub="Study area population estimate" tag={<Pill tone="neutral">Planning estimate</Pill>} />
        <StatTile title="Lowest coverage" value={walkTarget === '10' ? '49' : '64'} unit="%" icon="pin" sub="Wagholi study zone" tag={<Pill tone="warn" mark="▲">Priority review</Pill>} />
        <StatTile title="Access target" value={walkTarget} unit="min" icon="clock" sub="Walking time to qualifying stops" tag={<Pill tone="neutral">AM peak</Pill>} />
      </div>

      <div className="gap-top split narrow">
        <Panel
          title="Frequent transit access"
          subtitle="Illustrative access areas · selected period and access target"
          action={<Pill tone="violet" mark="◇">Modeled</Pill>}
          foot={
            <div className="legend">
              <span><i style={{ '--key': '#8fc59c' }} /> Qualifying access area</span>
              <span><i style={{ '--key': '#d5af76' }} /> Review area</span>
              <span><i style={{ '--key': '#337756' }} className="circle" /> Boarding point</span>
            </div>
          }
        >
          <div className="panel-body">
            <div style={{ position: 'relative' }}>
              <div className="map-overlay-top">
                {[['10', '10-min walk'], ['15', '15-min walk']].map(([id, lbl]) => (
                  <button
                    key={id}
                    type="button"
                    className={`tab ${walkTarget === id ? 'on' : ''}`}
                    onClick={() => setWalkTarget(id)}
                  >
                    {lbl}
                  </button>
                ))}
              </div>
              <Pune3DMap
                equityZones={equityZones}
                initialFlat
                modeFilter="metro"
                height="430px"
              />
            </div>
          </div>
        </Panel>

        <div className="stack">
          <Panel
            title="Coverage by zone"
            subtitle="Share of residents within the access target"
          >
            <div className="panel-body">
              {bars.map(([name, pct]) => (
                <BarLine
                  key={name}
                  label={name}
                  value={`${pct}%`}
                  pct={pct}
                  color={pct < 55 ? '#b27b48' : undefined}
                />
              ))}
            </div>
          </Panel>

          <Panel title="Method for this example" subtitle="Walk network and scheduled frequency">
            <div className="panel-body">
              <KvList
                pairs={[
                  ['Walking time', `Up to ${walkTarget} min`],
                  ['Qualifying service', 'At least every 15 min'],
                  ['Service window', 'Weekdays 08:00–10:00'],
                  ['Population denominator', 'Residents in study zones']
                ]}
              />
              <div className="divider" />
              <NoticeBox icon="info">
                Step-free access is a separate filter. Missing records remain unknown.
              </NoticeBox>
            </div>
          </Panel>
        </div>
      </div>
    </div>
  );
}
