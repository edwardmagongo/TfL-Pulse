import type { RawTflPrediction, Station } from './types';

export const STATIONS: Station[] = [
  { naptanId: '940GZZLUKSX', name: "King's Cross St Pancras" },
  { naptanId: '940GZZLUOXC', name: 'Oxford Circus' },
  { naptanId: '940GZZLULVT', name: 'Liverpool Street' },
  { naptanId: '940GZZLUWLO', name: 'Waterloo' },
  { naptanId: '940GZZLUVIC', name: 'Victoria' },
  { naptanId: '940GZZLUSTD', name: 'Stratford' },
];

const DEFAULT_RETRY_DELAY_MS = 2000;
// fetch() has no overall deadline of its own, so a stalled response would hold up every later station.
const REQUEST_TIMEOUT_MS = 15_000;

export async function fetchArrivals(
  naptanId: string,
  retryDelayMs: number = DEFAULT_RETRY_DELAY_MS,
): Promise<RawTflPrediction[]> {
  try {
    return await fetchOnce(naptanId);
  } catch {
    await sleep(retryDelayMs);
    try {
      return await fetchOnce(naptanId);
    } catch (secondError) {
      throw new Error(
        `TfL fetch failed for station ${naptanId} after 1 retry: ${(secondError as Error).message}`,
      );
    }
  }
}

async function fetchOnce(naptanId: string): Promise<RawTflPrediction[]> {
  const response = await fetch(`https://api.tfl.gov.uk/StopPoint/${naptanId}/Arrivals`, {
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });
  if (!response.ok) {
    throw new Error(`TfL API returned HTTP ${response.status}`);
  }
  const body: unknown = await response.json();
  if (!Array.isArray(body)) {
    throw new Error('TfL API returned an unexpected response body (expected an array)');
  }
  return body as RawTflPrediction[];
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
