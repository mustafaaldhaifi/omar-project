import { protectedRequest } from '@mustafaaldhaifi/auth-ui';
export type Branch = { name_en: string; name_ar: string; activity_id: string; city: 'riyadh' | 'outside_riyadh'; username: string; sort_order: number; is_blocked: boolean; created_at: string; updated_at: string; deleted_at: string | null };
export type BranchInput = Pick<Branch, 'name_en' | 'name_ar' | 'city' | 'username' | 'sort_order' | 'is_blocked'>;
export type BranchList = { branches: Branch[]; available_users: string[] };
export const listBranches = (activityId: string) => protectedRequest<BranchList>('branches', { action: 'list', activityId });
export const saveBranch = (activityId: string, action: 'create' | 'update', branch: BranchInput) => protectedRequest('branches', { action, activityId, branch });
export const deleteBranch = (activityId: string, name_en: string) => protectedRequest('branches', { action: 'delete', activityId, name_en });
