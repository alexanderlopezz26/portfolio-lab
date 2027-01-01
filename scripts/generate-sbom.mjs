import { createHash } from 'node:crypto';
import { readFile, writeFile, rename, rm } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const TRACKED_RUNTIME_MODULES = [
  { path: 'index.html', type: 'application', description: 'Main offline Engineering Portfolio Hub shell' },
  { path: 'atlas.html', type: 'application', description: 'Interactive Architecture Atlas shell' },
  { path: 'app.js', type: 'library', description: 'Zero-dependency catalog search, filter, and dossier renderer' },
  { path: 'ecosystem-ui.js', type: 'library', description: 'Project Health Center, Verifiable Releases, and Showcase UI' },
  { path: 'product-page.js', type: 'library', description: 'Independent technical product sheet renderer' },
  { path: 'atlas.js', type: 'library', description: 'Interactive SVG layered architecture and dependency explorer' },
  { path: 'academy-core.js', type: 'library', description: 'Schema-v1 progress validator and lesson evidence engine' },
  { path: 'academy-content.js', type: 'data', description: 'Six-route engineering curriculum and algorithm comparisons' },
  { path: 'academy.js', type: 'library', description: 'Interactive academy and reproducible simulators UI' },
  { path: 'optimization.js', type: 'library', description: 'Exact 0/1 deadline knapsack vs greedy solver' },
  { path: 'i18n.js', type: 'library', description: 'Zero-dependency ES/EN client-side internationalization engine' },
  { path: 'theme.js', type: 'library', description: 'Zero-FOUC segmented System/Light/Dark theme controller' },
  { path: 'styles.css', type: 'data', description: 'Semantic design system tokens and responsive styles' },
  { path: 'atlas.css', type: 'data', description: 'Architecture Atlas semantic styles' },
  { path: 'scripts/build-atlas.py', type: 'application', description: 'Python 3 AST/ESM privacy-preserving static architecture analyzer' },
  { path: 'scripts/collect-ecosystem-health.mjs', type: 'application', description: 'Node 24 GitHub health and verifiable release collector' },
  { path: 'scripts/portfolio.ps1', type: 'application', description: 'PowerShell 7 interactive Windows portfolio launcher' }
];

export async function generateCycloneDxSbom(rootDir) {
  const pkg = JSON.parse(await readFile(path.join(rootDir, 'package.json'), 'utf8'));
  const components = [];
  for (const mod of TRACKED_RUNTIME_MODULES) {
    const abs = path.join(rootDir, mod.path);
    const raw = await readFile(abs);
    const sha256 = createHash('sha256').update(raw).digest('hex');
    components.push({
      type: mod.type,
      name: mod.path,
      version: pkg.version,
      description: mod.description,
      scope: 'required',
      licenses: [{ license: { id: 'MIT' } }],
      hashes: [{ alg: 'SHA-256', content: sha256 }],
      purl: `pkg:generic/alexanderlopezz26/portfolio-lab@${pkg.version}#${encodeURIComponent(mod.path)}`
    });
  }

  return {
    bomFormat: 'CycloneDX',
    specVersion: '1.5',
    version: 1,
    metadata: {
      timestamp: new Date().toISOString(),
      tools: {
        components: [
          {
            type: 'application',
            name: 'scripts/generate-sbom.mjs',
            version: pkg.version,
            description: 'Zero-dependency PortfolioLab CycloneDX 1.5 SBOM generator (Node.js 24)'
          }
        ]
      },
      component: {
        type: 'application',
        name: pkg.name,
        version: pkg.version,
        licenses: [{ license: { id: 'MIT' } }],
        description: 'Zero-dependency offline Engineering Portfolio & Project Intelligence Hub (0 external runtime npm dependencies)',
        purl: `pkg:github/alexanderlopezz26/portfolio-lab@${pkg.version}`
      },
      properties: [
        { name: 'portfoliolab:runtime_external_npm_dependencies', value: '0' },
        { name: 'portfoliolab:runtime_external_python_dependencies', value: '0' },
        { name: 'portfoliolab:offline_compatible', value: 'true' }
      ]
    },
    components,
    dependencies: [
      {
        ref: `pkg:github/alexanderlopezz26/portfolio-lab@${pkg.version}`,
        dependsOn: components.map(c => c.purl)
      }
    ]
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

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const root = path.resolve(fileURLToPath(new URL('../', import.meta.url)));
  const outArgIdx = process.argv.indexOf('--output');
  const outPath = outArgIdx >= 0 && process.argv[outArgIdx + 1]
    ? path.resolve(process.argv[outArgIdx + 1])
    : path.join(root, 'demo', 'sbom.cdx.json');
  const sbom = await generateCycloneDxSbom(root);
  await writeAtomic(outPath, JSON.stringify(sbom, null, 2) + '\n');
  console.log(`CycloneDX 1.5 SBOM generated (${sbom.components.length} components, 0 external runtime deps): ${path.basename(outPath)}`);
}
