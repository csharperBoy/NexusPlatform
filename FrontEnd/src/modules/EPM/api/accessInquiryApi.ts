// src/modules/EPM/api/accessInquiryApi.ts
import getAPI from '@/core/api/axiosClient';
import type {
  AccessInquiryResult,
  CheckAccessRequest,
} from '../models/IndicatorValuePermissionTypes';

export async function checkIndicatorValueAccess(
  request: CheckAccessRequest,
): Promise<AccessInquiryResult> {
  const api = getAPI('epm');
  const res = await api.post<AccessInquiryResult>(
    '/api/epm/IndicatorValuePermission/CheckAccess',
    request,
    { withCredentials: true },
  );
  return res.data;
}