/** One cover offered for a field, crop and season (POST /quotes). */
export type Quote = {
  productVersionId: string;
  peril: 'DROUGHT' | 'FLOOD';
  sumInsuredPaise: number;
  premiumPaise: number;
  subsidyPaise: number;
  netPaise: number;
  areaAcres: number;
  firstPhaseNormalMm: number;
  phases: { id: string; weightPct: number; amountPaise: number }[];
  slabs: { level: number; threshold: number; payoutPctOfPhase: number }[];
  examplePayouts: { threshold: number; unit: string; amountPaise: number; phaseId: string }[];
};
export type Season = {
  code: string;
  namesI18n: unknown;
  crops?: string[];
  cutoff?: string | null;
  sowing?: { from: string; to: string } | null;
};
export type Plot = {
  id: string;
  areaAcres: number | null;
  gpsAccuracyM: number | null;
  captureMethod: string;
  createdAt: string;
};

const ORDER = ['GRAM', 'WHEAT', 'JOWAR', 'TUR', 'SOYBEAN', 'COTTON'];
export const byCrop = (a: string, b: string) => ORDER.indexOf(a) - ORDER.indexOf(b);

/** Rain left at a drought mark: 120 mm normal at 40% below is 72 mm. */
export const mmAt = (normal: number, pctBelow: number) => Math.round(normal * (1 - pctBelow / 100));

export const seasonName = (names: unknown, lang: string) => {
  const n = names as Record<string, string> | null;
  return (n?.[lang] ?? n?.en ?? '').replace(/(\d)-(\d)/, '$1–$2');
};
