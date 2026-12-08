import { roles } from './catalog.mjs';
import { deadlineDate, sortByDeadline } from './deadlines.mjs';

const byId = id => document.getElementById(id);
let snapshot;
let feedError = false;
let limit = 20;
function el(tag, value, className) {
  const item = document.createElement(tag);
  if (value !== undefined) item.textContent = value;
  if (className) item.className = className;
  return item;
}

function link(text, url) {
  const anchor = el('a', text);
  anchor.href = url;
  anchor.target = '_blank';
  anchor.rel = 'noopener';
  return anchor;
}

function stats(target, rows) {
  byId(target).replaceChildren(...rows.map(([value, title]) => {
    const card = el('div', undefined, 'stat');
    card.append(el('strong', value), el('span', title));
    return card;
  }));
}

for (const role of Object.keys(roles)) byId('role').append(new Option(role, role));
function jobCard(job) {
  const card = el('article', undefined, 'job');
  const head = el('div', undefined, 'job-header');
  const identity = el('div');
  identity.append(el('h3', job.title), el('p', job.company + ' · ' + job.location, 'muted'));
  head.append(identity, link('View posting', job.url));
  const chips = el('div', undefined, 'chips');
  chips.append(...job.skills.map(skill => el('span', skill, 'chip')));
  card.append(head, el('p', job.pay ?? job.experience, 'experience'), el('p', job.deadline || 'Closing date not listed', 'muted'), chips);
  if (job.requirements.length) {
    const details = el('details');
    const list = el('ul');
    list.append(...job.requirements.map(line => el('li', line)));
    details.append(el('summary', 'Requirements from the posting'), list);
    card.append(details);
  }
  return card;
}

function renderMarket() {
  const market = byId('market').value;
  const role = byId('role').value;
  const query = byId('query').value.toLowerCase().trim().split(/\s+/).filter(Boolean);
  byId('region-label').textContent = market + ' · Data & AI';
  const keywords = role || Object.keys(roles).map(name => '"' + name + '"').join(' OR ');
  byId('linkedin').href = 'https://www.linkedin.com/jobs/search/?' + new URLSearchParams({keywords, location: market === 'India' ? 'India' : ''});
  const matches = (snapshot?.jobs ?? []).filter(job => {
    const content = [job.title, job.company, job.location, ...job.skills].join(' ').toLowerCase();
    return Boolean(job.experience) && (market !== 'India' || job.india) && (!role || job.role === role) && query.every(word => content.includes(word));
  });
  const sort = byId('deadline-sort')?.value;
  const jobs = sort ? sortByDeadline(matches, sort) : matches;
  byId('coverage').textContent = 'Explicit 3–4 year experience requirements · ' + (snapshot ? snapshot.sources.length + ' boards available' : 'Loading employer boards') + (snapshot?.failed.length ? ' · ' + snapshot.failed.length + ' unavailable' : '');
  stats('summary', [[jobs.length, 'Matching jobs'], [new Set(jobs.map(job => job.company)).size, 'Employers'], [jobs.filter(job => deadlineDate(job.deadlineDate) || deadlineDate(job.deadline)).length, 'With deadlines']]);
  const empty = feedError ? 'The job snapshot could not be loaded.' : snapshot?.updatedAt ? 'No postings match these filters.' : 'Waiting for the first employer feed refresh.';
  byId('listings').replaceChildren(...(jobs.length ? jobs.slice(0, limit).map(jobCard) : [el('p', empty, 'empty')]));
  byId('more').hidden = jobs.length <= limit;
}

for (const id of ['market','role','query','deadline-sort']) byId(id)?.addEventListener('input', () => { limit = 20; renderMarket(); });
byId('more').addEventListener('click', () => {
  const firstNew = limit;
  limit += 20;
  renderMarket();
  byId('listings').children[firstNew]?.querySelector('a')?.focus();
});


async function loadMarket() {
  try {
    const response = await fetch('./jobs.json', {cache:'no-cache', signal:typeof AbortSignal.timeout === 'function' ? AbortSignal.timeout(10000) : undefined});
    if (!response.ok) throw new Error('Snapshot unavailable');
    const received = await response.json();
    if (!Array.isArray(received.jobs)) throw new Error('Snapshot unavailable');
    snapshot = received;
    byId('freshness').textContent = snapshot.updatedAt ? 'Updated ' + new Intl.DateTimeFormat('en-IN', {dateStyle:'medium', timeStyle:'short', timeZone:'Asia/Kolkata'}).format(new Date(snapshot.updatedAt)) + ' IST' : 'Awaiting first refresh';
    const coverage = byId('coverage');
    if (snapshot.sources.length) coverage.title = snapshot.sources.map(source => source.company).join(', ');
  } catch {
    feedError = true;
    byId('freshness').textContent = 'Job feed unavailable';
  }
  renderMarket();
}

renderMarket();
loadMarket();
