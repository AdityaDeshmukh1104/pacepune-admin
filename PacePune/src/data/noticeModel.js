export const STAFF_ACCOUNTS = [
  {
    id: 'arjun',
    name: 'Arjun Shah',
    initials: 'AS',
    email: 'arjun@pacepune.local',
    role: 'operations_lead',
    roleLabel: 'Operations lead',
    shift: 'AM shift · Approver',
    pin: '5678',
    permissions: {
      viewOperations: true,
      draftNotices: true,
      submitReview: true,
      publishNotices: true,
      expireArchiveNotices: true,
      compareScenarios: true,
      viewReports: true
    }
  },
  {
    id: 'nisha',
    name: 'Nisha Kulkarni',
    initials: 'NK',
    email: 'nisha@pacepune.local',
    role: 'dispatcher',
    roleLabel: 'Dispatcher',
    shift: 'AM shift · Service desk',
    pin: '1234',
    permissions: {
      viewOperations: true,
      draftNotices: true,
      submitReview: true,
      publishNotices: false,
      expireArchiveNotices: false,
      compareScenarios: false,
      viewReports: true
    }
  },
  {
    id: 'devika',
    name: 'Devika Patil',
    initials: 'DP',
    email: 'devika@pacepune.local',
    role: 'mobility_planner',
    roleLabel: 'Mobility planner',
    shift: 'Planning desk',
    pin: '2468',
    permissions: {
      viewOperations: true,
      draftNotices: false,
      submitReview: false,
      publishNotices: false,
      expireArchiveNotices: false,
      compareScenarios: true,
      viewReports: true
    }
  },
  {
    id: 'meera',
    name: 'Meera Joshi',
    initials: 'MJ',
    email: 'meera@pacepune.local',
    role: 'observer',
    roleLabel: 'Observer',
    shift: 'Read-only audit',
    pin: '0000',
    permissions: {
      viewOperations: true,
      draftNotices: false,
      submitReview: false,
      publishNotices: false,
      expireArchiveNotices: false,
      compareScenarios: false,
      viewReports: true
    }
  }
];

export function seedNotices() {
  const now = Date.now();
  const hour = 3_600_000;
  return {
    nextSeq: 26,
    notices: [
      {
        id: 'PP-024',
        severity: 'high',
        state: 'pending_review',
        operator: 'PMPML',
        line: '',
        routes: ['165', '167'],
        direction: 'Towards EON IT Park',
        firstStop: 'Ramwadi Metro Gate 1',
        lastStop: 'Kharadi Bypass',
        stopIds: [],
        title: 'Delays on Nagar Road corridor',
        titleMr: 'नगर रोड मार्गावर विलंब',
        titleHi: 'नगर रोड कॉरिडोर पर देरी',
        body: 'Eastbound PMPML buses 165 and 167 toward Kharadi are running 10–15 minutes behind schedule. Allow extra travel time from Ramwadi.',
        bodyMr: 'खराडीकडे जाणाऱ्या ईस्टबाउंड बस 165 आणि 167 १०–१५ मिनिटे उशिराने धावत आहेत.',
        bodyHi: 'खराडी की ओर जाने वाली बस 165 और 167 लगभग 10–15 मिनट देरी से चल रही हैं।',
        startsAt: now - 30 * 60_000,
        endsAt: now + 4 * hour,
        publicLink: 'https://aplipmpml.app/home',
        createdBy: { id: 'nisha', name: 'Nisha Kulkarni', role: 'Dispatcher' },
        updatedBy: { id: 'nisha', name: 'Nisha Kulkarni', role: 'Dispatcher' },
        approvedBy: null,
        createdAt: now - 28 * 60_000,
        updatedAt: now - 16 * 60_000,
        publishedAt: null,
        auditLog: [
          {
            id: 'aud-24-2',
            action: 'submitted_for_review',
            actorId: 'nisha',
            actorName: 'Nisha Kulkarni',
            actorRole: 'Dispatcher',
            timestamp: now - 16 * 60_000,
            note: 'Requested operations lead review for eastbound corridor'
          },
          {
            id: 'aud-24-1',
            action: 'created_draft',
            actorId: 'nisha',
            actorName: 'Nisha Kulkarni',
            actorRole: 'Dispatcher',
            timestamp: now - 28 * 60_000,
            note: 'Drafted notice from Nagar Road headway inspection'
          }
        ]
      },
      {
        id: 'PP-023',
        severity: 'moderate',
        state: 'published',
        operator: 'PMPML',
        line: '',
        routes: ['167', '165'],
        direction: 'Towards EON IT Park',
        firstStop: 'EON IT Park Gate',
        lastStop: 'EON IT Park Gate',
        stopIds: [],
        title: 'Temporary boarding shift at EON IT Park Gate',
        titleMr: 'ईऑन आयटी पार्क गेट येथे तात्पुरता थांबा बदल',
        titleHi: 'ईऑन आईटी पार्क गेट पर अस्थायी स्टॉप बदलाव',
        body: 'Due to utility work outside Gate 1, PMPML 165 and 167 board 60 m east toward Kharadi Free Zone.',
        bodyMr: 'गेट १ बाहेरील कामामुळे बस १६५ आणि १६७ ६० मीटर पुढे थांबत आहेत.',
        bodyHi: 'गेट 1 के बाहर कार्य के कारण बस 165 और 167 60 मीटर आगे रुक रही हैं।',
        startsAt: now - 2 * hour,
        endsAt: now + 8 * hour,
        publicLink: '',
        createdBy: { id: 'nisha', name: 'Nisha Kulkarni', role: 'Dispatcher' },
        updatedBy: { id: 'arjun', name: 'Arjun Shah', role: 'Operations lead' },
        approvedBy: { id: 'arjun', name: 'Arjun Shah', role: 'Operations lead' },
        createdAt: now - 2.5 * hour,
        updatedAt: now - 2 * hour,
        publishedAt: now - 2 * hour,
        auditLog: [
          {
            id: 'aud-23-2',
            action: 'published',
            actorId: 'arjun',
            actorName: 'Arjun Shah',
            actorRole: 'Operations lead',
            timestamp: now - 2 * hour,
            note: 'Approved and published to rider Alerts feed'
          },
          {
            id: 'aud-23-1',
            action: 'created_draft',
            actorId: 'nisha',
            actorName: 'Nisha Kulkarni',
            actorRole: 'Dispatcher',
            timestamp: now - 2.5 * hour,
            note: 'Filed field-team boarding bay advisory'
          }
        ]
      },
      {
        id: 'PP-022',
        severity: 'info',
        state: 'published',
        operator: 'Pune Metro',
        line: 'Aqua Line',
        routes: [],
        direction: 'Both directions',
        firstStop: 'District Court',
        lastStop: 'Ramwadi',
        stopIds: ['district-court', 'ramwadi'],
        title: 'Interchange walkway signage updated at District Court',
        titleMr: 'जिल्हा न्यायालय स्थानकावर इंटरचेंज दिशादर्शक फलक',
        titleHi: 'डिस्ट्रिक्ट कोर्ट स्टेशन पर इंटरचेंज साइनेज अपडेट',
        body: 'Follow green concourse markers at District Court for direct Aqua–Purple Line transfers and Shivajinagar feeder exits.',
        bodyMr: 'अक्वा आणि पर्पल लाइन बदलण्यासाठी हिरव्या कॉन्कोर्स खुणांचे अनुसरण करा.',
        bodyHi: 'एक्वा और पर्पल लाइन बदलने के लिए हरे कॉनकोर्स चिह्नों का पालन करें।',
        startsAt: now - 5 * hour,
        endsAt: now + 18 * hour,
        publicLink: 'https://www.punemetrorail.org/',
        createdBy: { id: 'arjun', name: 'Arjun Shah', role: 'Operations lead' },
        updatedBy: { id: 'arjun', name: 'Arjun Shah', role: 'Operations lead' },
        approvedBy: { id: 'arjun', name: 'Arjun Shah', role: 'Operations lead' },
        createdAt: now - 5.2 * hour,
        updatedAt: now - 5 * hour,
        publishedAt: now - 5 * hour,
        auditLog: [
          {
            id: 'aud-22-1',
            action: 'published',
            actorId: 'arjun',
            actorName: 'Arjun Shah',
            actorRole: 'Operations lead',
            timestamp: now - 5 * hour,
            note: 'Published station interchange advisory'
          }
        ]
      }
    ]
  };
}

export function normalizeStateWithClock(notice, now = Date.now()) {
  if (notice.state === 'archived' || notice.state === 'expired' || notice.state === 'draft' || notice.state === 'pending_review') {
    return notice;
  }
  if (notice.endsAt && Number(notice.endsAt) <= now) {
    return {
      ...notice,
      state: 'expired',
      updatedAt: notice.updatedAt || now,
      auditLog: [
        {
          id: `aud-exp-${notice.id}-${notice.endsAt}`,
          action: 'auto_expired',
          actorId: 'system',
          actorName: 'Schedule engine',
          actorRole: 'System',
          timestamp: Number(notice.endsAt),
          note: 'Effective window ended'
        },
        ...(notice.auditLog || [])
      ]
    };
  }
  if (notice.state === 'scheduled' && notice.startsAt && Number(notice.startsAt) <= now) {
    return {
      ...notice,
      state: 'published',
      publishedAt: notice.publishedAt || Number(notice.startsAt)
    };
  }
  return notice;
}

