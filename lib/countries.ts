import type { CountryCode, CountryInfo } from './types';

export const COUNTRIES: Record<CountryCode, CountryInfo> = {
  CA: {
    code: 'CA',
    name: 'Canada',
    shortName: 'Canada',
    adjective: 'Canadian',
    destinationPort: 'Vancouver and Prince Rupert',
    portCode: 'CAVAN / CAPRR',
    customsShort: 'CBSA',
    customsAuthority: 'Canada Border Services Agency (CBSA)',
    customsName: 'CBSA',
    borderProgram: 'CARM Client Portal',
    currency: 'Canadian dollars (CAD)',
    currencyCode: 'CAD',
    transitDays: '18–28 days',
    deliveryExample: 'the Greater Toronto Area or Metro Vancouver',
    mapHint: 'CBSA release is tracked in CARM before the terminal lets the container go.',
    accent: '#C94E5E',
    accentSoft: '#FBE8EA',
    flagLabel: 'Flag of Canada'
  },
  US: {
    code: 'US',
    name: 'United States',
    shortName: 'the U.S.',
    adjective: 'U.S.',
    destinationPort: 'Los Angeles / Long Beach',
    portCode: 'USLAX / USLGB',
    customsShort: 'CBP',
    customsAuthority: 'U.S. Customs and Border Protection (CBP)',
    customsName: 'CBP',
    borderProgram: 'ISF 10+2 and CBP entry',
    currency: 'U.S. dollars (USD)',
    currencyCode: 'USD',
    transitDays: '16–26 days',
    deliveryExample: 'Southern California or the Midwest',
    mapHint: 'CBP entry release and any PGA flag must clear before the container leaves the port.',
    accent: '#2E5EA7',
    accentSoft: '#E8EFF9',
    flagLabel: 'Flag of the United States'
  },
  AU: {
    code: 'AU',
    name: 'Australia',
    shortName: 'Australia',
    adjective: 'Australian',
    destinationPort: 'Sydney and Melbourne',
    portCode: 'AUSYD / AUMEL',
    customsShort: 'ABF',
    customsAuthority: 'Australian Border Force (ABF)',
    customsName: 'ABF',
    biosecurityAuthority: 'Department of Agriculture, Fisheries and Forestry (DAFF)',
    borderProgram: 'BICON and DAFF biosecurity',
    currency: 'Australian dollars (AUD)',
    currencyCode: 'AUD',
    transitDays: '16–24 days',
    deliveryExample: 'Metro Sydney or Metro Melbourne',
    mapHint: 'ABF customs release and DAFF biosecurity clearance are two separate decisions.',
    accent: '#B8740F',
    accentSoft: '#FFF1DC',
    flagLabel: 'Flag of Australia'
  }
};

export const COUNTRY_LIST: CountryInfo[] = [COUNTRIES.CA, COUNTRIES.US, COUNTRIES.AU];
