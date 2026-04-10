/**
 * Cloudflare Worker — Route alkemeins.com subpaths to microsite static exports
 *
 * Routes:
 *   alkemeins.com/trucking/*     → trucking static build
 *   alkemeins.com/towing/*       → towing static build
 *   alkemeins.com/hospitality/*  → hospitality static build
 *   alkemeins.com/construction/* → construction static build
 *   alkemeins.com/cannabis/*     → cannabis static build (canopyshield branding)
 *   alkemeins.com/*              → pass through to Webflow origin
 *
 * Setup:
 *   1. Upload each site's /out/ folder to Cloudflare R2 or Pages
 *   2. Deploy this Worker on alkemeins.com
 *   3. Set MICROSITES_ORIGIN env var to the R2/Pages URL
 */

// Map of subpaths to their static asset origins
// Update these URLs to wherever your tech team hosts the built static files
// Proxy Vercel deployments through alkemeins.com for unified SEO
const SITE_ORIGINS = {
  '/trucking': 'https://trucking-nextjs.vercel.app',
  '/towing': 'https://towing-nextjs.vercel.app',
  '/hospitality': 'https://hosp-chi.vercel.app',
  '/construction': 'https://const-kappa.vercel.app',
  '/cannabis': 'https://cannabis-nextjs.vercel.app',
};

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = url.pathname;

    // Check if this request matches a microsite subpath
    for (const [prefix, origin] of Object.entries(SITE_ORIGINS)) {
      if (path === prefix || path.startsWith(prefix + '/')) {
        return fetchMicrosite(request, url, origin, prefix);
      }
    }

    // Not a microsite path — pass through to Webflow origin
    return fetch(request);
  },
};

/**
 * Proxy request to the microsite origin
 * The browser URL stays as alkemeins.com/trucking/...
 * but the content comes from the microsite origin
 */
async function fetchMicrosite(request, url, origin, prefix) {
  // Build the upstream URL
  // The static export already includes the basePath in its file structure
  // e.g., /trucking/coverage/auto-liability/ maps to /trucking/coverage/auto-liability/index.html
  const upstreamUrl = new URL(url.pathname + url.search, origin);

  // If path doesn't end with / or a file extension, try adding /index.html
  let response = await fetch(upstreamUrl.toString(), {
    method: request.method,
    headers: request.headers,
  });

  // If 404, try appending /index.html (for Next.js static export)
  if (response.status === 404 && !url.pathname.includes('.')) {
    const htmlPath = url.pathname.endsWith('/')
      ? url.pathname + 'index.html'
      : url.pathname + '/index.html';
    const htmlUrl = new URL(htmlPath + url.search, origin);
    response = await fetch(htmlUrl.toString(), {
      method: request.method,
      headers: request.headers,
    });
  }

  // Clone response and add security/SEO headers
  const newResponse = new Response(response.body, response);

  // Remove any headers that reveal the origin
  newResponse.headers.delete('x-vercel-id');
  newResponse.headers.delete('x-vercel-cache');
  newResponse.headers.delete('server');

  // Add cache headers for static assets
  if (url.pathname.match(/\.(js|css|png|jpg|jpeg|gif|svg|ico|woff2?)$/)) {
    newResponse.headers.set('cache-control', 'public, max-age=31536000, immutable');
  } else {
    // HTML pages: cache briefly, revalidate
    newResponse.headers.set('cache-control', 'public, max-age=300, s-maxage=3600, stale-while-revalidate=86400');
  }

  // CORS headers (in case Webflow pages need to fetch from microsites)
  newResponse.headers.set('access-control-allow-origin', 'https://alkemeins.com');

  return newResponse;
}
