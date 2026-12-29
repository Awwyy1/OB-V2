/**
 * Signs the owner in to the editor at /admin with a GitHub App.
 * The app is installed on this one repository only, so its key opens nothing else.
 *
 * Needs two environment variables, entered in Vercel:
 * GITHUB_CLIENT_ID, GITHUB_CLIENT_SECRET.
 *
 * GET starts the sign-in and also receives the answer from GitHub.
 * POST renews a sign-in that has expired.
 * The messages follow the format that Sveltia CMS documents.
 */
const COOKIE = 'editor-sign-in';
const TOKEN_URL = 'https://github.com/login/oauth/access_token';

type Result = { token: string; refreshToken?: string } | { error: string };

/** Hands the result to the editor window that opened this one, on the same address only. */
function finish(origin: string, result: Result): Response {
  const status = 'token' in result ? 'success' : 'error';
  const message = `authorization:github:${status}:${JSON.stringify({ provider: 'github', ...result })}`;
  const safe = (text: string) => JSON.stringify(text).replaceAll('<', '\\u003c');
  return new Response(
    `<!doctype html><html lang="en"><meta charset="utf-8"><title>Editor sign-in</title><body><p>${'error' in result ? 'Sign-in did not work. You can close this window.' : 'Signing you in.'}</p><script>
const origin = ${safe(origin)};
addEventListener('message', (event) => {
  if (event.origin === origin && event.data === 'authorizing:github') window.opener?.postMessage(${safe(message)}, origin);
});
window.opener?.postMessage('authorizing:github', origin);
</script></body></html>`,
    {
      headers: {
        'content-type': 'text/html; charset=utf-8',
        'cache-control': 'no-store',
        'referrer-policy': 'no-referrer',
        'set-cookie': `${COOKIE}=; HttpOnly; Secure; SameSite=Lax; Path=/api/auth; Max-Age=0`,
      },
    },
  );
}

async function askGitHub(values: Record<string, string>): Promise<Record<string, string>> {
  const response = await fetch(TOKEN_URL, {
    method: 'POST',
    headers: { accept: 'application/json', 'content-type': 'application/json' },
    body: JSON.stringify({ ...values, client_id: process.env.GITHUB_CLIENT_ID, client_secret: process.env.GITHUB_CLIENT_SECRET }),
    signal: AbortSignal.timeout(15_000),
  });
  return (await response.json()) as Record<string, string>;
}

const originOf = (request: Request) => {
  const host = request.headers.get('x-forwarded-host') ?? request.headers.get('host') ?? new URL(request.url).host;
  return `${request.headers.get('x-forwarded-proto') ?? new URL(request.url).protocol.replace(':', '')}://${host}`;
};

export async function GET(request: Request): Promise<Response> {
  const origin = originOf(request);
  const query = new URL(request.url).searchParams;
  const client = process.env.GITHUB_CLIENT_ID;
  if (!client || !process.env.GITHUB_CLIENT_SECRET) return finish(origin, { error: 'GitHub sign-in is not set up yet. Use "Sign in with token", or add the two GitHub keys in Vercel.' });

  const code = query.get('code');
  const state = query.get('state');
  if (!code && !state) {
    const secret = crypto.randomUUID();
    const target = new URL('https://github.com/login/oauth/authorize');
    target.search = new URLSearchParams({ client_id: client, redirect_uri: `${origin}/api/auth`, state: secret }).toString();
    return new Response(null, {
      status: 302,
      headers: { location: target.href, 'cache-control': 'no-store', 'set-cookie': `${COOKIE}=${secret}; HttpOnly; Secure; SameSite=Lax; Path=/api/auth; Max-Age=600` },
    });
  }

  const expected = request.headers.get('cookie')?.match(new RegExp(`(?:^|;\\s*)${COOKIE}=([\\w-]+)`))?.[1];
  if (!code || !expected || state !== expected) return finish(origin, { error: 'The sign-in was started somewhere else or took too long. Please try again.' });
  try {
    const { access_token: token, refresh_token: refreshToken } = await askGitHub({ code, redirect_uri: `${origin}/api/auth` });
    return finish(origin, token ? { token, ...(refreshToken && { refreshToken }) } : { error: 'GitHub did not accept the sign-in. Please try again.' });
  } catch {
    return finish(origin, { error: 'GitHub could not be reached. Please try again.' });
  }
}

export async function POST(request: Request): Promise<Response> {
  const answer = (body: unknown, status: number) => Response.json(body, { status, headers: { 'cache-control': 'no-store' } });
  if (request.headers.get('origin') !== originOf(request)) return answer({ error: 'invalid_request' }, 403);
  if (!process.env.GITHUB_CLIENT_ID || !process.env.GITHUB_CLIENT_SECRET) return answer({ error: 'misconfigured_client' }, 500);
  const body = await request.text();
  const type = request.headers.get('content-type') ?? '';
  let refresh: string | null | undefined;
  try {
    refresh = type.includes('json') ? (JSON.parse(body) as { refresh_token?: string }).refresh_token : new URLSearchParams(body).get('refresh_token');
  } catch {
    refresh = undefined;
  }
  if (typeof refresh !== 'string' || !refresh) return answer({ error: 'invalid_request' }, 400);
  try {
    return answer(await askGitHub({ grant_type: 'refresh_token', refresh_token: refresh }), 200);
  } catch {
    return answer({ error: 'token_request_failed' }, 502);
  }
}
