import { writeFile } from 'node:fs/promises';
import { roles, terms, india } from '../site/catalog.mjs';
import { experienceRequirement } from './experience.mjs';

const boards = {
  Razorpay:'razorpay', PhonePe:'phonepe', Meesho:'meesho', Tekion:'tekion',
  Thoughtworks:'thoughtworks', Stripe:'stripe', Databricks:'databricks',
  Cloudflare:'cloudflare', 'HackerRank':'hackerrank', 'G2':'g2crowd',
  'Freshworks':'freshworks', 'Expedia Group':'expediagroup', 'GitLab':'gitlab',
  'Fivetran':'fivetran', 'Elastic':'elastic', 'Twilio':'twilio',
  'Postman':'postman', 'Okta':'okta', 'Nutanix':'nutanix', 'Rubrik':'rubrik',
  'Coinbase':'coinbase', 'Canonical':'canonical', 'Confluent':'confluent', 'Cohesity':'cohesity', 'Zuora':'zuora',
  '6sense':'6sense', 'Zscaler':'zscaler', 'Guidewire':'guidewire', 'EarnIn':'earnin', 'Vimeo':'vimeo',
  'Samsara':'samsara', 'Motive':'motive', 'Rippling':'rippling', 'Affirm':'affirm', 'Cloudera':'cloudera', 'Deliveroo':'deliveroo'
};
const lever = { 'Agoda':'agoda', 'Karya':'karya', 'BrowserStack':'browserstack', 'Mindtickle':'mindtickle' };
const smart = {
  Bosch:'BoschGroup', Visa:'Visa', WNS:'WNSGlobalServices', Experian:'Experian', ServiceNow:'ServiceNow', 'Sopra Steria':'SopraSteria1',
  'Publicis Sapient':'PublicisGroupe', Nagarro:'Nagarro1', AECOM:'AECOM2', 'Western Digital':'WesternDigital', 'Sandisk':'Sandisk',
  'Syngenta':'SyngentaGroup', 'NielsenIQ':'NielsenIQ', 'Sutherland':'Sutherland', 'Sia':'Sia', 'Version 1':'Version1',
  'Eurofins':'Eurofins', 'Informa':'InformaGroupPlc', 'Endava':'Endava', 'Wiley':'Wiley'
};
const decode = value => value.replace(/&(#x[\da-f]+|#\d+|amp|lt|gt|quot|apos|nbsp);/gi, (full, key) => {
  if (key[0] !== '#') return {amp:'&',lt:'<',gt:'>',quot:'"',apos:"'",nbsp:' '}[key.toLowerCase()];
  const point = key[1].toLowerCase() === 'x' ? parseInt(key.slice(2), 16) : Number(key.slice(1));
  return point <= 0x10ffff ? String.fromCodePoint(point) : full;
});
const plain = value => decode(decode(value ?? '').replace(/<\/?(?:p|li|div|h[1-6]|br|ul|ol)\b[^>]*>/gi, '\n').replace(/<[^>]+>/g, ''))
  .split('\n').map(line => line.replace(/\s+/g, ' ').trim()).filter(Boolean);

function summarize(job, company, provider) {
  const title = job.title ?? job.text;
  const role = Object.keys(roles).find(name => roles[name][0].test(title));
  if (!role) return null;
  const location = [job.location?.name ?? job.categories?.location, ...(job.offices ?? []).map(office => office.name), ...(job.categories?.allLocations ?? [])].filter(Boolean);
  const lines = provider !== 'Lever' ? plain(job.content) :
    [...plain(job.description), ...(job.lists ?? []).flatMap(section => [section.text ?? '', ...plain(section.content)]), ...plain(job.additional)];
  const experience = experienceRequirement(lines);
  if (!experience) return null;
  const deadline = lines.find(line => /application deadline|closing date|apply (?:by|before|until|through)|applications close/i.test(line) && /\d|until filled|rolling/i.test(line));
  const matches = new Set();
  const requirements = [];
  const requirementsHeading = /^(?:minimum |basic |preferred |required )?(?:requirements|qualifications|skills)\b|^what (?:you.ll bring|you bring|you need)|^about you/i;
  let inRequirements = false;
  for (const line of lines) {
    if (requirementsHeading.test(line) && line.length < 100) inRequirements = true;
    if (/^(?:responsibilities|benefits|what you.ll do|about us|compensation|equal opportunity|posting information)\b/i.test(line) && line.length < 100) inRequirements = false;
    if (inRequirements || /\byears? of experience\b|\bproficien|\bexperience (with|in)\b|\bdegree\b/i.test(line)) requirements.push(line);
    for (const [skill, pattern] of Object.entries(terms)) {
      if (pattern.test(line)) matches.add(skill);
    }
  }
  const url = new URL(job.absolute_url ?? job.hostedUrl);
  if (url.protocol !== 'https:') return null;
  return {
    id: provider + '-' + job.id, title, role, company, provider, location: [...new Set(location)].join(' · ') || 'Location not listed',
    india: location.some(place => india.test(place)), url: url.href, deadline: deadline?.slice(0, 300) ?? null,
    experience: experience.evidence.slice(0, 500), skills: [...matches], requirements: [...new Set(requirements)].slice(0, 12).map(line => line.slice(0, 500))
  };
}

async function readBoard(company, token, provider) {
  const url = provider === 'Greenhouse'
    ? 'https://boards-api.greenhouse.io/v1/boards/' + token + '/jobs?content=true'
    : 'https://api.lever.co/v0/postings/' + token + '?mode=json';
  const data = await getJson(url);
  const jobs = provider === 'Greenhouse' ? data.jobs : data;
  return {company, provider, jobs: jobs.map(job => summarize(job, company, provider)).filter(Boolean)};
}

async function getJson(url) {
  const response = await fetch(url, {signal: AbortSignal.timeout(25000)});
  if (!response.ok) throw new Error('HTTP ' + response.status);
  return response.json();
}

async function readIndiaBoard(company, token) {
  const root = 'https://api.smartrecruiters.com/v1/companies/' + token + '/postings';
  const matches = [];
  for (let offset = 0; ; offset += 100) {
    const page = await getJson(root + '?country=in&limit=100&offset=' + offset);
    matches.push(...page.content.filter(posting => Object.values(roles).some(([pattern]) => pattern.test(posting.name))));
    if (page.content.length < 100 || offset + 100 >= page.totalFound) break;
  }
  const jobs = [];
  for (let index = 0; index < matches.length; index += 5) {
    const batch = matches.slice(index, index + 5);
    const details = await Promise.all(batch.map(async posting => {
      const info = await getJson(root + '/' + encodeURIComponent(posting.id));
      const sections = info.jobAd?.sections ?? {};
      const content = [sections.jobDescription?.text, '<h2>Qualifications</h2>', sections.qualifications?.text, '<h2>Posting information</h2>', sections.additionalInformation?.text].filter(Boolean).join('');
      return summarize({
        id: posting.id, title: posting.name,
        location: {name: [posting.location?.city, posting.location?.region, 'India'].filter(Boolean).join(', ')},
        absolute_url: info.postingUrl || 'https://jobs.smartrecruiters.com/' + token + '/' + posting.id,
        content
      }, company, 'SmartRecruiters');
    }));
    jobs.push(...details.filter(Boolean));
  }
  return {company, provider:'SmartRecruiters', jobs};
}
const sources = [...Object.entries(boards).map(entry => [...entry, 'Greenhouse']), ...Object.entries(lever).map(entry => [...entry, 'Lever']), ...Object.entries(smart).map(entry => [...entry, 'SmartRecruiters'])];
const results = await Promise.allSettled(sources.map(entry => entry[2] === 'SmartRecruiters' ? readIndiaBoard(...entry) : readBoard(...entry)));
const available = results.filter(item => item.status === 'fulfilled').map(item => item.value);
const failed = results.flatMap((item, index) => item.status === 'rejected' ? [sources[index][0]] : []);
if (failed.length) console.warn('Unavailable boards:', failed.join(', '));
if (!available.length) throw new Error('All employer feeds failed. Keeping the last deployed snapshot.');
const jobs = available.flatMap(source => source.jobs).sort((a, b) => Number(b.india) - Number(a.india) || a.company.localeCompare(b.company) || a.title.localeCompare(b.title));
await writeFile(process.argv[2] ?? new URL('../site/jobs.json', import.meta.url), JSON.stringify({
  updatedAt: new Date().toISOString(), sources: available.map(({company, provider}) => ({company, provider})), failed, jobs
}));
console.log('Fetched %d jobs (%d in India) across %d boards', jobs.length, jobs.filter(job => job.india).length, available.length);
