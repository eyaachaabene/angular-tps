import type { Status } from './task.model';
import type { Task } from './task.model';

export interface Project {
  id: number;
  name: string;
  description: string;
  status: Status;
  tasks: Task[];
  startDate: string;
  budget: number;
}

// Données saisies dans ProjectForm (TP6) : un projet sans id ni tâches.
export type ProjectInput = Omit<Project, 'id' | 'tasks'>;
