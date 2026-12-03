import { STAFF_ACCOUNTS } from './noticeModel.js';

const TOKEN_TTL_MS = 12 * 60 * 60 * 1000;

function sanitizeStaff(account) {
  const { pin: _pin, ...safe } = account;
  return safe;
}

function cleanRoutes(routes) {
  if (!Array.isArray(routes)) {
    if (typeof routes === 'string') {
      return routes.split(',').map((s) => s.trim()).filter(Boolean);
    }
    return [];
  }
  return [...new Set(routes.map((s) => String(s || '').trim()).filter(Boolean))];
}

function validateNoticeInput(body, partial = false) {
  const title = body.title !== undefined ? String(body.title).trim() : undefined;
  const noticeBody = body.body !== undefined ? String(body.body).trim() : undefined;
  if (!partial && (!title || !noticeBody)) {
    return 'Headline and public message are required.';
  }
  if (title !== undefined && !title) return 'Headline cannot be empty.';
  if (noticeBody !== undefined && !noticeBody) return 'Public message cannot be empty.';
  const startsAt = body.startsAt !== undefined ? Number(body.startsAt) : undefined;
  const endsAt = body.endsAt !== undefined ? Number(body.endsAt) : undefined;
  if (startsAt !== undefined && (!Number.isFinite(startsAt) || startsAt <= 0)) return 'Invalid start timestamp.';
  if (endsAt !== undefined && (!Number.isFinite(endsAt) || endsAt <= 0)) return 'Invalid end timestamp.';
  if (startsAt !== undefined && endsAt !== undefined && endsAt <= startsAt) {
    return 'End time must be after start time.';
  }
  return null;
}

export function createNoticeRouter({ readStore, writeStore, withStoreLock, sendJson, readBody, getAuthStaff, signToken }) {
  return async function handleNoticesApi(req, res) {
    const url = new URL(req.url, 'http://localhost');
    const pathname = url.pathname;
    const method = (req.method || 'GET').toUpperCase();

    // Public Rider read endpoint: returns ONLY active published notices within effective window
    if (pathname === '/api/notices' && method === 'GET') {
      const store = await readStore();
      const now = Date.now();
      const routeFilter = url.searchParams.get('route')?.trim();
      const stopFilter = url.searchParams.get('stop')?.trim().toLowerCase();

      const active = store.notices
        .filter((n) => n.state === 'published' && Number(n.startsAt) <= now && Number(n.endsAt) > now)
        .filter((n) => {
          if (routeFilter && n.routes?.length && !n.routes.includes(routeFilter)) return false;
          if (stopFilter) {
            const hay = [n.firstStop, n.lastStop, ...(n.stopIds || [])].join(' ').toLowerCase();
            if (hay && !hay.includes(stopFilter)) return false;
          }
          return true;
        })
        .sort((a, b) => (b.publishedAt || b.updatedAt) - (a.publishedAt || a.updatedAt));

      return sendJson(res, 200, {
        ok: true,
        fetchedAt: now,
        count: active.length,
        notices: active
      });
    }

    // Staff directory & session login
    if (pathname === '/api/admin/session' && method === 'GET') {
      const staff = getAuthStaff(req);
      return sendJson(res, 200, {
        ok: true,
        authenticated: Boolean(staff),
        staff: staff ? sanitizeStaff(staff) : null,
        accounts: STAFF_ACCOUNTS.map(sanitizeStaff)
      });
    }

    if (pathname === '/api/admin/login' && method === 'POST') {
      try {
        const body = await readBody(req);
        const account = STAFF_ACCOUNTS.find((a) => a.id === body.staffId || a.email === body.email);
        if (!account || String(body.pin || '') !== account.pin) {
          return sendJson(res, 401, { ok: false, error: 'Invalid staff credentials or PIN.' });
        }
        const token = signToken({ staffId: account.id, role: account.role, exp: Date.now() + TOKEN_TTL_MS });
        return sendJson(res, 200, { ok: true, token, staff: sanitizeStaff(account) });
      } catch {
        return sendJson(res, 400, { ok: false, error: 'Malformed login request.' });
      }
    }

    // Protected admin endpoints below
    if (!pathname.startsWith('/api/admin/')) return false;

    const staff = getAuthStaff(req);
    if (!staff) {
      return sendJson(res, 401, { ok: false, error: 'Staff authentication required.' });
    }

    if (pathname === '/api/admin/notices' && method === 'GET') {
      const store = await readStore();
      return sendJson(res, 200, {
        ok: true,
        fetchedAt: Date.now(),
        notices: [...store.notices].sort((a, b) => b.updatedAt - a.updatedAt)
      });
    }

    if (pathname === '/api/admin/notices' && method === 'POST') {
      if (!staff.permissions.draftNotices) {
        return sendJson(res, 403, { ok: false, error: `${staff.roleLabel} role cannot create or edit notices.` });
      }
      try {
        const body = await readBody(req);
        const err = validateNoticeInput(body, false);
        if (err) return sendJson(res, 400, { ok: false, error: err });

        const result = await withStoreLock(async () => {
          const store = await readStore();
          const now = Date.now();
          const id = `PP-${String(store.nextSeq).padStart(3, '0')}`;
          const desiredAction = body.action === 'submit_review' ? 'pending_review' : 'draft';
          const notice = {
            id,
            severity: ['high', 'moderate', 'info'].includes(body.severity) ? body.severity : 'moderate',
            state: desiredAction,
            operator: String(body.operator || 'PMPML'),
            line: String(body.line || '').trim(),
            routes: cleanRoutes(body.routes),
            direction: String(body.direction || 'Both directions').trim(),
            firstStop: String(body.firstStop || '').trim(),
            lastStop: String(body.lastStop || '').trim(),
            stopIds: cleanRoutes(body.stopIds),
            title: String(body.title).trim(),
            titleMr: String(body.titleMr || '').trim(),
            titleHi: String(body.titleHi || '').trim(),
            body: String(body.body).trim(),
            bodyMr: String(body.bodyMr || '').trim(),
            bodyHi: String(body.bodyHi || '').trim(),
            startsAt: Number(body.startsAt || now),
            endsAt: Number(body.endsAt || now + 2 * 3_600_000),
            publicLink: String(body.publicLink || '').trim(),
            createdBy: { id: staff.id, name: staff.name, role: staff.roleLabel },
            updatedBy: { id: staff.id, name: staff.name, role: staff.roleLabel },
            approvedBy: null,
            createdAt: now,
            updatedAt: now,
            publishedAt: null,
            auditLog: [
              {
                id: `aud-${id}-${now}`,
                action: desiredAction === 'pending_review' ? 'submitted_for_review' : 'created_draft',
                actorId: staff.id,
                actorName: staff.name,
                actorRole: staff.roleLabel,
                timestamp: now,
                note: desiredAction === 'pending_review' ? 'Created and submitted for operations lead review' : 'Saved internal draft'
              }
            ]
          };
          store.nextSeq += 1;
          store.notices.unshift(notice);
          await writeStore(store);
          return notice;
        });
        return sendJson(res, 201, { ok: true, notice: result });
      } catch {
        return sendJson(res, 400, { ok: false, error: 'Malformed notice payload.' });
      }
    }

    const noticeMatch = pathname.match(/^\/api\/admin\/notices\/([^/]+)$/);
    if (noticeMatch && method === 'PATCH') {
      if (!staff.permissions.draftNotices) {
        return sendJson(res, 403, { ok: false, error: `${staff.roleLabel} role cannot edit notices.` });
      }
      const id = decodeURIComponent(noticeMatch[1]);
      try {
        const body = await readBody(req);
        const err = validateNoticeInput(body, true);
        if (err) return sendJson(res, 400, { ok: false, error: err });

        const outcome = await withStoreLock(async () => {
          const store = await readStore();
          const idx = store.notices.findIndex((n) => n.id === id);
          if (idx === -1) return { status: 404, error: 'Notice not found.' };
          const existing = store.notices[idx];
          const nextStarts = body.startsAt !== undefined ? Number(body.startsAt) : existing.startsAt;
          const nextEnds = body.endsAt !== undefined ? Number(body.endsAt) : existing.endsAt;
          if (nextEnds <= nextStarts) return { status: 400, error: 'End time must be after start time.' };

          const now = Date.now();
          const updated = {
            ...existing,
            severity: body.severity && ['high', 'moderate', 'info'].includes(body.severity) ? body.severity : existing.severity,
            operator: body.operator !== undefined ? String(body.operator) : existing.operator,
            line: body.line !== undefined ? String(body.line).trim() : existing.line,
            routes: body.routes !== undefined ? cleanRoutes(body.routes) : existing.routes,
            direction: body.direction !== undefined ? String(body.direction).trim() : existing.direction,
            firstStop: body.firstStop !== undefined ? String(body.firstStop).trim() : existing.firstStop,
            lastStop: body.lastStop !== undefined ? String(body.lastStop).trim() : existing.lastStop,
            stopIds: body.stopIds !== undefined ? cleanRoutes(body.stopIds) : existing.stopIds,
            title: body.title !== undefined ? String(body.title).trim() : existing.title,
            titleMr: body.titleMr !== undefined ? String(body.titleMr).trim() : existing.titleMr,
            titleHi: body.titleHi !== undefined ? String(body.titleHi).trim() : existing.titleHi,
            body: body.body !== undefined ? String(body.body).trim() : existing.body,
            bodyMr: body.bodyMr !== undefined ? String(body.bodyMr).trim() : existing.bodyMr,
            bodyHi: body.bodyHi !== undefined ? String(body.bodyHi).trim() : existing.bodyHi,
            startsAt: nextStarts,
            endsAt: nextEnds,
            publicLink: body.publicLink !== undefined ? String(body.publicLink).trim() : existing.publicLink,
            updatedBy: { id: staff.id, name: staff.name, role: staff.roleLabel },
            updatedAt: now,
            auditLog: [
              {
                id: `aud-${id}-${now}`,
                action: 'edited',
                actorId: staff.id,
                actorName: staff.name,
                actorRole: staff.roleLabel,
                timestamp: now,
                note: String(body.auditNote || 'Updated notice copy, scope, or schedule').trim()
              },
              ...(existing.auditLog || [])
            ]
          };
          store.notices[idx] = updated;
          await writeStore(store);
          return { status: 200, notice: updated };
        });
        if (outcome.error) return sendJson(res, outcome.status, { ok: false, error: outcome.error });
        return sendJson(res, 200, { ok: true, notice: outcome.notice });
      } catch {
        return sendJson(res, 400, { ok: false, error: 'Malformed notice update.' });
      }
    }

    const transitionMatch = pathname.match(/^\/api\/admin\/notices\/([^/]+)\/transition$/);
    if (transitionMatch && method === 'POST') {
      const id = decodeURIComponent(transitionMatch[1]);
      try {
        const body = await readBody(req);
        const action = String(body.action || '');
        const needsPublish = ['publish', 'schedule', 'expire', 'archive', 'reopen_draft'].includes(action);
        if (action === 'submit_review' && !staff.permissions.submitReview) {
          return sendJson(res, 403, { ok: false, error: `${staff.roleLabel} role cannot submit notices for review.` });
        }
        if (needsPublish && !staff.permissions.publishNotices) {
          return sendJson(res, 403, { ok: false, error: `${staff.roleLabel} role requires Operations lead approval to ${action.replace('_', ' ')}.` });
        }

        const outcome = await withStoreLock(async () => {
          const store = await readStore();
          const idx = store.notices.findIndex((n) => n.id === id);
          if (idx === -1) return { status: 404, error: 'Notice not found.' };
          const existing = store.notices[idx];
          const now = Date.now();
          let nextState = existing.state;
          let publishedAt = existing.publishedAt;
          let approvedBy = existing.approvedBy;
          let startsAt = existing.startsAt;
          let endsAt = existing.endsAt;
          let note = String(body.note || '').trim();

          if (action === 'submit_review') {
            if (!existing.direction || !existing.endsAt) {
              return { status: 400, error: 'Direction and end time are required before review.' };
            }
            nextState = 'pending_review';
            note ||= 'Submitted for operations lead review';
          } else if (action === 'publish') {
            if (Number(endsAt) <= now) {
              return { status: 400, error: 'End time is in the past. Extend the effective window before publishing.' };
            }
            startsAt = Math.min(Number(startsAt || now), now);
            nextState = 'published';
            publishedAt = now;
            approvedBy = { id: staff.id, name: staff.name, role: staff.roleLabel };
            note ||= 'Approved and published to rider Alerts';
          } else if (action === 'schedule') {
            if (Number(startsAt) <= now) {
              return { status: 400, error: 'Scheduled start time must be in the future.' };
            }
            if (Number(endsAt) <= Number(startsAt)) {
              return { status: 400, error: 'End time must be after start time.' };
            }
            nextState = 'scheduled';
            approvedBy = { id: staff.id, name: staff.name, role: staff.roleLabel };
            note ||= 'Approved and scheduled for future effective window';
          } else if (action === 'expire') {
            nextState = 'expired';
            endsAt = Math.min(Number(endsAt || now), now);
            note ||= 'Manually expired by operations lead';
          } else if (action === 'archive') {
            nextState = 'archived';
            note ||= 'Archived from active operations queue';
          } else if (action === 'reopen_draft') {
            nextState = 'draft';
            note ||= 'Returned to draft';
          } else {
            return { status: 400, error: 'Unknown transition action.' };
          }

          const updated = {
            ...existing,
            state: nextState,
            startsAt,
            endsAt,
            publishedAt,
            approvedBy,
            updatedBy: { id: staff.id, name: staff.name, role: staff.roleLabel },
            updatedAt: now,
            auditLog: [
              {
                id: `aud-${id}-${now}`,
                action,
                actorId: staff.id,
                actorName: staff.name,
                actorRole: staff.roleLabel,
                timestamp: now,
                note
              },
              ...(existing.auditLog || [])
            ]
          };
          store.notices[idx] = updated;
          await writeStore(store);
          return { status: 200, notice: updated };
        });
        if (outcome.error) return sendJson(res, outcome.status, { ok: false, error: outcome.error });
        return sendJson(res, 200, { ok: true, notice: outcome.notice });
      } catch {
        return sendJson(res, 400, { ok: false, error: 'Malformed transition request.' });
      }
    }

    return sendJson(res, 404, { ok: false, error: 'Admin API route not found.' });
  };
}
