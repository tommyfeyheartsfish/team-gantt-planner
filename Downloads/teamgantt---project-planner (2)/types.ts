export enum Role {
  ADMIN = 'ADMIN',
  MEMBER = 'MEMBER',
}

export interface User {
  id: string;
  name: string;
  email: string;
  avatar: string;
}

export interface Project {
  id: string;
  name: string;
  color: string;
  estimatedWeeks?: number;
  description?: string;
}

export interface Task {
  id: string;
  projectId: string;
  assigneeId: string;
  title: string;
  startDate: string; // ISO Date string
  durationDays: number;
  progress: number; // 0-100
  description?: string;
}

export interface SwapRequest {
  id: string;
  requesterId: string;
  receiverId: string;
  originalTaskId: string;
  status: 'PENDING' | 'ACCEPTED' | 'REJECTED';
  createdAt: string;
}

export interface AppState {
  currentUser: User | null;
  users: User[];
  projects: Project[];
  tasks: Task[];
  swapRequests: SwapRequest[];
  projectStartDate?: string | null;
}

export interface DragItem {
  type: 'MOVE' | 'RESIZE_L' | 'RESIZE_R';
  taskId: string;
  initialX: number;
  initialStartDate: Date;
  initialDuration: number;
}