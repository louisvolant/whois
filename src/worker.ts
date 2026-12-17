import { whoisDomain, whoisIp } from 'whoiser';

export interface Env {
  ASSETS: Fetcher;
  ENVIRONMENT?: string;
}

/**
 * Build a JSON Response with optional headers and status code.
 */
function jsonResponse(
  body: unknown,
  init: { status?: number; headers?: Record<string, string> } = {}
): Response {
  return new Response(JSON.stringify(body), {
    status: init.status ?? 200,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      ...init.headers,
    },
  });
}

/**
 * Extract raw WHOIS text from whoiser IP lookup results.
 */
function getRaw(results: unknown): string {
  if (typeof results !== 'object' || results === null) return '';
  const record = results as Record<string, unknown>;
  if (record.__raw && typeof record.__raw === 'string') return record.__raw;

  return Object.values(record)
    .map((part) =>
      part && typeof part === 'object' && '__raw' in part
        ? (part as { __raw?: string }).__raw || ''
        : ''
    )
    .filter(Boolean)
    .join('\n\n---\n\n');
}

/**
 * Normalize a user-supplied domain or URL to its hostname.
 */
function extractDomain(input: string | null): string | null {
  if (!input) return null;
  const cleaned = input.trim().toLowerCase();
  if (!cleaned) return null;

  const withProtocol =
    cleaned.startsWith('http://') || cleaned.startsWith('https://')
      ? cleaned
      : `http://${cleaned}`;

  try {
    return new URL(withProtocol).hostname;
  } catch {
    return null;
  }
}

/**
 * Merge multi-registry WHOIS domain records into a single flat object.
 */
function mergeWhois(results: unknown): Record<string, unknown> {
  if (typeof results !== 'object' || results === null) return {};

  const merged: Record<string, unknown> = {};
  for (const part of Object.values(results as Record<string, unknown>)) {
    if (typeof part === 'object' && part !== null) {
      Object.assign(merged, part);
    }
  }
  return merged;
}

/**
 * Handle GET /api/ip by returning the client's public IP address.
 */
function handleClientIp(request: Request): Response {
  const cfIp = request.headers.get('cf-connecting-ip');
  const forwarded = request.headers.get('x-forwarded-for');
  const clientIp = cfIp || (forwarded ? forwarded.split(',')[0].trim() : '127.0.0.1');

  return jsonResponse({ ip: clientIp }, { headers: { 'Cache-Control': 'no-store' } });
}

/**
 * Handle GET /api/whois/:ip via TCP port 43 lookup.
 */
async function handleWhoisIp(ip: string): Promise<Response> {
  if (ip === '::1' || ip === '127.0.0.1' || ip === 'localhost') {
    return jsonResponse({
      raw: 'This is a localhost address. No WHOIS data exists for local interfaces.',
    });
  }

  try {
    const result = await whoisIp(ip);
    const raw = getRaw(result);
    return jsonResponse({ raw }, { headers: { 'Cache-Control': 'public, max-age=120' } });
  } catch (err: unknown) {
    console.error(`WHOIS error for IP ${ip}:`, err);
    const message = err instanceof Error ? err.message : 'Unknown error';
    return jsonResponse({ error: 'Whois lookup failed', message }, { status: 500 });
  }
}

/**
 * Handle GET /api/domain-whois?domain=... via TCP port 43 lookup.
 */
async function handleDomainWhois(url: URL): Promise<Response> {
  const domain = extractDomain(url.searchParams.get('domain'));
  if (!domain) {
    return jsonResponse({ error: 'Invalid domain' }, { status: 400 });
  }

  try {
    const data = await whoisDomain(domain, { follow: 2 });
    const parsed = mergeWhois(data);
    return jsonResponse(
      { domain, whois: parsed },
      { headers: { 'Cache-Control': 'public, max-age=120' } }
    );
  } catch (err: unknown) {
    console.error(`WHOIS error for ${domain}:`, err);
    const message = err instanceof Error ? err.message : 'Unknown error';
    return jsonResponse({ error: 'WHOIS lookup failed', message }, { status: 500 });
  }
}

const worker: ExportedHandler<Env> = {
  async fetch(request, env): Promise<Response> {
    const url = new URL(request.url);
    const { pathname } = url;

    if (request.method === 'GET') {
      if (pathname === '/api/ip') {
        return handleClientIp(request);
      }

      if (pathname === '/api/csrf-token') {
        return jsonResponse({ csrfToken: 'worker-token' });
      }

      if (pathname === '/api/domain-whois') {
        return handleDomainWhois(url);
      }

      if (pathname.startsWith('/api/whois/')) {
        const encodedIp = pathname.slice('/api/whois/'.length);
        const ip = decodeURIComponent(encodedIp);
        if (!ip) {
          return jsonResponse({ error: 'Missing IP address' }, { status: 400 });
        }
        return handleWhoisIp(ip);
      }
    }

    return env.ASSETS.fetch(request);
  },
};

export default worker;
