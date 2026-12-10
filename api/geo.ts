/**
 * Where is this visitor? Vercel adds geolocation headers to every request that
 * reaches a function; static files never see them, so the client asks here.
 * Locally (vite dev) this route does not exist and the client falls back to
 * the browser timezone.
 */
export function GET(request: Request): Response {
  const h = request.headers
  const city = h.get('x-vercel-ip-city')
  return Response.json(
    {
      city: city ? decodeURIComponent(city) : null,
      region: h.get('x-vercel-ip-country-region'),
      country: h.get('x-vercel-ip-country'),
      timezone: h.get('x-vercel-ip-timezone'),
    },
    { headers: { 'cache-control': 'private, no-store' } },
  )
}
