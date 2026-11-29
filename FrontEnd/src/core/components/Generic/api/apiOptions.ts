import type { OfflineStrategy } from '@/core/api/apiOptions';

export type { OfflineStrategy };

export interface CrudApiOptions {
  /**
   * پیش‌فرض: 'queueOffline'
   * برای عملیات‌های preview/خاص می‌توان 'direct' داد.
   */
  offlineStrategy?: OfflineStrategy;
}

export const DEFAULT_CRUD_API_OPTIONS: Required<CrudApiOptions> = {
  offlineStrategy: 'queueOffline',
};