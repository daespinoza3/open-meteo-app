import { CommonModule } from '@angular/common';
import type {
  AfterViewInit,
  OnDestroy,
  OnInit} from '@angular/core';
import {
  ChangeDetectorRef,
  Component,
  inject,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  IonBadge,
  IonButton,
  IonCard,
  IonCardContent,
  IonCardHeader,
  IonCardSubtitle,
  IonCardTitle,
  IonCol,
  IonContent,
  IonGrid,
  IonHeader,
  IonIcon,
  IonInput,
  IonProgressBar,
  IonRow,
  IonSpinner,
  IonText,
  IonTitle,
  IonToolbar,
} from '@ionic/angular';
import { addIcons } from 'ionicons';
import {
  compassOutline,
  locationOutline,
  mapOutline,
  pulseOutline,
  searchOutline,
  speedometerOutline,
  thermometerOutline,
  timeOutline,
  waterOutline,
} from 'ionicons/icons';
import * as L from 'leaflet';
import { timeout } from 'rxjs';

import type{
  PredefinedLocation,
  WeatherResponse,
} from '../../models/weather_model';
import { WeatherService } from '../../services/weather';

@Component({
  selector: 'app-weather',
  templateUrl: './weather.page.html',
  styleUrls: ['./weather.page.scss'],
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    IonHeader,
    IonToolbar,
    IonTitle,
    IonContent,
    IonCard,
    IonCardHeader,
    IonCardTitle,
    IonCardSubtitle,
    IonCardContent,
    IonGrid,
    IonRow,
    IonCol,
    IonInput,
    IonButton,
    IonSpinner,
    IonText,
    IonBadge,
    IonIcon,
    IonProgressBar,
  ],
})
export class WeatherPage implements OnInit, AfterViewInit, OnDestroy {
  private readonly weatherService = inject(WeatherService);
  private readonly cdr = inject(ChangeDetectorRef);

  private map: L.Map | null = null;
  private marker: L.Marker | null = null;

  predefinedLocations: PredefinedLocation[] = [
    { name: 'Cuenca', latitude: -2.9001, longitude: -79.0059 },
    { name: 'Quito', latitude: -0.1807, longitude: -78.4678 },
    { name: 'Guayaquil', latitude: -2.1709, longitude: -79.9224 },
    { name: 'Galápagos', latitude: -0.9538, longitude: -90.9656 },
  ];

  selectedLocationName = 'Cuenca';
  latitude: number | null = -2.9001;
  longitude: number | null = -79.0059;

  weatherData: WeatherResponse | null = null;
  isLoading = false;
  errorMessage = '';

  constructor() {
    addIcons({
      compassOutline,
      locationOutline,
      mapOutline,
      pulseOutline,
      searchOutline,
      speedometerOutline,
      thermometerOutline,
      timeOutline,
      waterOutline,
    });
  }

  ngOnInit(): void {
    this.consultWeather();
  }

  ngAfterViewInit(): void {
    setTimeout(() => {
      this.initMap();
    }, 150);
  }

  ngOnDestroy(): void {
    if (this.map) {
      this.map.remove();
      this.map = null;
    }
  }

  private initMap(): void {
    const lat = this.latitude ?? -2.9001;
    const lon = this.longitude ?? -79.0059;

    this.map = L.map('weather-map', {
      center: [lat, lon],
      zoom: 11,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 18,
    }).addTo(this.map);

    this.updateMarker(lat, lon, this.selectedLocationName);

    // Permite hacer clic en cualquier punto del mapa para consultar su clima
    this.map.on('click', (event: L.LeafletMouseEvent) => {
      this.latitude = Number(event.latlng.lat.toFixed(4));
      this.longitude = Number(event.latlng.lng.toFixed(4));
      this.selectedLocationName = 'Punto seleccionado en mapa';
      this.consultWeather();
    });

    setTimeout(() => {
      this.map?.invalidateSize();
    }, 200);
  }

  private updateMarker(lat: number, lon: number, label: string): void {
    if (!this.map) return;

    const radarIcon = L.divIcon({
      className: 'custom-radar-pin',
      html: '<div class="radar-dot"></div>',
      iconSize: [18, 18],
      iconAnchor: [9, 9],
    });

    if (this.marker) {
      this.marker.setLatLng([lat, lon]).setPopupContent(`<b>${label}</b><br>Lat: ${lat}, Lon: ${lon}`);
    } else {
      this.marker = L.marker([lat, lon], { icon: radarIcon })
        .addTo(this.map)
        .bindPopup(`<b>${label}</b><br>Lat: ${lat}, Lon: ${lon}`);
    }

    this.map.setView([lat, lon], 11);
  }

  selectPredefinedLocation(location: PredefinedLocation): void {
    this.selectedLocationName = location.name;
    this.latitude = location.latitude;
    this.longitude = location.longitude;
    this.consultWeather();
  }

  consultManualCoordinates(): void {
    this.selectedLocationName = 'Coordenadas Personalizadas';
    this.consultWeather();
  }

  consultWeather(): void {
    if (
      this.latitude === null ||
      this.longitude === null ||
      this.latitude < -90 ||
      this.latitude > 90 ||
      this.longitude < -180 ||
      this.longitude > 180
    ) {
      this.errorMessage =
        'Ingresa coordenadas válidas (Latitud: -90 a 90, Longitud: -180 a 180).';
      this.cdr.detectChanges();
      return;
    }

    this.updateMarker(this.latitude, this.longitude, this.selectedLocationName);

    this.isLoading = true;
    this.errorMessage = '';
    this.cdr.detectChanges();

    this.weatherService
      .getCurrentWeather(this.latitude, this.longitude)
      .pipe(timeout(10000))
      .subscribe({
        next: (response) => {
          this.weatherData = response;
          this.isLoading = false;
          this.cdr.detectChanges();
        },
        error: (err) => {
          console.error('Error Open-Meteo:', err);
          this.weatherData = null;
          this.errorMessage =
            'Error al obtener la telemetría ambiental desde Open-Meteo.';
          this.isLoading = false;
          this.cdr.detectChanges();
        },
      });
  }

  getThermalLabel(temp: number): string {
    if (temp < 14) return 'Ambiente Frío';
    if (temp <= 23) return 'Clima Templado';
    return 'Ambiente Cálido';
  }

  getHeroThemeClass(temp: number): string {
    if (temp < 14) return 'hero-cool';
    if (temp <= 23) return 'hero-mild';
    return 'hero-warm';
  }
}