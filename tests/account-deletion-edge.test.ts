import { deletionHandler } from '../supabase/functions/request-account-deletion/handler.ts';

const base = 'https://staging.invalid';
const values: Record<string, string> = {
  SUPABASE_URL: base, DELETION_STAGING_URL: base, DELETION_REQUEST_MODE: 'staging',
  SUPABASE_ANON_KEY: 'fixture-anon', SUPABASE_SERVICE_ROLE_KEY: 'fixture-service',
  DELETION_STAGING_WEB_ORIGIN: 'https://web.invalid',
};
const id = '11111111-1111-4111-8111-111111111111';
const req = (confirmation = 'DELETE') => new Request(base, { method: 'POST',
  headers: { authorization: 'Bearer fixture', origin: 'https://web.invalid' },
  body: JSON.stringify({ confirmation, password: 'fixture-password', user_id: 'ignored' }),
});
function fixture(overrides: Record<string, string> = {}, differentIdentity = false) {
  const writes: unknown[] = [];
  const handler = deletionHandler({ get: (key) => ({ ...values, ...overrides })[key] }, async (input, init) => {
    const path = String(input);
    if (path.endsWith('/auth/v1/user')) return Response.json({ id, email: 'fixture@example.invalid', email_confirmed_at: 'fixture' });
    if (path.includes('/token?')) return Response.json({ user: { id: differentIdentity ? 'other' : id } });
    if (!path.startsWith(base + '/rest/v1/account_deletion_requests?') || init?.method !== 'POST') throw Error('unexpected endpoint');
    writes.push(JSON.parse(String(init.body)));
    return new Response(null, { status: 201 });
  });
  return { handler, writes };
}
Deno.test('deletion queue requires isolated staging, confirmation and matching reauthentication', async () => {
  for (const [f, input, status] of [
    [fixture({ SUPABASE_URL: 'https://other.invalid' }), req(), 404],
    [fixture(), req(''), 400],
    [fixture({}, true), req(), 403],
  ] as const) {
    if ((await f.handler(input)).status !== status || f.writes.length) throw Error('unexpected write');
  }
  const good = fixture();
  if ((await good.handler(req())).status !== 202 || JSON.stringify(good.writes) !== JSON.stringify([{ user_id: id }])) {
    throw Error('queue must store only the verified user ID');
  }
});
