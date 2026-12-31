import { protectedRequest } from '@mustafaaldhaifi/auth-ui';

export type Activity = { id: string; name_ar: string; name_en: string; created_at: string };

export const listActivities = () => protectedRequest<{ activities: Activity[] }>('activities', { action: 'list' });
export const createActivity = (name_ar: string, name_en: string) =>
  protectedRequest<{ activity: Activity }>('activities', { action: 'create', name_ar, name_en });
