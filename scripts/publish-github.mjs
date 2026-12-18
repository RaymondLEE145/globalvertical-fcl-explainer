#!/usr/bin/env node
/**
 * Publish the Next.js source to the repository's main branch and the static
 * GitHub Pages export (out/) to its gh-pages branch using the GitHub REST API.
 *
 * Authentication: set GITHUB_TOKEN, or have the GitHub CLI (`gh`) logged in.
 * Configuration: GITHUB_OWNER / GITHUB_REPO (defaults match this deployment).
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const owner = process.env.GITHUB_OWNER || 'RaymondLEE145';
const repo = process.env.GITHUB_REPO || 'globalvertical-fcl-explainer';
const args = new Set(process.argv.slice(2));
const pagesOnly = args.has('--pages-only');
const sourceOnly = args.has('--source-only');
const apiBase = 'https://api.github.com';

function getToken() {
  if (process.env.GITHUB_TOKEN && process.env.GITHUB_TOKEN.trim()) return process.env.GITHUB_TOKEN.trim();
  const gh = process.env.GH_BIN || 'gh';
  try {
    const token = execFileSync(gh, ['auth', 'token'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
    if (token) return token;
  } catch {
    // handled below
  }
  throw new Error('No GitHub token available. Set GITHUB_TOKEN or run `gh auth login`.');
}

const token = getToken();
let repoInfo;
let defaultBranch;

async function api(route, options = {}) {
  const response = await fetch(`${apiBase}${route}`, {
    ...options,
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
      'User-Agent': 'globalvertical-fcl-publisher',
      ...(options.body ? { 'Content-Type': 'application/json' } : {})
    }
  });
  const text = await response.text();
  let data = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = text;
    }
  }
  if (!response.ok) {
    const error = new Error(`GitHub API ${response.status} on ${route}: ${typeof data === 'string' ? data : JSON.stringify(data)}`);
    error.status = response.status;
    throw error;
  }
  return data;
}

async function mapLimit(items, limit, worker) {
  const results = new Array(items.length);
  let next = 0;
  async function run() {
    while (next < items.length) {
      const index = next++;
      results[index] = await worker(items[index], index);
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, run));
  return results;
}

function walkFiles(directory, relative = '') {
  const files = [];
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    if (entry.name === '.DS_Store') continue;
    const absolute = path.join(directory, entry.name);
    const next = relative ? `${relative}/${entry.name}` : entry.name;
    if (entry.isDirectory()) files.push(...walkFiles(absolute, next));
    else if (entry.isFile()) files.push(next);
  }
  return files;
}

function sourceFiles() {
  const git = process.env.GIT_BIN || 'git';
  const output = execFileSync(git, ['ls-files', '-z'], { cwd: root, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  return output
    .split('\0')
    .filter((file) => file && fs.existsSync(path.join(root, file)));
}

function base64File(filePath) {
  return fs.readFileSync(filePath).toString('base64');
}

async function createBlobs(files) {
  return mapLimit(files, 5, async (file) => {
    const blob = await api(`/repos/${owner}/${repo}/git/blobs`, {
      method: 'POST',
      body: JSON.stringify({ content: base64File(file.absolute), encoding: 'base64' })
    });
    return { path: file.path, mode: '100644', type: 'blob', sha: blob.sha };
  });
}

async function publishTree(branch, files, message, parentSha) {
  const treeEntries = await createBlobs(files);
  const tree = await api(`/repos/${owner}/${repo}/git/trees`, {
    method: 'POST',
    body: JSON.stringify({ tree: treeEntries })
  });
  const commit = await api(`/repos/${owner}/${repo}/git/commits`, {
    method: 'POST',
    body: JSON.stringify({ message, tree: tree.sha, parents: parentSha ? [parentSha] : [] })
  });
  try {
    await api(`/repos/${owner}/${repo}/git/refs`, {
      method: 'POST',
      body: JSON.stringify({ ref: `refs/heads/${branch}`, sha: commit.sha })
    });
  } catch (error) {
    if (error.status !== 422) throw error;
    await api(`/repos/${owner}/${repo}/git/refs/heads/${branch}`, {
      method: 'PATCH',
      body: JSON.stringify({ sha: commit.sha, force: true })
    });
  }
  console.log(`Published ${files.length} files to ${branch} (${commit.sha.slice(0, 7)}).`);
  return commit.sha;
}

async function getBranchHead(branch) {
  try {
    const ref = await api(`/repos/${owner}/${repo}/git/ref/heads/${branch}`);
    return ref.object.sha;
  } catch (error) {
    if (error.status === 404 || error.status === 409) return null;
    throw error;
  }
}

async function ensureRepository() {
  try {
    repoInfo = await api(`/repos/${owner}/${repo}`);
  } catch (error) {
    if (error.status !== 404) throw error;
    repoInfo = await api('/user/repos', {
      method: 'POST',
      body: JSON.stringify({
        name: repo,
        private: false,
        description: 'GlobalVertical FCL shipping explainer - full-screen interactive EXW, FOB, CIF, DAP and DDP flow'
      })
    });
    console.log(`Created repository ${owner}/${repo}.`);
  }
  defaultBranch = repoInfo.default_branch || 'main';
}

async function ensureSeeded() {
  let head = await getBranchHead(defaultBranch);
  if (head) return head;
  const readmePath = path.join(root, 'README.md');
  const readme = fs.existsSync(readmePath)
    ? base64File(readmePath)
    : Buffer.from('# GlobalVertical FCL Shipping Explained\n').toString('base64');
  await api(`/repos/${owner}/${repo}/contents/README.md`, {
    method: 'PUT',
    body: JSON.stringify({
      message: 'Initialize repository',
      content: readme,
      branch: defaultBranch
    })
  });
  head = await getBranchHead(defaultBranch);
  if (!head) throw new Error('Repository seed commit was created but the branch head could not be read.');
  return head;
}

async function publishSource() {
  const head = await ensureSeeded();
  const files = sourceFiles().map((file) => ({ path: file, absolute: path.join(root, file) }));
  const commit = await publishTree(defaultBranch, files, 'Publish GlobalVertical FCL explainer source', head);
  return commit;
}

async function publishPages() {
  const outDir = path.join(root, 'out');
  if (!fs.existsSync(path.join(outDir, 'index.html'))) {
    throw new Error('out/index.html not found. Run `npm run build:pages` first.');
  }
  const head = await ensureSeeded();
  let pagesHead = await getBranchHead('gh-pages');
  if (!pagesHead) {
    await api(`/repos/${owner}/${repo}/git/refs`, {
      method: 'POST',
      body: JSON.stringify({ ref: 'refs/heads/gh-pages', sha: head })
    });
    pagesHead = await getBranchHead('gh-pages');
  }
  const files = walkFiles(outDir).map((file) => ({ path: file, absolute: path.join(outDir, file) }));
  return publishTree('gh-pages', files, 'Deploy static GitHub Pages build', pagesHead);
}

async function enablePages() {
  const pageUrl = `https://${owner.toLowerCase()}.github.io/${repo}/`;
  let pages;
  try {
    pages = await api(`/repos/${owner}/${repo}/pages`);
  } catch (error) {
    if (error.status !== 404) throw error;
    pages = await api(`/repos/${owner}/${repo}/pages`, {
      method: 'POST',
      body: JSON.stringify({ source: { branch: 'gh-pages', path: '/' } })
    });
    console.log('Enabled GitHub Pages from gh-pages.');
  }
  if (!pages || !pages.html_url) {
    pages = await api(`/repos/${owner}/${repo}/pages`, {
      method: 'PUT',
      body: JSON.stringify({ source: { branch: 'gh-pages', path: '/' } })
    });
  }
  let status = pages.status;
  for (let attempt = 0; attempt < 45; attempt += 1) {
    console.log(`Pages status: ${status}`);
    if (status === 'built') break;
    await new Promise((resolve) => setTimeout(resolve, 8000));
    const current = await api(`/repos/${owner}/${repo}/pages`);
    status = current.status;
    pages = current;
  }
  console.log(`GitHub Pages URL: ${pages.html_url || pageUrl}`);
  return pages;
}

await ensureRepository();

if (!pagesOnly) await publishSource();
if (!sourceOnly) {
  await publishPages();
  await enablePages();
}

console.log(`Repository: https://github.com/${owner}/${repo}`);
