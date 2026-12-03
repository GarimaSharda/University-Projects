const number = '(?:[0-9]{1,2}(?:[.]5)?|two|three|four|five|six|seven|eight|nine|ten)';
const years = new RegExp(
  '\\b(' + number + ')(?:\\s*(?:[-–—/]|to|or)\\s*(' + number + '))?\\s*\\+?\\s*(?:years?|yrs?)\\b', 'gi'
);
const numberWords = {two:2, three:3, four:4, five:5, six:6, seven:7, eight:8, nine:9, ten:10};

export function experienceRequirement(lines) {
  const candidates = [];
  for (const line of lines) {
    if (!/experien|professional|industry|tenure/i.test(line)) continue;
    if (/\b(?:preferred|nice to have|a plus|bonus points)\b/i.test(line) && !/\b(?:required|minimum|must have)\b/i.test(line)) continue;
    for (const match of line.matchAll(years)) {
      const start = numberWords[match[1].toLowerCase()] ?? Number(match[1]);
      const end = match[2] ? (numberWords[match[2].toLowerCase()] ?? Number(match[2])) : Infinity;
      candidates.push({start, end, evidence:line});
    }
  }
  if (!candidates.length || candidates.some(item => item.start > 4)) return null;
  return candidates.find(item => item.start >= 3 && item.start <= 4 && item.end >= item.start) ?? null;
}
