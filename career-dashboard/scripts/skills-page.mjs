import { writeFile } from 'node:fs/promises';
import { roles, terms } from '../site/catalog.mjs';

function rankings(jobs) {
  const counts = Object.keys(terms).map(skill => [skill, jobs.filter(job => job.skills.includes(skill)).length])
    .filter(([, count]) => count)
    .sort(([a, countA], [b, countB]) => countB - countA || a.localeCompare(b));
  const rows = counts.map(([skill, count]) => {
    const share = Math.round(count / jobs.length * 100);
    return `<div class="rank"><span>${skill}</span><meter min="0" max="100" value="${share}" aria-label="${skill} share"></meter><span>${share}%</span></div>`;
  });
  return `<p class="muted">${jobs.length} matching postings</p>${rows.join('\n') || '<p>No skill mentions in this sample.</p>'}`;
}

function market(jobs, name, open = '') {
  const breakdown = Object.keys(roles).map(role => `<details class="card">
    <summary>${role}</summary>${rankings(jobs.filter(job => job.role === role))}
  </details>`).join('\n');
  return `<details class="card" ${open}><summary>${name}</summary>
    <h3>All six roles</h3>${rankings(jobs)}
    <div class="stack"><h3>By role</h3>${breakdown}</div>
  </details>`;
}

export async function writeSkills(path, snapshot) {
  const jobs = snapshot.jobs.filter(job => job.kind === 'job' && job.experience);
  const startingPoints = Object.entries(roles).map(([role, [, skills]]) => `<article class="card">
    <h3>${role}</h3><div class="chips">${skills.split(',').map(skill =>
      `<a class="chip" href="./study.html?skill=${encodeURIComponent(skill)}">${skill}</a>`).join('')}</div>
  </article>`).join('\n');
  await writeFile(path, `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Skills radar | Career Radar</title>
  <link rel="stylesheet" href="./styles.css">
</head>
<body>
  <aside class="sidebar">
    <a class="brand" href="./"><span aria-hidden="true">◈</span> Career Radar</a>
    <nav aria-label="Dashboard">
      <a href="./">Job market</a>
      <a href="./internships.html">Paid internships</a>
      <a href="./skills.html" aria-current="page">Skills radar</a>
      <a href="./study.html">Study tracker</a>
    </nav>
    <p class="sidebar-note">Data &amp; AI careers</p>
  </aside>
  <main>
    <header><h1>Skills radar</h1></header>
    <h2>Skills mentioned in postings</h2>
    <p class="muted">Percentages show the share of sampled postings mentioning each skill.</p>
    <div class="stack">${market(jobs.filter(job => job.india), 'India', 'open')}${market(jobs, 'Global')}</div>
    <div class="section-head"><h2>Study starting points</h2></div>
    <p class="muted">Choose a skill to open it in your study plan.</p>
    <div class="guides">${startingPoints}</div>
  </main>
</body>
</html>\n`);
}
