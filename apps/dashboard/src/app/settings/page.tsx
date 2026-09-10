import React, { useState, useEffect } from 'react';
import { SettingsPage } from '../../features/settings/components/SettingsPage.js';
import { fetchSettings } from '../../features/settings/api.js';
import type { SettingsHubVM } from '../../features/settings/view-models/settingsVM.js';
import { getSession } from '../../shared/lib/session.js';

export default function Page() {
  const session = getSession();
  const [data, setData] = useState<SettingsHubVM>({
    org: {
      id: session.organization.id,
      name: session.organization.name,
      slug: session.organization.slug,
      role: session.organization.role,
      createdAt: new Date().toISOString(),
    },
    projects: [],
    isLoading: true,
  });

  useEffect(() => {
    fetchSettings(session.organization.id)
      .then((res) => setData(res))
      .catch((err: Error) =>
        setData((prev) => ({
          ...prev,
          isLoading: false,
          error: err.message,
        }))
      );
  }, [session.organization.id]);

  return <SettingsPage data={data} />;
}
