import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const owner = process.env.GH_PAGES_OWNER || 'RaymondLEE145';
const repo = process.env.GH_PAGES_REPO || 'globalvertical-fcl-explainer';
const siteUrl = (process.env.GH_PAGES_SITE_URL || `https://${owner.toLowerCase()}.github.io`).replace(/\/+$/, '');
const basePath = process.env.GH_PAGES_BASE_PATH || `/${repo}`;
const nextBin = path.join(root, 'node_modules', 'next', 'dist', 'bin', 'next');

const env = {
  ...process.env,
  GITHUB_PAGES: 'true',
  NEXT_PUBLIC_SITE_URL: siteUrl,
  NEXT_PUBLIC_BASE_PATH: basePath,
  NEXT_PUBLIC_CANONICAL_PATH: basePath,
  NEXT_TELEMETRY_DISABLED: '1'
};

console.log(`Building static GitHub Pages export: ${siteUrl}${basePath}/`);
const result = spawnSync(process.execPath, [nextBin, 'build'], {
  cwd: root,
  env,
  stdio: 'inherit'
});

if (result.error) {
  console.error(result.error);
  process.exit(1);
}
if (result.status !== 0) process.exit(result.status ?? 1);
console.log(`Static export ready in out/ for ${siteUrl}${basePath}/`);
