import React, { useState, useEffect } from 'react';
import { OverviewPage } from '../features/overview/components/OverviewPage.js';
import { fetchOverviewData } from '../features/overview/api.js';
import type { OverviewVM } from '../features/overview/view-models/overviewVM.js';
import { getSession } from '../shared/lib/session.js';

export default function Page() {
  const session = getSession();
  const [data, setData] = useState<OverviewVM>({
    health: {
      activeQueues: 0,
      pausedQueues: 0,
      workersOnline: 0,
      totalPendingJobs: 0,
      totalRunningJobs: 0,
      totalFailedJobs24h: 0,
    },
    recentJobs: [],
    isLoading: true,
  });

  useEffect(() => {
    let mounted = true;
    fetchOverviewData(session.project.id)
      .then((res) => {
        if (mounted) {
          setData({
            health: res.health,
            recentJobs: res.recentJobs,
            isLoading: false,
          });
        }
      })
      .catch((err: Error) => {
        if (mounted) {
          setData((prev) => ({
            ...prev,
            isLoading: false,
            error: err.message,
          }));
        }
      });

    return () => {
      mounted = false;
    };
  }, [session.project.id]);

  return <OverviewPage data={data} />;
}
