import { playAck, playSnapshot } from '../supabase/functions/_shared/play.ts';

function expect(condition: unknown, message: string) {
  if (!condition) throw new Error(message);
}

async function loadHandler(path: string) {
  let handler: ((request: Request) => Response | Promise<Response>) | undefined;
  const original = Deno.serve;
  try {
    Object.defineProperty(Deno, 'serve', { configurable: true, value: (callback: typeof handler) => {
      handler = callback;
    }});
    await import(path);
  } finally {
    Object.defineProperty(Deno, 'serve', { configurable: true, value: original });
  }
  if (!handler) throw new Error('Expected an Edge Function handler');
  return handler;
}

Deno.test('RTDN refuses a request without authenticated Google identity', async () => {
  const handler = await loadHandler('../supabase/functions/rtdn/index.ts');
  const response = await handler(new Request('http://localhost/rtdn', {
    method: 'POST', body: JSON.stringify({ message: { messageId: 'local-test' } }),
  }));
  expect(response.status === 401, 'RTDN must authenticate before reading the payload');
});

Deno.test('purchase verification requires an authenticated session', async () => {
  const handler = await loadHandler('../supabase/functions/verify-purchase/index.ts');
  const response = await handler(new Request('http://localhost/verify-purchase', {
    method: 'POST', body: JSON.stringify({ user_id: 'local-mock', token: 'local-test' }),
  }));
  expect(response.status === 401, 'A body identifier does not establish a session');
});

Deno.test('Play acknowledgement checks the subscription endpoint and rejects HTTP 400', async () => {
  const original = globalThis.fetch;
  try {
    globalThis.fetch = (input, init) => {
      const path = new URL(String(input)).pathname;
      expect(path.endsWith('/uz.birga.hamyon/purchases/subscriptions/birga_premium/tokens/local-test:acknowledge'),
        'Expected application, subscription and token in the acknowledgement route');
      expect(init?.method === 'POST', 'Expected POST');
      return Promise.resolve(new Response(null, { status: 400 }));
    };
    expect(await playAck('local-test', 'birga_premium', 'local-access') === false, '400 must fail');
  } finally {
    globalThis.fetch = original;
  }
});

Deno.test('Play snapshot rejects unsupported offers and unknown subscription states', () => {
  const sub = {
    subscriptionState: 'SUBSCRIPTION_STATE_ACTIVE',
    lineItems: [{ productId: 'birga_premium', offerDetails: { basePlanId: 'premium-yearly' },
      expiryTime: '2100-01-01T00:00:00Z' }],
  };
  expect(playSnapshot(sub)?.tier === 'premium', 'Expected supported plan');
  expect(playSnapshot({ ...sub, subscriptionState: 'UNKNOWN' }) === null, 'Expected known state');
  sub.lineItems[0].offerDetails.basePlanId = 'business-monthly';
  expect(playSnapshot(sub) === null, 'Plan must match the subscription product');
});

Deno.test('Play snapshot carries only a valid linked purchase token', () => {
  const sub = {
    subscriptionState: 'SUBSCRIPTION_STATE_PENDING',
    lineItems: [{ productId: 'birga_premium', offerDetails: { basePlanId: 'premium-monthly' } }],
  };
  expect(playSnapshot(sub)?.linkedToken === null, 'Link is optional');
  expect(playSnapshot({ ...sub, linkedPurchaseToken: 'local-prior' })?.linkedToken === 'local-prior',
    'Link remains available to the atomic database guard');
  expect(playSnapshot({ ...sub, linkedPurchaseToken: { value: 'local-prior' } }) === null,
    'Invalid link metadata must fail closed');
});
