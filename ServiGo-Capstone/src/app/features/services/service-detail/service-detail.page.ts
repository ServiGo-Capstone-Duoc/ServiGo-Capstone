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
  ActivatedRoute,
  Router
} from '@angular/router';

import {
  AlertController,
  IonContent,
  IonIcon,
  IonSpinner
} from '@ionic/angular';

import {
  addIcons
} from 'ionicons';

import {
  arrowBackOutline,
  constructOutline,
  locationOutline,
  timeOutline,
  calendarOutline,
  documentTextOutline,
  personOutline,
  chevronForwardOutline,
  star,
  starOutline,
  checkmarkCircleOutline,
  carOutline,
  navigateOutline,
  closeCircleOutline
} from 'ionicons/icons';

import {
  AuthService
} from '../../../core/services/auth.service';

import {
  QuoteService
} from '../../../core/services/quote.service';

import {
  PaymentService,
  ServicePaymentSummaryResponse
} from '../../../core/services/payment.service';

import {
  ReviewService,
  ServiceReview
} from '../../../core/services/review.service';

import {
  CancellationPreviewResult,
  ServiceRequestService
} from '../../../core/services/service-request.service';

import {
  doc,
  onSnapshot,
  Timestamp,
  Unsubscribe
} from 'firebase/firestore';

import {
  firestore
} from '../../../core/firebase/firebase';

import * as L from 'leaflet';

import {
  Quote
} from '../../../core/models/quote.model';

import {
  AcceptedQuoteSnapshot,
  ServiceRequest
} from '../../../core/models/service-request.model';


@Component({
  selector:
    'app-service-detail',

  templateUrl:
    './service-detail.page.html',

  styleUrls: [
    './service-detail.page.scss'
  ],

  standalone:
    true,

  imports: [
    CommonModule,
    FormsModule,
    IonContent,
    IonIcon,
    IonSpinner
  ]
})
export class ServiceDetailPage implements OnDestroy {


  private readonly router =
    inject(
      Router
    );


  private readonly route =
    inject(
      ActivatedRoute
    );


  private readonly authService =
    inject(
      AuthService
    );


  private readonly requestService =
    inject(
      ServiceRequestService
    );


  private readonly quoteService =
    inject(
      QuoteService
    );

  private readonly paymentService =
    inject(
      PaymentService
    ); 

  private readonly reviewService =
    inject(
      ReviewService
    );


  private readonly alertController =
    inject(
      AlertController
    );


  private readonly cdr =
    inject(
      ChangeDetectorRef
    );


  request:
    ServiceRequest | null =
      null;


  quotes:
    Quote[] =
      [];


  private acceptedQuoteRecord:
    Quote | null =
      null;

/*
 * =========================================
 * PAGO WEBPAY PLUS
 * =========================================
 */

processingPayment =
  false;


paymentError =
  '';


paymentSummary:
  ServicePaymentSummaryResponse | null =
    null;


loadingPaymentSummary =
  false;


  review:
    ServiceReview | null =
      null;


  readonly ratingValues =
    [
      1,
      2,
      3,
      4,
      5
    ];


  selectedRating =
    0;


  reviewComment =
    '';


  submittingReview =
    false;


  reviewError =
    '';


  reviewSuccess =
    '';


  loading =
    true;


  errorMessage =
    '';


  /* CANCELACION */
  showCancellationForm = false;
  cancellationReason = '';
  cancellingService = false;
  cancellationPreviewLoading = false;
  cancellationError = '';
  cancellationPreview: CancellationPreviewResult | null = null;


  /*
   * =========================================
   * SEGUIMIENTO EN TIEMPO REAL
   * =========================================
   */

  trackingActive =
    false;


  trackingWaiting =
    false;


  trackingUnavailable =
    false;


  trackingError =
    '';


  private trackingWaitTimer:
    ReturnType<typeof setTimeout> | null =
      null;


  technicianLatitude:
    number | null =
      null;


  technicianLongitude:
    number | null =
      null;


  locationUpdatedAt:
    Date | null =
      null;


  technicianLocationSource:
    'gps' | 'fallback' | null =
      null;


  technicianFallbackReason =
    '';


  distanceKm:
    number | null =
      null;


  estimatedMinutes:
    number | null =
      null;


  private requestUnsubscribe:
    Unsubscribe | null =
      null;


  private locationUnsubscribe:
    Unsubscribe | null =
      null;


  private trackingMap:
    L.Map | null =
      null;


  private technicianMarker:
    L.Marker | null =
      null;


  private destinationMarker:
    L.Marker | null =
      null;


  private trackingLine:
    L.Polyline | null =
      null;


  constructor() {

    addIcons({

      arrowBackOutline,

      constructOutline,

      locationOutline,

      timeOutline,

      calendarOutline,

      documentTextOutline,

      personOutline,

      chevronForwardOutline,

      star,

      starOutline,

      checkmarkCircleOutline,

      carOutline,

      navigateOutline,

      closeCircleOutline
    });
  }


  /*
   * =========================================
   * REFRESCAR CADA VEZ QUE ENTRA
   * =========================================
   */

  async ionViewWillEnter():
    Promise<void> {

    await this.loadService();


    if (
      this.request
    ) {

      this.startRequestListener(
        this.request.id
      );
    }
  }


  ionViewWillLeave():
    void {

    this.stopRealtimeListeners();
  }


  ngOnDestroy():
    void {

    this.stopRealtimeListeners();
  }


  /*
   * =========================================
   * CARGAR SERVICIO
   * =========================================
   */

  async loadService():
    Promise<void> {


    this.loading =
      true;


    this.errorMessage =
      '';


    const requestId =
      this.route.snapshot
        .paramMap
        .get(
          'requestId'
        );


    const user =
      await this.authService
        .waitForAuthReady();


    if (
      !requestId
      ||
      !user
    ) {

      this.loading =
        false;


      this.errorMessage =
        'No pudimos cargar el servicio.';


      this.cdr
        .detectChanges();


      return;
    }


    try {

      const requests =
        await this.requestService
          .getRequestsForClient(
            user.uid
          );


      this.request =
        requests.find(
          item =>
            item.id ===
            requestId
        )
        ?? null;


      if (
        !this.request
      ) {

        this.errorMessage =
          'No encontramos esta solicitud.';


        return;
      }


      /*
       * =====================================
       * COTIZACIONES
       * =====================================
       */

      this.quotes =
        await this.quoteService
          .getQuotesForRequest(
            requestId,
            user.uid
          );


      await this.loadAcceptedQuoteRecord();


      if (
        this.request.acceptedQuoteId
        || this.request.acceptedQuoteSnapshot
        || this.request.status === 'completed'
      ) {
        await this.refreshPaymentSummary();
      }


      /*
       * =====================================
       * EVALUACIÓN
       * =====================================
       */

      if (
        this.request.status ===
        'completed'
      ) {

        this.review =
          await this.reviewService
            .getReviewForRequest(
              requestId
            );

      } else {

        this.review =
          null;
      }


    } catch (error) {

      console.error(
        '[ServiGo] Error cargando servicio:',
        error
      );


      this.errorMessage =
        'No pudimos cargar el servicio.';


    } finally {

      this.loading =
        false;


      this.cdr
        .detectChanges();
    }
  }


  /*
   * =========================================
   * LISTENER DE SOLICITUD
   * =========================================
   */

  private startRequestListener(
    requestId: string
  ): void {


    if (
      this.requestUnsubscribe
    ) {

      this.requestUnsubscribe();
    }


    const requestRef =
      doc(
        firestore,
        'serviceRequests',
        requestId
      );


    this.requestUnsubscribe =
      onSnapshot(
        requestRef,

        snapshot => {

          if (
            !snapshot.exists()
            ||
            !this.request
          ) {

            return;
          }


          const data =
            snapshot.data();


          const currentRequest =
            this.request;

          if (!currentRequest) {
            return;
          }


          const previousStatus =
            currentRequest.status;


          const previousAcceptedQuoteId =
            currentRequest.acceptedQuoteId;


          const previousSnapshotQuoteId =
            currentRequest.acceptedQuoteSnapshot
              ?.quoteId
            ?? null;


          const previousPaymentStatus =
            currentRequest.paymentStatus;


          const updatedRequest: ServiceRequest = {
            ...currentRequest,

            status:
              data['status']
              ?? currentRequest.status,

            assignedTechnicianId:
              data['assignedTechnicianId']
              ?? null,

            acceptedQuoteId:
              data['acceptedQuoteId']
              ?? null,

            acceptedQuoteSnapshot:
              this.mapAcceptedQuoteSnapshot(
                data['acceptedQuoteSnapshot']
              ),

            latitude:
              typeof data['latitude'] === 'number'
                ? data['latitude']
                : currentRequest.latitude,

            longitude:
              typeof data['longitude'] === 'number'
                ? data['longitude']
                : currentRequest.longitude,

            paymentStatus:
              data['paymentStatus'] === 'paid'
                ? 'paid'
                : 'pending',

            paymentId:
              typeof data['paymentId'] === 'string'
                ? data['paymentId']
                : null,

            scheduledAt:
              this.toDateValue(
                data['scheduledAt']
              ),

            arrivalWindowEndAt:
              this.toDateValue(
                data['arrivalWindowEndAt']
              ),

            cancellationPenaltyPercent:
              data['cancellationPenaltyPercent'] === 50
              || data['cancellationPenaltyPercent'] === 100
              || data['cancellationPenaltyPercent'] === 0
                ? data['cancellationPenaltyPercent']
                : null,

            cancellationPenaltyAmount:
              typeof data['cancellationPenaltyAmount'] === 'number'
                ? data['cancellationPenaltyAmount']
                : null,

            cancellationPenaltyBaseAmount:
              typeof data['cancellationPenaltyBaseAmount'] === 'number'
                ? data['cancellationPenaltyBaseAmount']
                : null,

            cancellationPenaltyStatus:
              data['cancellationPenaltyStatus'] === 'not_applicable'
              || data['cancellationPenaltyStatus'] === 'pending'
              || data['cancellationPenaltyStatus'] === 'paid'
              || data['cancellationPenaltyStatus'] === 'waived'
                ? data['cancellationPenaltyStatus']
                : null
          };

          this.request =
            updatedRequest;


          if (
            updatedRequest.status ===
              'en_route'
          ) {

            this.startLocationListener();


          } else {

            this.stopLocationListener();
          }


          if (
            previousStatus !== 'completed'
            &&
            updatedRequest.status === 'completed'
          ) {

            void this.loadReviewIfNeeded();
          }


          if (
            updatedRequest.acceptedQuoteId
            &&
            (
              previousAcceptedQuoteId !==
                updatedRequest.acceptedQuoteId
              ||
              !this.acceptedQuote
            )
          ) {

            void this.refreshQuotesForCurrentRequest();
          }


          const currentSnapshotQuoteId =
            updatedRequest.acceptedQuoteSnapshot
              ?.quoteId
            ?? null;


          if (
            updatedRequest.status === 'completed'
            && (
              previousStatus !== updatedRequest.status
              || previousAcceptedQuoteId !== updatedRequest.acceptedQuoteId
              || previousSnapshotQuoteId !== currentSnapshotQuoteId
              || previousPaymentStatus !== updatedRequest.paymentStatus
              || !this.paymentSummary
            )
          ) {
            void this.refreshPaymentSummary();
          }


          this.cdr.detectChanges();
        },

        error => {

          console.error(
            '[ServiGo Tracking] Error escuchando solicitud:',
            error
          );
        }
      );
  }


  private async refreshQuotesForCurrentRequest():
    Promise<void> {


    if (
      !this.request
    ) {

      return;
    }


    try {

      const [
        quotes
      ] =
        await Promise.all([
          this.quoteService
            .getQuotesForRequest(
              this.request.id,
              this.request.clientId
            ),
          this.loadAcceptedQuoteRecord()
        ]);


      this.quotes =
        quotes;


    } catch (error) {

      console.error(
        '[ServiGo] Error actualizando presupuestos:',
        error
      );


    } finally {

      this.cdr
        .detectChanges();
    }
  }


  private async loadAcceptedQuoteRecord():
    Promise<void> {


    this.acceptedQuoteRecord =
      null;


    const acceptedQuoteId =
      this.request
        ?.acceptedQuoteId;


    if (
      !acceptedQuoteId
    ) {

      return;
    }


    try {

      this.acceptedQuoteRecord =
        await this.quoteService
          .getQuoteById(
            acceptedQuoteId
          );


    } catch (error) {

      console.warn(
        '[ServiGo] No fue posible recuperar directamente el presupuesto aceptado:',
        error
      );
    }
  }


  private async refreshPaymentSummary(
    showUserError = false
  ): Promise<boolean> {

    if (
      !this.request
      || this.loadingPaymentSummary
    ) {
      return false;
    }

    this.loadingPaymentSummary =
      true;

    if (
      showUserError
    ) {
      this.paymentError =
        '';
    }

    try {
      const summary =
        await this.paymentService
          .getServicePaymentSummary(
            this.request.id
          );

      this.paymentSummary =
        summary;

      this.request = {
        ...this.request,
        acceptedQuoteId:
          summary.quoteId
          ?? this.request.acceptedQuoteId,
        assignedTechnicianId:
          summary.technicianId
          ?? this.request.assignedTechnicianId,
        paymentStatus:
          summary.paymentStatus,
        paymentId:
          summary.paymentId
          ?? this.request.paymentId
          ?? null
      };

      return summary.available;

    } catch (error) {
      console.error(
        '[ServiGo] Error validando resumen económico:',
        error
      );

      if (
        showUserError
      ) {
        this.paymentError =
          'No pudimos validar el monto con el servidor. Revisa tu conexión e inténtalo nuevamente.';
      }

      return false;

    } finally {
      this.loadingPaymentSummary =
        false;

      this.cdr.detectChanges();
    }
  }


  async retryPaymentSummary():
    Promise<void> {

    await this.refreshPaymentSummary(
      true
    );
  }


  /*
   * =========================================
   * LISTENER UBICACIÓN TÉCNICO
   * =========================================
   */

  private startLocationListener():
    void {


    if (
      !this.request
      ||
      this.request.status !== 'en_route'
      ||
      !this.request.assignedTechnicianId
    ) {

      return;
    }


    if (
      this.locationUnsubscribe
    ) {

      return;
    }


    this.trackingActive =
      false;


    this.trackingWaiting =
      true;


    this.trackingUnavailable =
      false;


    this.trackingError =
      '';


    this.startTrackingWaitTimer();


    const locationRef =
      doc(
        firestore,
        'technicianLocations',
        this.request.id
      );


    this.locationUnsubscribe =
      onSnapshot(
        locationRef,

        snapshot => {

          if (
            !snapshot.exists()
          ) {

            this.trackingActive =
              false;


            this.clearTechnicianPosition();


            this.cdr.detectChanges();


            return;
          }


          const data =
            snapshot.data();


          const latitude =
            data['latitude'];


          const longitude =
            data['longitude'];


          if (
            typeof latitude !== 'number'
            ||
            typeof longitude !== 'number'
          ) {

            return;
          }


          this.clearTrackingWaitTimer();


          this.technicianLatitude =
            latitude;


          this.technicianLongitude =
            longitude;


          this.locationUpdatedAt =
            data['updatedAt'] instanceof Timestamp
              ? data['updatedAt'].toDate()
              : new Date();


          this.technicianLocationSource =
            data['source'] === 'fallback'
              ? 'fallback'
              : 'gps';


          this.technicianFallbackReason =
            typeof data['fallbackReason'] === 'string'
              ? data['fallbackReason']
              : '';


          this.trackingActive =
            true;


          this.trackingWaiting =
            false;


          this.trackingUnavailable =
            false;


          this.trackingError =
            '';


          this.updateDistanceAndEta();


          this.cdr.detectChanges();


          setTimeout(
            () => {
              this.renderTrackingMap();
            },
            0
          );
        },

        error => {

          console.error(
            '[ServiGo Tracking] Error escuchando ubicación:',
            error
          );


          this.clearTrackingWaitTimer();


          this.trackingActive =
            false;


          this.trackingWaiting =
            false;


          this.trackingUnavailable =
            false;


          this.trackingError =
            'No pudimos consultar la ubicación compartida. Intenta nuevamente en unos segundos.';


          this.cdr.detectChanges();
        }
      );
  }


  private startTrackingWaitTimer():
    void {


    this.clearTrackingWaitTimer();


    this.trackingWaitTimer =
      setTimeout(
        () => {

          if (
            this.trackingActive
          ) {

            return;
          }


          this.trackingWaiting =
            false;


          this.trackingUnavailable =
            true;


          this.cdr.detectChanges();
        },
        8000
      );
  }


  private clearTrackingWaitTimer():
    void {


    if (
      this.trackingWaitTimer
    ) {

      clearTimeout(
        this.trackingWaitTimer
      );


      this.trackingWaitTimer =
        null;
    }
  }


  /*
   * =========================================
   * MAPA LEAFLET
   * =========================================
   */

  private renderTrackingMap():
    void {


    if (
      this.technicianLatitude === null
      ||
      this.technicianLongitude === null
      ||
      !this.request
      ||
      this.request.latitude === null
      ||
      this.request.longitude === null
    ) {

      return;
    }


    const mapElement =
      document.getElementById(
        'servigo-tracking-map'
      );


    if (
      !mapElement
    ) {

      return;
    }


    const technicianPoint:
      L.LatLngExpression =
        [
          this.technicianLatitude,
          this.technicianLongitude
        ];


    const destinationPoint:
      L.LatLngExpression =
        [
          this.request.latitude,
          this.request.longitude
        ];


    if (
      !this.trackingMap
    ) {

      this.trackingMap =
        L.map(
          mapElement,
          {
            zoomControl:
              true,

            attributionControl:
              true
          }
        );


      L.tileLayer(
        'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
        {
          maxZoom:
            19,

          attribution:
            '&copy; OpenStreetMap contributors'
        }
      ).addTo(
        this.trackingMap
      );


      const technicianIcon =
        L.divIcon({
          className:
            'servigo-map-icon',

          html:
            '<div class="servigo-map-marker servigo-map-marker--technician" aria-label="Ubicación del técnico">🚗</div>',

          iconSize:
            [42, 42],

          iconAnchor:
            [21, 21]
        });


      const destinationIcon =
        L.divIcon({
          className:
            'servigo-map-icon',

          html:
            '<div class="servigo-map-marker servigo-map-marker--destination" aria-label="Destino del servicio">🏠</div>',

          iconSize:
            [42, 42],

          iconAnchor:
            [21, 21]
        });


      this.technicianMarker =
        L.marker(
          technicianPoint,
          {
            icon:
              technicianIcon
          }
        )
          .addTo(
            this.trackingMap
          )
          .bindTooltip(
            'Técnico',
            {
              direction:
                'top'
            }
          );


      this.destinationMarker =
        L.marker(
          destinationPoint,
          {
            icon:
              destinationIcon
          }
        )
          .addTo(
            this.trackingMap
          )
          .bindTooltip(
            'Tu domicilio',
            {
              direction:
                'top'
            }
          );


      this.trackingLine =
        L.polyline(
          [
            technicianPoint,
            destinationPoint
          ],
          {
            weight:
              4,

            opacity:
              0.7,

            dashArray:
              '8 8'
          }
        ).addTo(
          this.trackingMap
        );


    } else {

      this.technicianMarker
        ?.setLatLng(
          technicianPoint
        );


      this.destinationMarker
        ?.setLatLng(
          destinationPoint
        );


      this.trackingLine
        ?.setLatLngs(
          [
            technicianPoint,
            destinationPoint
          ]
        );
    }


    const bounds =
      L.latLngBounds(
        [
          technicianPoint,
          destinationPoint
        ]
      );


    this.trackingMap.fitBounds(
      bounds,
      {
        padding:
          [40, 40],

        maxZoom:
          16
      }
    );


    setTimeout(
      () => {
        this.trackingMap
          ?.invalidateSize();
      },
      100
    );
  }


  /*
   * =========================================
   * DISTANCIA Y ETA APROXIMADA
   * =========================================
   */

  private updateDistanceAndEta():
    void {


    if (
      this.technicianLatitude === null
      ||
      this.technicianLongitude === null
      ||
      !this.request
      ||
      this.request.latitude === null
      ||
      this.request.longitude === null
    ) {

      this.distanceKm =
        null;

      this.estimatedMinutes =
        null;

      return;
    }


    const distance =
      this.calculateDistanceKm(
        this.technicianLatitude,
        this.technicianLongitude,
        this.request.latitude,
        this.request.longitude
      );


    this.distanceKm =
      distance;


    /*
     * MVP: ETA aproximada usando 30 km/h.
     * No representa tráfico ni ruta vial real.
     */

    this.estimatedMinutes =
      Math.max(
        1,
        Math.round(
          distance / 30 * 60
        )
      );
  }


  private calculateDistanceKm(
    latitudeA: number,
    longitudeA: number,
    latitudeB: number,
    longitudeB: number
  ): number {


    const earthRadiusKm =
      6371;


    const toRadians =
      (degrees: number) =>
        degrees * Math.PI / 180;


    const deltaLatitude =
      toRadians(
        latitudeB - latitudeA
      );


    const deltaLongitude =
      toRadians(
        longitudeB - longitudeA
      );


    const a =
      Math.sin(
        deltaLatitude / 2
      ) ** 2
      +
      Math.cos(
        toRadians(latitudeA)
      )
      *
      Math.cos(
        toRadians(latitudeB)
      )
      *
      Math.sin(
        deltaLongitude / 2
      ) ** 2;


    const c =
      2 * Math.atan2(
        Math.sqrt(a),
        Math.sqrt(1 - a)
      );


    return Math.round(
      earthRadiusKm * c * 10
    ) / 10;
  }


  getLocationUpdatedLabel():
    string {


    if (
      !this.locationUpdatedAt
    ) {

      return 'Esperando ubicación';
    }


    const seconds =
      Math.max(
        0,
        Math.floor(
          (
            Date.now()
            - this.locationUpdatedAt.getTime()
          ) / 1000
        )
      );


    if (
      seconds < 15
    ) {

      return 'Actualizado ahora';
    }


    if (
      seconds < 60
    ) {

      return `Actualizado hace ${seconds} s`;
    }


    const minutes =
      Math.floor(
        seconds / 60
      );


    return `Actualizado hace ${minutes} min`;
  }


  private async loadReviewIfNeeded():
    Promise<void> {


    if (
      !this.request
      ||
      this.review
    ) {

      return;
    }


    try {

      this.review =
        await this.reviewService
          .getReviewForRequest(
            this.request.id
          );


      this.cdr.detectChanges();


    } catch (error) {

      console.warn(
        '[ServiGo] No fue posible refrescar evaluación:',
        error
      );
    }
  }


  private stopLocationListener():
    void {


    if (
      this.locationUnsubscribe
    ) {

      this.locationUnsubscribe();

      this.locationUnsubscribe =
        null;
    }


    this.clearTrackingWaitTimer();


    this.trackingActive =
      false;


    this.trackingWaiting =
      false;


    this.trackingUnavailable =
      false;


    this.trackingError =
      '';


    this.clearTechnicianPosition();


    this.destroyTrackingMap();
  }


  private clearTechnicianPosition():
    void {

    this.technicianLatitude =
      null;

    this.technicianLongitude =
      null;

    this.locationUpdatedAt =
      null;

    this.technicianLocationSource =
      null;

    this.technicianFallbackReason =
      '';

    this.distanceKm =
      null;

    this.estimatedMinutes =
      null;
  }


  private destroyTrackingMap():
    void {


    if (
      this.trackingMap
    ) {

      this.trackingMap.remove();
    }


    this.trackingMap =
      null;

    this.technicianMarker =
      null;

    this.destinationMarker =
      null;

    this.trackingLine =
      null;
  }


  private stopRealtimeListeners():
    void {


    if (
      this.requestUnsubscribe
    ) {

      this.requestUnsubscribe();

      this.requestUnsubscribe =
        null;
    }


    this.stopLocationListener();
  }


  /* CANCELACION DEL CLIENTE */
  get canCancelService(): boolean {
    if (!this.request) { return false; }
    return ['published','matched','quoted','accepted','en_route','arrived'].includes(this.request.status);
  }

  get cancellationPenaltyPreviewPercent(): 0 | 50 | 100 {
    if (this.cancellationPreview) {
      return this.cancellationPreview.cancellationPenaltyPercent;
    }

    if (!this.request) { return 0; }

    const base =
      this.request.acceptedQuoteSnapshot?.visitFeeAmount
      ?? 0;

    const scheduledAt =
      this.request.scheduledAt;

    if (
      base <= 0
      ||
      !(scheduledAt instanceof Date)
    ) {
      return 0;
    }

    const now = new Date();
    const difference =
      scheduledAt.getTime() - now.getTime();

    if (difference <= 60 * 60 * 1000) {
      return 100;
    }

    const chileDateKey = (value: Date): string => {
      const parts =
        new Intl.DateTimeFormat(
          'en-CA',
          {
            timeZone: 'America/Santiago',
            year: 'numeric',
            month: '2-digit',
            day: '2-digit'
          }
        ).formatToParts(value);

      const map =
        Object.fromEntries(
          parts.map(part => [part.type, part.value])
        );

      return `${map['year']}-${map['month']}-${map['day']}`;
    };

    if (
      chileDateKey(now) ===
      chileDateKey(scheduledAt)
    ) {
      return 50;
    }

    return 0;
  }


  get cancellationPenaltyPreviewAmount(): number {
    if (this.cancellationPreview) {
      return this.cancellationPreview.cancellationPenaltyAmount;
    }

    const base =
      this.request?.acceptedQuoteSnapshot?.visitFeeAmount
      ?? 0;

    return Math.round(
      base *
      (this.cancellationPenaltyPreviewPercent / 100)
    );
  }


  async openCancellationForm(): Promise<void> {
    if (
      !this.request
      || !this.canCancelService
      || this.cancellingService
      || this.cancellationPreviewLoading
    ) {
      return;
    }

    this.cancellationError = '';
    this.cancellationPreviewLoading = true;
    this.cdr.detectChanges();

    try {
      this.cancellationPreview =
        await this.requestService
          .previewCancellation(
            this.request.id
          );

      this.showCancellationForm = true;

    } catch (error) {
      console.error(
        '[ServiGo] Error obteniendo penalización de cancelación:',
        error
      );

      this.cancellationError =
        'No pudimos calcular de forma segura la penalización. No se realizó ninguna cancelación.';

    } finally {
      this.cancellationPreviewLoading = false;
      this.cdr.detectChanges();
    }
  }

  closeCancellationForm(): void {
    if (this.cancellingService) { return; }
    this.showCancellationForm = false;
    this.cancellationReason = '';
    this.cancellationError = '';
    this.cancellationPreview = null;
    this.cdr.detectChanges();
  }

  async confirmCancellation(): Promise<void> {
    if (!this.request || !this.canCancelService || this.cancellingService) { return; }

    const reason = this.cancellationReason.trim();

    if (reason.length < 5) {
      this.cancellationError = 'Indica el motivo de la cancelación con al menos 5 caracteres.';
      return;
    }

    try {
      /*
       * Recalculamos justo antes de confirmar para evitar que el
       * usuario vea $0 y cruce el umbral de penalización mientras
       * completa el formulario.
       */
      this.cancellationPreview =
        await this.requestService
          .previewCancellation(
            this.request.id
          );

      if (
        this.cancellationPreview.cancellationPenaltyAmount > 0
      ) {
        const formattedAmount =
          new Intl.NumberFormat(
            'es-CL',
            {
              style: 'currency',
              currency: 'CLP',
              maximumFractionDigits: 0
            }
          ).format(
            this.cancellationPreview.cancellationPenaltyAmount
          );

        const alert =
          await this.alertController.create({
            header: 'Cancelación con multa',
            message:
              `Si cancelas ahora se registrará una multa de ${formattedAmount} ` +
              `(${this.cancellationPreview.cancellationPenaltyPercent}% del valor de la visita técnica). ` +
              'El monto final será validado nuevamente por ServiGo al ejecutar la cancelación.',
            backdropDismiss: false,
            buttons: [
              {
                text: 'Volver',
                role: 'cancel'
              },
              {
                text: `Cancelar y asumir ${formattedAmount}`,
                role: 'destructive'
              }
            ]
          });

        await alert.present();

        const result =
          await alert.onDidDismiss();

        if (
          result.role !== 'destructive'
        ) {
          return;
        }
      }

    } catch (error) {
      console.error(
        '[ServiGo] Error actualizando penalización antes de cancelar:',
        error
      );

      this.cancellationError =
        'No pudimos validar el monto de la penalización. La solicitud no fue cancelada.';

      this.cdr.detectChanges();
      return;
    }

    this.cancellingService = true;
    this.cancellationError = '';
    this.cdr.detectChanges();

    try {
      const result =
        await this.requestService.cancelService(
          this.request.id,
          reason
        );

      this.request = {
        ...this.request,
        status: 'cancelled',
        cancellationPenaltyPercent:
          result.cancellationPenaltyPercent,
        cancellationPenaltyAmount:
          result.cancellationPenaltyAmount,
        cancellationPenaltyBaseAmount:
          result.cancellationPenaltyBaseAmount,
        cancellationPenaltyStatus:
          result.cancellationPenaltyStatus
      };

      this.showCancellationForm = false;
      this.cancellationReason = '';
      this.cancellationPreview = null;
      this.stopLocationListener();

    } catch (error: any) {
      console.error('[ServiGo] Error cancelando solicitud:', error);
      if (error?.code === 'functions/failed-precondition') {
        this.cancellationError = 'Esta solicitud ya no puede ser cancelada.';
      } else if (error?.code === 'functions/permission-denied') {
        this.cancellationError = 'No tienes permisos para cancelar esta solicitud.';
      } else if (error?.code === 'functions/invalid-argument') {
        this.cancellationError = 'Revisa el motivo de cancelación.';
      } else {
        this.cancellationError = 'No pudimos cancelar la solicitud. Intenta nuevamente.';
      }
    } finally {
      this.cancellingService = false;
      this.cdr.detectChanges();
    }
  }


  /*
   * =========================================
   * SELECCIONAR ESTRELLAS
   * =========================================
   */

  selectRating(
    rating: number
  ): void {


    if (
      this.review
      ||
      this.submittingReview
    ) {

      return;
    }


    this.selectedRating =
      rating;


    this.reviewError =
      '';
  }

/*
 * =========================================
 * PRESUPUESTOS VISIBLES
 * =========================================
 */

get displayQuotes():
  Quote[] {


  const result =
    [
      ...this.quotes
    ];


  const acceptedQuote =
    this.acceptedQuote;


  if (
    acceptedQuote
    &&
    !result.some(
      quote =>
        quote.id ===
        acceptedQuote.id
    )
  ) {

    result.push(
      acceptedQuote
    );
  }


  return result.sort(
    (
      a,
      b
    ) =>
      (
        b.createdAt
          ?.getTime()
        ?? 0
      )
      -
      (
        a.createdAt
          ?.getTime()
        ?? 0
      )
  );
}


/*
 * =========================================
 * PRESUPUESTO ACEPTADO
 * =========================================
 *
 * Orden de recuperación:
 *
 * 1. Documento individual de quotes.
 * 2. Resultado de la consulta de propuestas.
 * 3. Snapshot autoritativo guardado al aceptar.
 */

get acceptedQuote():
  Quote | null {

  if (
    !this.request
  ) {
    return null;
  }

  const acceptedQuoteId =
    this.request.acceptedQuoteId
    ?? this.request.acceptedQuoteSnapshot?.quoteId
    ?? this.paymentSummary?.quoteId
    ?? '';

  if (
    acceptedQuoteId
    && this.acceptedQuoteRecord
    && this.acceptedQuoteRecord.id === acceptedQuoteId
  ) {
    return this.acceptedQuoteRecord;
  }

  if (
    acceptedQuoteId
  ) {
    const quoteFromList =
      this.quotes.find(
        quote =>
          quote.id === acceptedQuoteId
      );

    if (
      quoteFromList
    ) {
      return quoteFromList;
    }
  }

  const quoteFromSnapshot =
    this.quoteFromAcceptedSnapshot(
      this.request.acceptedQuoteSnapshot
      ?? null,
      acceptedQuoteId
    );

  if (
    quoteFromSnapshot
  ) {
    return quoteFromSnapshot;
  }

  return this.quoteFromPaymentSummary();
}


get paymentAmount():
  number | null {

  const summaryAmount =
    this.paymentSummary?.totalAmount;

  if (
    this.paymentSummary?.available
    && typeof summaryAmount === 'number'
    && Number.isFinite(summaryAmount)
    && summaryAmount > 0
  ) {
    return summaryAmount;
  }

  const localAmount =
    this.acceptedQuote?.totalAmount;

  return typeof localAmount === 'number'
    && Number.isFinite(localAmount)
    && localAmount > 0
      ? localAmount
      : null;
}


get paymentReady():
  boolean {

  if (
    !this.request
    || this.request.status !== 'completed'
    || this.request.paymentStatus === 'paid'
  ) {
    return false;
  }

  if (
    this.paymentSummary
  ) {
    return this.paymentSummary.available
      && this.paymentSummary.eligible
      && this.paymentAmount !== null;
  }

  return this.paymentAmount !== null;
}


get paymentUnavailableMessage():
  string {

  switch (
    this.paymentSummary?.reason
  ) {
    case 'service_not_completed':
      return 'El técnico debe finalizar el trabajo antes de iniciar el pago.';

    case 'already_paid':
      return 'Este servicio ya tiene un pago aprobado.';

    case 'accepted_quote_unavailable':
      return 'No pudimos reconstruir el presupuesto aceptado. Actualiza la pantalla o solicita revisión antes de pagar.';

    default:
      return 'No pudimos validar todavía el monto aceptado. Reintenta la consulta.';
  }
}


private quoteFromAcceptedSnapshot(
  snapshot: AcceptedQuoteSnapshot | null,
  acceptedQuoteId: string
): Quote | null {

  if (
    !snapshot
    || !this.request
    || !acceptedQuoteId
    || snapshot.quoteId !== acceptedQuoteId
    || snapshot.requestId !== this.request.id
    || snapshot.clientId !== this.request.clientId
    || !Number.isFinite(snapshot.totalAmount)
    || snapshot.totalAmount <= 0
  ) {
    return null;
  }

  return {
    id: snapshot.quoteId,
    requestId: snapshot.requestId,
    clientId: snapshot.clientId,
    technicianId: snapshot.technicianId,
    technicianName: snapshot.technicianName,
    visitFeeAmount: snapshot.visitFeeAmount,
    laborAmount: snapshot.laborAmount,
    materialsAmount: snapshot.materialsAmount,
    otherAmount: snapshot.otherAmount,
    totalAmount: snapshot.totalAmount,
    availableDate: snapshot.availableDate,
    scheduleAccepted: true,
    comment: snapshot.comment,
    status: 'accepted',
    createdAt: snapshot.acceptedAt,
    updatedAt: snapshot.acceptedAt
  };
}


private quoteFromPaymentSummary():
  Quote | null {

  const summary =
    this.paymentSummary;

  if (
    !this.request
    || !summary?.available
    || !summary.quoteId
    || !summary.technicianId
    || typeof summary.totalAmount !== 'number'
    || !Number.isFinite(summary.totalAmount)
    || summary.totalAmount <= 0
  ) {
    return null;
  }

  return {
    id: summary.quoteId,
    requestId: this.request.id,
    clientId: this.request.clientId,
    technicianId: summary.technicianId,
    technicianName: summary.technicianName ?? '',
    visitFeeAmount: summary.visitFeeAmount ?? 0,
    laborAmount: summary.laborAmount ?? 0,
    materialsAmount: summary.materialsAmount ?? 0,
    otherAmount: summary.otherAmount ?? 0,
    totalAmount: summary.totalAmount,
    availableDate: null,
    scheduleAccepted: true,
    comment: '',
    status: 'accepted',
    createdAt: null,
    updatedAt: null
  };
}


private mapAcceptedQuoteSnapshot(
  value: unknown
): AcceptedQuoteSnapshot | null {


  if (
    !value
    ||
    typeof value !== 'object'
  ) {

    return null;
  }


  const data =
    value as Record<string, unknown>;


  const quoteId =
    typeof data['quoteId'] === 'string'
      ? data['quoteId']
      : '';


  const requestId =
    typeof data['requestId'] === 'string'
      ? data['requestId']
      : '';


  const clientId =
    typeof data['clientId'] === 'string'
      ? data['clientId']
      : '';


  const technicianId =
    typeof data['technicianId'] === 'string'
      ? data['technicianId']
      : '';


  const totalAmount =
    Number(
      data['totalAmount']
      ?? 0
    );


  if (
    !quoteId
    ||
    !requestId
    ||
    !clientId
    ||
    !technicianId
    ||
    !Number.isFinite(
      totalAmount
    )
    ||
    totalAmount <= 0
  ) {

    return null;
  }


  return {
    quoteId,
    requestId,
    clientId,
    technicianId,

    technicianName:
      typeof data['technicianName'] === 'string'
        ? data['technicianName']
        : '',

    visitFeeAmount:
      Number(
        data['visitFeeAmount']
        ?? 0
      ),

    laborAmount:
      Number(
        data['laborAmount']
        ?? 0
      ),

    materialsAmount:
      Number(
        data['materialsAmount']
        ?? 0
      ),

    otherAmount:
      Number(
        data['otherAmount']
        ?? 0
      ),

    totalAmount,

    availableDate:
      this.toDateValue(
        data['availableDate']
      ),

    comment:
      typeof data['comment'] === 'string'
        ? data['comment']
        : '',

    acceptedAt:
      this.toDateValue(
        data['acceptedAt']
      )
  };
}


private toDateValue(
  value: unknown
): Date | null {


  if (
    value instanceof Date
  ) {

    return value;
  }


  if (
    value instanceof Timestamp
  ) {

    return value.toDate();
  }


  return null;
}

/*
 * =========================================
 * PAGAR SERVICIO
 * =========================================
 */

/*
 * =========================================
 * PAGAR SERVICIO - WEBPAY PLUS
 * =========================================
 *
 * Flujo:
 *
 * Servicio completed
 *       ↓
 * createWebpayTransaction
 *       ↓
 * backend obtiene monto real
 *       ↓
 * POST token_ws a Transbank
 *       ↓
 * Webpay
 *
 * IMPORTANTE:
 *
 * Esta página NO marca el servicio como
 * pagado.
 *
 * paymentStatus = paid solamente puede
 * ocurrir después del COMMIT realizado
 * por backend.
 */

async payService():
  Promise<void> {


  if (
    !this.request
    ||
    this.processingPayment
  ) {

    return;
  }


  /*
   * =====================================
   * SERVICIO FINALIZADO
   * =====================================
   */

  if (
    this.request.status !==
    'completed'
  ) {

    this.paymentError =
      'El servicio todavía no puede ser pagado.';


    return;
  }


  /*
   * =====================================
   * YA PAGADO
   * =====================================
   */

  if (
    this.request.paymentStatus ===
    'paid'
  ) {

    return;
  }


  /*
   * =====================================
   * RESUMEN ECONÓMICO AUTORITATIVO
   * =====================================
   */

  await this.refreshPaymentSummary(
    true
  );

  const amount =
    this.paymentAmount;

  if (
    !this.paymentReady
    || amount === null
  ) {
    this.paymentError =
      this.paymentUnavailableMessage;

    return;
  }


  /*
   * =====================================
   * CONFIRMACIÓN USUARIO
   * =====================================
   */

  const confirmed =
    window.confirm(
      `Serás redirigido a Webpay para pagar ${this.formatCurrency(
        amount
      )}. ¿Deseas continuar?`
    );


  if (
    !confirmed
  ) {

    return;
  }


  this.processingPayment =
    true;


  this.paymentError =
    '';


  this.cdr
    .detectChanges();


  try {


    /*
     * =====================================
     * WEBPAY
     * =====================================
     *
     * startWebpayPayment:
     *
     * 1. llama createWebpayTransaction
     * 2. recibe URL + token_ws
     * 3. construye POST
     * 4. redirige a Transbank
     */

    await this.paymentService
      .startWebpayPayment(
        this.request.id
      );


    /*
     * NO hacemos:
     *
     * this.request.paymentStatus = 'paid'
     *
     * porque CREATE no significa que
     * exista un pago aprobado.
     */


  } catch (error: any) {


    console.error(
      '[ServiGo Webpay] Error iniciando pago:',
      error
    );


    if (
      error?.code ===
      'functions/already-exists'
    ) {

      this.paymentError =
        'Este servicio ya fue pagado.';


    } else if (
      error?.code ===
      'functions/failed-precondition'
    ) {

      this.paymentError =
        'El servicio todavía no cumple las condiciones para ser pagado.';


    } else if (
      error?.code ===
      'functions/permission-denied'
    ) {

      this.paymentError =
        'No tienes permisos para pagar este servicio.';


    } else if (
      error?.code ===
      'functions/unauthenticated'
    ) {

      this.paymentError =
        'Tu sesión expiró. Inicia sesión nuevamente.';


    } else {

      this.paymentError =
        'No pudimos iniciar el pago con Webpay.';
    }


    this.processingPayment =
      false;


    this.cdr
      .detectChanges();
  }
}
  /*
   * =========================================
   * ENVIAR REVIEW
   * =========================================
   */

  async submitReview():
    Promise<void> {


    if (
      !this.request
      ||
      this.submittingReview
      ||
      this.review
    ) {

      return;
    }


    this.reviewError =
      '';


    this.reviewSuccess =
      '';


    if (
      this.selectedRating < 1
      ||
      this.selectedRating > 5
    ) {

      this.reviewError =
        'Selecciona una evaluación entre 1 y 5 estrellas.';


      return;
    }


    const comment =
      this.reviewComment
        .trim();


    if (
      comment.length < 3
    ) {

      this.reviewError =
        'Escribe un comentario sobre tu experiencia.';


      return;
    }


    this.submittingReview =
      true;


    this.cdr
      .detectChanges();


    try {

      const result =
        await this.reviewService
          .submitReview(
            this.request.id,
            this.selectedRating,
            comment
          );


      this.review = {

        id:
          result.reviewId,

        requestId:
          this.request.id,

        clientId:
          this.request.clientId,

        technicianId:
          result.technicianId,

        rating:
          result.rating,

        comment:
          result.comment
      };


      this.reviewSuccess =
        'Gracias. Tu evaluación fue registrada correctamente.';


      


    } catch (error: any) {

      console.error(
        '[ServiGo] Error registrando evaluación:',
        error
      );


      if (
        error?.code ===
        'functions/already-exists'
      ) {

        this.reviewError =
          'Este servicio ya fue evaluado.';


      } else if (
        error?.code ===
        'functions/failed-precondition'
      ) {

        this.reviewError =
          'Este servicio todavía no puede ser evaluado.';


      } else if (
        error?.code ===
        'functions/permission-denied'
      ) {

        this.reviewError =
          'No tienes permisos para evaluar este servicio.';


      } else {

        this.reviewError =
          'No pudimos registrar tu evaluación.';
      }


    } finally {

      this.submittingReview =
        false;


      this.cdr
        .detectChanges();
    }
  }


  /*
   * =========================================
   * NAVEGACIÓN
   * =========================================
   */

  async back():
    Promise<void> {

    await this.router
      .navigateByUrl(
        '/app/services'
      );
  }


  isQuoteDetailAvailable(
    quoteId: string
  ): boolean {


    return (
      this.acceptedQuoteRecord
        ?.id ===
        quoteId
      ||
      this.quotes.some(
        quote =>
          quote.id ===
          quoteId
      )
    );
  }


  async openQuote(
    quote: Quote
  ): Promise<void> {


    if (
      !this.isQuoteDetailAvailable(
        quote.id
      )
    ) {

      return;
    }


    await this.router.navigate(
      [
        '/app/services',
        quote.requestId,
        'quote',
        quote.id
      ]
    );
  }


  /*
   * =========================================
   * FECHA
   * =========================================
   */

  formatDate(
    date: Date | null
  ): string {


    if (
      !date
    ) {

      return 'Flexible';
    }


    return date
      .toLocaleDateString(
        'es-CL'
      );
  }
  
  /*
 * =========================================
 * FORMATO MONEDA CLP
 * =========================================
 *
 * Formato estándar chileno:
 *
 * 105000
 *      ↓
 * $105.000
 */

formatCurrency(
  amount:
    number
    | null
    | undefined
): string {


  const safeAmount =
    typeof amount ===
      'number'
      &&
      Number.isFinite(
        amount
      )
      ? amount
      : 0;


  return new Intl.NumberFormat(
    'es-CL',
    {

      style:
        'currency',

      currency:
        'CLP',

      minimumFractionDigits:
        0,

      maximumFractionDigits:
        0
    }
  ).format(
    safeAmount
  );
}
}
