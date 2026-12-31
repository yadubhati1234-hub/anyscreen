export type Country = {
  /** Two letters, as in ISO 3166. */
  iso: string;
  name: string;
  /** The dialling code, without the plus. */
  code: string;
  /** How a number is written after the code. `#` stands for a digit. */
  shape: string;
  /** The fewest digits it can have, where that is fewer than the shape has. */
  least?: number;
};

/** Mobile numbers, written the way people there write them when they give the country code. */
export const countries: Country[] = [
  { iso: 'AR', name: 'Argentina', code: '54', shape: '# ## #### ####', least: 10 },
  { iso: 'AU', name: 'Australia', code: '61', shape: '### ### ###' },
  { iso: 'AT', name: 'Austria', code: '43', shape: '### #######', least: 9 },
  { iso: 'BE', name: 'Belgium', code: '32', shape: '### ## ## ##' },
  { iso: 'BR', name: 'Brazil', code: '55', shape: '## ##### ####', least: 10 },
  { iso: 'CA', name: 'Canada', code: '1', shape: '### ### ####' },
  { iso: 'CN', name: 'China', code: '86', shape: '### #### ####' },
  { iso: 'CZ', name: 'Czechia', code: '420', shape: '### ### ###' },
  { iso: 'DK', name: 'Denmark', code: '45', shape: '## ## ## ##' },
  { iso: 'FI', name: 'Finland', code: '358', shape: '## ### ####', least: 8 },
  { iso: 'FR', name: 'France', code: '33', shape: '# ## ## ## ##' },
  { iso: 'DE', name: 'Germany', code: '49', shape: '### ########', least: 10 },
  { iso: 'GH', name: 'Ghana', code: '233', shape: '## ### ####' },
  { iso: 'GR', name: 'Greece', code: '30', shape: '### ### ####' },
  { iso: 'IN', name: 'India', code: '91', shape: '##### #####' },
  { iso: 'ID', name: 'Indonesia', code: '62', shape: '### #### ####', least: 9 },
  { iso: 'IE', name: 'Ireland', code: '353', shape: '## ### ####' },
  { iso: 'IL', name: 'Israel', code: '972', shape: '## ### ####' },
  { iso: 'IT', name: 'Italy', code: '39', shape: '### ### ####', least: 9 },
  { iso: 'JP', name: 'Japan', code: '81', shape: '## #### ####' },
  { iso: 'KE', name: 'Kenya', code: '254', shape: '### ######' },
  { iso: 'MX', name: 'Mexico', code: '52', shape: '## #### ####' },
  { iso: 'NL', name: 'Netherlands', code: '31', shape: '# ## ## ## ##' },
  { iso: 'NZ', name: 'New Zealand', code: '64', shape: '## ### #####', least: 8 },
  { iso: 'NG', name: 'Nigeria', code: '234', shape: '### ### ####' },
  { iso: 'NO', name: 'Norway', code: '47', shape: '### ## ###' },
  { iso: 'PL', name: 'Poland', code: '48', shape: '### ### ###' },
  { iso: 'PT', name: 'Portugal', code: '351', shape: '### ### ###' },
  { iso: 'SG', name: 'Singapore', code: '65', shape: '#### ####' },
  { iso: 'ZA', name: 'South Africa', code: '27', shape: '## ### ####' },
  { iso: 'KR', name: 'South Korea', code: '82', shape: '## #### ####', least: 9 },
  { iso: 'ES', name: 'Spain', code: '34', shape: '### ## ## ##' },
  { iso: 'SE', name: 'Sweden', code: '46', shape: '## ### ## ##' },
  { iso: 'CH', name: 'Switzerland', code: '41', shape: '## ### ## ##' },
  { iso: 'TR', name: 'Turkey', code: '90', shape: '### ### ## ##' },
  { iso: 'AE', name: 'United Arab Emirates', code: '971', shape: '## ### ####' },
  { iso: 'GB', name: 'United Kingdom', code: '44', shape: '#### ######' },
  { iso: 'US', name: 'United States', code: '1', shape: '### ### ####' },
];
