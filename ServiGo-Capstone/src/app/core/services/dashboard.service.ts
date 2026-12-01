import {
  Injectable
} from '@angular/core';

import {
  collection,
  doc,
  DocumentData,
  getDoc,
  getDocs,
  query,
  Timestamp,
  where
} from 'firebase/firestore';

import {
  firestore
} from '../firebase/firebase';

import {
  AdminHeatPoint,
  ClientDashboardData,
  DashboardMetric,
  DashboardRecentService,
  DashboardTrendPoint,
  DashboardUserOption,
  SuperAdminDashboardData,
  TechnicianDashboardData,
  TechnicianRankingItem
} from '../models/dashboard.model';

interface DashboardRequestRecord {
  id: string;
  clientId: string;
  category: string;
  commune: string;
  status: string;
  assignedTechnicianId: string | null;
  latitude: number | null;
  longitude: number | null;
  paidAmount: number;
  cancellationPenaltyAmount: number;
  cancelledBy: string | null;
  createdAt: Date | null;
}

interface DashboardReviewRecord {
  requestId: string;
  clientId: string;
  technicianId: string;
  rating: number;
}

interface DashboardUserRecord {
  uid: string;
  displayName: string;
  roles: string[];
  status: string;
  averageRating: number | null;
  ratingCount: number;
}

@Injectable({
  providedIn: 'root'
})
export class DashboardService {

  async getClientDashboard(
    clientId: string
  ): Promise<ClientDashboardData> {

    const requestSnapshot =
      await getDocs(
        query(
          collection(
            firestore,
            'serviceRequests'
          ),
          where(
            'clientId',
            '==',
            clientId
          )
        )
      );

    const reviewSnapshot =
      await getDocs(
        query(
          collection(
            firestore,
            'reviews'
          ),
          where(
            'clientId',
            '==',
            clientId
          )
        )
      );

    const requests =
      requestSnapshot.docs.map(
        item =>
          this.mapRequest(
            item.id,
            item.data()
          )
      );

    const reviews =
      reviewSnapshot.docs
        .map(
          item =>
            this.mapReview(
              item.data()
            )
        )
        .filter(
          (
            item
          ): item is DashboardReviewRecord =>
            item !== null
        );

    return {
      totalServices:
        requests.length,
      activeServices:
        requests.filter(
          item =>
            this.isActiveStatus(
              item.status
            )
        ).length,
      completedServices:
        requests.filter(
          item =>
            item.status ===
              'completed'
        ).length,
      cancelledServices:
        requests.filter(
          item =>
            item.status ===
              'cancelled'
        ).length,
      totalPaid:
        this.sum(
          requests.map(
            item =>
              item.paidAmount
          )
        ),
      totalPenalties:
        this.sum(
          requests.map(
            item =>
              item.cancellationPenaltyAmount
          )
        ),
      averageRatingGiven:
        this.average(
          reviews.map(
            item =>
              item.rating
          )
        ),
      categoryBreakdown:
        this.buildBreakdown(
          requests.map(
            item =>
              item.category || 'Sin categoría'
          )
        ),
      monthlyTrend:
        this.buildMonthlyTrend(
          requests
        ),
      recentServices:
        this.buildRecentServices(
          requests
        )
    };
  }

  async getTechnicianDashboard(
    technicianId: string
  ): Promise<TechnicianDashboardData> {

    const [
      requestSnapshot,
      reviewSnapshot,
      userSnapshot
    ] = await Promise.all([
      getDocs(
        query(
          collection(
            firestore,
            'serviceRequests'
          ),
          where(
            'assignedTechnicianId',
            '==',
            technicianId
          )
        )
      ),
      getDocs(
        query(
          collection(
            firestore,
            'reviews'
          ),
          where(
            'technicianId',
            '==',
            technicianId
          )
        )
      ),
      getDoc(
        doc(
          firestore,
          'users',
          technicianId
        )
      )
    ]);

    const requests =
      requestSnapshot.docs.map(
        item =>
          this.mapRequest(
            item.id,
            item.data()
          )
      );

    const reviews =
      reviewSnapshot.docs
        .map(
          item =>
            this.mapReview(
              item.data()
            )
        )
        .filter(
          (
            item
          ): item is DashboardReviewRecord =>
            item !== null
        );

    const user =
      userSnapshot.exists()
        ? this.mapUser(
            userSnapshot.data()
          )
        : null;

    const completedJobs =
      requests.filter(
        item =>
          item.status ===
            'completed'
      ).length;

    const cancelledByTechnician =
      requests.filter(
        item =>
          item.status ===
            'cancelled'
          &&
          item.cancelledBy ===
            'technician'
      ).length;

    const terminalJobs =
      requests.filter(
        item =>
          item.status === 'completed'
          || item.status === 'cancelled'
      ).length;

    return {
      totalJobs:
        requests.length,
      activeJobs:
        requests.filter(
          item =>
            this.isActiveStatus(
              item.status
            )
        ).length,
      completedJobs,
      cancelledByTechnician,
      completionRate:
        terminalJobs > 0
          ? completedJobs / terminalJobs
          : 0,
      totalRevenue:
        this.sum(
          requests.map(
            item =>
              item.paidAmount
          )
        ),
      averageRating:
        user?.averageRating
        ?? this.average(
          reviews.map(
            item =>
              item.rating
          )
        ),
      ratingCount:
        user?.ratingCount
        ?? reviews.length,
      categoryBreakdown:
        this.buildBreakdown(
          requests.map(
            item =>
              item.category || 'Sin categoría'
          )
        ),
      communeBreakdown:
        this.buildBreakdown(
          requests.map(
            item =>
              item.commune || 'Sin comuna'
          )
        ),
      monthlyTrend:
        this.buildMonthlyTrend(
          requests
        ),
      recentServices:
        this.buildRecentServices(
          requests
        )
    };
  }

  async getSuperAdminDashboard():
    Promise<SuperAdminDashboardData> {

    const [
      requestSnapshot,
      reviewSnapshot,
      userSnapshot,
      opportunitySnapshot
    ] = await Promise.all([
      getDocs(
        collection(
          firestore,
          'serviceRequests'
        )
      ),
      getDocs(
        collection(
          firestore,
          'reviews'
        )
      ),
      getDocs(
        collection(
          firestore,
          'users'
        )
      ),
      getDocs(
        collection(
          firestore,
          'technicianOpportunities'
        )
      )
    ]);

    const requests =
      requestSnapshot.docs.map(
        item =>
          this.mapRequest(
            item.id,
            item.data()
          )
      );

    const reviews =
      reviewSnapshot.docs
        .map(
          item =>
            this.mapReview(
              item.data()
            )
        )
        .filter(
          (
            item
          ): item is DashboardReviewRecord =>
            item !== null
        );

    const users =
      userSnapshot.docs.map(
        item =>
          this.mapUser(
            item.data()
          )
      );

    const userNameById =
      new Map(
        users.map(
          user => [
            user.uid,
            user.displayName
          ]
        )
      );

    const clientIds =
      Array.from(
        new Set(
          requests
            .map(
              item =>
                item.clientId
            )
            .filter(Boolean)
        )
      );

    const clients:
      DashboardUserOption[] =
        clientIds
          .map(
            clientId => ({
              id:
                clientId,
              displayName:
                userNameById.get(
                  clientId
                ) ?? 'Cliente'
            })
          )
          .sort(
            (a, b) =>
              a.displayName.localeCompare(
                b.displayName,
                'es'
              )
          );

    const reviewByRequest =
      new Map(
        reviews.map(
          review => [
            review.requestId,
            review.rating
          ]
        )
      );

    const heatPoints:
      AdminHeatPoint[] =
        requests
          .filter(
            item =>
              item.latitude !== null
              && item.longitude !== null
          )
          .map(
            item => ({
              requestId:
                item.id,
              category:
                item.category || 'Sin categoría',
              commune:
                item.commune || 'Sin comuna',
              latitude:
                item.latitude as number,
              longitude:
                item.longitude as number,
              technicianId:
                item.assignedTechnicianId,
              technicianName:
                item.assignedTechnicianId
                  ? userNameById.get(
                      item.assignedTechnicianId
                    ) ?? 'Técnico'
                  : 'Sin asignar',
              status:
                item.status,
              rating:
                reviewByRequest.get(
                  item.id
                ) ?? null,
              createdAt:
                item.createdAt
            })
          );

    const technicians =
      users.filter(
        user =>
          user.roles.includes(
            'tecnico'
          )
      );

    const globalAverageRating =
      this.average(
        reviews.map(
          item =>
            item.rating
        )
      ) ?? 0;

    const ranking:
      TechnicianRankingItem[] =
        technicians.map(
          technician => {

            const jobs =
              requests.filter(
                item =>
                  item.assignedTechnicianId ===
                    technician.uid
              );

            const completedJobs =
              jobs.filter(
                item =>
                  item.status ===
                    'completed'
              ).length;

            const cancelledJobs =
              jobs.filter(
                item =>
                  item.status ===
                    'cancelled'
              ).length;

            const terminalJobs =
              completedJobs +
              cancelledJobs;

            const ratingCount =
              technician.ratingCount;

            const averageRating =
              technician.averageRating;

            const priorWeight = 5;

            const weightedRating =
              averageRating === null
                ? null
                : (
                    (
                      ratingCount /
                      (
                        ratingCount +
                        priorWeight
                      )
                    ) * averageRating
                    +
                    (
                      priorWeight /
                      (
                        ratingCount +
                        priorWeight
                      )
                    ) * globalAverageRating
                  );

            return {
              technicianId:
                technician.uid,
              displayName:
                technician.displayName,
              averageRating,
              ratingCount,
              weightedRating,
              assignedJobs:
                jobs.length,
              completedJobs,
              cancelledJobs,
              completionRate:
                terminalJobs > 0
                  ? completedJobs / terminalJobs
                  : 0,
              totalRevenue:
                this.sum(
                  jobs.map(
                    item =>
                      item.paidAmount
                  )
                )
            };
          }
        );

    const opportunityScores =
      opportunitySnapshot.docs
        .map(
          item =>
            item.data()
        )
        .map(
          data =>
            typeof data['matchScore'] === 'number'
              ? data['matchScore']
              : NaN
        )
        .filter(
          value =>
            Number.isFinite(
              value
            )
        );

    const priorityOpportunities =
      opportunitySnapshot.docs
        .filter(
          item => {
            const data =
              item.data();

            return data['notificationPriority'] === 'priority'
              || data['eligibleForPush'] === true;
          }
        )
        .length;


    return {
      totalRequests:
        requests.length,
      activeRequests:
        requests.filter(
          item =>
            this.isActiveStatus(
              item.status
            )
        ).length,
      completedRequests:
        requests.filter(
          item =>
            item.status ===
              'completed'
        ).length,
      cancelledRequests:
        requests.filter(
          item =>
            item.status ===
              'cancelled'
        ).length,
      totalClients:
        clientIds.length,
      totalTechnicians:
        technicians.length,
      totalRevenue:
        this.sum(
          requests.map(
            item =>
              item.paidAmount
          )
        ),
      averageRating:
        this.average(
          reviews.map(
            item =>
              item.rating
          )
        ),
      matchingOpportunities:
        opportunitySnapshot.size,
      averageMatchScore:
        this.average(
          opportunityScores
        ),
      priorityOpportunityRate:
        opportunitySnapshot.size > 0
          ? priorityOpportunities / opportunitySnapshot.size
          : 0,
      clients,
      categoryBreakdown:
        this.buildBreakdown(
          requests.map(
            item =>
              item.category || 'Sin categoría'
          )
        ),
      communeBreakdown:
        this.buildBreakdown(
          requests.map(
            item =>
              item.commune || 'Sin comuna'
          )
        ),
      monthlyTrend:
        this.buildMonthlyTrend(
          requests
        ),
      heatPoints,
      technicians:
        ranking
    };
  }

  private mapRequest(
    id: string,
    data: DocumentData
  ): DashboardRequestRecord {

    return {
      id,
      clientId:
        typeof data['clientId'] === 'string'
          ? data['clientId']
          : '',
      category:
        typeof data['category'] === 'string'
          ? data['category']
          : '',
      commune:
        typeof data['commune'] === 'string'
          ? data['commune']
          : '',
      status:
        typeof data['status'] === 'string'
          ? data['status']
          : 'published',
      assignedTechnicianId:
        typeof data['assignedTechnicianId'] === 'string'
          ? data['assignedTechnicianId']
          : null,
      latitude:
        typeof data['latitude'] === 'number'
          ? data['latitude']
          : null,
      longitude:
        typeof data['longitude'] === 'number'
          ? data['longitude']
          : null,
      paidAmount:
        typeof data['paidAmount'] === 'number'
          ? data['paidAmount']
          : 0,
      cancellationPenaltyAmount:
        typeof data['cancellationPenaltyAmount'] === 'number'
          ? data['cancellationPenaltyAmount']
          : 0,
      cancelledBy:
        typeof data['cancelledBy'] === 'string'
          ? data['cancelledBy']
          : null,
      createdAt:
        this.toDate(
          data['createdAt']
        )
    };
  }

  private mapReview(
    data: DocumentData
  ): DashboardReviewRecord | null {

    const rating =
      typeof data['rating'] === 'number'
        ? data['rating']
        : NaN;

    if (
      !Number.isFinite(
        rating
      )
    ) {
      return null;
    }

    return {
      requestId:
        typeof data['requestId'] === 'string'
          ? data['requestId']
          : '',
      clientId:
        typeof data['clientId'] === 'string'
          ? data['clientId']
          : '',
      technicianId:
        typeof data['technicianId'] === 'string'
          ? data['technicianId']
          : '',
      rating
    };
  }

  private mapUser(
    data: DocumentData
  ): DashboardUserRecord {

    return {
      uid:
        typeof data['uid'] === 'string'
          ? data['uid']
          : '',
      displayName:
        typeof data['displayName'] === 'string'
          ? data['displayName']
          : 'Usuario',
      roles:
        Array.isArray(
          data['roles']
        )
          ? data['roles'].filter(
              (
                role: unknown
              ): role is string =>
                typeof role === 'string'
            )
          : [],
      status:
        typeof data['status'] === 'string'
          ? data['status']
          : 'active',
      averageRating:
        typeof data['averageRating'] === 'number'
          ? data['averageRating']
          : null,
      ratingCount:
        typeof data['ratingCount'] === 'number'
          ? data['ratingCount']
          : 0
    };
  }

  private buildBreakdown(
    values: string[],
    maxItems = 6
  ): DashboardMetric[] {

    const counts =
      new Map<string, number>();

    for (
      const value of values
    ) {
      counts.set(
        value,
        (
          counts.get(
            value
          ) ?? 0
        ) + 1
      );
    }

    const total =
      values.length;

    return Array.from(
      counts.entries()
    )
      .map(
        (
          [
            label,
            value
          ]
        ) => ({
          label,
          value,
          percentage:
            total > 0
              ? value / total
              : 0
        })
      )
      .sort(
        (
          a,
          b
        ) =>
          b.value - a.value
      )
      .slice(
        0,
        maxItems
      );
  }

  private buildMonthlyTrend(
    requests: DashboardRequestRecord[]
  ): DashboardTrendPoint[] {

    const now =
      new Date();

    const months:
      DashboardTrendPoint[] = [];

    for (
      let offset = 5;
      offset >= 0;
      offset -= 1
    ) {
      const date =
        new Date(
          now.getFullYear(),
          now.getMonth() - offset,
          1
        );

      const year =
        date.getFullYear();

      const month =
        date.getMonth();

      months.push({
        label:
          new Intl.DateTimeFormat(
            'es-CL',
            {
              month: 'short'
            }
          )
            .format(
              date
            )
            .replace(
              '.',
              ''
            )
            .toUpperCase(),
        value:
          requests.filter(
            item =>
              item.createdAt?.getFullYear() === year
              && item.createdAt?.getMonth() === month
          ).length
      });
    }

    return months;
  }

  private buildRecentServices(
    requests: DashboardRequestRecord[]
  ): DashboardRecentService[] {

    return [
      ...requests
    ]
      .sort(
        (
          a,
          b
        ) =>
          (
            b.createdAt?.getTime()
            ?? 0
          )
          -
          (
            a.createdAt?.getTime()
            ?? 0
          )
      )
      .slice(
        0,
        6
      )
      .map(
        item => ({
          id:
            item.id,
          category:
            item.category,
          commune:
            item.commune,
          status:
            item.status,
          amount:
            item.paidAmount,
          createdAt:
            item.createdAt
        })
      );
  }

  private isActiveStatus(
    status: string
  ): boolean {

    return status !== 'completed'
      && status !== 'cancelled';
  }

  private sum(
    values: number[]
  ): number {

    return values.reduce(
      (
        total,
        value
      ) =>
        total +
        (
          Number.isFinite(
            value
          )
            ? value
            : 0
        ),
      0
    );
  }

  private average(
    values: number[]
  ): number | null {

    const valid =
      values.filter(
        value =>
          Number.isFinite(
            value
          )
      );

    if (
      valid.length === 0
    ) {
      return null;
    }

    return this.sum(
      valid
    ) / valid.length;
  }

  private toDate(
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

    if (
      value
      &&
      typeof value === 'object'
      &&
      'toDate' in value
      &&
      typeof (
        value as {
          toDate?: unknown;
        }
      ).toDate === 'function'
    ) {
      return (
        value as {
          toDate: () => Date;
        }
      ).toDate();
    }

    return null;
  }
}
