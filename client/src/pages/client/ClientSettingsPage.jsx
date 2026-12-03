import { useEffect, useState } from 'react';
import { AccountSettingsPanel } from '../../components/common/AccountSettingsPanel';
import { useAuth } from '../../hooks/useAuth';
import { useData } from '../../hooks/useData';
import { clientService } from '../../services/clientService';

export function ClientSettingsPage() {
  const { user, syncSessionUser } = useAuth();
  const { refreshData } = useData();
  const [profile, setProfile] = useState(null);

  useEffect(() => {
    let active = true;
    clientService
      .getMyProfile()
      .then((p) => {
        if (active) setProfile(p);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const handleSaveInfo = async ({ name, email }) => {
    const updated = await clientService.updateMyProfile({ name, email });
    setProfile(updated);
    syncSessionUser({ name: updated.name, email: updated.email });
    refreshData();
  };

  return (
    <AccountSettingsPanel
      accountName={profile?.name || user?.name}
      accountEmail={profile?.email || user?.email}
      onSaveAccountInfo={handleSaveInfo}
    />
  );
}
