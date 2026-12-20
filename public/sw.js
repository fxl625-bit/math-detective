/* Public, local-only application shell. Change RELEASE for each shell release. */
const RELEASE = '2.17.0';
const PREFIX = 'math-detective-shell-';
const META = 'math-detective-offline-metadata';
const POINTER = '/__math_detective_offline_snapshot__';
const CORE = ['/', '/play', '/mistakes', '/mental-math', '/rewards', '/parent-report'];
const FALLBACK = '<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>离线学习</title><body style="font-family:system-ui,sans-serif;padding:2rem;color:#243047"><h1>当前页面尚未缓存</h1><p>请联网打开首页，在家长页选择“准备离线学习”后重试。</p><a href="/">返回首页</a></body></html>';
let preparing;

// A waiting worker never changes the current snapshot or interrupts a lesson.
self.addEventListener('activate', event => {
  event.waitUntil(self.clients.claim());
});

async function snapshot() {
  const meta = await caches.open(META);
  const response = await meta.match(POINTER);
  if (!response) return null;
  try {
    const value = await response.json();
    return typeof value.name === 'string' && value.name.startsWith(PREFIX) &&
      (await caches.has(value.name)) ? value : null;
  } catch { return null; }
}

function documentPath(url) {
  const path = url.pathname.replace(/\/$/, '') || '/';
  if (!CORE.includes(path)) return null;
  if (!url.search) return path;
  // The count is read by the client from the actual location. Never cache
  // arbitrary query strings or authenticated variants as documents.
  if (path === '/mental-math' && [...url.searchParams.keys()].every(k => k === 'count') &&
      url.searchParams.getAll('count').length === 1 && /^\d{1,3}$/.test(url.searchParams.get('count') || '')) return path;
  // The play shell is public and its query is interpreted on the client.
  // Match the canonical document only; never store the query itself.
  if (path === '/play') return path;
  return null;
}

function staticAsset(url) {
  if (url.origin !== self.location.origin) return false;
  if (url.pathname.startsWith('/_next/static/')) return true;
  if (/^\/(?:manifest\.webmanifest|icon\.svg|apple-icon\.png|icon-(192|512)\.png|favicon\.ico)$/.test(url.pathname)) return true;
  return /^\/(?:characters\/[\w.-]+\.(?:png|webp)|(?:favicon\.ico|file\.svg|globe\.svg|next\.svg|vercel\.svg|window\.svg))$/i.test(url.pathname) && !url.search;
}

function assetsInHtml(html, base) {
  const assets = new Set();
  for (const tag of html.matchAll(/<(script|link|img)\b[^>]*>/gi)) {
    const attr = tag[0].match(/\s(?:src|href)=["']([^"']+)["']/i);
    if (!attr) continue;
    try {
      const url = new URL(attr[1].replace(/&amp;/g, '&'), base);
      if (staticAsset(url)) assets.add(url.href);
    } catch { /* Ignore invalid references. */ }
  }
  return assets;
}

function assetsInCss(css, base) {
  const assets = new Set();
  for (const match of css.matchAll(/url\(\s*["']?([^"')]+)["']?\s*\)/gi)) {
    try {
      const url = new URL(match[1].trim(), base);
      if (staticAsset(url)) assets.add(url.href);
    } catch { /* Ignore data URLs and invalid references. */ }
  }
  return assets;
}

async function publicFetch(url, html = false) {
  const response = await fetch(url, { credentials: 'omit', cache: 'no-store', redirect: 'error',
    headers: html ? { Accept: 'text/html' } : {} });
  const type = response.headers.get('content-type') || '';
  const policy = response.headers.get('cache-control') || '';
  if (!response.ok || response.type !== 'basic' || /\bprivate\b|\bno-store\b/i.test(policy) ||
      (html && !type.includes('text/html'))) throw new Error('Unavailable public resource');
  return response;
}

async function intact(value) {
  if (!value?.resources?.length) return false;
  const saved = await caches.open(value.name);
  const keys = new Set((await saved.keys()).map(key => key.url));
  return value.resources.every(url => keys.has(url));
}

async function prepare() {
  const previous = await snapshot();
  if (previous?.release === RELEASE && await intact(previous)) return;
  const name = PREFIX + RELEASE + '-' + Date.now() + '-' + Math.random().toString(36).slice(2);
  const cache = await caches.open(name);
  try {
    const assets = new Set(['/icon-192.png', '/icon-512.png'].map(path => new URL(path, self.location.origin).href));
    let homeAssets;
    for (const path of CORE) {
      const response = await publicFetch(path, true);
      const html = await response.clone().text();
      const found = assetsInHtml(html, new URL(path, self.location.origin));
      if (!found.size) throw new Error('Missing shell assets');
      if (path === '/') homeAssets = [...found].sort().join('\n');
      found.forEach(asset => assets.add(asset));
      await cache.put(path, response);
    }
    // Detect a deployment changing while the shell is being downloaded.
    const home = await publicFetch('/', true);
    if ([...assetsInHtml(await home.text(), self.location.origin)].sort().join('\n') !== homeAssets) {
      throw new Error('Deployment changed');
    }
    const visited = new Set();
    while (assets.size) {
      const batch = [...assets].filter(asset => !visited.has(asset));
      if (!batch.length) break;
      batch.forEach(asset => visited.add(asset));
      // Limit simultaneous requests on mobile connections.
      for (let i = 0; i < batch.length; i += 8) {
        await Promise.all(batch.slice(i, i + 8).map(async asset => {
          const response = await publicFetch(asset);
          if ((response.headers.get('content-type') || '').includes('text/css')) {
            assetsInCss(await response.clone().text(), asset).forEach(url => assets.add(url));
          }
          await cache.put(asset, response);
        }));
      }
    }
    const meta = await caches.open(META);
    await meta.put(POINTER, new Response(JSON.stringify({ name, release: RELEASE, resources: (await cache.keys()).map(item => item.url), previous: previous?.name || null }),
      { headers: { 'Content-Type': 'application/json' } }));
    // Retain the preceding complete shell for tabs still using its assets.
    try {
      const keys = await caches.keys();
      await Promise.all(keys.filter(key => key.startsWith(PREFIX) && key !== name && key !== previous?.name)
        .map(key => caches.delete(key)));
    } catch { /* Cleanup must never invalidate the committed snapshot. */ }
  } catch (error) {
    await caches.delete(name);
    throw error;
  }
}

self.addEventListener('message', event => {
  if (event.data?.type === 'OFFLINE_STATUS') {
    event.waitUntil(snapshot().then(async value => {
      const ready = await intact(value);
      event.source?.postMessage({ type: 'OFFLINE_STATUS_RESULT', ready, current: ready && value?.release === RELEASE });
    }));
  }
  if (event.data?.type !== 'PREPARE_OFFLINE') return;
  if (!preparing) preparing = prepare().finally(() => { preparing = undefined; });
  event.waitUntil(preparing.then(() => event.source?.postMessage({
    type: 'OFFLINE_PREPARE_DONE', message: '离线学习已就绪。学习记录保存在本机。'
  }), () => event.source?.postMessage({
    type: 'OFFLINE_PREPARE_FAILED', message: '离线准备未完成，请检查网络后重试。已有离线内容会保留。'
  })));
});

self.addEventListener('fetch', event => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin ||
      request.headers.has('authorization') || url.pathname.startsWith('/api/')) return;
  const path = documentPath(url);
  if (request.mode === 'navigate') {
    event.respondWith((async () => {
      try { return await fetch(request); }
      catch {
        const current = await snapshot();
        const cached = current && path && await (await caches.open(current.name)).match(path);
        return cached || new Response(FALLBACK, { status: 503, headers: { 'Content-Type': 'text/html; charset=utf-8' } });
      }
    })());
    return;
  }
  if (!staticAsset(url)) return;
  event.respondWith((async () => {
    const current = await snapshot();
    if (current) {
      const cached = await (await caches.open(current.name)).match(request);
      if (cached) return cached;
      if (current.previous && await caches.has(current.previous)) {
        const old = await (await caches.open(current.previous)).match(request);
        if (old) return old;
      }
    }
    return fetch(request);
  })());
});
