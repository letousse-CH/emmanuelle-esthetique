import React, { Suspense } from 'react';
import TaskBoardClient from '../../../components/admin/TaskBoardClient';
import { Spinner } from '../../../components/admin/ui';

export const metadata = {
  title: 'Tableau des tâches · Gestion',
};

export default function TachesPage() {
  return (
    <Suspense fallback={<Spinner label="Chargement du tableau des tâches…" />}>
      <TaskBoardClient />
    </Suspense>
  );
}
