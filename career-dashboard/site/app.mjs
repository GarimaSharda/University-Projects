import { roles } from './catalog.mjs';
import { deadlineDate, sortByDeadline } from './deadlines.mjs';

const byId = id => document.getElementById(id);
const panels = {jobs:'Job market', internships:'Paid internships', skills:'Skills radar', study:'Study tracker'};
const storageKey = 'university-projects.career-radar.study.v1';
const statuses = ['To do', 'In progress', 'Done'];
let snapshot;
let feedError = false;
let limit = 20;
let activePanel = 'jobs';
let tasks = [];
try {
  const stored = JSON.parse(localStorage.getItem(storageKey) ?? '[]');
  if (Array.isArray(stored)) tasks = stored.filter(task => task && typeof task.name === 'string');
} catch { /* Browser storage may be disabled. */ }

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
function selectPanel() {
  const hash = location.hash.slice(1);
  const selected = Object.prototype.hasOwnProperty.call(panels, hash) ? hash : 'jobs';
  for (const key of Object.keys(panels)) {
    byId(key).hidden = key !== selected;
    const tab = key === 'internships' ? document.querySelector('nav [data-panel=internships]') : document.querySelector('nav a[href="#' + key + '"]');
    if (key === selected) tab?.setAttribute('aria-current', 'page');
    else tab?.removeAttribute('aria-current');
  }
  if (selected === 'jobs' || selected === 'internships') {
    byId(selected).append(byId('listing-pane'));
  }
  if (selected === 'internships' && activePanel !== selected) {
    byId('role').value = '';
    byId('query').value = '';
  }
  activePanel = selected;
  limit = 20;
  byId('heading').textContent = panels[selected];
  byId('filters').hidden = selected === 'study';
}
window.addEventListener('hashchange', () => {
  selectPanel();
  if (activePanel !== 'study') renderMarket();
  byId('heading').focus();
  window.scrollTo(0, 0);
});
selectPanel();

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

function guides(role) {
  byId('guides').replaceChildren(...Object.entries(roles).filter(([name]) => !role || name === role).map(([name, [, skills]]) => {
    const card = el('article', undefined, 'card');
    const chips = el('div', undefined, 'chips');
    for (const skill of skills.split(',')) {
      const button = el('button', skill, 'secondary');
      button.type = 'button';
      button.addEventListener('click', () => {
        if (!tasks.some(task => task.name.toLowerCase() === skill.toLowerCase())) addTask(skill);
        location.hash = 'study';
      });
      chips.append(button);
    }
    card.append(el('h3', name), chips);
    return card;
  }));
}

function renderMarket() {
  const market = byId('market').value;
  const role = byId('role').value;
  const query = byId('query').value.toLowerCase().trim().split(/\s+/).filter(Boolean);
  byId('region-label').textContent = market + ' · Data & AI';
  const keywords = role || Object.keys(roles).map(name => '"' + name + '"').join(' OR ');
  const internships = activePanel === 'internships';
  byId('listing-title').textContent = internships ? 'Open paid internships' : 'Open roles';
  byId('linkedin').href = 'https://www.linkedin.com/jobs/search/?' + new URLSearchParams({keywords:internships ? '(' + keywords + ') AND internship' : keywords, location: market === 'India' ? 'India' : ''});
  const matches = (snapshot?.jobs ?? []).filter(job => {
    const content = [job.title, job.company, job.location, ...job.skills].join(' ').toLowerCase();
    return (internships ? job.kind === 'internship' && job.pay : Boolean(job.experience)) && (market !== 'India' || job.india) && (!role || job.role === role) && query.every(word => content.includes(word));
  });
  const sort = byId('deadline-sort')?.value;
  const jobs = sort ? sortByDeadline(matches, sort) : matches;
  byId('coverage').textContent = (internships ? 'Employer-confirmed pay · ' : 'Explicit 3–4 year experience requirements · ') + (snapshot ? snapshot.sources.length + ' boards available' : 'Loading employer boards') + (snapshot?.failed.length ? ' · ' + snapshot.failed.length + ' unavailable' : '');
  stats('summary', [[jobs.length, internships ? 'Matching internships' : 'Matching jobs'], [new Set(jobs.map(job => job.company)).size, 'Employers'], [jobs.filter(job => deadlineDate(job.deadlineDate) || deadlineDate(job.deadline)).length, 'With deadlines']]);
  const empty = feedError ? 'The job snapshot could not be loaded.' : snapshot?.updatedAt ? (internships ? 'No internships with confirmed pay match these filters.' : 'No postings match these filters.') : 'Waiting for the first employer feed refresh.';
  byId('listings').replaceChildren(...(jobs.length ? jobs.slice(0, limit).map(jobCard) : [el('p', empty, 'empty')]));
  byId('more').textContent = internships ? 'Show more internships' : 'Show more jobs';
  byId('more').hidden = jobs.length <= limit;
  const counts = new Map();
  for (const job of jobs) for (const skill of job.skills) counts.set(skill, (counts.get(skill) ?? 0) + 1);
  byId('sample').textContent = 'Share of ' + jobs.length + ' matching postings that mention each skill. Select a role to compare requirements.';
  byId('rankings').replaceChildren(...[...counts].sort((a,b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([skill, count]) => {
    const row = el('div', undefined, 'rank');
    const bar = el('div', undefined, 'bar');
    bar.setAttribute('aria-hidden', 'true');
    const fill = el('span');
    fill.style.width = (count / jobs.length * 100) + '%';
    bar.append(fill);
    row.append(el('span', skill), bar, el('span', Math.round(count / jobs.length * 100) + '%'));
    row.title = count + ' of ' + jobs.length + ' postings';
    return row;
  }));
  if (!counts.size) byId('rankings').append(el('p', 'No skill mentions in this sample.', 'empty'));
  guides(role);
}

for (const id of ['market','role','query','deadline-sort']) byId(id)?.addEventListener('input', () => { limit = 20; renderMarket(); });
byId('more').addEventListener('click', () => {
  const firstNew = limit;
  limit += 20;
  renderMarket();
  byId('listings').children[firstNew]?.querySelector('a')?.focus();
});


function persist() {
  const message = byId('study-message');
  try {
    localStorage.setItem(storageKey, JSON.stringify(tasks));
    message.textContent = '';
  } catch {
    message.textContent = 'Browser storage is unavailable. Export your plan to keep a copy.';
  }
  renderStudy();
}

function addTask(name, date = '') {
  tasks.push({id: crypto.randomUUID(), name, date, status:'To do', minutes:0});
  persist();
}

function renderStudy() {
  stats('study-stats', [[tasks.length, 'Planned tasks'], [tasks.filter(task => task.status === 'Done').length, 'Completed'], [tasks.reduce((sum, task) => sum + task.minutes, 0), 'Minutes studied']]);
  byId('tasks').replaceChildren(...tasks.map(task => {
    const card = el('article', undefined, 'task');
    const identity = el('div');
    identity.append(el('h3', task.name), el('p', task.date ? 'Due ' + task.date : 'No target date', 'muted'));
    const controls = el('div', undefined, 'actions');
    const statusLabel = el('label', 'Status');
    const status = el('select');
    status.append(...statuses.map(value => new Option(value, value)));
    status.value = task.status;
    status.addEventListener('change', () => { task.status = status.value; persist(); });
    statusLabel.append(status);
    const timeLabel = el('label', 'Minutes studied');
    const minutes = el('input');
    minutes.type = 'number';
    minutes.min = '0';
    minutes.max = '100000';
    minutes.value = task.minutes;
    minutes.addEventListener('change', () => {
      if (!minutes.checkValidity()) { minutes.reportValidity(); minutes.value = task.minutes; return; }
      task.minutes = Number(minutes.value);
      persist();
    });
    timeLabel.append(minutes);
    const remove = el('button', 'Remove', 'secondary');
    remove.setAttribute('aria-label', 'Remove ' + task.name);
    remove.addEventListener('click', () => { tasks = tasks.filter(item => item.id !== task.id); persist(); });
    controls.append(statusLabel, timeLabel, remove);
    card.append(identity, controls);
    return card;
  }));
  if (!tasks.length) byId('tasks').append(el('p', 'Add a task above or choose a skill from Skills radar.', 'empty'));
}
renderStudy();

byId('study-form').addEventListener('submit', event => {
  event.preventDefault();
  const data = new FormData(event.currentTarget);
  const name = data.get('name').trim();
  if (!name) return;
  addTask(name, data.get('date'));
  event.currentTarget.reset();
});
byId('export').addEventListener('click', () => {
  const url = URL.createObjectURL(new Blob([JSON.stringify(tasks, null, 2)], {type:'application/json'}));
  const download = el('a');
  download.href = url;
  download.download = 'career-radar-study-plan.json';
  download.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
});
byId('import').addEventListener('click', () => byId('backup').click());
byId('backup').addEventListener('change', async event => {
  const input = event.currentTarget;
  try {
    if (!input.files.length) return;
    const backup = JSON.parse(await input.files[0].text());
    if (!Array.isArray(backup) || !backup.every(item => item && typeof item.id === 'string' &&
      typeof item.name === 'string' && item.name.trim() && item.name.length <= 100 &&
      typeof item.date === 'string' && /^$|^\d{4}-\d{2}-\d{2}$/.test(item.date) &&
      statuses.includes(item.status) && Number.isInteger(item.minutes) && item.minutes >= 0 && item.minutes <= 100000))
      throw new Error('Invalid study backup');
    const merged = new Map(tasks.map(task => [task.id, task]));
    for (const item of backup) if (!merged.has(item.id)) merged.set(item.id, item);
    tasks = [...merged.values()];
    persist();
  } catch {
    byId('study-message').textContent = 'This file is not a valid study plan backup.';
  } finally {
    input.value = '';
  }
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
