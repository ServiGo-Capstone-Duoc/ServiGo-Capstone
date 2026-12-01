import {
  CommonModule
} from '@angular/common';

import {
  ChangeDetectorRef,
  Component,
  OnDestroy,
  inject
} from '@angular/core';

import {
  FormsModule
} from '@angular/forms';

import {
  IonContent,
  IonIcon,
  IonSpinner
} from '@ionic/angular';

import {
  addIcons
} from 'ionicons';

import {
  analyticsOutline,
  cashOutline,
  checkmarkCircleOutline,
  closeCircleOutline,
  constructOutline,
  gitCompareOutline,
  locationOutline,
  notificationsOutline,
  peopleOutline,
  speedometerOutline,
  starOutline
} from 'ionicons/icons';

import * as L from 'leaflet';

import {
  AdminHeatPoint,
  ClientDashboardData,
  SuperAdminDashboardData,
  TechnicianDashboardData,
  TechnicianRankingItem
} from '../../../core/models/dashboard.model';

import {
  DashboardService
} from '../../../core/services/dashboard.service';

interface HeatCell {
  latitude: number;
  longitude: number;
  count: number;
  completed: number;
  highRating: number;
  communes: string[];
}

@Component({
  selector: 'app-admin-analytics',
  templateUrl: './admin-analytics.page.html',
  styleUrls: ['./admin-analytics.page.scss'],
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    IonContent,
    IonIcon,
    IonSpinner
  ]
})
export class AdminAnalyticsPage implements OnDestroy {

  private readonly dashboardService =
    inject(DashboardService);

  private readonly cdr =
    inject(ChangeDetectorRef);

  private map: L.Map | null = null;
  private heatLayer: L.LayerGroup | null = null;

  loading = true;
  errorMessage = '';
  dashboard: SuperAdminDashboardData | null = null;

  selectedCategory = 'all';
  selectedTechnician = 'all';
  mapMode: 'demand' | 'coverage' | 'success' = 'demand';

  selectedClientDetail = '';
  selectedTechnicianDetail = '';
  clientDetail: ClientDashboardData | null = null;
  technicianDetail: TechnicianDashboardData | null = null;
  clientDetailLoading = false;
  technicianDetailLoading = false;
  detailErrorMessage = '';

  constructor() {
    addIcons({
      analyticsOutline,
      cashOutline,
      checkmarkCircleOutline,
      closeCircleOutline,
      constructOutline,
      gitCompareOutline,
      locationOutline,
      notificationsOutline,
      peopleOutline,
      speedometerOutline,
      starOutline
    });
  }

  async ionViewWillEnter(): Promise<void> {
    await this.loadDashboard();
  }

  ionViewWillLeave(): void {
    this.destroyMap();
  }

  ngOnDestroy(): void {
    this.destroyMap();
  }

  async loadDashboard(): Promise<void> {
    this.loading = true;
    this.errorMessage = '';

    try {
      this.dashboard =
        await this.dashboardService
          .getSuperAdminDashboard();

      this.cdr.detectChanges();

      setTimeout(
        () =>
          this.renderMap(),
        0
      );

    } catch (error) {
      console.error(
        '[ServiGo] Error cargando dashboard superadmin:',
        error
      );

      this.errorMessage =
        'No pudimos cargar la analítica administrativa.';

    } finally {
      this.loading = false;
      this.cdr.detectChanges();
    }
  }

  get categories(): string[] {
    if (!this.dashboard) {
      return [];
    }

    return Array.from(
      new Set(
        this.dashboard.heatPoints
          .map(item => item.category)
          .filter(Boolean)
      )
    ).sort(
      (a, b) =>
        a.localeCompare(
          b,
          'es'
        )
    );
  }

  get bestTechnicians(): TechnicianRankingItem[] {
    return this.rankedTechnicians(
      'best'
    );
  }

  get worstTechnicians(): TechnicianRankingItem[] {
    return this.rankedTechnicians(
      'worst'
    );
  }

  onFilterChange(): void {
    this.renderMap();
  }

  async loadClientDetail(): Promise<void> {
    this.clientDetail = null;
    this.detailErrorMessage = '';

    if (!this.selectedClientDetail) {
      return;
    }

    this.clientDetailLoading = true;

    try {
      this.clientDetail =
        await this.dashboardService
          .getClientDashboard(
            this.selectedClientDetail
          );
    } catch (error) {
      console.error(
        '[ServiGo] Error cargando perspectiva de cliente:',
        error
      );
      this.detailErrorMessage =
        'No pudimos cargar el detalle seleccionado.';
    } finally {
      this.clientDetailLoading = false;
      this.cdr.detectChanges();
    }
  }

  async loadTechnicianDetail(): Promise<void> {
    this.technicianDetail = null;
    this.detailErrorMessage = '';

    if (!this.selectedTechnicianDetail) {
      return;
    }

    this.technicianDetailLoading = true;

    try {
      this.technicianDetail =
        await this.dashboardService
          .getTechnicianDashboard(
            this.selectedTechnicianDetail
          );
    } catch (error) {
      console.error(
        '[ServiGo] Error cargando perspectiva de técnico:',
        error
      );
      this.detailErrorMessage =
        'No pudimos cargar el detalle seleccionado.';
    } finally {
      this.technicianDetailLoading = false;
      this.cdr.detectChanges();
    }
  }

  formatCurrency(value: number): string {
    return new Intl.NumberFormat(
      'es-CL',
      {
        style: 'currency',
        currency: 'CLP',
        maximumFractionDigits: 0
      }
    ).format(value);
  }

  private rankedTechnicians(
    direction: 'best' | 'worst'
  ): TechnicianRankingItem[] {

    const values =
      (
        this.dashboard?.technicians
        ?? []
      )
        .filter(
          item =>
            item.ratingCount > 0
            && item.weightedRating !== null
        );

    return [
      ...values
    ]
      .sort(
        (a, b) => {
          const left =
            a.weightedRating ?? 0;
          const right =
            b.weightedRating ?? 0;

          if (
            left !== right
          ) {
            return direction === 'best'
              ? right - left
              : left - right;
          }

          return b.ratingCount - a.ratingCount;
        }
      )
      .slice(
        0,
        5
      );
  }

  private filteredHeatPoints(): AdminHeatPoint[] {
    if (!this.dashboard) {
      return [];
    }

    return this.dashboard.heatPoints
      .filter(
        point =>
          this.selectedCategory === 'all'
          || point.category === this.selectedCategory
      )
      .filter(
        point =>
          this.selectedTechnician === 'all'
          || point.technicianId === this.selectedTechnician
      )
      .filter(
        point => {
          if (
            this.mapMode === 'coverage'
          ) {
            return !!point.technicianId;
          }

          if (
            this.mapMode === 'success'
          ) {
            return point.status === 'completed'
              && (
                point.rating === null
                || point.rating >= 4
              );
          }

          return true;
        }
      );
  }

  private buildHeatCells(
    points: AdminHeatPoint[]
  ): HeatCell[] {

    /*
     * Privacidad por diseño:
     * agrupamos cada coordenada en una grilla aproximada
     * de 1 km (2 decimales), evitando mostrar domicilios exactos.
     */
    const cells =
      new Map<string, HeatCell>();

    for (
      const point of points
    ) {
      const latitude =
        Number(
          point.latitude.toFixed(2)
        );

      const longitude =
        Number(
          point.longitude.toFixed(2)
        );

      const key =
        `${latitude}|${longitude}`;

      const existing =
        cells.get(
          key
        );

      if (existing) {
        existing.count += 1;

        if (
          point.status === 'completed'
        ) {
          existing.completed += 1;
        }

        if (
          point.rating !== null
          && point.rating >= 4
        ) {
          existing.highRating += 1;
        }

        if (
          point.commune
          && !existing.communes.includes(
            point.commune
          )
        ) {
          existing.communes.push(
            point.commune
          );
        }

        continue;
      }

      cells.set(
        key,
        {
          latitude,
          longitude,
          count: 1,
          completed:
            point.status === 'completed'
              ? 1
              : 0,
          highRating:
            point.rating !== null
            && point.rating >= 4
              ? 1
              : 0,
          communes:
            point.commune
              ? [
                  point.commune
                ]
              : []
        }
      );
    }

    return Array.from(
      cells.values()
    );
  }

  private renderMap(): void {
    if (
      !this.dashboard
      || this.loading
    ) {
      return;
    }

    const element =
      document.getElementById(
        'admin-demand-map'
      );

    if (!element) {
      return;
    }

    if (!this.map) {
      this.map =
        L.map(
          element,
          {
            zoomControl: true,
            attributionControl: true
          }
        )
          .setView(
            [
              -33.4489,
              -70.6693
            ],
            10
          );

      L.tileLayer(
        'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
        {
          maxZoom: 18,
          attribution:
            '&copy; OpenStreetMap contributors'
        }
      )
        .addTo(
          this.map
        );
    }

    if (this.heatLayer) {
      this.heatLayer.remove();
    }

    this.heatLayer =
      L.layerGroup()
        .addTo(
          this.map
        );

    const cells =
      this.buildHeatCells(
        this.filteredHeatPoints()
      );

    const maxCount =
      Math.max(
        1,
        ...cells.map(
          cell => cell.count
        )
      );

    for (
      const cell of cells
    ) {
      const intensity =
        cell.count /
        maxCount;

      const color =
        intensity >= 0.67
          ? '#d73027'
          : intensity >= 0.34
            ? '#fc8d59'
            : '#4575b4';

      const circle =
        L.circle(
          [
            cell.latitude,
            cell.longitude
          ],
          {
            radius:
              350 +
              Math.round(
                intensity *
                1150
              ),
            color,
            weight: 1,
            fillColor: color,
            fillOpacity:
              0.18 +
              intensity * 0.38
          }
        )
          .bindTooltip(
            `<strong>${cell.count} solicitudes</strong><br>` +
            `${this.escapeHtml(cell.communes.join(', ') || 'Santiago')}<br>` +
            `${cell.completed} finalizadas · ${cell.highRating} con evaluación alta`
          );

      circle.addTo(
        this.heatLayer
      );
    }

    if (
      cells.length > 0
    ) {
      const bounds =
        L.latLngBounds(
          cells.map(
            cell => [
              cell.latitude,
              cell.longitude
            ] as [number, number]
          )
        );

      if (
        bounds.isValid()
      ) {
        this.map.fitBounds(
          bounds.pad(0.2),
          {
            maxZoom: 13
          }
        );
      }
    } else {
      this.map.setView(
        [
          -33.4489,
          -70.6693
        ],
        10
      );
    }

    setTimeout(
      () =>
        this.map?.invalidateSize(),
      50
    );
  }

  private escapeHtml(value: string): string {
    return value
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  private destroyMap(): void {
    this.heatLayer?.remove();
    this.heatLayer = null;

    this.map?.remove();
    this.map = null;
  }
}
