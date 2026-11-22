export type CountryPattern = { name: string; aliases: string[]; colors: string[] };

// Prepared, explicit matches only: do not guess a nationality from a person's name.
export const countryPatterns: CountryPattern[] = [
  { name: 'India', aliases: ['india', 'inia', 'new delhi', 'delhi', 'mumbai'], colors: ['#ff9933', '#ffffff', '#138808', '#000080'] },
  { name: 'Kenya', aliases: ['kenya', 'nairobi', 'mombasa'], colors: ['#111111', '#bb0000', '#006600', '#ffffff'] },
  { name: 'Pakistan', aliases: ['pakistan', 'islamabad', 'karachi', 'lahore'], colors: ['#01411c', '#ffffff'] },
  { name: 'United States', aliases: ['united states', 'usa', 'u s a', 'houston', 'chicago', 'new york'], colors: ['#b22234', '#ffffff', '#3c3b6e'] },
  { name: 'United Kingdom', aliases: ['united kingdom', 'uk', 'britain', 'london'], colors: ['#012169', '#ffffff', '#c8102e'] },
  { name: 'Canada', aliases: ['canada', 'toronto', 'ottawa'], colors: ['#d80621', '#ffffff'] },
  { name: 'Mexico', aliases: ['mexico', 'mexico city'], colors: ['#006847', '#ffffff', '#ce1126'] },
  { name: 'Brazil', aliases: ['brazil', 'brasil', 'rio de janeiro'], colors: ['#009739', '#ffdf00', '#002776'] },
  { name: 'France', aliases: ['france', 'paris'], colors: ['#002395', '#ffffff', '#ed2939'] },
  { name: 'Germany', aliases: ['germany', 'berlin'], colors: ['#111111', '#dd0000', '#ffce00'] },
  { name: 'Italy', aliases: ['italy', 'rome', 'milano'], colors: ['#009246', '#ffffff', '#ce2b37'] },
  { name: 'Ireland', aliases: ['ireland', 'dublin'], colors: ['#169b62', '#ffffff', '#ff883e'] },
  { name: 'Spain', aliases: ['spain', 'madrid'], colors: ['#aa151b', '#f1bf00'] },
  { name: 'Nigeria', aliases: ['nigeria', 'lagos', 'abuja'], colors: ['#008751', '#ffffff'] },
  { name: 'Ghana', aliases: ['ghana', 'accra'], colors: ['#ce1126', '#fcd116', '#006b3f', '#111111'] },
  { name: 'Uganda', aliases: ['uganda', 'kampala'], colors: ['#111111', '#fcdc04', '#d90000'] },
  { name: 'Tanzania', aliases: ['tanzania', 'dar es salaam', 'dodoma'], colors: ['#1eb53a', '#fcd116', '#111111', '#00a3dd'] },
  { name: 'South Africa', aliases: ['south africa', 'cape town', 'johannesburg'], colors: ['#007a4d', '#de3831', '#002395', '#ffb612', '#ffffff', '#111111'] },
  { name: 'Ethiopia', aliases: ['ethiopia', 'addis ababa'], colors: ['#078930', '#fcdd09', '#da121a', '#0f47af'] },
  { name: 'China', aliases: ['china', 'beijing'], colors: ['#de2910', '#ffde00'] },
  { name: 'Japan', aliases: ['japan', 'tokyo'], colors: ['#ffffff', '#bc002d'] },
  { name: 'Bangladesh', aliases: ['bangladesh', 'dhaka'], colors: ['#006a4e', '#f42a41'] },
  { name: 'Australia', aliases: ['australia', 'sydney', 'canberra'], colors: ['#012169', '#ffffff', '#e4002b'] },
  { name: 'Philippines', aliases: ['philippines', 'manila'], colors: ['#0038a8', '#ce1126', '#ffffff', '#fcd116'] },
];

export function detectCountryPattern(text: string): CountryPattern | undefined {
  const normalized = ` ${text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim()} `;
  return countryPatterns.find((country) =>
    country.aliases.some((alias) => normalized.includes(` ${alias} `)),
  );
}
