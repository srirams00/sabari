import { AccountSettingsPanel } from '../../components/common/AccountSettingsPanel';
import { useAuth } from '../../hooks/useAuth';
import { adminService } from '../../services/adminService';

export function AdminSettingsPage() {
  const { user, syncSessionUser } = useAuth();

  const handleSaveInfo = async ({ name, email }) => {
    const updated = await adminService.updateAdminAccount({ name, email });
    syncSessionUser({ name: updated.name, email: updated.email });
  };

  return (
    <AccountSettingsPanel
      accountName={user?.name || ''}
      accountEmail={user?.email || ''}
      onSaveAccountInfo={handleSaveInfo}
    />
  );
}
