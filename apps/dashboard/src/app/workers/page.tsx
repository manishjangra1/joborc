import React, { useState, useEffect } from 'react';
import { WorkersPage } from '../../features/workers/components/WorkersPage.js';
import { fetchWorkers } from '../../features/workers/api.js';
import type { WorkersListVM } from '../../features/workers/view-models/workersVM.js';
import { getSession } from '../../shared/lib/session.js';

export default function Page() {
  const session = getSession();
  const [data, setData] = useState<WorkersListVM>({
    workers: [],
    isLoading: true,
  });

  useEffect(() => {
    fetchWorkers(session.project.id)
      .then((workers) => {
        setData({ workers, isLoading: false });
      })
      .catch((err: Error) => {
        setData({ workers: [], isLoading: false, error: err.message });
      });
  }, [session.project.id]);

  return <WorkersPage data={data} />;
}
