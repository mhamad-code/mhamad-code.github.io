#!/usr/bin/env node
/* يبني data/projects.json من مستودعات GitHub العامة لحساب mhamad-code (بدون Fork)
   ثم يدمج data/projects.manual.json (تصحيحات + مشاريع يدوية خارج GitHub).
   التوكن يُقرأ من متغير البيئة GITHUB_TOKEN داخل GitHub Actions فقط، ولا يُكتب في أي ملف. */
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import path from 'node:path';

const ROOT = process.cwd();
const USER = process.env.GITHUB_USER || 'mhamad-code';
const TOKEN = process.env.GITHUB_TOKEN || '';
const API = 'https://api.github.com';
const EXCLUDE_REPOS = new Set(['design', 'mhamad-code.github.io']);
const headers = { Accept: 'application/vnd.github+json', 'User-Agent': 'mhamad-code-site-projects' };
if (TOKEN) headers.Authorization = `Bearer ${TOKEN}`;

const APP_LANGS = new Set(['Kotlin', 'Dart', 'Java', 'Swift', 'C++', 'C#', 'Objective-C', 'C']);
const WEB_LANGS = new Set(['HTML', 'CSS', 'JavaScript', 'TypeScript', 'Vue', 'Svelte', 'MDX', 'Astro', 'PHP']);

const slugify = (s) => String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'project';
const isHttp = (u) => typeof u === 'string' && /^https?:\/\//.test(u);
const assetType = (name) => {
  const m = /\.([a-z0-9]+)$/i.exec(String(name));
  const ext = m ? m[1].toLowerCase() : '';
  if (['apk', 'aab'].includes(ext)) return 'apk';
  if (['zip', 'rar', '7z', 'tar', 'gz'].includes(ext)) return 'zip';
  if (ext === 'pdf') return 'pdf';
  if (['exe', 'msi', 'dmg', 'deb', 'appimage'].includes(ext)) return 'installer';
  if (['png', 'jpg', 'jpeg', 'webp', 'gif', 'svg'].includes(ext)) return 'image';
  return 'file';
};

function inferType(repo) {
  if (APP_LANGS.has(repo.language)) return 'app';
  if (isHttp(repo.homepage)) return 'web';
  if (WEB_LANGS.has(repo.language)) return 'web';
  return 'other';
}

async function gh(url) {
  const res = await fetch(url, { headers });
  if (!res.ok) {
    console.warn(`[skip] ${url} -> ${res.status}`);
    return null;
  }
  return res.json();
}

const fileExists = async (rel) => {
  try { await readFile(path.join(ROOT, rel)); return true; } catch { return false; }
};

function mapRelease(x) {
  return {
    tag: x.tag_name || x.tag || '',
    name: x.name || x.tag_name || x.tag || '',
    date: String(x.published_at || x.created_at || x.date || '').slice(0, 10),
    url: x.html_url || x.url || '',
    notes: x.body || x.notes || '',
    prerelease: !!x.prerelease,
    assets: (x.assets || []).map((a) => ({
      name: a.name,
      url: a.browser_download_url || a.url,
      size: Number(a.size) || 0,
      type: a.type || assetType(a.name),
    })),
  };
}

async function main() {
  const manualPath = path.join(ROOT, 'data', 'projects.manual.json');
  let manual = {};
  try {
    manual = JSON.parse(await readFile(manualPath, 'utf8'));
  } catch (e) {
    if (e.code !== 'ENOENT') throw e;
  }
  const overrides = manual.overrides || {};
  const excluded = new Set([...(manual.exclude || []), ...EXCLUDE_REPOS]);

  const repos = await gh(`${API}/users/${USER}/repos?per_page=100&type=owner&sort=pushed`);
  if (!Array.isArray(repos)) throw new Error('GitHub repos request failed');

  const projects = [];
  const usedSlugs = new Set();

  for (const r of repos) {
    if (r.fork || excluded.has(r.name)) continue;
    const slug = slugify(r.name);
    const ov = overrides[slug] || overrides[r.name] || {};
    if (ov.hidden) continue;

    let releases = [];
    const rel = await gh(`${API}/repos/${USER}/${r.name}/releases?per_page=10`);
    if (Array.isArray(rel)) releases = rel.filter((x) => !x.draft).map(mapRelease);
    if (Array.isArray(ov.releases)) {
      const manualTags = new Set(ov.releases.map((x) => x.tag));
      releases = [...ov.releases.map(mapRelease), ...releases.filter((x) => !manualTags.has(x.tag))];
    }

    const aboutRel = `projects/${slug}/ABOUT.md`;
    const about = (await fileExists(aboutRel)) ? aboutRel : '';
    const homepage = isHttp(r.homepage) ? r.homepage : '';
    const demo = ov.demo !== undefined ? (isHttp(ov.demo) ? ov.demo : '') : homepage;

    usedSlugs.add(slug);
    projects.push({
      slug,
      source: 'github',
      name: r.name,
      title: ov.title || r.name,
      summary: ov.summary !== undefined ? ov.summary : (r.description || ''),
      type: ov.type || inferType(r),
      language: r.language || '',
      topics: Array.isArray(r.topics) ? r.topics : [],
      repo: r.html_url,
      branch: r.default_branch || 'main',
      homepage,
      demo,
      apk: ov.apk || '',
      cover: ov.cover || '',
      images: Array.isArray(ov.images) ? ov.images : [],
      links: Array.isArray(ov.links) ? ov.links : [],
      releases,
      about,
      featured: !!ov.featured,
      archived: !!r.archived,
      createdAt: r.created_at || '',
      updatedAt: ov.updatedAt || r.pushed_at || '',
    });
  }

  for (const m of manual.projects || []) {
    const slug = slugify(m.slug || m.name);
    if (usedSlugs.has(slug) || excluded.has(slug)) continue;
    usedSlugs.add(slug);
    const aboutRel = `projects/${slug}/ABOUT.md`;
    projects.push({
      slug,
      source: 'manual',
      name: m.name || slug,
      title: m.title || m.name || slug,
      summary: m.summary || '',
      type: m.type || 'other',
      language: m.language || '',
      topics: Array.isArray(m.topics) ? m.topics : [],
      repo: isHttp(m.repo) ? m.repo : '',
      branch: m.branch || '',
      homepage: isHttp(m.homepage) ? m.homepage : '',
      demo: isHttp(m.demo) ? m.demo : '',
      apk: isHttp(m.apk) ? m.apk : '',
      cover: m.cover || '',
      images: Array.isArray(m.images) ? m.images : [],
      links: Array.isArray(m.links) ? m.links : [],
      releases: Array.isArray(m.releases) ? m.releases.map(mapRelease) : [],
      about: (await fileExists(aboutRel)) ? aboutRel : (m.about || ''),
      featured: !!m.featured,
      archived: !!m.archived,
      status: m.status || '',
      createdAt: m.createdAt || '',
      updatedAt: m.updatedAt || '',
    });
  }

  projects.sort((a, b) => {
    if (a.featured !== b.featured) return a.featured ? -1 : 1;
    return String(b.updatedAt || '').localeCompare(String(a.updatedAt || ''));
  });

  const out = {
    generatedAt: new Date().toISOString(),
    source: `https://github.com/${USER}`,
    projects,
  };
  await mkdir(path.join(ROOT, 'data'), { recursive: true });
  await writeFile(path.join(ROOT, 'data', 'projects.json'), JSON.stringify(out, null, 2) + '\n', 'utf8');
  console.log(`wrote data/projects.json: ${projects.length} projects`);
}

main().catch((e) => { console.error(e); process.exit(1); });
