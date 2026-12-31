import { neon } from '@neondatabase/serverless';
import type { NextRequest } from 'next/server';
import { z } from 'zod';
import { requireSession } from '@/lib/require-session';

const identifier = z.string().trim().min(1).max(100);
const activityId = z.string().trim().min(1).max(100);
const fields = z.object({
  name_en: identifier,
  name_ar: z.string().trim().min(1).max(150),
  city: z.enum(['riyadh', 'outside_riyadh']),
  username: z.string().trim().min(1).max(30),
  sort_order: z.number().int().min(0),
  is_blocked: z.boolean(),
});
const requestSchema = z.discriminatedUnion('action', [
  z.object({ action: z.literal('list'), activityId }),
  z.object({ action: z.literal('create'), activityId, branch: fields }),
  z.object({ action: z.literal('update'), activityId, branch: fields }),
  z.object({ action: z.literal('delete'), activityId, name_en: identifier }),
]);

const reply = (value: object, status = 200) => Response.json(value, { status, headers: { 'Cache-Control': 'private, no-store' } });

/**
 * Handle authenticated branch administration.
 * 1. Verify the live session and administrator identity.
 * 2. Validate the activity and requested operation.
 * 3. Scope every branch read or mutation to that activity.
 */
export async function POST(request: NextRequest) {
  try {
    // STEP 1: Authorize on the server for every operation.
    const session = await requireSession(request);
    if (session instanceof Response) return session;
    const authUrl = process.env.NEON_DATABASE_URL;
    const appUrl = process.env.DATABASE_URL;
    if (!authUrl || !appUrl) return reply({ code: 'BRANCHES_UNAVAILABLE' }, 503);
    const auth = neon(authUrl);
    const db = neon(appUrl);
    const admins = await auth`SELECT 1 FROM users WHERE id = ${session.userId} AND username = 'admin123' AND deletion_requested_at IS NULL`;
    if (!admins.length) return reply({ code: 'FORBIDDEN' }, 403);

    // STEP 2: Reject invalid input and usernames absent from the auth database.
    const parsed = requestSchema.safeParse(await request.json());
    if (!parsed.success) return reply({ code: 'INVALID_BRANCH', errors: z.treeifyError(parsed.error) }, 400);
    const input = parsed.data;
    const activity = await db`SELECT 1 FROM activities WHERE id = ${input.activityId}`;
    if (!activity.length) return reply({ code: 'ACTIVITY_NOT_FOUND' }, 404);
    if (input.action === 'list') {
      const [branches, assignedRows, users] = await Promise.all([
        db`SELECT name_en, name_ar, activity_id, city, username, sort_order, is_blocked, created_at, updated_at, deleted_at FROM branches WHERE activity_id = ${input.activityId} ORDER BY (deleted_at IS NOT NULL), sort_order, name_en`,
        db`SELECT username FROM branches WHERE deleted_at IS NULL`,
        auth`SELECT username FROM users WHERE username IS NOT NULL AND username <> 'admin123' AND deletion_requested_at IS NULL ORDER BY username`,
      ]);
      const assigned = new Set(assignedRows.map(row => row.username));
      return reply({ branches, available_users: users.map(row => row.username).filter(name => !assigned.has(name)) });
    }
    if (input.action === 'delete') {
      const changed = await db`UPDATE branches SET deleted_at = now() WHERE name_en = ${input.name_en} AND activity_id = ${input.activityId} AND deleted_at IS NULL RETURNING name_en`;
      return changed.length ? reply({ ok: true }) : reply({ code: 'BRANCH_NOT_FOUND' }, 404);
    }
    const branch = input.branch;
    if (branch.username === 'admin123') return reply({ code: 'ADMIN_USER_NOT_ASSIGNABLE' }, 400);
    const user = await auth`SELECT 1 FROM users WHERE username = ${branch.username} AND deletion_requested_at IS NULL`;
    if (!user.length) return reply({ code: 'USER_NOT_FOUND' }, 400);

    // STEP 3: Let database constraints settle concurrent duplicate assignments.
    if (input.action === 'create') {
      await db`INSERT INTO branches (name_en, name_ar, activity_id, city, username, sort_order, is_blocked)
        VALUES (${branch.name_en}, ${branch.name_ar}, ${input.activityId}, ${branch.city}, ${branch.username}, ${branch.sort_order}, ${false})`;
    } else {
      // The update never assigns name_en, preserving the permanent identifier.
      const changed = await db`UPDATE branches SET name_ar = ${branch.name_ar}, city = ${branch.city},
        username = ${branch.username}, sort_order = ${branch.sort_order}, is_blocked = ${branch.is_blocked}
        WHERE name_en = ${branch.name_en} AND activity_id = ${input.activityId} AND deleted_at IS NULL RETURNING name_en`;
      if (!changed.length) return reply({ code: 'BRANCH_NOT_FOUND' }, 404);
    }
    return reply({ ok: true });
  } catch (error) {
    if (error instanceof SyntaxError) return reply({ code: 'INVALID_JSON' }, 400);
    if (error && typeof error === 'object' && 'code' in error && error.code === '23505') return reply({ code: 'BRANCH_CONFLICT' }, 409);
    return reply({ code: 'BRANCHES_UNAVAILABLE' }, 503);
  }
}
