import { createContext, useContext } from 'react';

export const AdminContext = createContext(false);

export function useIsAdmin() {
  return useContext(AdminContext);
}

export const adminPages = [
  { href: '/branches', ar: 'إدارة الفروع', en: 'Branch management' },
  { href: '/reports', ar: 'التقارير', en: 'Reports' },
  { href: '/entries', ar: 'إدارة القيود', en: 'Entry management' },
  { href: '/product-management', ar: 'إدارة المنتجات', en: 'Product management' },
  { href: '/surveys', ar: 'إدارة الاستبيانات', en: 'Survey management' },
  { href: '/activities', ar: 'إدارة النشاطات', en: 'Activity management' },
] as const;
