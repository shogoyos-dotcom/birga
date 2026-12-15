export type Environment = { get(name: string): string | undefined };

export function deletionHandler(env: Environment, request: typeof fetch = fetch) {
  return async (req: Request): Promise<Response> => {
    const headers = new Headers({ 'cache-control': 'no-store', 'content-type': 'application/json' });
    const respond = (status: number, state: string) => new Response(JSON.stringify({ state }), { status, headers });
    const url = env.get('SUPABASE_URL');
    const staging = env.get('DELETION_STAGING_URL');
    const origin = req.headers.get('origin');
    const web = env.get('DELETION_STAGING_WEB_ORIGIN');
    if (env.get('DELETION_REQUEST_MODE') !== 'staging' || !url || url !== staging) return respond(404, 'disabled');
    if (origin && origin !== web && origin !== 'https://localhost') return respond(403, 'origin');
    if (origin) headers.set('access-control-allow-origin', origin);
    headers.set('vary', 'Origin');
    headers.set('access-control-allow-headers', 'authorization, apikey, content-type, x-client-info');
    headers.set('access-control-allow-methods', 'POST, OPTIONS');
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers });
    const anon = env.get('SUPABASE_ANON_KEY');
    const service = env.get('SUPABASE_SERVICE_ROLE_KEY');
    const auth = req.headers.get('authorization');
    if (req.method !== 'POST') return respond(405, 'method');
    if (!auth?.startsWith('Bearer ') || !anon || !service) return respond(401, 'session');
    try {
      const raw = await req.text();
      if (raw.length > 4096) return respond(400, 'invalid');
      const body = JSON.parse(raw);
      if (body?.confirmation !== 'DELETE' || typeof body.password !== 'string' ||
        !body.password || body.password.length > 1024) return respond(400, 'confirmation');
      const current = await request(url + '/auth/v1/user', { headers: { apikey: anon, authorization: auth } });
      if (!current.ok) return respond(401, 'session');
      const user = await current.json();
      if (user.is_anonymous || !user.email_confirmed_at || typeof user.email !== 'string' ||
        !/^[\da-f-]{36}$/i.test(user.id)) return respond(403, 'verified_account');
      const verified = await request(url + '/auth/v1/token?grant_type=password', {
        method: 'POST', headers: { apikey: anon, 'content-type': 'application/json' },
        body: JSON.stringify({ email: user.email, password: body.password }),
      });
      if (verified.status === 429) return respond(429, 'rate_limit');
      if (!verified.ok || (await verified.json()).user?.id !== user.id) return respond(403, 'reauthentication');
      const queued = await request(url + '/rest/v1/account_deletion_requests?on_conflict=user_id', {
        method: 'POST',
        headers: { apikey: service, authorization: 'Bearer ' + service, 'content-type': 'application/json',
          prefer: 'resolution=ignore-duplicates,return=minimal' },
        body: JSON.stringify({ user_id: user.id }),
      });
      return queued.ok ? respond(202, 'queued') : respond(503, 'unavailable');
    } catch {
      return respond(503, 'unavailable');
    }
  };
}
