import { writeFile } from 'node:fs/promises';

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, character => ({
    '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'
  })[character]);
}

function listing(job) {
  const {title, company, location, url, pay, deadline, skills, requirements, provider} = job;
  return `<article class="job">
    <div class="job-header"><div><h3>${escapeHtml(title)}</h3><p class="muted">${escapeHtml(company)} · ${escapeHtml(location)}</p></div>
      <a href="${escapeHtml(url)}" target="_blank" rel="noopener">${provider === 'Himalayas' ? 'View on Himalayas' : 'View employer posting'}</a></div>
    <p>${escapeHtml(pay)}</p>
    ${deadline ? '<p class="muted">' + escapeHtml(deadline) + '</p>' : ''}
    ${skills.length ? '<div class="chips">' + skills.map(skill => '<span class="chip">' + escapeHtml(skill) + '</span>').join('') + '</div>' : ''}
    ${requirements.length ? '<details><summary>Requirements from the posting</summary><ul>' +
      requirements.map(item => '<li>' + escapeHtml(item) + '</li>').join('') + '</ul></details>' : ''}
  </article>`;
}

function group(heading, jobs, empty) {
  return `<section><div class="section-head"><h2>${heading} (${jobs.length})</h2></div>
    <div class="stack">${jobs.length ? jobs.map(listing).join('\n') : '<p class="empty">' + empty + '</p>'}</div></section>`;
}

export async function writeInternships(path, snapshot) {
  const eligible = snapshot.jobs.filter(job => job.india && job.kind === 'internship' && job.pay);
  const remote = eligible.filter(job => job.remote);
  const local = eligible.filter(job => !job.remote);
  const stamp = new Intl.DateTimeFormat('en-IN', {dateStyle:'medium', timeStyle:'short', timeZone:'Asia/Kolkata'}).format(new Date(snapshot.updatedAt));
  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Paid internships | Career Radar</title>
  <link rel="stylesheet" href="./styles.css">
</head>
<body>
  <aside class="sidebar">
    <a class="brand" href="./"><span aria-hidden="true">◈</span> Career Radar</a>
    <nav aria-label="Dashboard">
      <a href="./#jobs">Job market</a>
      <a href="./internships.html" aria-current="page">Paid internships</a>
      <a href="./skills.html">Skills radar</a>
      <a href="./study.html">Study tracker</a>
    </nav>
    <p class="sidebar-note">Data &amp; AI careers</p>
  </aside>
  <main>
    <header><div><p class="intro">India · Data &amp; AI</p><h1>Paid internships</h1></div><p id="freshness">Updated ${escapeHtml(stamp)} IST</p></header>
    ${group('Remote · open to India', remote, 'No remote internships with confirmed pay in this refresh.')}
    ${group('Based in India', local, 'No India-based internships with confirmed pay in this refresh.')}
  </main>
</body>
</html>\n`;
  await writeFile(path, html);
}
