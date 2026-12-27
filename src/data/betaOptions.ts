export {
  APPROVED_COUNTRIES as COUNTRIES,
  isApprovedCountry,
  normalizeApprovedCountry,
} from '../../workers/veyra-beta-api/src/config/approvedCountries';

export const ANDROID_MANUFACTURERS: readonly string[] = [
  'Samsung',
  'Google',
  'OnePlus',
  'Xiaomi',
  'Redmi',
  'POCO',
  'Motorola',
  'Nothing',
  'Realme',
  'OPPO',
  'vivo',
  'iQOO',
  'Sony',
  'ASUS',
  'Nokia',
  'Huawei',
  'Honor',
  'Infinix',
  'Tecno',
  'Lava',
  'Other',
];

export const ANDROID_VERSIONS: readonly string[] = [
  'Android 16',
  'Android 15',
  'Android 14',
  'Android 13',
  'Android 12',
  'Android 11',
  'Android 10',
  'Android 9 or older',
];
