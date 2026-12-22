import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { ACCESS_COOKIE, API_URL } from './session';
import { byCrop, type Plot, type Quote, type Season } from './quote';

/** GET from the API inside a server component, as the signed-in farmer. */
export async function serverGet<T>(path: string): Promise<T> {
  const token = (await cookies()).get(ACCESS_COOKIE)?.value;
  const r = await fetch(`${API_URL}/api/v1${path}`, {
    headers: token ? { authorization: `Bearer ${token}` } : {},
    cache: 'no-store',
  });
  if (r.status === 401) redirect('/login');
  if (!r.ok) throw new Error(`API ${path} failed with ${r.status}`);
  return (await r.json()) as T;
}

/** The Dry Spell Cover for the farmer's newest field and the first crop open this season: used as a worked example. */
export async function exampleQuote(plot?: Plot, season?: Season) {
  const crop = [...(season?.crops ?? [])].sort(byCrop)[0];
  if (!plot || !season || !crop) return null;
  const token = (await cookies()).get(ACCESS_COOKIE)?.value;
  const r = await fetch(`${API_URL}/api/v1/quotes`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', authorization: `Bearer ${token}` },
    body: JSON.stringify({ plotId: plot.id, cropCode: crop, seasonCode: season.code }),
    cache: 'no-store',
  });
  if (!r.ok) return null; // the example is a nicety: the screen still works without it
  const quote = ((await r.json()) as Quote[]).find((q) => q.peril === 'DROUGHT');
  return quote ? { crop, quote } : null;
}
