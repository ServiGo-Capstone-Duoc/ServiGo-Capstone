export interface DashboardMetric {
  label: string;
  value: number;
  percentage: number;
}

export interface DashboardTrendPoint {
  label: string;
  value: number;
}

export interface DashboardRecentService {
  id: string;
  category: string;
  commune: string;
  status: string;
  amount: number;
  createdAt: Date | null;
}

export interface ClientDashboardData {
  totalServices: number;
  activeServices: number;
  completedServices: number;
  cancelledServices: number;
  totalPaid: number;
  totalPenalties: number;
  averageRatingGiven: number | null;
  categoryBreakdown: DashboardMetric[];
  monthlyTrend: DashboardTrendPoint[];
  recentServices: DashboardRecentService[];
}

export interface TechnicianDashboardData {
  totalJobs: number;
  activeJobs: number;
  completedJobs: number;
  cancelledByTechnician: number;
  completionRate: number;
  totalRevenue: number;
  averageRating: number | null;
  ratingCount: number;
  categoryBreakdown: DashboardMetric[];
  communeBreakdown: DashboardMetric[];
  monthlyTrend: DashboardTrendPoint[];
  recentServices: DashboardRecentService[];
}

export interface DashboardUserOption {
  id: string;
  displayName: string;
}

export interface AdminHeatPoint {
  requestId: string;
  category: string;
  commune: string;
  latitude: number;
  longitude: number;
  technicianId: string | null;
  technicianName: string;
  status: string;
  rating: number | null;
  createdAt: Date | null;
}

export interface TechnicianRankingItem {
  technicianId: string;
  displayName: string;
  averageRating: number | null;
  ratingCount: number;
  weightedRating: number | null;
  assignedJobs: number;
  completedJobs: number;
  cancelledJobs: number;
  completionRate: number;
  totalRevenue: number;
}

export interface SuperAdminDashboardData {
  totalRequests: number;
  activeRequests: number;
  completedRequests: number;
  cancelledRequests: number;
  totalClients: number;
  totalTechnicians: number;
  totalRevenue: number;
  averageRating: number | null;
  matchingOpportunities: number;
  averageMatchScore: number | null;
  priorityOpportunityRate: number;
  clients: DashboardUserOption[];
  categoryBreakdown: DashboardMetric[];
  communeBreakdown: DashboardMetric[];
  monthlyTrend: DashboardTrendPoint[];
  heatPoints: AdminHeatPoint[];
  technicians: TechnicianRankingItem[];
}
