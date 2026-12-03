import { useEffect, useState } from 'react';
import { AccountSettingsPanel } from '../../components/common/AccountSettingsPanel';
import { useAuth } from '../../hooks/useAuth';
import { useData } from '../../hooks/useData';
import { freelancerService } from '../../services/freelancerService';

export function FreelancerSettingsPage() {
  const { user, syncSessionUser } = useAuth();
  const { refreshData } = useData();
  const [profile, setProfile] = useState(null);

  useEffect(() => {
    let active = true;
    freelancerService
      .getMyProfile()
      .then((data) => {
        if (active) setProfile(data?.profile || null);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const handleSaveInfo = async ({ name, email }) => {
    const data = await freelancerService.updateMyProfile({ name, email });
    const updated = data.profile;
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
