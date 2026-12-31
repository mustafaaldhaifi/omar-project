import { randomBytes } from 'node:crypto';
import { neon } from '@neondatabase/serverless';
import type { NextRequest } from 'next/server';
import { z } from 'zod';
import { requireSession } from '@/lib/require-session';

const requestSchema = z.discriminatedUnion('action', [
  z.object({ action: z.literal('list') }),
  z.object({
    action: z.literal('create'),
    name_ar: z.string().trim().min(1).max(150),
    name_en: z.string().trim().min(1).max(100),
  }),
]);
const reply = (value: object, status = 200) => Response.json(value, {
  status, headers: { 'Cache-Control': 'private, no-store' },
});

/**
 * Read and create activities for the administrator.
 * 1. Verify the current session and administrator account.
 * 2. Validate the action and derive an ASCII slug from the English name.
 * 3. Let the database primary key enforce uniqueness, retrying rare collisions.
 */
export async function POST(request: NextRequest) {
  try {
    // STEP 1: Authorize every request before reading application data.
    const session = await requireSession(request);
    if (session instanceof Response) return session;
    const authUrl = process.env.NEON_DATABASE_URL;
    const appUrl = process.env.DATABASE_URL;
    if (!authUrl || !appUrl) return reply({ code: 'ACTIVITIES_UNAVAILABLE' }, 503);
    const auth = neon(authUrl);
    const db = neon(appUrl);
    const admins = await auth`SELECT 1 FROM users WHERE id = ${session.userId} AND username = 'admin123' AND deletion_requested_at IS NULL`;
    if (!admins.length) return reply({ code: 'FORBIDDEN' }, 403);

    // STEP 2: Accept names only. The server owns ID generation.
    const parsed = requestSchema.safeParse(await request.json());
    if (!parsed.success) return reply({ code: 'INVALID_ACTIVITY' }, 400);
    if (parsed.data.action === 'list') {
      const activities = await db`SELECT id, name_ar, name_en, created_at FROM activities ORDER BY created_at DESC, id DESC`;
      return reply({ activities });
    }
    const { name_ar, name_en } = parsed.data;
    const slug = name_en.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60).replace(/-$/, '');
    if (!slug) return reply({ code: 'INVALID_ENGLISH_NAME' }, 400);

    // STEP 3: A ten-character random suffix and a primary key protect concurrent inserts.
    for (let attempt = 0; attempt < 3; attempt++) {
      const id = `${slug}-${randomBytes(5).toString('hex')}`;
      try {
        const [activity] = await db`INSERT INTO activities (id, name_ar, name_en)
          VALUES (${id}, ${name_ar}, ${name_en}) RETURNING id, name_ar, name_en, created_at`;
        return reply({ activity }, 201);
      } catch (error) {
        if (!error || typeof error !== 'object' || !('code' in error) || error.code !== '23505') throw error;
      }
    }
    return reply({ code: 'ACTIVITY_ID_CONFLICT' }, 409);
  } catch (error) {
    if (error instanceof SyntaxError) return reply({ code: 'INVALID_JSON' }, 400);
    return reply({ code: 'ACTIVITIES_UNAVAILABLE' }, 503);
  }
}
