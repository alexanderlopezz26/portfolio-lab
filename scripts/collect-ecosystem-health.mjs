import { spawnSync } from 'node:child_process';
import { writeFile, rename, rm } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const ECOSYSTEM_REPOS = [
  {
    id: 'documentos',
    slug: 'docops-qa',
    name: 'DocOps QA',
    owner: 'alexanderlopezz26',
    repo: 'docops-qa',
    primaryWorkflowHints: ['DocOps', 'CI'],
    compatibility: 'Windows x64 portable, Python 3.12–3.15, PostgreSQL 18 / SQLite, Docker',
  },
  {
    id: 'decisiones',
    slug: 'decisionops',
    name: 'DecisionOps',
    owner: 'alexanderlopezz26',
    repo: 'decisionops',
    primaryWorkflowHints: ['DecisionOps', 'CI'],
    compatibility: 'Windows x64 portable, Python 3.13–3.15, PostgreSQL 18 / SQLite, Docker',
  },
  {
    id: 'inventario',
    slug: 'inventoryops',
    name: 'InventoryOps',
    owner: 'alexanderlopezz26',
    repo: 'InventoryOps',
    primaryWorkflowHints: ['InventoryOps', 'CI'],
    compatibility: 'Windows x64 portable, Node.js 24 LTS (0 npm deps), node:sqlite, Docker',
  },
  {
    id: 'empaque',
    slug: 'autopack',
    name: 'AutoPack',
    owner: 'alexanderlopezz26',
    repo: 'autopack',
    primaryWorkflowHints: ['AutoPack', 'CI', 'Checks'],
    compatibility: 'Windows x64 portable, Python 3.14, SQLite / PostgreSQL 18, OPC UA / MQTT',
  },
  {
    id: 'vision',
    slug: 'visionline-edge-qa',
    name: 'VisionLine Edge QA',
    owner: 'alexanderlopezz26',
    repo: 'Visionline-edge',
    primaryWorkflowHints: ['VisionLine', 'CI'],
    compatibility: 'Windows x64 portable, Python 3.14–3.15, PostgreSQL 18 / SQLite, Docker',
  },
  {
    id: 'portfoliolab',
    slug: 'portfoliolab',
    name: 'PortfolioLab',
    owner: 'alexanderlopezz26',
    repo: 'portfolio-lab',
    primaryWorkflowHints: ['PortfolioLab CI', 'CI'],
    compatibility: '100% Offline HTML/CSS/JS, GitHub Pages, Windows x64 portable + PowerShell 7',
  },
];

const REQUIRED_DOCS = ['README.md', 'README.en.md', 'ARCHITECTURE.md', 'CHANGELOG.md', 'SECURITY.md', 'LICENSE'];

export function computeFreshness(verifiedAtIso, nowMs = Date.now()) {
  const ts = Date.parse(verifiedAtIso);
  if (!Number.isFinite(ts)) {
    return { status: 'unknown', ageDays: null, label: 'Fecha desconocida' };
  }
  const ageDays = Math.max(0, Math.floor((nowMs - ts) / 86400000));
  if (ageDays <= 7) return { status: 'fresh', ageDays, label: 'Vigente' };
  if (ageDays <= 30) return { status: 'aging', ageDays, label: 'Revisar pronto' };
  return { status: 'stale', ageDays, label: 'Desactualizado' };
}

export function classifyReleasePublication({ draft, prerelease, tagCommitSha, assets }) {
  if (draft) return 'draft';
  const binaryAssets = (assets || []).filter(a => !a.isChecksumFile && !a.isSbomFile);
  if (!binaryAssets.length) return 'tag_only_no_binary';
  const allAccessible = binaryAssets.every(a => a.verifiedAccessible === true);
  if (!allAccessible) return 'asset_unreachable';
  const allHashed = binaryAssets.every(a => typeof a.sha256 === 'string' && /^[a-f0-9]{64}$/i.test(a.sha256));
  if (!tagCommitSha || !allHashed) return 'published_unverified_checksum';
  return prerelease ? 'prerelease_verified' : 'published_verified';
}

export function serializeHealthJs(manifest) {
  return 'globalThis.PORTFOLIO_HEALTH = ' + JSON.stringify(manifest)
    .replaceAll('<', '\\u003c')
    .replaceAll('>', '\\u003e')
    .replaceAll('&', '\\u0026')
    .replaceAll('\u2028', '\\u2028')
    .replaceAll('\u2029', '\\u2029') + ';\n';
}

function resolveToken() {
  const fromEnv = process.env.GITHUB_TOKEN || process.env.GH_TOKEN || '';
  if (fromEnv.trim()) return fromEnv.trim();
  const candidates = [
    process.env.GH_BIN,
    'C:\\Program Files\\GitHub CLI\\gh.exe',
    'gh',
  ].filter(Boolean);
  for (const bin of candidates) {
    const res = spawnSync(bin, ['auth', 'token'], { encoding: 'utf8', timeout: 8000 });
    if (!res.error && res.status === 0 && res.stdout.trim()) {
      return res.stdout.trim();
    }
  }
  return '';
}

async function ghJson(endpoint, token) {
  const headers = {
    Accept: 'application/vnd.github+json',
    'User-Agent': 'PortfolioLab-Health-Collector/1.0',
    'X-GitHub-Api-Version': '2022-11-28',
  };
  if (token) headers.Authorization = `Bearer ${token}`;
  const response = await fetch(`https://api.github.com/${endpoint}`, { headers });
  if (!response.ok) {
    const err = new Error(`GitHub API ${response.status} on ${endpoint}`);
    err.status = response.status;
    throw err;
  }
  return response.json();
}

async function checkAssetDownload(url) {
  try {
    const res = await fetch(url, {
      method: 'HEAD',
      redirect: 'manual',
      headers: { 'User-Agent': 'PortfolioLab-Health-Collector/1.0' },
    });
    const ok = res.status >= 200 && res.status < 400;
    return { verifiedAccessible: ok, httpStatus: res.status };
  } catch {
    return { verifiedAccessible: false, httpStatus: 0 };
  }
}

async function checkAttestation(owner, repo, sha256, token) {
  if (!sha256) return { status: 'not_available', count: 0 };
  try {
    const data = await ghJson(`repos/${owner}/${repo}/attestations/sha256:${sha256}`, token);
    const count = Array.isArray(data?.attestations) ? data.attestations.length : 0;
    if (count > 0) {
      return {
        status: 'verified',
        count,
        predicateType: data.attestations[0]?.bundle?.dsseEnvelope?.payloadType || 'in-toto',
      };
    }
    return { status: 'not_published', count: 0 };
  } catch (error) {
    if (error.status === 404) return { status: 'not_published', count: 0 };
    return { status: 'unavailable', count: 0 };
  }
}

function cleanNotes(raw) {
  if (!raw || typeof raw !== 'string') return '';
  return raw
    .replace(/\r\n/g, '\n')
    .replace(/```[\s\S]*?```/g, '')
    .split('\n')
    .map(l => l.trim())
    .filter(l => l && !l.startsWith('## '))
    .slice(0, 4)
    .join(' · ')
    .replaceAll('·', '|')
    .slice(0, 340);
}

function extractDigest(asset) {
  if (typeof asset.digest === 'string' && asset.digest.startsWith('sha256:')) {
    return asset.digest.slice('sha256:'.length).toLowerCase();
  }
  return null;
}

function pickPrimaryCiRun(runs, hints) {
  const nonDependabot = runs.filter(r =>
    r.event !== 'dynamic' &&
    !/^dependabot/i.test(r.name || '') &&
    !/github_actions in|pip in|npm in/i.test(r.name || '')
  );
  const pool = nonDependabot.length ? nonDependabot : runs;
  for (const hint of hints) {
    const found = pool.find(r => (r.name || '').toLowerCase().includes(hint.toLowerCase()));
    if (found) return found;
  }
  return pool[0] || null;
}

async function collectRepoHealth(spec, token) {
  const full = `${spec.owner}/${spec.repo}`;
  const repoInfo = await ghJson(`repos/${full}`, token);
  const branch = repoInfo.default_branch || 'main';

  const [commits, runsData, pulls, issues, tags, releases, tree] = await Promise.all([
    ghJson(`repos/${full}/commits?sha=${encodeURIComponent(branch)}&per_page=1`, token),
    ghJson(`repos/${full}/actions/runs?branch=${encodeURIComponent(branch)}&per_page=15`, token).catch(() => ({ workflow_runs: [] })),
    ghJson(`repos/${full}/pulls?state=open&per_page=100`, token).catch(() => []),
    ghJson(`repos/${full}/issues?state=open&per_page=100`, token).catch(() => []),
    ghJson(`repos/${full}/tags?per_page=8`, token).catch(() => []),
    ghJson(`repos/${full}/releases?per_page=4`, token).catch(() => []),
    ghJson(`repos/${full}/git/trees/${encodeURIComponent(branch)}`, token).catch(() => ({ tree: [] })),
  ]);

  const head = commits[0] || null;
  const headSha = head?.sha || null;
  const primaryRun = pickPrimaryCiRun(runsData.workflow_runs || [], spec.primaryWorkflowHints);
  const realOpenIssues = (Array.isArray(issues) ? issues : []).filter(i => !i.pull_request);
  const openPrs = Array.isArray(pulls) ? pulls : [];

  const rootFiles = new Set((tree.tree || []).map(item => item.path));
  const docsPresent = REQUIRED_DOCS.filter(file => rootFiles.has(file));
  const docsMissing = REQUIRED_DOCS.filter(file => !rootFiles.has(file));

  const tagMap = new Map();
  const formattedTags = (Array.isArray(tags) ? tags : []).map(t => {
    const sha = t.commit?.sha || null;
    tagMap.set(t.name, sha);
    return { name: t.name, sha, shortSha: sha ? sha.slice(0, 7) : null };
  });

  const formattedReleases = [];
  for (const rel of (Array.isArray(releases) ? releases : [])) {
    const tagCommitSha = tagMap.get(rel.tag_name) || null;
    const assets = [];
    for (const asset of (rel.assets || [])) {
      const isChecksumFile = /\.sha256$/i.test(asset.name);
      const isSbomFile = /(?:\.cdx\.json|\.spdx\.json|sbom.*\.json)$/i.test(asset.name);
      const check = await checkAssetDownload(asset.browser_download_url);
      assets.push({
        name: asset.name,
        sizeBytes: asset.size,
        downloadUrl: asset.browser_download_url,
        sha256: extractDigest(asset),
        isChecksumFile,
        isSbomFile,
        verifiedAccessible: check.verifiedAccessible,
        httpStatus: check.httpStatus,
      });
    }
    const primaryBinary = assets.find(a => !a.isChecksumFile && !a.isSbomFile);
    const sbomAsset = assets.find(a => a.isSbomFile);
    const sbom = sbomAsset
      ? { status: 'attached_to_release', fileName: sbomAsset.name, downloadUrl: sbomAsset.downloadUrl }
      : (spec.id === 'portfoliolab'
        ? { status: 'available_in_main', fileName: 'demo/sbom.cdx.json', format: 'CycloneDX 1.5' }
        : { status: 'not_published', fileName: null });
    const provenance = primaryBinary?.sha256
      ? await checkAttestation(spec.owner, spec.repo, primaryBinary.sha256, token)
      : { status: 'not_available', count: 0 };

    const publicationStatus = classifyReleasePublication({
      draft: Boolean(rel.draft),
      prerelease: Boolean(rel.prerelease),
      tagCommitSha,
      assets,
    });

    formattedReleases.push({
      version: rel.tag_name,
      tag: rel.tag_name,
      name: rel.name || rel.tag_name,
      targetCommitish: rel.target_commitish || branch,
      tagCommitSha,
      tagShortSha: tagCommitSha ? tagCommitSha.slice(0, 7) : null,
      matchesHead: Boolean(headSha && tagCommitSha && headSha === tagCommitSha),
      publishedAt: rel.published_at || rel.created_at || null,
      draft: Boolean(rel.draft),
      prerelease: Boolean(rel.prerelease),
      htmlUrl: rel.html_url,
      compatibility: spec.compatibility,
      notesExcerpt: cleanNotes(rel.body),
      assets,
      sbom,
      provenance,
      publicationStatus,
    });
  }

  const latestVerifiedRelease = formattedReleases.find(r => r.publicationStatus === 'published_verified') || null;
  let releaseSync = { state: 'no_release', commitsAhead: null, latestTag: latestVerifiedRelease?.tag || null };
  if (latestVerifiedRelease?.tagCommitSha && headSha) {
    if (latestVerifiedRelease.tagCommitSha === headSha) {
      releaseSync = { state: 'up_to_date', commitsAhead: 0, latestTag: latestVerifiedRelease.tag };
    } else {
      let commitsAhead = null;
      try {
        const cmp = await ghJson(`repos/${full}/compare/${encodeURIComponent(latestVerifiedRelease.tag)}...${encodeURIComponent(branch)}`, token);
        commitsAhead = typeof cmp.ahead_by === 'number' ? cmp.ahead_by : null;
      } catch { /* ignore */ }
      releaseSync = { state: 'commits_ahead', commitsAhead, latestTag: latestVerifiedRelease.tag };
    }
  }

  return {
    id: spec.id,
    slug: spec.slug,
    name: spec.name,
    repo: full,
    htmlUrl: repoInfo.html_url,
    defaultBranch: branch,
    license: repoInfo.license?.spdx_id || 'MIT',
    pushedAt: repoInfo.pushed_at || null,
    latestCommit: head ? {
      sha: head.sha,
      shortSha: head.sha.slice(0, 7),
      date: head.commit?.committer?.date || head.commit?.author?.date || null,
      message: (head.commit?.message || '').split('\n')[0].slice(0, 140),
    } : null,
    ci: primaryRun ? {
      workflowName: primaryRun.name,
      status: primaryRun.status,
      conclusion: primaryRun.conclusion,
      headSha: primaryRun.head_sha,
      headShortSha: primaryRun.head_sha ? primaryRun.head_sha.slice(0, 7) : null,
      matchesHead: Boolean(headSha && primaryRun.head_sha === headSha),
      updatedAt: primaryRun.updated_at,
      htmlUrl: primaryRun.html_url,
    } : null,
    openPullRequestsCount: openPrs.length,
    openIssuesCount: realOpenIssues.length,
    documentation: {
      present: docsPresent,
      missing: docsMissing,
      hasDocsDir: rootFiles.has('docs'),
      score: `${docsPresent.length}/${REQUIRED_DOCS.length}`,
    },
    tagsCount: formattedTags.length,
    tags: formattedTags,
    latestVerifiedReleaseTag: latestVerifiedRelease?.tag || null,
    releaseSync,
    releases: formattedReleases,
  };
}

async function writeAtomic(targetPath, content) {
  const dir = path.dirname(targetPath);
  const tmp = path.join(dir, `.${path.basename(targetPath)}.${randomUUID()}.tmp`);
  try {
    await writeFile(tmp, content, { encoding: 'utf8', flag: 'wx' });
    await rename(tmp, targetPath);
  } finally {
    await rm(tmp, { force: true });
  }
}

export async function runCollection({ outDir, token = resolveToken() } = {}) {
  const verifiedAt = new Date().toISOString();
  const repositories = [];
  for (const spec of ECOSYSTEM_REPOS) {
    const entry = await collectRepoHealth(spec, token);
    repositories.push(entry);
  }
  const manifest = {
    schema: 1,
    source: 'github-actions-static-manifest',
    verifiedAt,
    staleAfterDays: 30,
    agingAfterDays: 7,
    repositories,
  };
  if (outDir) {
    await writeAtomic(path.join(outDir, 'ecosystem-health.json'), JSON.stringify(manifest, null, 2) + '\n');
    await writeAtomic(path.join(outDir, 'ecosystem-health.js'), serializeHealthJs(manifest));
  }
  return manifest;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const root = path.resolve(fileURLToPath(new URL('../', import.meta.url)));
  const outDir = path.join(root, 'demo');
  const manifest = await runCollection({ outDir });
  const verifiedReleases = manifest.repositories.reduce(
    (acc, r) => acc + r.releases.filter(rel => rel.publicationStatus === 'published_verified').length,
    0
  );
  console.log(`Ecosystem health manifest updated (${manifest.verifiedAt}): ${manifest.repositories.length} repos, ${verifiedReleases} verified binary releases.`);
}
