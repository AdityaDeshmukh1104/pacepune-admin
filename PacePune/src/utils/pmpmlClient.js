import { Capacitor, CapacitorHttp } from '@capacitor/core';

export async function fetchPmpmlJson(path) {
  if (Capacitor.isNativePlatform()) {
    const response = await CapacitorHttp.get({
      url: 'https://maps.reclaim.city/pmpml/' + path,
      connectTimeout: 8000, readTimeout: 8000,
      headers: { Accept: 'application/json' },
      responseType: 'json'
    });
    if (response.status < 200 || response.status >= 300) throw new Error('HTTP ' + response.status);
    return typeof response.data === 'string' ? JSON.parse(response.data) : response.data;
  }
  const response = await fetch('/api/gtfs/pmpml/' + path, { cache: 'no-store', signal: AbortSignal.timeout(8500) });
  if (!response.ok) throw new Error('HTTP ' + response.status);
  return response.json();
}
