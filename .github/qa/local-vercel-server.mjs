import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';

const deployRoot = path.resolve('deploy/vercel');
const dashboardRoot = path.resolve('dashboard');
const port = Number(process.env.PORT || 4173);

const types = {
  '.mjs': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm'
};

const dashboardAssets = new Set([
  'phase-archive.css', 'phase-signatures.css', 'phase-responsive.css',
  'phase-hero-scenes.css', 'glass-ui.css', 'phase-personalization.css',
  'phase-editorial-media.css', 'phase-taxonomy.js', 'phase-visuals.js',
  'phase-data.js', 'phase-runtime.js', 'phase-signatures.js', 'tesla-mobile.js',
  'phase-hero-fix.js', 'phase10r-archive.js', 'phase-hero-scenes.js',
  'aegis-current.js', 'phase-personalization.js', 'phase-editorial-media.js'
]);

const deployAssets = new Set([
  'tesla-home.css', 'tesla-site.css', 'tesla-site.js',
  'lab/state.mjs', 'lab/lab.js', 'lab/lab.css', 'lab/worker.js', 'lab/python-bundle.json', 'lab/current-data.js',
  'prototype-cases.json', 'prototype.js', 'prototype.css', 'tesla-editorial.css', 'research-story.css', 'aegisland-unified.css', 'home-evidence.css', 'home-evidence.js', 'home-film-restore.css', 'home-film-restore.js', 'phase-explorer.js', 'presentation.js', 'presentation.css', 'aegisland.css', 'signature.css', 'research-home.css', 'research-media.css', 'phase-polish.css',
  'phase-polish-fixes.css', 'phase-polish-v2.css', 'phase-ui-consistency.css', 'final-convergence.css', 'final-convergence-base.css', 'craft-polish.css', 'phase-reading-responsive.css', 'home-hero-contrast.css', 'frozen-lineage.js', 'ornik-fdi.css',
  'research-workspace.css', 'research-workspace.js', 'tesla-bundle.css', 'ui-review.css', 'site-refresh.css', 'phase-report.css', 'phase24.js', 'phase25-feature.css', 'phase25-explorer.js', 'phase25-explorer-data.json', 'failure-atlas.css', 'failure-atlas.js', 'failure-atlas-data.json', 'aegisland-brand.css', 'model-vase.css', 'model-vase-evidence.js', 'model-vase-mark.svg'
]);

const sendFile = async (res, file) => {
  try {
    const body = await fs.readFile(file);
    res.writeHead(200, {
      'content-type': types[path.extname(file).toLowerCase()] || 'application/octet-stream',
      'cache-control': 'no-store',
      'x-content-type-options': 'nosniff'
    });
    res.end(body);
  } catch {
    res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' });
    res.end('Not found');
  }
};

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url || '/', `http://${req.headers.host || `127.0.0.1:${port}`}`);
  const p = url.pathname;

  if (/^\/phase22-detector-study\/?$/i.test(p)) {
    return sendFile(res, path.join(deployRoot, 'phase22-detector-study.html'));
  }

  if (/^\/(?:prototype|camera-lab)\/?$/i.test(p)) {
    return sendFile(res, path.join(deployRoot, 'prototype.html'));
  }

  if (/^\/model-vase\/?$/i.test(p)) {
    return sendFile(res, path.join(deployRoot, 'model-vase.html'));
  }
  if (/^\/confidence-audit\/?$/i.test(p)) {
    return sendFile(res, path.join(deployRoot, 'confidence-audit.html'));
  }
  if (/^\/fdi-results\/?$/i.test(p)) {
    return sendFile(res, path.join(deployRoot, 'fdi-results.html'));
  }
  if (/^\/ornik-fdi\/?$/i.test(p)) {
    return sendFile(res, path.join(deployRoot, 'ornik-fdi.html'));
  }
  if (p === '/failure-atlas.js') {
    return sendFile(res, path.join(deployRoot, 'failure-atlas-live.js'));
  }
  if (p === '/failure-atlas-frozen.js') {
    return sendFile(res, path.join(deployRoot, 'failure-atlas.js'));
  }
  if (/^\/failure-atlas\/?$/i.test(p)) {
    return sendFile(res, path.join(deployRoot, 'failure-atlas-current.html'));
  }
  if (/^\/reproduce\/?$/i.test(p)) {
    return sendFile(res, path.join(deployRoot, 'reproduce.html'));
  }

  // Mirror deploy/vercel/vercel.json: the detector reports and frozen evidence
  // pages must win before the generic historical route.
  if (/^\/phases\/phase23\/?$/i.test(p)) {
    return sendFile(res, path.join(deployRoot, 'phase23.html'));
  }
  if (/^\/phases\/phase24\/?$/i.test(p)) {
    return sendFile(res, path.join(deployRoot, 'phase24.html'));
  }
  if (/^\/phases\/phase25\/?$/i.test(p)) {
    return sendFile(res, path.join(deployRoot, 'phase25.html'));
  }
  if (/^\/phases\/phase(?:12|13a|13b|13c|1[4-9]|2[0-2])\/?$/i.test(p)) {
    return sendFile(res, path.join(dashboardRoot, 'phases', 'frozen.html'));
  }
  if (p === '/phases/phase11' || p === '/phases/phase11/') {
    return sendFile(res, path.join(deployRoot, 'phase11.html'));
  }
  if (p === '/phases' || p === '/phases/') {
    return sendFile(res, path.join(dashboardRoot, 'phases', 'index.html'));
  }
  if (/^\/phases\/phase[^/]+\/?$/.test(p)) {
    return sendFile(res, path.join(dashboardRoot, 'phases', 'phase.html'));
  }
  if (p.startsWith('/dashboard/')) {
    const relative = p.slice('/dashboard/'.length);
    if (!relative.includes('..')) return sendFile(res, path.join(dashboardRoot, relative));
  }
  if (p.startsWith('/film/')) {
    const relative = p.slice('/film/'.length);
    if (!relative.includes('..') && !relative.includes('/')) return sendFile(res, path.join(deployRoot, 'film', relative));
  }
  if (p.startsWith('/media/')) {
    const relative = p.slice('/media/'.length);
    if (!relative.includes('..')) return sendFile(res, path.join(deployRoot, 'media', relative));
  }
  if (p.startsWith('/data/')) {
    const relative = p.slice('/data/'.length);
    if (!relative.includes('..')) return sendFile(res, path.join(deployRoot, 'data', relative));
  }

  const asset = p.replace(/^\//, '');
  if (deployAssets.has(asset)) return sendFile(res, path.join(deployRoot, asset));
  if (dashboardAssets.has(asset)) return sendFile(res, path.join(dashboardRoot, asset));
  if (p === '/favicon.svg' || p === '/favicon.ico') return sendFile(res, path.join(deployRoot, 'favicon.svg'));
  if (p === '/' || p === '/index.html') return sendFile(res, path.join(deployRoot, 'index.html'));

  res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' });
  res.end('Not found');
});

server.listen(port, '127.0.0.1', () => console.log(`local-vercel-server listening on http://127.0.0.1:${port}`));
