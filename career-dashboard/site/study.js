(() => {
const byId = id => document.getElementById(id);
const storageKey = 'university-projects.career-radar.study.v1';
const statuses = ['To do', 'In progress', 'Done'];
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

function stats(target, rows) {
  byId(target).replaceChildren(...rows.map(([value, title]) => {
    const card = el('div', undefined, 'stat');
    card.append(el('strong', value), el('span', title));
    return card;
  }));
}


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
  tasks.push({id: crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2), name, date, status:'To do', minutes:0});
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

const skill = new URLSearchParams(location.search).get('skill');
if (skill) byId('study-form').elements.namedItem('name').value = skill.slice(0, 100);
})();
