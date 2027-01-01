import assert from 'node:assert/strict';
import { access, readFile } from 'node:fs/promises';
import path from 'node:path';
import { test } from 'node:test';
import vm from 'node:vm';
import { classifyReleasePublication, computeFreshness, serializeHealthJs } from '../scripts/collect-ecosystem-health.mjs';

const root = path.resolve(import.meta.dirname, '..');

async function loadBrowserGlobal(relPath, globalName) {
  const source = await readFile(path.join(root, relPath), 'utf8');
  const ctx = { globalThis: {} };
  ctx.globalThis = ctx;
  vm.runInNewContext(source, ctx);
  return JSON.parse(JSON.stringify(ctx[globalName]));
}

test('computeFreshness classifies fresh, aging, stale, and unknown timestamps accurately', () => {
  const now = Date.parse('2027-01-15T00:00:00Z');
  assert.equal(computeFreshness('2027-01-13T00:00:00Z', now).status, 'fresh');
  assert.equal(computeFreshness('2027-01-01T00:00:00Z', now).status, 'aging');
  assert.equal(computeFreshness('2026-11-01T00:00:00Z', now).status, 'stale');
  assert.equal(computeFreshness('not-a-date', now).status, 'unknown');
});

test('classifyReleasePublication never marks a release published without verified binary, SHA-256, and commit', () => {
  const sha = 'a'.repeat(64);
  assert.equal(classifyReleasePublication({ draft: true, prerelease: false, tagCommitSha: '1234567', assets: [] }), 'draft');
  assert.equal(classifyReleasePublication({ draft: false, prerelease: false, tagCommitSha: '1234567', assets: [] }), 'tag_only_no_binary');
  assert.equal(classifyReleasePublication({
    draft: false, prerelease: false, tagCommitSha: '1234567',
    assets: [{ name: 'app.zip', isChecksumFile: false, verifiedAccessible: false, sha256: sha }]
  }), 'asset_unreachable');
  assert.equal(classifyReleasePublication({
    draft: false, prerelease: false, tagCommitSha: '1234567',
    assets: [{ name: 'app.zip', isChecksumFile: false, verifiedAccessible: true, sha256: null }]
  }), 'published_unverified_checksum');
  assert.equal(classifyReleasePublication({
    draft: false, prerelease: false, tagCommitSha: '1234567',
    assets: [{ name: 'app.zip', isChecksumFile: false, verifiedAccessible: true, sha256: sha }]
  }), 'published_verified');
  assert.doesNotMatch(serializeHealthJs({ x: '</script><script>' }), /</);
});

test('catalog covers all 6 real products with independent HTML pages, verification tiers, captures, samples, and ADRs', async () => {
  const catalog = await loadBrowserGlobal('demo/catalog.js', 'PORTFOLIO_CATALOG');
  assert.equal(catalog.projects.length, 6);
  const expectedIds = ['documentos', 'decisiones', 'inventario', 'empaque', 'vision', 'portfoliolab'];
  assert.deepEqual(catalog.projects.map(p => p.id), expectedIds);

  const validStatuses = new Set(['implemented', 'automated', 'manual', 'real_service', 'hardware', 'production_ready', 'experimental']);
  for (const proj of catalog.projects) {
    assert.ok(proj.problem && proj.problem.length > 30, `Missing problem for ${proj.id}`);
    assert.ok(proj.demoBadge && proj.demoBadge.length > 10, `Missing explicit demoBadge for ${proj.id}`);
    assert.ok(Array.isArray(proj.users) && proj.users.length >= 2, `Missing users for ${proj.id}`);
    assert.ok(Array.isArray(proj.verificationMatrix) && proj.verificationMatrix.length >= 5, `Missing matrix for ${proj.id}`);
    for (const entry of proj.verificationMatrix) {
      assert.ok(validStatuses.has(entry.status), `Invalid verification status ${entry.status} in ${proj.id}`);
      assert.ok(entry.evidence && entry.evidence.length > 10, `Missing evidence for ${entry.name}`);
      assert.match(entry.evidenceUrl || '', /^https:\/\/github\.com\/alexanderlopezz26\//, `Missing linked evidenceUrl for ${entry.name}`);
    }
    assert.ok(proj.architecture && Array.isArray(proj.architecture.flowSteps) && proj.architecture.flowSteps.length >= 4);
    assert.ok(Array.isArray(proj.screenshots) && proj.screenshots.length >= 2);
    for (const shot of proj.screenshots) {
      await access(path.join(root, shot.src));
    }
    assert.ok(Array.isArray(proj.walkthrough) && proj.walkthrough.length >= 3);
    assert.ok(proj.downloadableSample?.file);
    await access(path.join(root, proj.downloadableSample.file));
    assert.ok(Array.isArray(proj.versionComparison) && proj.versionComparison.length >= 2);
    assert.ok(Array.isArray(proj.adrs) && proj.adrs.length >= 2);
    assert.ok(Array.isArray(proj.docs) && proj.docs.length >= 4);
    assert.ok(proj.limitations && proj.limitations.length > 30);
    await access(path.join(root, proj.pageUrl));
  }
});

test('ecosystem-health static manifest covers all 6 repos with verified releases and matches JS wrapper', async () => {
  const jsonRaw = await readFile(path.join(root, 'demo/ecosystem-health.json'), 'utf8');
  const jsonManifest = JSON.parse(jsonRaw);
  const jsManifest = await loadBrowserGlobal('demo/ecosystem-health.js', 'PORTFOLIO_HEALTH');
  assert.deepEqual(jsManifest, jsonManifest);
  assert.equal(jsonManifest.repositories.length, 6);
  assert.ok(Number.isFinite(Date.parse(jsonManifest.verifiedAt)));
  for (const repo of jsonManifest.repositories) {
    assert.ok(repo.defaultBranch === 'main');
    assert.ok(repo.latestCommit?.sha && repo.latestCommit.sha.length === 40);
    assert.ok(repo.ci?.workflowName);
    assert.ok(repo.documentation?.score);
    assert.ok(Array.isArray(repo.releases) && repo.releases.length >= 1);
    const verified = repo.releases.find(r => r.publicationStatus === 'published_verified');
    assert.ok(verified, `Expected at least one verified binary release for ${repo.name}`);
    const zip = verified.assets.find(a => !a.isChecksumFile);
    assert.ok(zip && zip.verifiedAccessible && /^[a-f0-9]{64}$/i.test(zip.sha256));
  }
});

test('SEO metadata, sitemap.xml, robots.txt, CSP, and privacy guards hold across all public files', async () => {
  const sitemap = await readFile(path.join(root, 'sitemap.xml'), 'utf8');
  const robots = await readFile(path.join(root, 'robots.txt'), 'utf8');
  assert.match(robots, /Sitemap:\s*https:\/\/alexanderlopezz26\.github\.io\/portfolio-lab\/sitemap\.xml/);

  const htmlPages = [
    'index.html',
    'atlas.html',
    'products/docops-qa.html',
    'products/decisionops.html',
    'products/inventoryops.html',
    'products/autopack.html',
    'products/visionline-edge-qa.html',
    'products/portfoliolab.html',
  ];

  for (const page of htmlPages) {
    const html = await readFile(path.join(root, page), 'utf8');
    assert.ok(html.includes("default-src 'none'"), `Missing strict CSP in ${page}`);
    assert.ok(html.includes("connect-src 'none'"), `Missing connect-src none in ${page}`);
    assert.ok(html.includes('property="og:title"'), `Missing Open Graph title in ${page}`);
    assert.ok(html.includes('rel="canonical"'), `Missing canonical link in ${page}`);
    assert.ok(html.includes('id="lang-select"'), `Missing lang-select in ${page}`);
    assert.ok(html.includes('id="theme-select"'), `Missing theme-select in ${page}`);
    assert.ok(html.includes('class="theme-segmented"'), `Missing segmented theme control in ${page}`);
    if (page !== 'index.html') {
      assert.ok(sitemap.includes(page), `Missing ${page} in sitemap.xml`);
    }
  }

  const publicAssets = [
    ...htmlPages,
    'demo/catalog.js',
    'demo/ecosystem-health.json',
    'demo/ecosystem-health.js',
    'demo/sbom.cdx.json',
    'demo/atlas-summary.js',
    'demo/atlas-data.js',
    'demo/samples/docops-sample-po.json',
    'demo/samples/decisionops-backlog.csv',
    'demo/samples/inventoryops-movements.csv',
    'demo/samples/autopack-centering-deadline.json',
    'demo/samples/visionline-inspection-manifest.json',
    'demo/samples/portfoliolab-academy-progress.json',
    'sitemap.xml',
  ];
  const forbidden = /[A-Za-z]:\\|file:\/\/\/|\/Users\/|AGENTS\.md|PORTFOLIO_GUIDE\.md|DESIGN\.md|REVIEW_HANDOFF\.md|gh[pousr]_[A-Za-z0-9_]{20,}|BEGIN [A-Z ]*PRIVATE KEY/;
  for (const rel of publicAssets) {
    const content = await readFile(path.join(root, rel), 'utf8');
    assert.doesNotMatch(content, forbidden, `Privacy violation detected in public asset: ${rel}`);
  }
});

test('CycloneDX 1.5 SBOM, offline walkthrough video, and Atlas module responsibilities are valid', async () => {
  const sbom = JSON.parse(await readFile(path.join(root, 'demo/sbom.cdx.json'), 'utf8'));
  assert.equal(sbom.bomFormat, 'CycloneDX');
  assert.equal(sbom.specVersion, '1.5');
  assert.ok(Array.isArray(sbom.components) && sbom.components.length >= 15);
  for (const comp of sbom.components) {
    assert.match(comp.hashes?.[0]?.content || '', /^[a-f0-9]{64}$/);
  }
  await access(path.join(root, 'assets/demo-walkthrough.webm'));

  const summary = await loadBrowserGlobal('demo/atlas-summary.js', 'PORTFOLIO_ATLAS_SUMMARY');
  for (const pid of ['documentos', 'decisiones', 'inventario', 'empaque', 'vision', 'portfoliolab']) {
    const mods = summary.projects[pid]?.summary?.keyModules || [];
    assert.ok(mods.length >= 3, `Expected keyModules for ${pid}`);
    assert.ok(mods.every(m => typeof m.responsibility === 'string' && m.responsibility.length > 10), `Missing responsibility in ${pid}`);
  }
});
