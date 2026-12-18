export type EarthCloudObservation = {
  version: 4;
  source: string;
  product: string;
  cloudFractionProduct: string;
  cloudTopHeightProduct: string;
  attribution: string;
  attributionUrl: string;
  license: string;
  licenseUrl: string;
  primaryDate: string;
  observationDates: string[];
  dateRange: string;
  compositeDays: number;
  compositeMode: 'weighted-average';
  coverage: number;
  cloudTopHeightCoverage: number;
  dailyCoverage: Record<string, { cloudFraction: number; cloudTopHeight: number }>;
  textureUrl: string;
  width: number;
  height: number;
  cloudTopHeightRangeMeters: [number, number];
  channels: {
    r: 'cloud-fraction';
    g: 'cloud-top-height';
    b: 'reserved-neutral';
  };
  reliefFilter: string;
  seamFeatherRadiusPixels: number;
  blendMode: string;
  sourceResolution: string;
  retrievedAt: string;
};

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function readString(record: Record<string, unknown>, key: string): string {
  const value = record[key];
  if (typeof value !== 'string' || !value.trim()) throw new Error(`Cloud observation ${key} is invalid`);
  return value;
}

function readNumber(record: Record<string, unknown>, key: string): number {
  const value = record[key];
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    throw new Error(`Cloud observation ${key} is invalid`);
  }
  return value;
}

function readDate(record: Record<string, unknown>, key: string): string {
  const value = readString(record, key);
  if (!DATE_PATTERN.test(value) || Number.isNaN(Date.parse(`${value}T00:00:00Z`))) {
    throw new Error(`Cloud observation ${key} is invalid`);
  }
  return value;
}

function readHttpsUrl(record: Record<string, unknown>, key: string): string {
  const value = readString(record, key);
  let parsed: URL;
  try {
    parsed = new URL(value);
  } catch {
    throw new Error(`Cloud observation ${key} is invalid`);
  }
  if (parsed.protocol !== 'https:') throw new Error(`Cloud observation ${key} is invalid`);
  return value;
}

export function parseEarthCloudObservation(value: unknown): EarthCloudObservation {
  if (!isRecord(value)) throw new Error('Cloud observation payload is invalid');
  if (value.version !== 4) throw new Error('Cloud observation version is unsupported');

  const observationDates = value.observationDates;
  if (
    !Array.isArray(observationDates) ||
    observationDates.length === 0 ||
    observationDates.length > 7 ||
    observationDates.some((item) => typeof item !== 'string' || !DATE_PATTERN.test(item))
  ) {
    throw new Error('Cloud observation dates are invalid');
  }

  const dailyCoverage = value.dailyCoverage;
  if (!isRecord(dailyCoverage)) throw new Error('Cloud observation daily coverage is invalid');
  const parsedDailyCoverage: Record<string, { cloudFraction: number; cloudTopHeight: number }> = {};
  for (const day of observationDates) {
    const dayCoverage = dailyCoverage[day];
    if (!isRecord(dayCoverage)) throw new Error(`Cloud observation coverage for ${day} is invalid`);
    const cloudFraction = dayCoverage.cloudFraction;
    const cloudTopHeight = dayCoverage.cloudTopHeight;
    if (
      typeof cloudFraction !== 'number' ||
      !Number.isFinite(cloudFraction) ||
      cloudFraction < 0 ||
      cloudFraction > 1 ||
      typeof cloudTopHeight !== 'number' ||
      !Number.isFinite(cloudTopHeight) ||
      cloudTopHeight < 0 ||
      cloudTopHeight > 1
    ) {
      throw new Error(`Cloud observation coverage for ${day} is invalid`);
    }
    parsedDailyCoverage[day] = { cloudFraction, cloudTopHeight };
  }

  const compositeDays = readNumber(value, 'compositeDays');
  if (!Number.isInteger(compositeDays) || compositeDays !== observationDates.length) {
    throw new Error('Cloud observation composite day count is invalid');
  }
  const coverage = readNumber(value, 'coverage');
  if (coverage < 0.9 || coverage > 1) throw new Error('Cloud observation composite coverage is too low');
  const cloudTopHeightCoverage = readNumber(value, 'cloudTopHeightCoverage');
  if (cloudTopHeightCoverage < 0.95 || cloudTopHeightCoverage > 1) {
    throw new Error('Cloud observation cloud-top-height coverage is too low');
  }
  if (value.compositeMode !== 'weighted-average') {
    throw new Error('Cloud observation composite mode is unsupported');
  }
  const dateRange = readString(value, 'dateRange');
  const [rangeStart, rangeEnd, extra] = dateRange.split('/');
  if (
    extra !== undefined ||
    !DATE_PATTERN.test(rangeStart ?? '') ||
    !DATE_PATTERN.test(rangeEnd ?? '') ||
    rangeStart !== [...observationDates].sort()[0] ||
    rangeEnd !== [...observationDates].sort().at(-1)
  ) {
    throw new Error('Cloud observation date range is invalid');
  }

  const primaryDate = readDate(value, 'primaryDate');
  if (!observationDates.includes(primaryDate)) {
    throw new Error('Cloud observation primary date is invalid');
  }
  const retrievedAt = readString(value, 'retrievedAt');
  if (Number.isNaN(Date.parse(retrievedAt))) throw new Error('Cloud observation retrieval time is invalid');

  const textureUrl = readString(value, 'textureUrl');
  if (!textureUrl.startsWith('/textures/')) throw new Error('Cloud observation texture path is invalid');
  const width = readNumber(value, 'width');
  const height = readNumber(value, 'height');
  if (!Number.isInteger(width) || !Number.isInteger(height) || width < 1024 || height < 512) {
    throw new Error('Cloud observation texture dimensions are invalid');
  }

  const heightRange = value.cloudTopHeightRangeMeters;
  if (
    !Array.isArray(heightRange) ||
    heightRange.length !== 2 ||
    heightRange.some((item) => typeof item !== 'number' || !Number.isFinite(item)) ||
    heightRange[0] < 0 ||
    heightRange[1] <= heightRange[0]
  ) {
    throw new Error('Cloud observation height range is invalid');
  }
  if (!isRecord(value.channels)) throw new Error('Cloud observation channels are invalid');
  if (
    value.channels.r !== 'cloud-fraction' ||
    value.channels.g !== 'cloud-top-height' ||
    value.channels.b !== 'reserved-neutral'
  ) {
    throw new Error('Cloud observation channel mapping is unsupported');
  }

  return {
    version: 4,
    source: readString(value, 'source'),
    product: readString(value, 'product'),
    cloudFractionProduct: readString(value, 'cloudFractionProduct'),
    cloudTopHeightProduct: readString(value, 'cloudTopHeightProduct'),
    attribution: readString(value, 'attribution'),
    attributionUrl: readHttpsUrl(value, 'attributionUrl'),
    license: readString(value, 'license'),
    licenseUrl: readHttpsUrl(value, 'licenseUrl'),
    primaryDate,
    observationDates,
    dateRange,
    compositeDays,
    compositeMode: 'weighted-average',
    coverage,
    cloudTopHeightCoverage,
    dailyCoverage: parsedDailyCoverage,
    textureUrl,
    width,
    height,
    cloudTopHeightRangeMeters: [heightRange[0], heightRange[1]],
    channels: {
      r: 'cloud-fraction',
      g: 'cloud-top-height',
      b: 'reserved-neutral',
    },
    reliefFilter: readString(value, 'reliefFilter'),
    seamFeatherRadiusPixels: readNumber(value, 'seamFeatherRadiusPixels'),
    blendMode: readString(value, 'blendMode'),
    sourceResolution: readString(value, 'sourceResolution'),
    retrievedAt,
  };
}

export async function fetchEarthCloudObservation(signal: AbortSignal): Promise<EarthCloudObservation> {
  const response = await fetch('/earth/cloud-observation.json', { signal });
  if (!response.ok) throw new Error(`Earth cloud observation failed: ${response.status}`);
  return parseEarthCloudObservation(await response.json());
}
