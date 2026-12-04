import { apiRequest } from "./client";
import {
  CustomerItem,
  DashboardAnalyticsData,
  DocumentUploadResponse,
  DynamicServiceFormSchema,
  LedgerTransactionItem,
  MonthlyEarningsItem,
  NotificationSummaryData,
  PartnerLoginResponse,
  PartnerProfile,
  PaymentRequestItem,
  PayoutRecordItem,
  RawBackendServiceItem,
  ServiceRequestItem,
} from "../types/partner";

export const partnerApi = {
  auth: {
    login: (email: string, password: string) =>
      apiRequest<PartnerLoginResponse>("/partners/login", {
        method: "POST",
        body: JSON.stringify({ email, password }),
      }),
    me: () => apiRequest<PartnerProfile>("/partners/me"),
  },
  analytics: {
    dashboard: () =>
      apiRequest<DashboardAnalyticsData>("/partners/analytics/dashboard?period=THIS_MONTH&timezone=Asia/Kolkata"),
    monthlyEarnings: (month = new Date().toISOString().slice(0, 7)) =>
      apiRequest<MonthlyEarningsItem[]>(`/partners/analytics/earnings?month=${month}`),
    transactions: (month = new Date().toISOString().slice(0, 7)) =>
      apiRequest<LedgerTransactionItem[]>(`/partners/analytics/transactions?month=${month}`),
    payouts: () => apiRequest<PayoutRecordItem[]>("/partners/analytics/payouts"),
  },
  services: {
    list: () => apiRequest<RawBackendServiceItem[]>("/partners/services"),
    formSchema: (serviceId: number | string) =>
      apiRequest<DynamicServiceFormSchema>(`/partners/services/${serviceId}/application-form`),
  },
  customers: {
    list: () => apiRequest<CustomerItem[]>("/partners/customers"),
    create: (payload: { name: string; email?: string; phone: string; businessName?: string }) =>
      apiRequest<CustomerItem>("/partners/customers", {
        method: "POST",
        body: JSON.stringify(payload),
      }),
  },
  drafts: {
    list: (customerId: number | string) =>
      apiRequest<any[]>(`/partners/customers/${customerId}/service-request-drafts`),
    get: (customerId: number | string, draftId: number | string) =>
      apiRequest<any>(`/partners/customers/${customerId}/service-request-drafts/${draftId}`),
    create: (customerId: number | string, payload: Record<string, unknown>) =>
      apiRequest<{ draftId?: number; id?: number; version?: number; submissionVersion?: number }>(
        `/partners/customers/${customerId}/service-request-drafts`,
        {
          method: "POST",
          body: JSON.stringify(payload),
        }
      ),
    update: (customerId: number | string, draftId: number | string, payload: Record<string, unknown>) =>
      apiRequest<{ draftId?: number; id?: number; version?: number; submissionVersion?: number }>(
        `/partners/customers/${customerId}/service-request-drafts/${draftId}`,
        {
          method: "PUT",
          body: JSON.stringify(payload),
        }
      ),
    submit: (customerId: number | string, draftId: number | string, expectedVersion: number) =>
      apiRequest<{ id?: number; requestCode?: string }>(
        `/partners/customers/${customerId}/service-request-drafts/${draftId}/submit`,
        {
          method: "POST",
          body: JSON.stringify({ expectedVersion }),
        }
      ),
    delete: (customerId: number | string, draftId: number | string) =>
      apiRequest<null>(`/partners/customers/${customerId}/service-request-drafts/${draftId}`, {
        method: "DELETE",
      }),
  },
  uploads: {
    upload: (
      customerId: number | string,
      serviceId: number | string,
      file: File,
      fieldKey: string,
      formVersionId?: number | string
    ) => {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("fieldKey", fieldKey);
      if (formVersionId !== undefined && formVersionId !== null) {
        fd.append("formVersionId", String(formVersionId));
      }
      return apiRequest<DocumentUploadResponse>(
        `/partners/customers/${customerId}/services/${serviceId}/documents`,
        {
          method: "POST",
          body: fd,
        }
      );
    },
    remove: (uploadId: number | string) =>
      apiRequest<void>(`/partners/uploads/${uploadId}`, { method: "DELETE" }),
  },
  serviceRequests: {
    list: () => apiRequest<ServiceRequestItem[]>("/partners/service-requests"),
    getById: (requestId: number | string) =>
      apiRequest<ServiceRequestItem>(`/partners/service-requests/${requestId}`),
    create: (customerId: number | string, payload: Record<string, unknown>) =>
      apiRequest<{ id: number; taskId?: number; requestCode?: string }>(
        `/partners/customers/${customerId}/service-requests`,
        {
          method: "POST",
          body: JSON.stringify(payload),
        }
      ),
    getChat: (requestId: number | string) =>
      apiRequest<unknown>(`/partners/service-requests/${requestId}/messages`),
    sendChat: (requestId: number | string, text: string, file?: File) => {
      const fd = new FormData();
      fd.append("message", text);
      fd.append("content", text);
      fd.append("text", text);
      if (file) {
        fd.append("file", file);
        fd.append("attachment", file);
      }
      return apiRequest<unknown>(`/partners/service-requests/${requestId}/messages`, {
        method: "POST",
        body: fd,
      });
    },
    reworkRequests: (requestId: number | string) =>
      apiRequest<unknown[]>(`/partners/service-requests/${requestId}/document-requests`),
    uploadReworkDoc: (requestId: number | string, docReqId: number | string, file: File) => {
      const fd = new FormData();
      fd.append("file", file);
      return apiRequest<unknown>(`/partners/service-requests/${requestId}/document-requests/${docReqId}/documents`, {
        method: "POST",
        body: fd,
      });
    },
    submitRework: (requestId: number | string, docReqId: number | string) =>
      apiRequest<unknown>(`/partners/service-requests/${requestId}/document-requests/${docReqId}/submit`, {
        method: "POST",
      }),
    completion: (requestId: number | string) =>
      apiRequest<unknown>(`/partners/service-requests/${requestId}/completion`),
    paidDocuments: (requestId: number | string) =>
      apiRequest<unknown[]>(`/partners/service-requests/${requestId}/paid-documents`),
  },
  payments: {
    getById: (paymentId: number | string) =>
      apiRequest<PaymentRequestItem>(`/partners/payment-requests/${paymentId}`),
  },
  notifications: {
    summary: () => apiRequest<NotificationSummaryData>("/partners/notifications/summary"),
  },
  support: {
    config: () => apiRequest<Record<string, unknown>>("/partners/support-config"),
    branches: () => apiRequest<Array<Record<string, unknown>>>("/partners/branches"),
  },
  reference: {
    postalCode: (pin: string) => apiRequest<Record<string, string>>(`/reference/postal-codes/${pin}`),
  },
};

