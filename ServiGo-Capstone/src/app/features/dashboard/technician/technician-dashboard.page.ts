import {
  CommonModule
} from '@angular/common';

import {
  ChangeDetectorRef,
  Component,
  inject
} from '@angular/core';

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
  locationOutline,
  starOutline,
  timeOutline
} from 'ionicons/icons';

import {
  TechnicianDashboardData
} from '../../../core/models/dashboard.model';

import {
  AuthService
} from '../../../core/services/auth.service';

import {
  DashboardService
} from '../../../core/services/dashboard.service';

@Component({
  selector: 'app-technician-dashboard',
  templateUrl: './technician-dashboard.page.html',
  styleUrls: ['./technician-dashboard.page.scss'],
  standalone: true,
  imports: [
    CommonModule,
    IonContent,
    IonIcon,
    IonSpinner
  ]
})
export class TechnicianDashboardPage {

  private readonly authService =
    inject(AuthService);

  private readonly dashboardService =
    inject(DashboardService);

  private readonly cdr =
    inject(ChangeDetectorRef);

  loading = true;
  errorMessage = '';
  dashboard: TechnicianDashboardData | null = null;

  constructor() {
    addIcons({
      analyticsOutline,
      cashOutline,
      checkmarkCircleOutline,
      closeCircleOutline,
      constructOutline,
      locationOutline,
      starOutline,
      timeOutline
    });
  }

  async ionViewWillEnter(): Promise<void> {
    await this.loadDashboard();
  }

  async loadDashboard(): Promise<void> {
    this.loading = true;
    this.errorMessage = '';

    try {
      const user =
        await this.authService.waitForAuthReady();

      if (!user) {
        throw new Error('dashboard/session-required');
      }

      this.dashboard =
        await this.dashboardService
          .getTechnicianDashboard(
            user.uid
          );

    } catch (error) {
      console.error(
        '[ServiGo] Error cargando dashboard técnico:',
        error
      );

      this.errorMessage =
        'No pudimos cargar tus indicadores profesionales.';

    } finally {
      this.loading = false;
      this.cdr.detectChanges();
    }
  }

  get maxTrendValue(): number {
    return Math.max(
      1,
      ...(
        this.dashboard?.monthlyTrend
          .map(item => item.value)
        ?? []
      )
    );
  }

  trendHeight(value: number): number {
    return Math.max(
      8,
      Math.round(
        value /
        this.maxTrendValue *
        100
      )
    );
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

  statusLabel(status: string): string {
    const labels: Record<string, string> = {
      published: 'Publicado',
      matched: 'Con match',
      quoted: 'Cotizado',
      accepted: 'Aceptado',
      en_route: 'En camino',
      arrived: 'En sitio',
      in_progress: 'En progreso',
      completed: 'Finalizado',
      cancelled: 'Cancelado'
    };

    return labels[status] ?? status;
  }
}
