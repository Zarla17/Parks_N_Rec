import { Inject, Injectable, InjectionToken } from '@angular/core';
import { HttpClient, HttpHeaders, HttpParams, HttpErrorResponse } from '@angular/common/http';

import { Observable, of, throwError } from 'rxjs';
import { catchError, map, switchMap, tap } from 'rxjs/operators';

/*
 * Developer note: how the ZIP/city park search works
 *
 * Flow
 *   1. AppComponent.submit() passes the location from the input to search(query).
 *      search() accepts a 5-digit ZIP or a city name and rejects malformed values.
 *   2. search() calls the Google Geocoding API
 *      (maps/api/geocode/json?address=<zip>&components=postal_code:<zip>|country:US)
 *      and reads the lat/lng of the first result. A non-OK geocode status is thrown
 *      as an error.
 *   3. It then calls the Places Nearby Search API
 *      (maps/api/place/nearbysearch/json) with location=<lat,lng>, rankby=distance,
 *      type=park.
 *   4. search() returns an Observable of the Places `results` array; ZERO_RESULTS
 *      becomes an empty array. Errors go through handleError(), which turns them
 *      into a user-facing message string.
 *   5. The template renders each result's `name` as a mat-chip, or shows the
 *      error message / a "No parks found" line.
 *
 * Quota protection (in-memory, per tab; resets on reload)
 *   - Result cache: a repeat query within RESULT_CACHE_MS returns the stored parks
 *     with no API calls. Cache hits don't count toward the throttle.
 *   - Geocode cache: a query's lat/lng is kept for the life of the tab, so a repeat
 *     search after the result cache expires only calls Places.
 *   - Throttle: at most SEARCH_LIMIT searches that reach Google per SEARCH_WINDOW_MS
 *     (sliding window). A search counts when it starts, because a cancelled
 *     request is still billed.
 *   - Cache and throttle key on the trimmed, lower-cased query, not on ZIP format.
 *   These only reduce calls from this app. The API key is in the browser, so the
 *   real ceiling is the quota cap set in Google Cloud Console.
 *
 * Verified 2026-10-28: a search for ZIP 63109 returned nearby parks when run
 * locally with a valid API key.
 *
 * Known gaps (as of this note)
 *   - The Places web service does not send CORS headers, so browser calls only
 *     work with a CORS-disabling extension. The Access-Control-* headers set here
 *     are response headers and have no effect on a request. A backend proxy or the
 *     Maps JavaScript SDK (PlacesService) would remove that dependency.
 *   - apiKey is a hard-coded test key for the rate limiting feature (see
 *     .memory/project/decisions/decision-005.md). Swap it for a placeholder before
 *     committing a real key.
 */

export const ZIP_PATTERN = /^\d{5}$/;

export const SEARCH_LIMIT = 10;
export const SEARCH_WINDOW_MS = 60 * 1000;
export const RESULT_CACHE_MS = 5 * 60 * 1000;
export const THROTTLE_MESSAGE = `You're searching too quickly. Please wait a moment and try again.`;

// Current time in ms; injectable so specs can control the throttle and cache expiry
export const CLOCK = new InjectionToken<() => number>('CLOCK', {
  providedIn: 'root',
  factory: () => () => Date.now()
});

export function isValidZip(zip: string): boolean {
  return ZIP_PATTERN.test(zip);
}

// Google returns most failures as HTTP 200 with a non-OK `status`
function apiStatusMessage(status: string): string {
  switch (status) {
    case 'OVER_QUERY_LIMIT':
    case 'OVER_DAILY_LIMIT':
      return 'The park search is busy right now. Please try again in a moment.';
    case 'REQUEST_DENIED':
      return 'The park search service is unavailable (request denied).';
    case 'INVALID_REQUEST':
      return 'The search request was invalid. Please check the ZIP code.';
    default:
      return 'Something went wrong while searching. Please try again.';
  }
}

interface LatLng {
  lat: number;
  lng: number;
}

interface GeocodeResponse {
  status: string;
  results: Array<{
    geometry: {
      location: LatLng;
    };
  }>;
}

export interface Park {
  name?: string;
  vicinity?: string;
  place_id?: string;
}

interface NearbySearchResponse {
  status: string;
  results: Park[];
}

@Injectable({
  providedIn: 'root'
})
export class GooglemapsService {

  private apiKey = 'REMOVED';
  private geocodeCache = new Map<string, LatLng>();
  private resultCache = new Map<string, { parks: Park[], expires: number }>();
  private searchTimes: number[] = [];

  constructor(private http: HttpClient, @Inject(CLOCK) private now: () => number) { }


  /* requires CORS - currently using an extension to allow CORS */
  search(zip: string): Observable<Park[]> {
    if (!isValidZip(zip)) {
      return throwError(() => 'Please enter a valid 5-digit ZIP code.');
    }

    const key = zip.trim().toLowerCase();
    const cached = this.resultCache.get(key);
    if (cached && cached.expires > this.now()) {
      return of(cached.parks.slice());
    }

    if (!this.allowSearch()) {
      return throwError(() => THROTTLE_MESSAGE);
    }

    const url1 = `https://maps.googleapis.com/maps/api/geocode/json`;

    const httpOptions1 = {
      headers: new HttpHeaders({
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Credentials': 'true',
      }),
      params: new HttpParams()
        .set('address', zip)
        .set('components', `postal_code:${zip}|country:US`)
        .set('key', this.apiKey)
    };

    const geocode$ = this.http.get<GeocodeResponse>(url1, httpOptions1).pipe(
      map(response => {
        if (response.status === 'ZERO_RESULTS' || (response.status === 'OK' && !response.results.length)) {
          throw new Error(`We couldn't find ZIP code ${zip}. Please check it and try again.`);
        }
        if (response.status !== 'OK') {
          throw new Error(apiStatusMessage(response.status));
        }
        return response.results[0].geometry.location;
      }),
      tap(location => this.geocodeCache.set(key, location))
    );

    const cachedLocation = this.geocodeCache.get(key);
    const location$ = cachedLocation ? of(cachedLocation) : geocode$;

    return location$.pipe(
      switchMap(location => {
        const url2 = `https://maps.googleapis.com/maps/api/place/nearbysearch/json`;

        const httpOptions2 = {
          headers: new HttpHeaders({
            'Content-Type': 'application/json',
            'Access-Control-Allow-Origin': '*',
            'Access-Control-Allow-Credentials': 'true',
          }),
          params: new HttpParams()
            .set('location', `${location.lat},${location.lng}`)
            .set('rankby', 'distance')
            .set('type', 'park')
            .set('key', this.apiKey)
        };

        return this.http.get<NearbySearchResponse>(url2, httpOptions2);
      }),
      map(response => {
        if (response.status === 'ZERO_RESULTS') {
          return [];
        }
        if (response.status !== 'OK') {
          throw new Error(apiStatusMessage(response.status));
        }
        return response.results;
      }),
      tap(parks => this.resultCache.set(key, { parks: parks.slice(), expires: this.now() + RESULT_CACHE_MS })),
      catchError(error => this.handleError(error))
    );
  }

  // Sliding-window throttle: records this search if it is under the limit
  private allowSearch(): boolean {
    const now = this.now();
    this.searchTimes = this.searchTimes.filter(t => t > now - SEARCH_WINDOW_MS);
    if (this.searchTimes.length >= SEARCH_LIMIT) {
      return false;
    }
    this.searchTimes.push(now);
    return true;
  }

  // Error handling: every error reaches the caller as a user-facing message string
  handleError(error: HttpErrorResponse | Error) {
    let errorMessage = '';
    if (!(error instanceof HttpErrorResponse)) {
      // Non-OK status thrown from the pipe; already user-facing
      errorMessage = error.message;
    } else if (error.status === 0 || error.error instanceof ErrorEvent) {
      // Network failure, including a request blocked by CORS
      errorMessage = 'Network error: could not reach the search service. Check your connection and try again.';
    } else {
      // Server-side error
      errorMessage = `The search service returned an error (${error.status}). Please try again later.`;
    }
    console.error(error);
    return throwError(() => errorMessage);
  }


}
