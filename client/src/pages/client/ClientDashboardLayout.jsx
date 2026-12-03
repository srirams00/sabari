import { Compass, LayoutDashboard, Settings, User } from 'lucide-react';
import { DashboardLayout } from '../../layouts/DashboardLayout';

const CLIENT_NAV = [
  { label: 'Overview', to: '/client/overview', icon: LayoutDashboard },
  { label: 'Discover Freelancers', to: '/client/discover', icon: Compass },
  { label: 'My Profile', to: '/client/profile', icon: User },
  { label: 'Account Settings', to: '/client/settings', icon: Settings },
];

export function ClientDashboardLayout() {
  return (
    <DashboardLayout
      roleLabel="Client Workspace"
      pageTitle="Client Dashboard"
      navItems={CLIENT_NAV}
    />
  );
}
