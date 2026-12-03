const months = 'jan feb mar apr may jun jul aug sep oct nov dec'.split(' ');
const month = '(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)';
const day = '(\\d{1,2})(?:st|nd|rd|th)?';
const year = '(20\\d{2})';

export function deadlineDate(text) {
  if (!text) return null;
  const iso = text.match(/\b(20\d{2})-(\d{2})-(\d{2})\b/);
  let values = iso?.slice(1).map(Number);
  if (!values) {
    const dayFirst = text.match(new RegExp('\\b' + day + '[ .-]+' + month + '[., -]+' + year + '\\b', 'i'));
    const monthFirst = text.match(new RegExp('\\b' + month + '[ .-]+' + day + '[, -]+' + year + '\\b', 'i'));
    if (dayFirst || monthFirst) {
      const [, dayText, monthText, yearText] = dayFirst ?? [null, monthFirst[2], monthFirst[1], monthFirst[3]];
      values = [Number(yearText), months.indexOf(monthText.slice(0,3).toLowerCase()) + 1, Number(dayText)];
    }
  }
  if (!values) return null;
  const [y,m,d] = values;
  const date = new Date(Date.UTC(y,m - 1,d));
  if (date.getUTCFullYear() !== y || date.getUTCMonth() + 1 !== m || date.getUTCDate() !== d) return null;
  return date.toISOString().slice(0,10);
}

export function sortByDeadline(jobs, direction) {
  return jobs.map(job => ({job, date:deadlineDate(job.deadlineDate) ?? deadlineDate(job.deadline)}))
    .sort((a,b) => {
      if (!a.date || !b.date) return Number(!a.date) - Number(!b.date);
      return direction === 'latest' ? b.date.localeCompare(a.date) : a.date.localeCompare(b.date);
    })
    .map(({job}) => job);
}
