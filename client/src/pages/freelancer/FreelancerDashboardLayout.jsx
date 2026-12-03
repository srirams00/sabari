import { FolderKanban, LayoutDashboard, Settings, Tag, UserCheck } from 'lucide-react';
import { DashboardLayout } from '../../layouts/DashboardLayout';

const FREELANCER_NAV = [
  { label: 'Overview', to: '/freelancer/overview', icon: LayoutDashboard },
  { label: 'My Profile', to: '/freelancer/profile', icon: UserCheck },
  { label: 'My Skills', to: '/freelancer/skills', icon: Tag },
  { label: 'My Portfolio', to: '/freelancer/portfolio', icon: FolderKanban },
  { label: 'Account Settings', to: '/freelancer/settings', icon: Settings },
];

export function FreelancerDashboardLayout() {
  return (
    <DashboardLayout
      roleLabel="Freelancer Workspace"
      pageTitle="Freelancer Dashboard"
      navItems={FREELANCER_NAV}
    />
  );
}
