import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders, HttpParams, HttpErrorResponse } from '@angular/common/http';

import { Observable, throwError } from 'rxjs';
import { catchError, map, switchMap } from 'rxjs/operators';

/*
 * Developer note: how the ZIP-code park search works
 *
 * Flow
 *   1. AppComponent.submit() passes the 5-digit ZIP from the input to search(zip).
 *      search() rejects anything that fails isValidZip() before making a request.
 *   2. search() calls the Google Geocoding API
 *      (maps/api/geocode/json?address=<zip>&components=postal_code:<zip>|country:US)
 *      and reads the lat/lng of the first result. A non-OK geocode status is thrown
 *      as an error.
 *   3. It then calls the Places Nearby Search API
 *      (maps/api/place/nearbysearch/json) with location=<lat,lng>, rankby=distance,
 *      type=park.
 *   4. search() returns an Observable of the Places `results` array; ZERO_RESULTS
 *      becomes an empty array. Errors go through handleError().
 *   5. The template renders each result's `name` as a mat-chip.
 *
 * Verified 2026-10-28: a search for ZIP 63109 returned nearby parks when run
 * locally with a valid API key.
 *
 * Known gaps (as of this note)
 *   - The Places web service does not send CORS headers, so browser calls only
 *     work with a CORS-disabling extension. The Access-Control-* headers set here
 *     are response headers and have no effect on a request. A backend proxy or the
 *     Maps JavaScript SDK (PlacesService) would remove that dependency.
 *   - apiKey is a placeholder ('REMOVED'). Don't commit a real key; load it from
 *     src/environments instead.
 *   - The spec (googlemaps.service.spec.ts) only checks that the service is created.
 *     It configures no HttpClient provider, so it will likely fail to inject
 *     HttpClient until HttpClientTestingModule is imported.
 */

export const ZIP_PATTERN = /^\d{5}$/;

export function isValidZip(zip: string): boolean {
  return ZIP_PATTERN.test(zip);
}

interface GeocodeResponse {
  status: string;
  results: Array<{
    geometry: {
      location: {
        lat: number;
        lng: number;
      };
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

  constructor(private http: HttpClient) { }


  /* requires CORS - currently using an extension to allow CORS */
  search(zip: string): Observable<Park[]> {
    if (!isValidZip(zip)) {
      return throwError('Please enter a valid 5-digit ZIP code.');
    }

    let url1 = `https://maps.googleapis.com/maps/api/geocode/json`;

    let httpOptions1 = {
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

    return this.http.get<GeocodeResponse>(url1, httpOptions1).pipe(
      map(response => {
        if (response.status !== 'OK' || !response.results.length) {
          throw new Error(`Geocode failed: ${response.status}`);
        }
        return response.results[0].geometry.location;
      }),
      switchMap(location => {
        let url2 = `https://maps.googleapis.com/maps/api/place/nearbysearch/json`;

        let httpOptions2 = {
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
          throw new Error(`Places search failed: ${response.status}`);
        }
        return response.results;
      }),
      catchError(error => this.handleError(error))
    );
  }

  // Error handling 
  handleError(error: HttpErrorResponse | Error) {
    let errorMessage = '';
    if (!(error instanceof HttpErrorResponse)) {
      // Non-OK status thrown from the pipe
      errorMessage = error.message;
    } else if (error.error instanceof ErrorEvent) {
      // Get client-side error
      errorMessage = error.error.message;
    } else {
      // Get server-side error
      errorMessage = `Error Code: ${error.status}\nMessage: ${error.message}`;
    }
    window.alert(errorMessage);
    return throwError(errorMessage);
  }


}
