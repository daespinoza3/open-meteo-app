import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import type{ Observable } from 'rxjs';

import type { WeatherResponse } from '../models/weather_model';

@Injectable({
  providedIn: 'root',
})
export class WeatherService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = 'https://api.open-meteo.com/v1/forecast';

  getCurrentWeather(
    latitude: number,
    longitude: number
  ): Observable<WeatherResponse> {
    const params = new HttpParams()
      .set('latitude', latitude.toString())
      .set('longitude', longitude.toString())
      .set('current', 'temperature_2m,relative_humidity_2m,wind_speed_10m');

    return this.http.get<WeatherResponse>(this.baseUrl, { params });
  }
}