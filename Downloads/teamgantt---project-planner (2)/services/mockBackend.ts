import { AppState, User, Project, Task, SwapRequest } from '../types';
import { addDays, format, startOfToday } from 'date-fns';

const STORAGE_KEY = 'teamgantt_data_v1';

// Initial Seed Data
const INITIAL_USERS: User[] = [
  { id: 'u1', name: 'Alice', email: 'alice@team.com', avatar: 'https://picsum.photos/32/32?random=1' },
  { id: 'u2', name: 'Bob', email: 'bob@team.com', avatar: 'https://picsum.photos/32/32?random=2' },
  { id: 'u3', name: 'Charlie', email: 'charlie@team.com', avatar: 'https://picsum.photos/32/32?random=3' },
  { id: 'u4', name: 'Dana', email: 'dana@team.com', avatar: 'https://picsum.photos/32/32?random=4' },
];

const INITIAL_PROJECTS: Project[] = [
  { id: 'p1', name: 'Alpha Website', color: 'bg-indigo-500', description: 'Main corporate website redesign project.' },
  { id: 'p2', name: 'Beta Mobile App', color: 'bg-rose-500', description: 'iOS and Android companion app.' },
];

const today = startOfToday();

const INITIAL_TASKS: Task[] = [
  // Alice
  { id: 't1', projectId: 'p1', assigneeId: 'u1', title: 'Backend Setup', startDate: format(today, 'yyyy-MM-dd'), durationDays: 5, progress: 20 },
  { id: 't2', projectId: 'p2', assigneeId: 'u1', title: 'Client Meeting', startDate: format(addDays(today, 6), 'yyyy-MM-dd'), durationDays: 2, progress: 0 },
  { id: 't3', projectId: 'p1', assigneeId: 'u1', title: 'DB Migration', startDate: format(addDays(today, 8), 'yyyy-MM-dd'), durationDays: 4, progress: 0 },
  
  // Bob
  { id: 't4', projectId: 'p2', assigneeId: 'u2', title: 'UI Design', startDate: format(today, 'yyyy-MM-dd'), durationDays: 6, progress: 50 },
  { id: 't5', projectId: 'p1', assigneeId: 'u2', title: 'API Testing', startDate: format(addDays(today, 7), 'yyyy-MM-dd'), durationDays: 5, progress: 10 },

  // Charlie
  { id: 't6', projectId: 'p1', assigneeId: 'u3', title: 'User Research', startDate: format(addDays(today, 1), 'yyyy-MM-dd'), durationDays: 7, progress: 80 },
  { id: 't7', projectId: 'p2', assigneeId: 'u3', title: 'Logo Revisions', startDate: format(addDays(today, 9), 'yyyy-MM-dd'), durationDays: 4, progress: 0 },

  // Dana
  { id: 't8', projectId: 'p2', assigneeId: 'u4', title: 'Marketing Copy', startDate: format(today, 'yyyy-MM-dd'), durationDays: 3, progress: 100 },
  { id: 't9', projectId: 'p1', assigneeId: 'u4', title: 'Content Review', startDate: format(addDays(today, 4), 'yyyy-MM-dd'), durationDays: 3, progress: 40 },
  { id: 't10', projectId: 'p2', assigneeId: 'u4', title: 'Social Media Prep', startDate: format(addDays(today, 3), 'yyyy-MM-dd'), durationDays: 5, progress: 20 },
];

const getInitialState = (): AppState => {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (saved) {
    return JSON.parse(saved);
  }
  return {
    currentUser: null,
    users: INITIAL_USERS,
    projects: INITIAL_PROJECTS,
    tasks: INITIAL_TASKS,
    swapRequests: [],
    projectStartDate: null,
  };
};

export const backend = {
  state: getInitialState(),

  save() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(this.state));
    // Trigger a custom event so other components can react if needed (simulating socket/subscription)
    window.dispatchEvent(new Event('backend-update'));
  },

  // Auth
  login(email: string): User | undefined {
    // Mock login: Just find user by email, or default to first user if empty for demo
    const user = this.state.users.find(u => u.email === email) || this.state.users[0];
    this.state.currentUser = user;
    this.save();
    return user;
  },

  logout() {
    this.state.currentUser = null;
    this.save();
  },

  // Data mutations
  addTask(task: Task) {
    this.state.tasks.push(task);
    this.save();
  },

  updateTask(taskId: string, updates: Partial<Task>) {
    const idx = this.state.tasks.findIndex(t => t.id === taskId);
    if (idx !== -1) {
      this.state.tasks[idx] = { ...this.state.tasks[idx], ...updates };
      this.save();
    }
  },

  addProject(project: Project) {
    this.state.projects.push(project);
    this.save();
  },

  addUser(user: User) {
    this.state.users.push(user);
    this.save();
  },

  updateSettings(settings: { projectStartDate?: string | null }) {
    if (settings.projectStartDate !== undefined) {
      this.state.projectStartDate = settings.projectStartDate;
    }
    this.save();
  },

  // Swaps
  createSwapRequest(req: SwapRequest) {
    this.state.swapRequests.push(req);
    this.save();
  },

  resolveSwapRequest(reqId: string, status: 'ACCEPTED' | 'REJECTED') {
    const idx = this.state.swapRequests.findIndex(r => r.id === reqId);
    if (idx !== -1) {
      const req = this.state.swapRequests[idx];
      req.status = status;
      
      if (status === 'ACCEPTED') {
        // Perform the swap (change assignee)
        const taskIdx = this.state.tasks.findIndex(t => t.id === req.originalTaskId);
        if (taskIdx !== -1) {
          this.state.tasks[taskIdx].assigneeId = req.receiverId;
        }
      }
      this.save();
    }
  },

  // Helpers
  getNotifications(userId: string) {
    return this.state.swapRequests.filter(r => (r.receiverId === userId && r.status === 'PENDING') || (r.requesterId === userId && r.status !== 'PENDING'));
  }
};