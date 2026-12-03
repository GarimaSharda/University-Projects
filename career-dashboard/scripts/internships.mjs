const internTitle = /\b(?:intern(?:ship)?|co[- ]?op|student trainee)\b/i;
const internRoles = [
  ['AI Consultant', /\b(?:ai|gen[ -]?ai|artificial intelligence) (?:strategy|consulting)\b/i],
  ['Data Consultant', /\b(?:data|analytics) (?:strategy|consulting)\b/i],
  ['Data Scientist', /\b(?:data science|data scientist|applied scien(?:ce|tist))\b/i],
  ['ML Engineer', /\b(?:machine learning|ml|mlops|deep learning)\b/i],
  ['AI Engineer', /\b(?:ai|llms?|gen[ -]?ai|artificial intelligence|nlp|computer vision)\b/i],
  ['Data Analyst', /\b(?:data analy(?:sis|tics|st)|analytics|business intelligence|bi)\b/i]
];

export function isInternship(title, employmentType = '') {
  return internTitle.test(title) || internTitle.test(employmentType);
}

export function classifyInternship(title, description) {
  const targeted = internRoles.find(([, pattern]) => pattern.test(title));
  if (targeted) return targeted[0];
  if (/\b(?:data entry|annotation|sales|recruiting|marketing)\b/i.test(title)) return null;
  if (!/\b(?:research|data|software|engineering|technical)\b/i.test(title)) return null;
  const duties = description.split('\n').filter(line => /\b(?:build|develop|train|design|work on|analyse|analyze|evaluate|support|conduct)\b/i.test(line));
  return internRoles.find(([, pattern]) => duties.some(line => pattern.test(line)))?.[0] ?? null;
}

export function paidEvidence(lines, salary) {
  const unpaid = /\b(?:unpaid|non[- ]?paid|without pay|no (?:stipend|salary|compensation)|stipend[:\s]+(?:none|n\/a|0\b))\b/i;
  if (lines.some(line => unpaid.test(line))) return null;
  if (salary) return salary;
  return lines.find(line => {
    if (/\b(?:training|learning|education|wellness|travel|relocation|housing|meal|equipment) stipend\b|reimbursement|(?:may|might) (?:receive|include)|fees? (?:apply|payable)|pay to apply|\b(?:opportunity|chance|potential|possibility) (?:for|of|to convert to) (?:an? )?paid\b|\bpaid internship after\b|\b(?:salary|stipend|compensation) (?:only )?(?:after|upon conversion)\b/i.test(line)) return false;
    return /\bpaid (?:\w+ ){0,3}(?:internship|co[- ]?op)\b|\binternship (?:is|will be) paid\b|\b(?:competitive|monthly|internship|fixed) stipend\b|\bstipend (?:is |will be )?(?:provided|offered|paid)\b|\b(?:stipend|salary|compensation)\s*[:–-]?\s*(?:₹|inr\b|rs[.]?\s*\d|[\d,]+\s*(?:inr|per month|\/month))|\b(?:compensation|salary)\s*:\s*(?:\$|€|£)\s*\d/i.test(line);
  }) ?? null;
}
