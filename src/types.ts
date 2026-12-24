export type ApplicationStatus = 'pending' | 'approved' | 'rejected';

export interface ApplicationRecord {
  id: number;
  protocol: string;
  fullName: string;
  username: string;
  age: number;
  city: string;
  previousClan: boolean;
  previousClanName: string;
  reason: string;
  recommendedBy: string;
  knowsMember: boolean;
  knowsMemberDetails: string;
  acceptedCodeRead: boolean;
  acceptedTerms: boolean;
  status: ApplicationStatus;
  statusLabel: string;
  adminNotes: string;
  reviewedBy: string | null;
  reviewedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CreateApplicationPayload {
  fullName: string;
  username: string;
  age: number;
  city: string;
  previousClan: boolean;
  previousClanName: string;
  reason: string;
  recommendedBy: string;
  knowsMember: boolean;
  knowsMemberDetails: string;
  acceptedCodeRead: boolean;
  acceptedTerms: boolean;
}

export interface StatusLookupResult {
  protocol: string;
  candidateLabel: string;
  status: ApplicationStatus;
  statusLabel: string;
  createdAt: string;
  reviewedAt: string | null;
}

export interface AdminUser {
  id: number;
  username: string;
  displayName: string;
  isEnvManaged: boolean;
}

export interface AdminAuthStatus {
  needsSetup: boolean;
  envConfigured: boolean;
  authenticated: boolean;
  admin: AdminUser | null;
}

export interface AdminStats {
  total: number;
  pending: number;
  approved: number;
  rejected: number;
  today: number;
  fromPreviousClan: number;
  knowsMember: number;
}

export interface AdminApplicationsResponse {
  applications: ApplicationRecord[];
  total: number;
  page: number;
  limit: number;
}
