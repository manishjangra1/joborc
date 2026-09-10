import React, { useState, useEffect } from 'react';
import { QueuesPage } from '../../features/queues/components/QueuesPage.js';
import { fetchQueues, pauseQueue, resumeQueue, updateQueueConcurrency } from '../../features/queues/api.js';
import type { QueueListVM, QueueRowVM } from '../../features/queues/view-models/queuesVM.js';
import { getSession } from '../../shared/lib/session.js';

export default function Page() {
  const session = getSession();
  const [data, setData] = useState<QueueListVM>({
    queues: [],
    isLoading: true,
  });

  const loadData = () => {
    fetchQueues(session.project.id)
      .then((queues) => {
        setData({ queues, isLoading: false });
      })
      .catch((err: Error) => {
        setData({ queues: [], isLoading: false, error: err.message });
      });
  };

  useEffect(() => {
    loadData();
  }, [session.project.id]);

  const handleTogglePause = async (queue: QueueRowVM) => {
    if (queue.status === 'active') {
      await pauseQueue(session.project.id, queue.name);
    } else {
      await resumeQueue(session.project.id, queue.name);
    }
    loadData();
  };

  const handleUpdateConcurrency = async (queue: QueueRowVM, newLimit: number) => {
    await updateQueueConcurrency(session.project.id, queue.name, newLimit);
    loadData();
  };

  return (
    <QueuesPage
      data={data}
      onTogglePause={handleTogglePause}
      onUpdateConcurrency={handleUpdateConcurrency}
    />
  );
}
