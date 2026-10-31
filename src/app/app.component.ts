import { Component, OnDestroy } from '@angular/core';
import { Subscription } from 'rxjs';

import { GooglemapsService, Park, isValidZip } from '../googlemaps.service';

@Component({
  selector: 'app-root',
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.scss']
})
export class AppComponent implements OnDestroy {

  title = 'parksAndRec';
  zipcode = '';
  parks: Park[] = [];
  errorMessage = '';
  loading = false;
  // ZIP of the last completed search, used for the "No parks found" message
  searchedZip = '';

  private searchSub: Subscription;

  constructor(private service: GooglemapsService) {

  }

  get zipValid(): boolean {
    return isValidZip(this.zipcode);
  }

  submit() {
    if (!this.zipValid) {
      return;
    }

    // Cancel a search that's still in flight so it can't overwrite this one
    if (this.searchSub) {
      this.searchSub.unsubscribe();
    }

    const zip = this.zipcode;
    this.loading = true;
    this.errorMessage = '';
    this.parks = [];
    this.searchedZip = '';

    this.searchSub = this.service.search(zip).subscribe(
      (parks: Park[]) => {
        this.parks = parks;
        this.searchedZip = zip;
        this.loading = false;
      },
      (message: string) => {
        this.errorMessage = message;
        this.loading = false;
      }
    );
  }

  ngOnDestroy() {
    if (this.searchSub) {
      this.searchSub.unsubscribe();
    }
  }

}
