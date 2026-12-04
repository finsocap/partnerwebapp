export interface ApiResponse<T> {
  success: boolean;
  data: T;
  message?: string;
}

export interface PartnerProfile {
  id: number;
  name: string;
  email: string;
  phone: string;
  businessName?: string;
  shopName?: string;
  city?: string;
  state?: string;
  kycStatus?: string;
  status?: string;
  partnerCode?: string;
  rejectionReason?: string | null;
  reviewedAt?: string | null;
  createdAt?: string;
  verification?: {
    accountStatus?: string;
    kycStatus?: string;
    isVerified?: boolean | null;
    verifiedAt?: string | null;
  };
  onboarding?: {
    applicationId?: string | number | null;
    submittedAt?: string | null;
    status?: string;
    query?: string | null;
  };
}

export interface PartnerLoginResponse {
  token: string;
  partner?: PartnerProfile;
  user?: PartnerProfile;
}

export interface DashboardAnalyticsData {
  totalApplications: number;
  pendingApplications: number;
  completedApplications: number;
  businessVolume: number;
  pendingSettlement: number;
  activeClients: number;
  totalEarnings?: number;
}

export interface MonthlyEarningsItem {
  month: string;
  earnings: number;
  requestsCount?: number;
}

export interface LedgerTransactionItem {
  id: number | string;
  type: "CREDIT" | "DEBIT" | string;
  amount: number;
  description: string;
  reference?: string;
  createdAt: string;
}

export interface PayoutRecordItem {
  id: number | string;
  amount: number;
  status: string;
  utrNumber?: string;
  paidAt?: string;
  createdAt?: string;
}

export interface NotificationItem {
  id: number | string;
  title: string;
  message: string;
  type?: string;
  read: boolean;
  createdAt: string;
  link?: string;
}

export interface NotificationSummaryData {
  unreadCount: number;
  items: NotificationItem[];
}

export interface RawBackendServiceItem {
  id: number;
  name: string;
  categoryId?: number;
  category?: string;
  subtitle?: string;
  description?: string;
  badges?: string[];
  startingClientPrice?: number;
  startingPrice?: number;
  price?: number;
  govtFee?: number;
  baseGovernmentFee?: number | string;
  partnerProfit?: number;
  processingTime?: string;
  popular?: boolean;
  requiredDocuments?: string[];
  overviewHtml?: string;
  eligibilityCriteria?: string;
  keyFeatures?: string[];
  workflowSteps?: string[];
}

export interface DynamicServiceField {
  key: string;
  label: string;
  type: string;
  required?: boolean;
  placeholder?: string;
  helperText?: string;
  options?: Array<{ label: string; value: string } | string>;
  defaultValue?: unknown;
}

export interface DynamicServiceFormSchema {
  serviceId: number;
  formVersionId?: number;
  revision?: number;
  published?: boolean;
  schema?: {
    type?: string;
    properties?: Record<string, { type?: string; title?: string; description?: string; enum?: string[]; format?: string }>;
    required?: string[];
  };
  ui?: {
    order?: string[];
  };
  documents?: Array<{
    fieldKey: string;
    label: string;
    required?: boolean;
    mimeTypes?: string[];
    maxBytes?: number;
    maxFiles?: number;
    requiredWhen?: unknown;
  }>;
  service?: RawBackendServiceItem;
  serviceName?: string;
  fields?: DynamicServiceField[];
  requiredDocuments?: Array<{ fieldKey: string; label: string; required?: boolean; mimeTypes?: string[] }>;
  govtFee?: number;
  clientFee?: number;
  partnerProfit?: number;
}

export interface CustomerItem {
  id: number;
  name: string;
  email?: string;
  phone: string;
  businessName?: string;
  city?: string;
  state?: string;
  createdAt?: string;
}

export interface DocumentUploadResponse {
  uploadId: number;
  fileName: string;
  url?: string;
}

export interface ServiceRequestItem {
  id: number;
  requestCode?: string;
  serviceId?: number;
  serviceName: string;
  customerId?: number;
  customerName: string;
  businessName?: string;
  status: string;
  clientFee?: number;
  govtFee?: number;
  partnerProfit?: number;
  documentsUnlocked?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface PaymentRequestItem {
  id: number;
  taskId?: number;
  amount: number;
  status: string;
  upiId?: string;
  payeeName?: string;
  transactionReference?: string;
  documentsUnlocked?: boolean;
}

