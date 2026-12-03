import {
  Briefcase,
  FolderKanban,
  Layers,
  LayoutDashboard,
  Mail,
  Settings,
  Users,
} from 'lucide-react';
import { DashboardLayout } from '../../layouts/DashboardLayout';

const ADMIN_NAV = [
  { label: 'Dashboard', to: '/admin/dashboard', icon: LayoutDashboard },
  { label: 'Manage Freelancers', to: '/admin/freelancers', icon: Briefcase },
  { label: 'Manage Clients', to: '/admin/clients', icon: Users },
  { label: 'Manage Portfolios', to: '/admin/portfolios', icon: FolderKanban },
  { label: 'Manage Categories', to: '/admin/categories', icon: Layers },
  { label: 'Contact Messages', to: '/admin/messages', icon: Mail },
  { label: 'Account Settings', to: '/admin/settings', icon: Settings },
];

export function AdminDashboardLayout() {
  return (
    <DashboardLayout
      roleLabel="Admin Console"
      pageTitle="Platform Administration"
      navItems={ADMIN_NAV}
    />
  );
}
