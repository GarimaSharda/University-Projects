import { writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { writeInternships } from './internships-page.mjs';
import { writeSkills } from './skills-page.mjs';
import { setTimeout as delay } from 'node:timers/promises';
import { roles, terms, india } from '../site/catalog.mjs';
import { deadlineDate } from '../site/deadlines.mjs';
import { experienceRequirement } from './experience.mjs';
import { classifyInternship, isInternship, paidEvidence } from './internships.mjs';

const boards = {
  Razorpay:'razorpay', PhonePe:'phonepe', Meesho:'meesho', Tekion:'tekion',
  Thoughtworks:'thoughtworks', Stripe:'stripe', Databricks:'databricks',
  Cloudflare:'cloudflare', 'HackerRank':'hackerrank', 'G2':'g2crowd',
  'Freshworks':'freshworks', 'Expedia Group':'expediagroup', 'GitLab':'gitlab',
  'Fivetran':'fivetran', 'Elastic':'elastic', 'Twilio':'twilio',
  'Postman':'postman', 'Okta':'okta', 'Nutanix':'nutanix', 'Rubrik':'rubrik',
  'Coinbase':'coinbase', 'Canonical':'canonical', 'Confluent':'confluent', 'Cohesity':'cohesity', 'Zuora':'zuora',
  '6sense':'6sense', 'Zscaler':'zscaler', 'Guidewire':'guidewire', 'EarnIn':'earnin', 'Vimeo':'vimeo',
  'Samsara':'samsara', 'Motive':'motive', 'Rippling':'rippling', 'Affirm':'affirm', 'Cloudera':'cloudera', 'Deliveroo':'deliveroo', 'Arcesium':'arcesiumllc',
  Enterpret:'enterpret', 'Forma.ai':'formaaiinc3', 'Instabase':'instabase', 'Veeam':'veeamsoftware',
  'Coupang':'coupang', 'Wayfair':'wayfair', 'Robinhood':'robinhood', 'Bumble':'bumble',
  'Roku':'roku', 'Okta India':'oktaindia', 'Pure Storage':'purestorage', 'Checkr':'checkr',
  'Donorbox':'donorbox', 'Branch':'branch', 'Alteryx':'alteryx', 'Ping Identity':'pingidentity',
  'Glean':'gleanwork', 'SingleStore':'singlestore', 'MongoDB':'mongodb', 'Micron':'microntechnology'
};
const lever = { 'Agoda':'agoda', 'Karya':'karya', 'BrowserStack':'browserstack', 'Mindtickle':'mindtickle', 'Weekday':'weekdayworks', 'Observe.AI':'observeai', 'Juspay':'juspay', 'Whatfix':'whatfix', 'Zepto':'zepto', 'MoEngage':'moengage', 'CleverTap':'clevertap' };
const smart = {
  Bosch:'BoschGroup', Visa:'Visa', WNS:'WNSGlobalServices', Experian:'Experian', ServiceNow:'ServiceNow', 'Sopra Steria':'SopraSteria1',
  'Publicis Sapient':'PublicisGroupe', Nagarro:'Nagarro1', AECOM:'AECOM2', 'Western Digital':'WesternDigital', 'Sandisk':'Sandisk',
  'Syngenta':'SyngentaGroup', 'NielsenIQ':'NielsenIQ', 'Sutherland':'Sutherland', 'Sia':'Sia', 'Version 1':'Version1',
  'Eurofins':'Eurofins', 'Informa':'InformaGroupPlc', 'Endava':'Endava', 'Wiley':'Wiley'
};
const ashby = {
  Ema:'ema', Sarvam:'sarvam', 'QpiAI':'qpiai', 'TrueFoundry':'truefoundry',
  'interface.ai':'interface-ai', 'OpenAI':'openai', 'Anthropic':'anthropic',
  'Cohere':'cohere', 'Perplexity':'perplexity', 'ElevenLabs':'elevenlabs',
  'Apollo.io':'apolloio', 'Vanta':'vanta', 'Deel':'deel', 'Lime':'lime',
  'Airtable':'airtable', 'Airwallex':'airwallex', 'Atlan':'atlan', 'Retool':'retool'
};
const roleNames = Object.keys(roles);
const matchesRole = title => roleNames.find(name => roles[name][0].test(title));
const decode = value => value.replace(/&(#x[\da-f]+|#\d+|amp|lt|gt|quot|apos|nbsp);/gi, (full, key) => {
  if (key[0] !== '#') return {amp:'&',lt:'<',gt:'>',quot:'"',apos:"'",nbsp:' '}[key.toLowerCase()];
  const point = key[1].toLowerCase() === 'x' ? parseInt(key.slice(2), 16) : Number(key.slice(1));
  return point <= 0x10ffff ? String.fromCodePoint(point) : full;
});
const plain = value => decode(decode(value ?? '').replace(/<\/?(?:p|li|div|h[1-6]|br|ul|ol)\b[^>]*>/gi, '\n').replace(/<[^>]+>/g, ''))
  .split('\n').map(line => line.replace(/\s+/g, ' ').trim()).filter(Boolean);

function summarize(job, company, provider) {
  const title = job.title ?? job.text;

  const location = [job.location?.name ?? job.categories?.location, ...(job.offices ?? []).map(office => office.name), ...(job.categories?.allLocations ?? [])].filter(Boolean);
  const lines = provider !== 'Lever' ? plain(job.content) :
    [...plain(job.description), ...(job.lists ?? []).flatMap(section => [section.text ?? '', ...plain(section.content)]), ...plain(job.additional), ...plain(job.salaryDescriptionPlain)];
  const internship = isInternship(title, job.employmentType ?? job.categories?.commitment);
  const role = matchesRole(title) ?? (internship ? classifyInternship(title, lines.join('\n')) : null);
  if (!role) return null;
  const experience = internship ? null : experienceRequirement(job.experienceContent ? plain(job.experienceContent) : lines);
  const range = job.salaryRange;
  const listedSalary = range?.min > 0 && range.currency
    ? [range.currency, range.min === range.max || !range.max ? range.min : range.min + '–' + range.max, range.interval ? 'per ' + range.interval : ''].filter(Boolean).join(' ')
    : null;
  const pay = internship ? paidEvidence(lines, job.salary ?? listedSalary) : null;
  if (internship ? !pay : !experience) return null;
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
    india: job.indiaEligible === true || location.some(place => india.test(place) ||
      (internship && /\b(?:worldwide|work from anywhere|anywhere in the world)\b/i.test(place))),
    remote: job.remote === true || location.some(place => /\b(?:remote|work from home)\b/i.test(place)), url: url.href, deadline: deadline?.slice(0, 300) ?? null, deadlineDate: deadlineDate(deadline),
    kind: internship ? 'internship' : 'job', experience: experience?.evidence.slice(0, 500) ?? null, pay: pay?.slice(0, 400) ?? null, skills: [...matches], requirements: [...new Set(requirements)].slice(0, 12).map(line => line.slice(0, 500))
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

async function getJson(url, options) {
  const response = await fetch(url, {...options, signal: AbortSignal.timeout(25000)});
  if (!response.ok) throw Object.assign(new Error('HTTP ' + response.status), {status:response.status});
  return response.json();
}

async function readIndiaBoard(company, token) {
  const root = 'https://api.smartrecruiters.com/v1/companies/' + token + '/postings';
  const matches = [];
  for (let offset = 0; ; offset += 100) {
    const page = await getJson(root + '?country=in&limit=100&offset=' + offset);
    matches.push(...page.content.filter(posting => matchesRole(posting.name) || isInternship(posting.name) || /intern/i.test(posting.typeOfEmployment?.label ?? "")));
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
        id: posting.id, title: posting.name, employmentType: posting.typeOfEmployment?.label,
        location: {name: [posting.location?.city, posting.location?.region, 'India'].filter(Boolean).join(', ')},
        remote: posting.location?.remote === true,
        absolute_url: info.postingUrl || 'https://jobs.smartrecruiters.com/' + token + '/' + posting.id,
        content
      }, company, 'SmartRecruiters');
    }));
    jobs.push(...details.filter(Boolean));
  }
  return {company, provider:'SmartRecruiters', jobs};
}
async function readAshby(company, token) {
  const data = await getJson('https://api.ashbyhq.com/posting-api/job-board/' + token + '?includeCompensation=true');
  const jobs = data.jobs.filter(job => job.isListed !== false).map(job => {
    const salary = job.compensation?.compensationTiers?.flatMap(tier => tier.components ?? [])
      .find(item => item.compensationType === 'Salary' && item.minValue > 0);
    return summarize({
      id: job.jobUrl.split('/').filter(Boolean).at(-1), title: job.title, absolute_url: job.jobUrl,
      employmentType: job.employmentType, location: {name: job.location}, remote: job.isRemote === true || job.workplaceType === 'Remote',
      offices: (job.secondaryLocations ?? []).map(place => ({name: place.location})),
      content: job.descriptionHtml || job.descriptionPlain,
      salary: salary ? job.compensation.scrapeableCompensationSalarySummary || 'Salary disclosed on employer posting' : null
    }, company, 'Ashby');
  }).filter(Boolean);
  return {company, provider:'Ashby', jobs};
}

async function readAmazon() {
  const queries = [
    'data analyst', 'data scientist', 'machine learning engineer', 'AI engineer', 'AI consultant',
    'data consultant', 'business intelligence engineer', 'applied scientist', 'data internship'
  ];
  const results = await Promise.allSettled(queries.map(async query => {
    const jobs = [];
    for (let offset = 0; ; offset += 50) {
      const params = new URLSearchParams({country:'IND', base_query:query, result_limit:50, offset});
      const page = await getJson('https://www.amazon.jobs/en/search.json?' + params);
      jobs.push(...page.jobs);
      if (page.jobs.length < 50 || offset + 50 >= page.hits) return jobs;
    }
  }));
  const fulfilled = results.filter(result => result.status === 'fulfilled');
  if (!fulfilled.length) throw new Error('Amazon searches unavailable');
  const unique = new Map(fulfilled.flatMap(result => result.value).map(job => [job.id, job]));
  const jobs = [...unique.values()].filter(job => job.country_code === 'IND').map(job =>
    summarize({
      id:job.id, title:job.title, location:{name:job.location}, employmentType:job.is_intern ? 'Intern' : '',
      absolute_url:new URL(job.job_path, 'https://www.amazon.jobs').href,
      experienceContent:job.basic_qualifications,
      content:[job.description, '<h2>Basic Qualifications</h2>', job.basic_qualifications, '<h2>Preferred Qualifications</h2>', job.preferred_qualifications].join('\n')
    }, 'Amazon', 'Amazon Jobs')
  ).filter(Boolean);
  return {company:'Amazon', provider:'Amazon Jobs', jobs};
}

async function readYouth4work() {
  let nextRequest = 0;
  async function call(tool, body) {
    await delay(Math.max(0, nextRequest - Date.now()));
    nextRequest = Date.now() + 1100;
    return getJson('https://mcp.youth4work.com/api/v1/public/tools/' + tool, {
      method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify(body)
    });
  }
  const candidates = new Map();
  const queries = [...roleNames, 'data science', 'machine learning', 'data analytics', 'generative AI'];
  for (const query of queries) {
    for (let page = 1; page <= 50; page++) {
      const result = await call('search_jobs', {query, page});
      for (const job of result.results) {
        if (matchesRole(job.title) || isInternship(job.title, job.type)) candidates.set(job.id, job);
      }
      if (!result.hasMore) break;
    }
  }
  const jobs = [];
  for (const listing of candidates.values()) {
    let job;
    try {
      job = await call('get_job', {job_id:listing.id});
    } catch (error) {
      if (error.status === 400 || error.status === 404) continue;
      throw error;
    }
    const experience = /^([34])(?:\s*(?:[-–]\s*\d+|\+))?$/.test(job.experienceYears ?? '')
      ? job.experienceYears + ' years of experience (listed by the employer)' : '';
    const annualSalary = String(job.salaryLakhsPerYear ?? '').trim();
    const salary = /^[1-9]\d*(?:\.\d+)?(?:\s*[-–]\s*\d+(?:\.\d+)?)?$/.test(annualSalary)
      ? 'Salary: INR ' + annualSalary + ' lakh per year' : null;
    const post = summarize({
      id:job.id, title:job.title, location:{name:[job.city, job.state, 'India'].filter(Boolean).join(', ')},
      employmentType:job.type, absolute_url:job.url, salary,
      content:[job.description, Array.isArray(job.skills) ? job.skills.join(', ') : job.skills, experience].filter(Boolean).join('\n')
    }, job.company, 'Youth4work');
    if (post) jobs.push(post);
  }
  return {company:'Youth4work', provider:'Youth4work', jobs};
}

async function readRemoteInternships() {
  const jobs = [];
  for (let pageNumber = 1; ; pageNumber++) {
    const query = new URLSearchParams({country:'IN', employment_type:'Intern', page:pageNumber});
    const page = await getJson('https://himalayas.app/jobs/api/search?' + query);
    for (const job of page.jobs) {
      if (job.expiryDate && job.expiryDate * 1000 <= Date.now()) continue;
      // The country-filtered endpoint also checks the posting's time-zone restrictions.
      const worldwide = Array.isArray(job.locationRestrictions) && !job.locationRestrictions.length;
      const minimum = job.minSalary;
      const maximum = job.maxSalary;
      const amounts = [minimum, maximum].filter(amount => Number.isFinite(amount) && amount > 0);
      const salary = amounts.length && job.currency
        ? [job.currency, [...new Set(amounts)].join('–') + (minimum > 0 && !(maximum > 0) ? '+' : ''), job.salaryPeriod || 'annual'].join(' ')
        : null;
      const post = summarize({
        id:job.guid, title:job.title, employmentType:job.employmentType,
        absolute_url:job.applicationLink, location:{name:worldwide ? 'Remote · Worldwide' : 'Remote · India eligible'},
        remote:true, indiaEligible:true, content:job.description || job.excerpt, salary
      }, job.companyName, 'Himalayas');
      if (post) jobs.push(post);
    }
    if (!page.jobs.length || page.offset + page.jobs.length >= page.totalCount) break;
    await delay(1100);
  }
  return {company:'Himalayas', provider:'Himalayas', jobs};
}

const sources = [...Object.entries(boards).map(entry => [...entry, 'Greenhouse']), ...Object.entries(lever).map(entry => [...entry, 'Lever']), ...Object.entries(smart).map(entry => [...entry, 'SmartRecruiters']), ...Object.entries(ashby).map(entry => [...entry, 'Ashby']), ['Amazon', '', 'Amazon Jobs'], ['Youth4work', '', 'Youth4work'], ['Himalayas', '', 'Himalayas']];
const readers = {SmartRecruiters:readIndiaBoard, Ashby:readAshby, 'Amazon Jobs':readAmazon, Youth4work:readYouth4work, Himalayas:readRemoteInternships};
const results = await Promise.allSettled(sources.map(entry => (readers[entry[2]] ?? readBoard)(...entry)));
const available = results.filter(item => item.status === 'fulfilled').map(item => item.value);
const failed = results.flatMap((item, index) => item.status === 'rejected' ? [sources[index][0]] : []);
if (failed.length) console.warn('Unavailable boards:', failed.join(', '));
if (!available.length) throw new Error('All employer feeds failed. Keeping the last deployed snapshot.');
const uniqueJobs = new Map(available.flatMap(source => source.jobs).map(job => [job.url.split(/[?#]/)[0], job]));
const jobs = [...uniqueJobs.values()].sort((a, b) => Number(b.india) - Number(a.india) || a.company.localeCompare(b.company) || a.title.localeCompare(b.title));
const snapshot = {
  updatedAt: new Date().toISOString(), sources: available.map(({company, provider}) => ({company, provider})), failed, jobs
};
const output = process.argv[2] ?? fileURLToPath(new URL('../site/jobs.json', import.meta.url));
await writeFile(output, JSON.stringify(snapshot));
await writeInternships(join(dirname(output), 'internships.html'), snapshot);
await writeSkills(join(dirname(output), 'skills.html'), snapshot);
const indiaJobs = jobs.filter(job => job.india);
console.log('Fetched %d India roles and %d India paid internships across %d available sources',
  indiaJobs.filter(job => job.kind === 'job').length,
  indiaJobs.filter(job => job.kind === 'internship').length, available.length);
