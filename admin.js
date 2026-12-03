const pages = [];
const add = (id,title,group,html) => pages.push({id,title,group,html});
const R = (id) => 'index.html?screen='+id;
const ext = (href,t) => '<a class="link" href="'+href+'">'+t+icon('forward',13)+'</a>';
const link = (label,id,i='chevron') => '<a class="link" href="'+R(id)+'">'+label+(i?icon(i):'')+'</a>';
const button = (t,id,cls='',i='') => id?'<a class="btn '+cls+'" href="'+R(id)+'">'+(i?icon(i):'')+t+'</a>':
  '<span class="btn '+cls+'">'+(i?icon(i):'')+t+'</span>';
const brand = (large=false) => '<span class="brandmark '+(large?'large':'')+'">'+icon('brand',large?32:24)+'</span>';
const box = (i,dark=false) => '<span class="boxicon '+(dark?'dark':'')+'">'+icon(i)+'</span>';
const item = (a,sub='',end='',i='') => '<div class="listrow">'+(i?box(i):'')+'<div class="grow"><strong>'+a+'</strong>'+(sub?'<small>'+sub+'</small>':'')+'</div>'+end+'</div>';
const pill = (t,cls='neutral',shape='') => '<span class="pill '+cls+'">'+(shape?'<span class="mark">'+shape+'</span>':'')+t+'</span>';
const dot = (t,cls='good') => '<span class="pill '+cls+'"><i class="dot"></i>'+t+'</span>';
const route = (t,cls='') => '<span class="route-badge '+cls+'">'+t+'</span>';
const title = (t,d='',actions='',eye='') => '<div class="pagehead"><div>'+(eye?'<p class="up eyebrow">'+eye+'</p>':'')+'<h1>'+t+'</h1>'+(d?'<p>'+d+'</p>':'')+'</div>'+(actions?'<div class="actions">'+actions+'</div>':'')+'</div>';
const head = (t,d='',action='') => '<header class="panel-head"><div><h2>'+t+'</h2>'+(d?'<p>'+d+'</p>':'')+'</div>'+action+'</header>';
const panel = (t,d,html,act='',foot='',cls='') => '<section class="panel flush '+cls+'">'+head(t,d,act)+html+(foot?'<footer class="panel-foot">'+foot+'</footer>':'')+'</section>';
const content = html => '<div class="panel-body">'+html+'</div>';
const section = (html,cls='') => '<div class="panel contents '+cls+'">'+html+'</div>';
const stack = (...panels) => '<div class="stack">'+panels.join('')+'</div>';
const split = (a,b,cls='') => '<div class="split '+cls+'">'+a+b+'</div>';
const grid = (n,html,cls='') => '<div class="grid '+n+' '+cls+'">'+html+'</div>';
const stat = (t,v,x,i,tag='',cls='') => '<div class="tile '+cls+'"><div class="tile-top">'+t+box(i,cls==='dark')+'</div><div class="tile-value">'+v+'</div><div class="tile-foot"><span>'+x+'</span>'+tag+'</div></div>';
const tabs = (items,selected) => '<div class="tabs">'+items.map(t=>'<span class="tab '+(t===selected?'on':'')+'">'+t+'</span>').join('')+'</div>';
const legend = (items) => '<div class="legend">'+items.map(([name,color,shape])=>'<span><i style="--key:'+color+'" class="'+(shape||'')+'"></i>'+name+'</span>').join('')+'</div>';
const field = (label,val,hint='') => '<label class="form-field">'+label+'<div>'+val+'</div>'+(hint?'<small>'+hint+'</small>':'')+'</label>';
const input = (label,val) => '<label class="form-field">'+label+'<input readonly value="'+val+'"></label>';
const textArea = (label,val) => '<label class="form-field">'+label+'<textarea readonly>'+val+'</textarea></label>';
const fieldGrid = (fields) => '<div class="field-grid">'+fields.join('')+'</div>';
const notice = (text,cls='',i='info') => '<div class="notice '+cls+'">'+icon(i)+text+'</div>';
const mini = (text) => '<span class="mini muted">'+text+'</span>';
const list = (pairs) => pairs.map(([k,v])=>'<div class="kv"><span>'+k+'</span><strong>'+v+'</strong></div>').join('');
const table = (cols,rows,cls='') => '<table class="table '+cls+'"><thead><tr>'+cols.map(t=>'<th scope="col">'+t+'</th>').join('')+'</tr></thead><tbody>'+rows.map(row=>'<tr'+(row[0]?.selected?' class="selected"':'')+'>'+row.map(t=>'<td>'+(typeof t==='object'?t.content:t)+'</td>').join('')+'</tr>').join('')+'</tbody></table>';
const named = (a,b) => '<strong>'+a+'</strong><small>'+b+'</small>';
const timeline = (points) => '<div class="timeline">'+points.map(([name,label,isWarn])=>'<div class="stop"><i class="'+(isWarn?'warn':'')+'"></i><span>'+name+'</span><small>'+label+'</small></div>').join('')+'</div>';
const history = (entries) => '<div class="history">'+entries.map(([a,b,c])=>'<div class="event"><i></i><div><strong>'+a+'</strong><small>'+b+'</small></div><small>'+c+'</small></div>').join('')+'</div>';
const progress = (on) => '<div class="progression">'+['Draft alert','Review and publish','Published'].map((t,i)=>'<span class="'+(on===i?'on':'')+'">'+t+'</span>').join(icon('chevron'))+'</div>';
const map = (type,cls='',filters='') => '<div class="map map-area '+cls+'"><canvas data-map="'+type+'" role="img" aria-label="Illustrative '+type+' view over a Pune basemap"></canvas>'+(filters?'<div class="map-overlay-top">'+filters+'</div>':'')+'<div class="map-tools" aria-hidden="true"><b>+</b><b>−</b><b>◎</b></div><small class="map-credit">© OpenMapTiles · © OpenStreetMap contributors</small></div>';
const notes = (strong,sub) => '<div class="note-section"><strong>'+strong+'</strong><small>'+sub+'</small></div>';
function lineChart(series, names, labels, max=18, suffix='', height=136) {
  const w=690,h=height,left=32,right=14,top=11,bottom=23;
  const yy=(v)=>top+(h-top-bottom)*(1-v/max);
  const xx=(i,n)=>left+(w-left-right)*i/(n-1);
  const stripes=[0,1,2,3].map(i=>{
    const y=yy(max/3*i);
    const label=(max/3*i).toLocaleString('en-IN',{maximumFractionDigits:1})+suffix;
    return '<line x1="'+left+'" y1="'+y+'" x2="'+(w-right)+'" y2="'+y+'" class="chartrule"/><text x="1" y="'+(y+3)+'">'+label+'</text>';
  }).join('');
  const lines=series.map(({data,color,dash,area},j)=>{
    const line=data.map((v,i)=>(i?'L':'M')+xx(i,data.length).toFixed(1)+','+yy(v).toFixed(1)).join(' ');
    const fill=area?'<path d="'+line+' L'+xx(data.length-1,data.length)+','+(h-bottom)+' L'+left+','+(h-bottom)+' Z" fill="'+color+'" opacity=".1"/>':'';
    return fill+'<path d="'+line+'" fill="none" stroke="'+color+'" stroke-width="'+(j?2:2.8)+'" stroke-linejoin="round" stroke-linecap="round" '+(dash?'stroke-dasharray="5 4"':'')+'/>';
  }).join('');
  const text=labels.map((t,i)=>'<text x="'+xx(i,labels.length)+'" y="'+(h-5)+'" text-anchor="'+(i===0?'start':i===labels.length-1?'end':'middle')+'">'+t+'</text>').join('');
  return '<div class="chart"><svg viewBox="0 0 '+w+' '+h+'" role="img" aria-label="'+names+'">'+stripes+lines+text+'</svg></div>';
}
const bar = (name,v,w,cls='') => '<div class="barline"><span>'+name+'</span><span class="bartrack"><i style="width:'+w+'%;'+(cls?'background:'+cls:'')+'"></i></span><b>'+v+'</b></div>';
const PINE='#1d7254', SOFT='#81ab8e', AMBER='#b27b48', VIOLET='#775a9b', AQUA='#2f8f8f';
const corridor='Ramwadi → Kharadi';
const date='03 Dec, 09:12 IST';
const incident='Nagar Road delay';
const dly=(t='High impact')=>pill(t,'warn','▲');
const capacity = dot('GPS sample');
const incidentList = [
  [named('Nagar Road delay','PP-024 · Ramwadi → Kharadi'),route('165')+' '+route('167'),dly(),'09:04',link('Open','incident')],
  [named('Kharadi stop closure','PP-023 · EON IT Park Gate'),route('167'),pill('Moderate','warn','◆'),'08:51',pill('Queued','neutral') ],
  [named('Missing tracking','PP-022 · Pune Station'),route('2'),pill('Monitoring','neutral','○'),'08:35',link('Inspect','feeds')]
];
const forecastLabels=['08:00','08:15','08:30','08:45','09:00','09:15'];
const headway = (h=146) => lineChart([{data:[8,8.8,7.9,10.2,9.6,11.5,10.7,12,13.6,18,16.8,15.1,14.7,13.1],color:PINE,area:true},{data:[8,8,8,8,8,8,8,8,8,8,8,8,8,8],color:'#829e8b',dash:true}], 'Observed headways rose from 8 to 18 minutes, versus the scheduled 8 minute headway',forecastLabels, 18, 'm',h);
const corridorLegend=legend([['PMPML route',PINE],['Aqua Line',AQUA],['Purple Line',VIOLET],['Fresh fix','#23865d','circle'],['Over target','#c58245','circle']]);

add('overview','Network overview','Operations',
  title('Network overview','Morning peak across the Pune metropolitan region.',
    button('03 Dec · AM peak','reports','','calendar')+button('Open live map','live','primary','map'))+
  grid('four',
    stat('Vehicles with recent GPS','782','of 840 scheduled vehicles','bus',pill('93% coverage','lime'),'dark')+
    stat('Excess passenger wait','2.8<small>min</small>','Frequent routes with sufficient data','clock',dly('+0.6 min'))+
    stat('Open incidents','3','1 high impact','alert',link('View queue','incidents'))+
    stat('Trips operated','91<small>%</small>','Trip coverage 89% · this period','route',pill('Observed','good'))) +
  '<div class="gap-top">'+split(
    panel('Service map','Buses and metro · vehicle fixes as of '+date,content(map('regional','',tabs(['All modes','Bus','Metro'],'All modes'))),link('Expand map','live'),corridorLegend),
    stack(panel('Requires attention','Highest impact first',content(
      item('Nagar Road delay','Routes 165 and 167 · 18 min service gap',dly(),'alert')+
      item('Kharadi stop closure','EON IT Park Gate · temporary boarding point',pill('Moderate','warn','◆'),'pin')+
      item('Missing live fixes','Route 2 · six vehicles','<span class="pill neutral">○ Check feed</span>','offline')),link('Open queue','incidents'))+
    panel('Morning headway','Route 165 · minutes between buses',headway(155),'',legend([['Observed',PINE],['Scheduled','#829e8b']])+link('Route performance','route'))),
    'narrow')+'</div>'+
  '<div class="gap-top">'+panel('Routes to review','Frequent routes with observed headway above plan',table(['Route','Segment','Observed gap','Scheduled','Status'],[
    [route('165'),named('Ramwadi → Kharadi','Nagar Road'),'<strong>18 min</strong>','8 min',link('Investigate','route')],
    [route('167'),named('Chandan Nagar → EON IT Park','Kharadi feeder'),'14 min','10 min',link('Open queue','incidents')],
    [route('2'),named('Shivajinagar → Swargate','City centre'),'—','12 min',link('Missing GPS','feeds')]
  ]))+'</div>');

add('live','Live map','Operations',
  title('Live map','Inspect vehicle position, fix age and stop spacing before escalating.',
    button('Feed health','feeds','','wifi')+button('Filter routes','route','primary','search'))+
  '<div class="notice warn" style="margin-bottom:11px">'+icon('alert')+'<span><b>Partial coverage</b> · Some vehicle fixes are delayed. The live map displays age next to each selected vehicle.</span>'+link('View sources','feeds')+'</div>'+
  split(panel('Vehicle locations','Pune region · sample feed snapshot',content(map('dispatch','big',tabs(['PMPML','Pune Metro','All'],'All'))),
    tabs(['Active only','All fixes'],'Active only'),corridorLegend),
    stack(panel('Selected vehicle','Fleet ID SAMPLE-042 · PMPML',content(
      '<div class="spread">'+route('165')+'<strong class="summary-code">Toward Kharadi</strong>'+dot('42s old')+'</div>'+
      '<div class="divider"></div>'+list([['Last observed','09:11:18 IST'],['Nearest stop','Chandan Nagar'],['Next ETA','09:17 · predicted'],['Headway ahead','18 min observed'],['Vehicle speed','Unavailable']])+
      '<div class="divider"></div>'+notice('Trip prediction is separate from the GPS fix.','')),'',
      link('Route performance','route')+button('Open incident','incident','primary','alert'))+
    panel('Nearby fleet','Route 165 · eastbound vehicles',content(
      item('SAMPLE-042','Chandan Nagar',dot('42s old'),'bus')+item('SAMPLE-108','Ramwadi',dot('68s old'),'bus')+
      item('SAMPLE-338','Last known near Kharadi',pill('4m old','warn','▲'),'offline')))),
    'narrow'));

add('route','Route performance','Operations',
  title('Route 165 performance','Eastbound service pattern · Ramwadi to Kharadi sample segment.',
    button('Back to live map','live','','map')+button('Open related incident','incident','primary','alert'))+
  grid('four',stat('Excess wait','2.8<small>min</small>','Frequent-service riders','clock',dly('+0.6 min'),'dark')+
    stat('Largest observed gap','18<small>min</small>','09:03 · target 8 min','route',pill('Above target','warn','▲'))+
    stat('Trips operated','17 / 19','AM peak · timetable match','bus',pill('Observed','good'))+
    stat('GPS coverage','87<small>%</small>','This pattern and direction','wifi',link('Check sources','feeds')))+
  '<div class="gap-top">'+split(
    panel('Headway at Ramwadi','Observed minutes between vehicles · scheduled headway 8 min',headway(158),pill('AM peak','neutral'),
      legend([['Observed',PINE],['Scheduled','#829e8b']])+mini('Missing trips excluded')),
    panel('Corridor','Selected eastbound section',content(map('selected','mini-map')))+
    '', 'sidebar-wide')+'</div>'+
  '<div class="gap-top">'+split(
    panel('Stop sequence','Scheduled stop order · sample pattern',content(timeline([['Ramwadi','Board'],['Chandan Nagar','09:17 ETA',true],['Kharadi Bypass','Delayed',true],['EON IT Park','Terminus']]))),
    panel('Metric definition','Passenger wait',content(notice('Excess wait is the difference between observed and scheduled expected wait. Coverage determines whether it can be shown.'))))+'</div>');

add('incidents','Incidents','Operations',
  title('Incidents','Prioritize service issues, assign an owner and review rider impact.',button('View live map','live','','map')+button('Open priority incident','incident','primary','alert'))+
  grid('four',stat('Open','3','Current shift','alert',pill('1 priority','warn'),'dark')+stat('Under review','1','Draft awaiting approval','edit')+stat('Published','2','This shift','check')+stat('Resolved','5','This shift','checkcircle'))+
  '<div class="gap-top">'+panel('Active queue','Sorted by rider impact',table(['Incident','Affected routes','Impact','First detected','Action'],incidentList,'airy row-height'),tabs(['Open','Resolved','All'],'Open'))+'</div>'+
  '<div class="gap-top">'+split(
    panel('Shift handover','Next update due at 09:25 IST',content(history([['Review Nagar Road notice','Nisha Kulkarni · dispatcher','09:12'],['Confirm replacement stop','Field team · Kharadi corridor','09:08'],['Check missing Route 2 fixes','Data desk','08:47']]))),
    panel('Published alerts','Rider communication during the current shift',content(
      item('Wadgaon Sheri detour','Published at 08:24 IST',pill('Active','good','●'),'bell')+
      item('Pune Station bay changed','Published at 08:05',pill('Active','good','●'),'pin'))))+'</div>');

add('incident','Incident detail','Operations',
  title('Nagar Road delay','PP-024 · Detected 09:04 IST · East corridor',button('Incident queue','incidents','','arrow')+button('Draft rider alert','draft','primary','edit'))+
  '<div class="focus-banner spread"><div><small class="up muted">Corroborated by GPS</small><h2>18-minute gap at Ramwadi</h2><p class="muted">Scheduled spacing is 8 minutes. Route 167 is also experiencing delays.</p></div>'+dly('High impact')+'</div>'+
  '<div class="gap-top">'+split(
    stack(panel('Affected corridor','Segment under investigation',content(map('incident','medium')),route('165')+' '+route('167')),
      panel('Stop impacts','Before publishing, confirm the affected direction and stop scope.',table(['Stop','Rider impact','Evidence'],[
        [named('Ramwadi','Eastbound'),'+10 min above scheduled gap',pill('Observed','good','●')],
        [named('Kharadi Bypass','Eastbound'),'Longer waits',pill('Estimated','neutral','◇')],
        [named('EON IT Park','Terminus'),'Monitoring',pill('Insufficient data','neutral','○')]
      ]))),
    stack(panel('Incident ownership','Operational handoff',content(list([['Owner','Nisha Kulkarni'],['Status','Investigating'],['Review at','09:25 IST'],['Rider alert','Draft pending']]))),
      panel('Activity','Most recent first',content(history([['Opened for operations review','Nisha added corridor scope','09:12'],['Feeds corroborated gap','Two fresh vehicles · Route 165','09:09'],['Headway crossed target','Detection rule · 15-minute gap','09:04']]))),
      panel('Next action','Service desk',content(notice('Use the verified route and direction scope in the rider notice.')+
        '<div class="actions" style="margin-top:10px">'+button('Draft rider alert','draft','primary','edit')+button('Show feed health','feeds','','wifi')+'</div>'))),
    'narrow')+'</div>');

const phone = (state='Draft') => '<div class="phone-preview"><div class="phone-screen-top"><span>9:12</span><span>● ▮▮</span></div><div class="flex">'+brand()+'<b class="small">Pace Pune</b></div><h3>Service update</h3><div class="phone-preview-card">'+pill(state,state==='Published'?'good':'warn')+'<h3>Delays on Nagar Road</h3><p>Eastbound buses 165 and 167 toward Kharadi are running about 10 minutes late. Allow extra travel time from Ramwadi.</p><div class="btn lime">See affected route →</div></div><div class="phone-home"></div></div>';
const scope = list([['Affected routes','165 and 167'],['Direction','Eastbound'],['Segment','Ramwadi → Kharadi'],['Starts','03 Dec · 09:15 IST'],['Ends','03 Dec · 10:30 IST'],['Next review','09:25 IST'],['Channels','App and web']]);
add('draft','Draft rider alert','Operations',
  title('Draft rider alert','PP-024 · Nagar Road delay',button('Back to incident','incident','','arrow')+button('Continue to review','review','primary','forward'))+
  progress(0)+split(
    panel('Rider message','Write for riders at the affected stops.',content(
      input('Public headline','Delays on Nagar Road')+
      '<div class="field-space">'+textArea('Public message','Eastbound buses 165 and 167 toward Kharadi are running about 10 minutes late. Allow extra travel time from Ramwadi.')+'</div>'+
      '<div class="field-space">'+fieldGrid([field('Effect','Significant delays'),field('Language','English')])+'</div>'+
      '<div class="divider"></div><h2 class="heading">Scope and schedule</h2>'+
      '<div class="field-space">'+fieldGrid([field('Routes',route('165')+' '+route('167')),field('Direction','Eastbound'),
       field('First affected stop','Ramwadi'),field('Last affected stop','Kharadi Bypass'),field('Start','03 Dec · 09:15 IST'),field('End','03 Dec · 10:30 IST')])+'</div>'+
      '<div class="field-space">'+notice('An end time and route direction are required for review.')+'</div>'),'',
      mini('Autosave preview · draft remains internal')+button('Review alert','review','primary','forward')),
    stack(panel('Rider preview','App alert card',content(phone())),
      panel('Publishing settings','Review before sending',content(list([['Channels','App and web'],['Needs approval','Operations lead'],['Public reference','PP-024']])))),
    'form'));

add('review','Review and publish','Operations',
  title('Review and publish','PP-024 · Confirm the audience and timing before sending.',button('Edit alert','draft','','edit')+button('Preview published state','published','primary','check'))+
  progress(1)+split(
    stack(panel('Publication checklist','Ready for an operations lead to review.',content(
      item('Evidence confirmed','GPS shows an 18-minute gap at Ramwadi.',pill('Checked','good','✓'),'checkcircle')+
      item('Audience checked','Routes 165 and 167, eastbound only.',pill('Checked','good','✓'),'checkcircle')+
      item('Expiry set','Rider alert ends at 10:30 IST.',pill('Checked','good','✓'),'clock')+
      item('Review on record','Operations lead approval captured in this sample.',pill('Approved','good','✓'),'user'))),
    panel('Audience and schedule','Summary for approval',content(scope)),
    section(notice('Publishing is shown as a prototype state change.','warn','info')+
      '<div class="actions" style="margin-top:10px">'+button('Back to draft','draft')+button('Preview published state','published','primary','check')+'</div>')),
    panel('Public preview','Rider-facing language',content(phone('Ready for review'))),
    'form'));

add('published','Published alert','Operations',
  title('Published alert','PP-024 · Rider notice for Nagar Road',button('Back to incident','incident','','arrow')+button('Return to queue','incidents','primary','check'))+
  progress(2)+
  notice('<span><b>Published state preview</b> · The sample alert appears in the rider app and web notice list.</span>','good','checkcircle')+
  '<div class="gap-top">'+split(
    stack(panel('Delays on Nagar Road','Publication record · sample',content(scope),pill('Published','good','✓')),
      panel('Audit trail','Dispatch and approval',content(history([['Published on app and web','Nisha Kulkarni · dispatcher','09:15'],['Approved by operations lead','Arjun Shah · reviewer','09:13'],['Draft saved','Nisha Kulkarni','09:12']])))),
    panel('Rider preview','Published state',content(phone('Published'))),
    'form')+'</div>');

const profiles = [
  ['Shivajinagar','EON IT Park','09:00 arrival','Bus + metro'],
  ['Ramwadi Metro','EON IT Park','09:15 arrival','Bus + walk'],
  ['Hadapsar','Kharadi','09:30 arrival','Bus']
];
add('planner','Commute planner','Planning',
  title('Commute planner','Build a public-transport scenario for a representative trip or commuter cohort.',
    button('Access and equity','access','','walk')+button('Compare scenarios','compare','primary','forward'))+
  split(
    stack(panel('Travel brief','Weekday morning commute',content(
      fieldGrid([field('Origin','Shivajinagar'),field('Destination','EON IT Park · Kharadi'),field('Arrive by','09:15 IST'),field('Service window','Weekday AM peak')])+
      '<div class="divider"></div><h2 class="heading">Rider constraints</h2><div class="field-space">'+fieldGrid([field('Modes allowed','Bus, metro and walking'),field('Maximum walk','10 minutes per leg'),
      field('Transfers','One transfer maximum'),field('Accessibility','Step-free transfer preferred')])+'</div>')),
    panel('Scenarios','Keep the same origins, destinations and rider constraints.',content(
      item('A · Published timetable','Existing bus and metro frequency',pill('Baseline','neutral','○'),'calendar')+
      item('B · Metro feeder every 10 min','Proposed frequent connection from Ramwadi',pill('Estimate','violet','◇'),'bus')),'',
      mini('Scenario inputs use the same trip weights.')+button('Compare scenarios','compare','primary','forward'))),
    stack(panel('Commute corridor','Representative trip geography',content(map('commute','mini-map'))),
      panel('Saved commute briefs','Cohort examples',content(profiles.map(([from,to,arr,mode])=>item(from+' → '+to,arr+' · '+mode,'','route')).join(''))),
      section(notice('The scenario models planned frequency, walking and transfer time. Results are planning estimates.'))),
    'form'));

add('compare','Scenario comparison','Planning',
  title('Compare commute scenarios','Shivajinagar → EON IT Park · Same trip cohorts, weekday AM peak.',
    button('Edit commute brief','planner','','arrow')+button('Report preview','reports','primary','download'))+
  '<div class="focus-banner spread"><div><small class="up muted">Modeled result · scenario B</small><h2>6 minutes faster at the median</h2><p class="muted">Feeder frequency is held at 10 minutes. Demand and walking assumptions are shared across both scenarios.</p></div>'+pill('Estimated','lime','◇')+'</div>'+
  '<div class="gap-top">'+panel('Outcome comparison','Minutes and percentage-point changes for the same sample',table([
    'Measure','A · Published timetable','B · 10-min feeder','Change'
  ],[
    [named('Median journey','50th percentile'),'52 min','46 min',pill('−6 min','good')],
    [named('P90 journey','9 in 10 modeled trips are at or below this time'),'71 min','60 min',pill('−11 min','good')],
    [named('Within 60 minutes','Share of modeled commute requests'),'67%','79%',pill('+12 pp','good')],
    [named('Additional peak vehicles','Relative to baseline'),'—','3',pill('+3 buses','warn')]
  ],'airy'))+'</div>'+
  '<div class="gap-top">'+split(
    panel('Time budget','Typical journey components · model output',content(
      bar('Walk and access','10 min',30)+bar('Metro and bus','25 min',75)+bar('Wait and transfer','11 min',33,AQUA)),
    pill('Scenario B','violet')),
    panel('Assumptions','Decision points for planning review',content(
      item('Capacity trade-off','Three additional peak feeders required','', 'bus')+
      item('Access threshold','10-minute walk or less','', 'walk')+
      item('Coverage','1,240 weighted commute requests','', 'users'))))+'</div>');

const zones=['Shivajinagar','Viman Nagar','Kharadi','Hadapsar','Wagholi'];
const od=[
  [null,620,990,420,125],
  [540,null,1120,260,170],
  [700,920,null,780,420],
  [410,340,980,null,215],
  ['suppressed',190,870,230,null]
];
function heatmap(){
  return '<table class="od-heat"><thead><tr><th scope="col">Origin ↓<br>Destination →</th>'+
    zones.map(name=>'<th scope="col">'+name+'</th>').join('')+'</tr></thead><tbody>'+
    od.map((row,i)=>'<tr><th scope="row">'+zones[i]+'</th>'+row.map(v=>'<td class="level-'+(v===null||v==='suppressed'?0:v<260?1:v<600?2:v<920?3:4)+'">'+(v===null?'—':v==='suppressed'?'<abbr title="Hidden below sample threshold">Supp.</abbr>':v.toLocaleString('en-IN'))+'</td>').join('')+'</tr>').join('')+'</tbody></table>';
}
add('movement','City movement','Planning',
  title('City movement','Aggregate origin–destination patterns for transit planning.',button('Access and equity','access','','walk')+button('Report preview','reports','primary','download'))+
  grid('four',stat('Transit journeys','33.8k','Weighted sample estimate','users',pill('Estimated','violet','◇'),'dark')+
    stat('Largest displayed flow','1,120','Viman Nagar → Kharadi','route',pill('AM peak','neutral'))+
    stat('Trips with a transfer','26<small>%</small>','Within the analyzed sample','swap',pill('Derived','violet'))+
    stat('Analyzed zones','5','Displayed origins and destinations','map',pill('Aggregated','neutral')))+
  '<div class="gap-top">'+split(
    panel('Movement corridors','Width represents aggregate trip volume',content(map('movement','medium',tabs(['Weekday AM','All day'],'Weekday AM'))),pill('OD estimate','violet','◇'),
      legend([['Higher volume',PINE],['Lower volume','#a7cdb5'],['Zone centroid','#225c47','circle']])),
    stack(panel('Top connections','Direction matters',content(
      item('Viman Nagar → Kharadi','1,120 modeled trips',pill('Largest','lime'),'route')+
      item('Shivajinagar → Kharadi','990 modeled trips','', 'route')+
      item('Hadapsar → Kharadi','980 modeled trips','', 'route')+
      item('Kharadi → Viman Nagar','920 modeled trips','', 'route'))),
      section(notice('Illustrative privacy rule: hide flows with fewer than 20 trips. The view contains zone totals.',''))),
      'narrow')+'</div>'+
  '<div class="gap-top">'+panel('Origin–destination matrix','Top five zones · weighted trip estimates',content(heatmap()))+'</div>');

add('access','Access and equity','Planning',
  title('Access and equity','Compare who can reach frequent public transport within a short walk.',
    button('Open city movement','movement','','map')+button('Model a commute','planner','primary','route'))+
  grid('four',stat('Residents within target','72<small>%</small>','Of residents in study area','users',pill('Estimated','violet','◇'),'dark')+
    stat('Residents outside target','342k','Study area population estimate','walk',pill('Planning estimate','neutral'))+
    stat('Lowest coverage','49<small>%</small>','Wagholi study zone','pin',pill('Priority review','warn','▲'))+
    stat('Access target','10<small>min</small>','Walking time to qualifying stops','clock',pill('AM peak','neutral')))+
  '<div class="gap-top">'+split(
    panel('Frequent transit access','Illustrative access areas · selected period and access target',content(map('coverage','coverage',tabs(['10-min walk','15-min walk'],'10-min walk'))),
      pill('Modeled','violet','◇'),legend([['Qualifying access area','#8fc59c'],['Review area','#d5af76'],['Boarding point','#337756','circle']])),
    stack(panel('Coverage by zone','Share of residents within the access target',content(
      bar('Shivajinagar','88%',88)+bar('Viman Nagar','79%',79)+bar('Kharadi','73%',73)+bar('Hadapsar','62%',62)+bar('Wagholi','49%',49,AMBER))),
    panel('Method for this example','Walk network and scheduled frequency',content(
      list([['Walking time','Up to 10 min'],['Qualifying service','At least every 15 min'],['Service window','Weekdays 08:00–10:00'],['Population denominator','Residents in study zones']])+
      '<div class="divider"></div>'+notice('Step-free access is a separate filter. Missing records remain unknown.')))),
    'narrow')+'</div>');

add('feeds','Data health','Administration',
  title('Data health','Inspect source freshness, coverage and the effect on operator screens.',
    button('Back to live map','live','','map')+button('View reliability','route','primary','clock'))+
  grid('four',stat('Healthy sources','3 / 5','Sample snapshot · '+date,'wifi',pill('1 stale','warn','▲'),'dark')+
    stat('GPS coverage','93<small>%</small>','782 of 840 scheduled vehicles','bus',pill('Observed','good','●'))+
    stat('Prediction age','138<small>s</small>','Against a 90-second example limit','clock',pill('Stale','warn','▲'))+
    stat('Accessibility records','81<small>%</small>','Stop facilities linked','walk',pill('Partial','neutral','○')))+
  '<div class="gap-top">'+panel('Source inventory','A feed can be reachable while individual records are stale.',table(['Source','Last update','Coverage','Freshness target','State','Impact'],[
    [named('PMPML vehicle fixes','Reclaim City · custom live snapshot'),'09:11:18','93% of scheduled vehicles','90 s target reference',dot('Fresh'),'Vehicle map available'],
    [named('Trip predictions','Sample partner ETA feed'),'09:09:42','81% of eligible trips','90 s target reference',pill('Stale','warn','▲'),'Flag estimated arrivals'],
    [named('Service alerts','Sample agency dataset'),'09:06:22','Two onboarded operators','10 min target reference',dot('Fresh'),'Rider notices available'],
    [named('Scheduled service','Published timetable snapshot'),'02 Dec · 23:45','Five demo service areas','Daily refresh',dot('Fresh'),'Planning baseline available'],
    [named('Stop accessibility','Combined facilities sample'),'29 Nov · 11:10','81% of stop records','Reviewed monthly',pill('Partial','neutral','○'),'Unknown flags in access view']
  ],'airy row-height'),pill('All sources','outlined'))+'</div>'+
  '<div class="gap-top">'+split(
    panel('Degraded state preview','What a dispatcher sees',content(
      notice('<span><b>Trip predictions are stale.</b> Keep GPS positions visible and flag predicted arrivals until the feed recovers.</span>','warn','alert')+
      '<div class="divider"></div>'+link('Open example state','live'))),
    panel('Health rules','Reference defaults',content(
      item('Record age','Freshness is checked at record level, using source timestamp.','','clock')+
      item('Coverage','Low coverage flags sample bias before a metric is compared.','','eye'))))+'</div>');

add('reports','Reports','Administration',
  title('Reports','Review the measures, filters and data lineage before sharing a snapshot.',
    button('Scenario comparison','compare','','route')+button('City movement','movement','primary','map'))+
  split(
    stack(panel('Report preview','Morning operations and planning summary',content(
      '<div class="field-triple">'+field('Date','03 Dec 2026')+field('Time window','08:00–10:00 IST')+field('Area','Pune metropolitan region')+'</div>'+
      '<div class="divider"></div>'+notice('Sample preview. Export controls are shown for design review.')+
      '<div class="field-space"><h2 class="heading">Included views</h2>'+
      item('Network reliability','Headway, excess wait and trip coverage',link('Open view','route'),'clock')+
      item('Service incidents','Open, reviewed and published states',link('Open view','incidents'),'alert')+
      item('Movement and access','Zone-level totals and walking access',link('Open view','movement'),'map')+'</div>'),'',
      mini('Times in IST · measures retain their provenance')+button('Export snapshot',null,'disabled','download')),
    panel('Export status states','Component preview',content('<div class="state-row">'+pill('Ready','good','✓')+pill('Preparing','neutral','○')+pill('Failed · retry','bad','×')+'</div>'))),
    stack(panel('Metric dictionary','How to read the report',content(list([
      ['Observed','Measured in eligible records'],['Estimated','Modeled or predicted'],['Coverage','Eligible records available'],['Suppressed','Hidden below the sample privacy rule']
    ]))), panel('Sharing scope','Report exports contain aggregate metrics.',content(
      item('Audience','Operations and planning team',pill('Internal','neutral'),'users')+
      item('Audit fields','Generated by, date range and source versions','','history')))),
    'form'));

add('roles','Roles and access','Administration',
  title('Roles and access','Separate operational actions from planning and read-only access.',
    button('Review alert flow','review','','ticket')+button('Data health','feeds','primary','wifi'))+
  '<div class="notice">'+icon('lock')+'<span>Sample permission matrix. Publishing needs a reviewer approval and an audit event.</span></div>'+
  '<div class="gap-top">'+panel('Permission matrix','Workspace roles',table(['Role','View operations','Draft notices','Approve and publish','Compare scenarios','View aggregate reports'],[
    [named('Dispatcher','Operations'),'✓','✓','Approval required','—','✓'],
    [named('Operations lead','Operations'),'✓','✓','✓','—','✓'],
    [named('Mobility planner','Planning'),'✓','—','—','✓','✓'],
    [named('Observer','Read only'),'✓','—','—','—','✓']
  ],'airy row-height'),pill('Preview','neutral'))+'</div>'+
  '<div class="gap-top">'+split(
    panel('Team members','Example workspace',content(
      item('Nisha Kulkarni','Dispatcher · AM shift',pill('Active','good','●'),'user')+
      item('Arjun Shah','Operations lead · reviewer',pill('Active','good','●'),'user')+
      item('Devika Patil','Mobility planner',pill('Active','good','●'),'user'))),
    panel('Audit examples','These events belong in an admin activity log.',content(
      history([['Alert scope edited','Nisha · PP-024','09:12'],['Publication approved','Arjun · PP-024','09:13'],['Alert published','Nisha · PP-024','09:15']]))))+'</div>');

const swatches=[['Forest','#16493a'],['Midnight','#102e26'],['Lime','#e0f297'],['Canvas','#edf3ed'],['Card','#fcfefa'],['Ink','#10231b'],['Transit aqua','#2f8f8f'],['Transit purple','#775a9b'],['Sage border','#dce8de'],['Amber','#9c581d'],['Incident','#a04034'],['Muted','#52685c']];
add('kit','UI kit','Design',
  title('Desktop UI kit','Pace Pune typography, components and map conventions.',button('Open workflows','flows','','route')+button('Network overview','overview','primary','home'))+
  '<div class="focus-banner spread"><div class="flex" style="gap:13px">'+brand(true)+'<div><h2>Pace Pune</h2><p class="muted">Mobility workspace · Admin design system</p></div></div><span class="pill lime">Desktop</span></div>'+
  '<div class="gap-top">'+split(
    stack(panel('Color tokens','Base surfaces, actions and operational semantics',content('<div class="kit-colors">'+swatches.map(([t,v])=>'<div class="swatch" style="--tone:'+v+'"><i></i><span><b>'+t+'</b><br>'+v+'</span></div>').join('')+'</div>')),
      panel('Navigation and actions','Levels of emphasis',content(
        '<div class="actions">'+button('Primary action','overview','primary','forward')+button('Secondary action','planner','','calendar')+button('Lime emphasis','review','lime','check')+button('Disabled',null,'disabled')+'</div><div class="divider"></div>'+tabs(['All modes','Bus','Metro'],'Bus')+
        '<div class="divider"></div>'+legend([['PMPML route',PINE],['Aqua Line',AQUA],['Purple Line',VIOLET],['Fresh fix','#23865d','circle']])))),
    stack(panel('Typography','Inter variable · tabular numerals for metrics',content(
      '<div class="type-row"><b style="font-size:36px;letter-spacing:-.06em">Network overview</b><i>36 · Page title</i></div>'+
      '<div class="type-row"><b style="font-size:27px;letter-spacing:-.04em">782</b><i>27 · KPI</i></div>'+
      '<div class="type-row"><b style="font-size:15px">Service map</b><i>15 · Panel title</i></div>'+
      '<div class="type-row"><span style="font-size:12px">Morning peak</span><i>12 · Supporting text</i></div>')),
      panel('Status and provenance','Use both text and shape for critical states',content(
        '<div class="state-row">'+dot('Fresh')+pill('High impact','warn','▲')+pill('Stale','bad','×')+
        pill('Estimated','violet','◇')+pill('Unavailable','neutral','○')+'</div><div class="divider"></div>'+
        notice('<span><b>Partial coverage</b> · Show the source and freshness next to the impact.</span>','warn','alert'))),
      section('<h2 class="heading">Layout tokens</h2><div class="field-space">'+list([['Artboard','1440 × 1000'],['Sidebar','220 px'],['Card radius','15 px'],['Panel gutter','12 px'],['Controls','Inter · 9 px corners']])+'</div>')),
    'sidebar-wide')+'</div>');

const sideGroups=[
  ['OPERATIONS',[['overview','Overview','home'],['live','Live map','map'],['route','Route performance','clock'],['incidents','Incidents','alert','3']]],
  ['PLANNING',[['planner','Commute planner','route'],['movement','City movement','swap'],['access','Access and equity','walk']]],
  ['ADMINISTRATION',[['feeds','Data health','wifi'],['reports','Reports','download'],['roles','Roles and access','lock']]],
  ['DESIGN KIT',[['kit','UI kit','layers'],['flows','Screen flows','route'],['research','Research notes','info']]]
];
const parents={incident:'incidents',draft:'incidents',review:'incidents',published:'incidents',compare:'planner'};
function chrome(page){
  const selected=parents[page.id]||page.id;
  const nav=sideGroups.map(([label,items])=>'<div class="nav-group"><div class="nav-label">'+label+'</div>'+
    items.map(([id,text,i,num])=>'<a class="navlink '+(id===selected?'selected':'')+'" href="'+R(id)+'"'+(id===selected?' aria-current="page"':'')+'>'+icon(i)+text+(num?'<small class="num">'+num+'</small>':'')+'</a>').join('')+'</div>').join('');
  return '<div class="workspace"><aside class="sidebar"><a class="brand" href="'+R('overview')+'">'+brand()+
    '<div><strong>Pace Pune</strong><small>Mobility workspace</small></div></a><nav aria-label="Main navigation">'+nav+'</nav>'+
    '<div class="sidebar-bottom"><a class="workspace-tag" href="'+R('roles')+'"><span class="mini-square">'+icon('user',13)+'</span><span>Nisha Kulkarni<small>Dispatcher · Sample role</small></span></a></div></aside>'+
    '<div class="shell-main"><header class="masthead"><div class="crumb">'+icon('pin',15)+'<b>Pune region</b>'+icon('chevron',11)+'<span>'+page.group+'</span></div><div class="mast-actions">'+
    pill('Illustrative data','outlined')+'<span class="mast-block">'+icon('clock',14)+(page.id==='published'?'03 Dec, 09:16 IST':page.id==='review'?'03 Dec, 09:13 IST':date)+'</span>'+
    '<a class="avatar" href="'+R('roles')+'" aria-label="Workspace role">NK</a></div></header><main class="desk desk-'+page.id+'">'+page.html+'</main></div></div>';
}

function flow(nodes){
  return '<div class="flow-lane">'+nodes.map(([id,i,l,d])=>'<a class="flow-node" href="'+R(id)+'">'+box(i)+'<b>'+l+'</b><small>'+d+'</small></a>').join('')+'</div>';
}
add('flows','Screen flows','Design',
  title('Screen flows','Follow a dispatcher, a commute planner, and a city mobility analyst through the desktop prototype.',button('Read research','research','','info')+button('Open UI kit','kit','primary','layers'))+
  panel('1. Detect a delay and publish a rider update','Dispatcher → operations lead',content(
    flow([
      ['overview','home','Overview','Identify the morning service gap'],
      ['live','map','Live map','Check position age and route'],
      ['route','clock','Route performance','Confirm observed versus scheduled'],
      ['incident','alert','Incident detail','Verify rider impact and scope'],
      ['draft','edit','Draft alert','Write the message and time window'],
      ['review','checkcircle','Review','Approve routes, direction and expiry'],
      ['published','bell','Published','See the public notice and record']
    ])+notice('If observations are stale, the dispatcher checks data health before escalating.', '','wifi')))+
  '<div class="gap-top">'+panel('2. Compare a morning commute','Mobility planner',content(
    flow([
      ['planner','route','Commute planner','Set trip brief, arrival and access needs'],
      ['compare','clock','Scenario comparison','Compare typical and high-percentile travel time'],
      ['access','walk','Access and equity','Check walking access and gaps'],
      ['reports','download','Report preview','Review filters and evidence lineage']
    ])+notice('An increase in peak vehicles stays visible alongside the travel-time improvement.')))+ '</div>'+
  '<div class="gap-top">'+panel('3. Decide which corridor to study','City mobility analyst',content(
    flow([
      ['movement','swap','City movement','Identify large zone-to-zone flows'],
      ['access','walk','Access and equity','Find underserved areas'],
      ['planner','route','Commute planner','Test a feeder option'],
      ['reports','download','Reports','Share a sample aggregate view']
    ])+notice('Small sample cells are suppressed in the illustrated policy. No individual traces are displayed.')))+ '</div>'+
  '<div class="gap-top">'+section('<div class="spread"><div><h2 class="heading">Degraded data path</h2><p class="mini muted">Alert the operator while the rest of the workspace stays usable.</p></div><div class="actions">'+button('Live map','live')+button('Data health','feeds','primary','wifi')+'</div></div>')+'</div>');

const sources=[
  ['GTFS Realtime best practices','https://gtfs.org/documentation/realtime/realtime-best-practices/','Source freshness','Separate GPS fixes, trip predictions and alerts. Show a timestamp and whether the source meets its freshness target.','wifi'],
  ['Transport for London bus performance','https://tfl.gov.uk/forms/14144.aspx','Frequency versus punctuality','Use headway and excess waiting time for frequent services. Show the scheduled baseline and available sample coverage.','clock'],
  ['UK Department for Transport bus open data guide','https://www.gov.uk/government/publications/bus-open-data-implementation-guide/bus-open-data-implementation-guide','Source inventory','Keep timetables, vehicle tracking and fare or service records separate so operators can see exactly what is missing.','layers'],
  ['ITDP Atlas methodology','https://atlas.itdp.org/about/about_methodology.html','Walking access','Show the qualifying service, walking threshold, time window and population denominator with every coverage estimate.','walk'],
  ['Maha Metro Pune regional mobility plan','https://www.punemetrorail.org/download/Presentation-Pune-English%20PR.pdf','Pune context','Use a multimodal planning view that includes buses, metro and walking links, with commute scenarios around Pune corridors.','map']
];
add('research','Research notes','Design',
  title('Research notes','Primary transit operations and mobility-planning references shaped the desktop flows.',button('Open workflows','flows','primary','route'))+
  panel('Research into screen decisions','Source → interface design',content(sources.map(([name,url,t,d,i])=>
    '<div class="dot-rule">'+box(i)+'<div><strong>'+t+'</strong><p>'+d+'</p></div><a class="source-ref" href="'+url+'" target="_blank" rel="noreferrer">'+name+icon('forward',12)+'</a></div>').join('')))+
  '<div class="gap-top">'+split(
    panel('Data labeling','In the prototype',content(list([['Observed','Illustrative GPS-derived measure'],['Estimated','Scenario or aggregate estimate'],['Unavailable','Insufficient or stale records'],['Published','Illustrative alert state']]))),
    panel('Data and map credits','Local design assets',content(
      '<p class="small muted">Maps are rendered with OpenFreeMap vector tiles, OpenMapTiles and OpenStreetMap data. Sample Pune metro geometry comes from Pune Bus Explorer. All displayed counts and case records are illustrative.</p><div class="divider"></div>'+
      '<div class="actions">'+ext('https://openfreemap.org/','OpenFreeMap')+ext('https://www.openstreetmap.org/copyright','OpenStreetMap')+ext('https://maps.reclaim.city/pmpml/','Pune Bus Explorer')+'</div>')))+ '</div>');

async function showScreen(id){
  const active=pages.find(page=>page.id===id)||pages[0];
  document.getElementById('app').innerHTML=chrome(active);
  document.title=active.title+' · Pace Pune';
  await readyMaps;
  repaintMaps();
  return active.id;
}
function repaintMaps(){ document.querySelectorAll('canvas[data-map]').forEach(drawTransport); }
window.addEventListener('resize',repaintMaps);
window.paceAdmin={pages:pages.map(({id,title,group})=>({id,title,group})),show:showScreen};
showScreen(new URLSearchParams(location.search).get('screen')||document.body.dataset.screen);
