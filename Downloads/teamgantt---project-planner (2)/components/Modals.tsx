import React, { useState, useMemo } from 'react';
import { Task, User, Project, SwapRequest } from '../types';
import { X, Calendar, User as UserIcon, Clock, Trash, Plus, FolderPlus, Settings, BarChart } from 'lucide-react';
import { format, parseISO, differenceInDays } from 'date-fns';

// --- Overlay ---
const ModalOverlay: React.FC<{ children: React.ReactNode; onClose: () => void }> = ({ children, onClose }) => (
  <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 backdrop-blur-sm">
    <div className="absolute inset-0" onClick={onClose}></div>
    <div className="bg-white rounded-xl shadow-2xl w-full max-w-lg relative z-10 overflow-hidden animate-fade-in-up flex flex-col max-h-[90vh]">
      {children}
    </div>
  </div>
);

// --- Task Details / Swap Modal ---
interface TaskDetailModalProps {
  task: Task;
  project: Project;
  currentUser: User;
  users: User[];
  isOwner: boolean;
  onClose: () => void;
  onUpdate: (task: Task) => void;
  onRequestSwap: (taskId: string, targetUserId: string) => void;
}

export const TaskDetailModal: React.FC<TaskDetailModalProps> = ({ task, project, currentUser, users, isOwner, onClose, onUpdate, onRequestSwap }) => {
  const [form, setForm] = useState(task);
  const [swapTargetId, setSwapTargetId] = useState<string>('');

  const handleSave = () => {
    onUpdate(form);
    onClose();
  };

  return (
    <ModalOverlay onClose={onClose}>
      <div className="p-6">
        <div className="flex justify-between items-start mb-4">
          <div>
            <span className={`text-xs font-bold px-2 py-1 rounded text-white ${project.color} mb-2 inline-block`}>
              {project.name}
            </span>
            <h2 className="text-xl font-bold text-gray-800">{isOwner ? 'Edit Task' : 'Task Details'}</h2>
          </div>
          <button onClick={onClose} className="p-1 hover:bg-gray-100 rounded-full"><X size={20} /></button>
        </div>

        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Task Title</label>
            <input 
              disabled={!isOwner}
              type="text" 
              className="w-full border rounded-lg p-2 focus:ring-2 focus:ring-indigo-500 outline-none disabled:bg-gray-100"
              value={form.title}
              onChange={e => setForm({...form, title: e.target.value})}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Start Date</label>
              <div className="relative">
                <Calendar className="absolute left-2 top-2.5 text-gray-400" size={16} />
                <input 
                  disabled={!isOwner}
                  type="date" 
                  className="w-full border rounded-lg pl-8 p-2 focus:ring-2 focus:ring-indigo-500 outline-none disabled:bg-gray-100"
                  value={form.startDate}
                  onChange={e => setForm({...form, startDate: e.target.value})}
                />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Duration (Days)</label>
              <div className="relative">
                <Clock className="absolute left-2 top-2.5 text-gray-400" size={16} />
                <input 
                  disabled={!isOwner}
                  type="number" 
                  min="1"
                  className="w-full border rounded-lg pl-8 p-2 focus:ring-2 focus:ring-indigo-500 outline-none disabled:bg-gray-100"
                  value={form.durationDays}
                  onChange={e => setForm({...form, durationDays: parseInt(e.target.value)})}
                />
              </div>
            </div>
          </div>

          <div>
             <label className="block text-sm font-medium text-gray-700 mb-1">Progress ({form.progress}%)</label>
             <input 
                disabled={!isOwner}
                type="range" min="0" max="100" 
                className="w-full accent-indigo-600"
                value={form.progress}
                onChange={e => setForm({...form, progress: parseInt(e.target.value)})}
             />
          </div>

          <div className="pt-4 border-t border-gray-100">
            {isOwner ? (
               <div className="flex gap-2">
                 <button onClick={handleSave} className="flex-1 bg-indigo-600 text-white py-2 rounded-lg font-medium hover:bg-indigo-700">
                   Save Changes
                 </button>
                 <button onClick={() => setSwapTargetId('selecting')} className="flex-1 bg-white border border-gray-300 text-gray-700 py-2 rounded-lg font-medium hover:bg-gray-50">
                   Swap Task...
                 </button>
               </div>
            ) : (
               <div className="text-sm text-gray-500 italic">
                 You cannot edit this task because it is assigned to another member.
               </div>
            )}
          </div>

          {swapTargetId === 'selecting' && isOwner && (
            <div className="bg-gray-50 p-4 rounded-lg mt-2 border border-indigo-100 animate-fade-in">
              <h4 className="text-sm font-bold text-gray-800 mb-2">Select new owner:</h4>
              <div className="space-y-2 max-h-32 overflow-y-auto">
                {users.filter(u => u.id !== currentUser.id).map(u => (
                  <button 
                    key={u.id}
                    onClick={() => {
                      onRequestSwap(task.id, u.id);
                      onClose();
                    }}
                    className="w-full flex items-center p-2 hover:bg-indigo-50 rounded text-left text-sm"
                  >
                    <img src={u.avatar} className="w-6 h-6 rounded-full mr-2" />
                    {u.name}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </ModalOverlay>
  );
};

// --- Project Details Modal ---
interface ProjectDetailModalProps {
  project: Project;
  tasks: Task[];
  users: User[];
  onClose: () => void;
}

export const ProjectDetailModal: React.FC<ProjectDetailModalProps> = ({ project, tasks, users, onClose }) => {
  const projectTasks = tasks.filter(t => t.projectId === project.id);
  const totalTasks = projectTasks.length;
  const completedTasks = projectTasks.filter(t => t.progress === 100).length;
  const progress = totalTasks > 0 ? Math.round((projectTasks.reduce((acc, t) => acc + t.progress, 0) / (totalTasks * 100)) * 100) : 0;
  
  const uniqueMemberIds = Array.from(new Set(projectTasks.map(t => t.assigneeId)));
  const members = users.filter(u => uniqueMemberIds.includes(u.id));

  return (
    <ModalOverlay onClose={onClose}>
      <div className="p-6">
        <div className="flex justify-between items-start mb-6">
          <div className="flex items-center gap-3">
             <div className={`w-12 h-12 rounded-lg shadow-sm ${project.color} flex items-center justify-center text-white`}>
               <FolderPlus size={24} />
             </div>
             <div>
               <h2 className="text-2xl font-bold text-gray-800">{project.name}</h2>
               <p className="text-sm text-gray-500">{project.description || "No description provided."}</p>
             </div>
          </div>
          <button onClick={onClose} className="p-1 hover:bg-gray-100 rounded-full"><X size={20} /></button>
        </div>

        <div className="grid grid-cols-2 gap-4 mb-6">
           <div className="bg-gray-50 p-4 rounded-xl border border-gray-100">
              <div className="text-sm text-gray-500 mb-1 flex items-center gap-1"><BarChart size={14}/> Progress</div>
              <div className="text-2xl font-bold text-gray-800">{progress}%</div>
              <div className="w-full bg-gray-200 h-1.5 rounded-full mt-2 overflow-hidden">
                <div className={`h-full ${project.color}`} style={{ width: `${progress}%` }} />
              </div>
              <div className="text-xs text-gray-400 mt-1">{completedTasks} of {totalTasks} tasks completed</div>
           </div>
           
           <div className="bg-gray-50 p-4 rounded-xl border border-gray-100">
              <div className="text-sm text-gray-500 mb-1 flex items-center gap-1"><Clock size={14}/> Estimated Duration</div>
              <div className="text-2xl font-bold text-gray-800">{project.estimatedWeeks || 4} <span className="text-sm font-normal text-gray-500">Weeks</span></div>
              <div className="text-xs text-gray-400 mt-2">Target Timeline</div>
           </div>
        </div>

        <div className="mb-6">
          <h3 className="text-sm font-bold text-gray-700 mb-3 flex items-center gap-2"><UserIcon size={16}/> Team Members</h3>
          <div className="flex flex-wrap gap-2">
            {members.length > 0 ? members.map(u => (
              <div key={u.id} className="flex items-center bg-white border border-gray-200 rounded-full pl-1 pr-3 py-1 shadow-sm">
                 <img src={u.avatar} className="w-6 h-6 rounded-full mr-2" />
                 <span className="text-sm font-medium text-gray-700">{u.name}</span>
              </div>
            )) : (
              <span className="text-sm text-gray-400 italic">No members assigned yet.</span>
            )}
          </div>
        </div>

        <div className="pt-4 border-t">
          <button onClick={onClose} className="w-full py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 font-medium rounded-lg">
            Close
          </button>
        </div>
      </div>
    </ModalOverlay>
  );
};

// --- Settings Modal ---
interface SettingsModalProps {
  currentStartDate: string | null | undefined;
  onSave: (date: string | null) => void;
  onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({ currentStartDate, onSave, onClose }) => {
  const [date, setDate] = useState(currentStartDate || '');

  return (
    <ModalOverlay onClose={onClose}>
      <div className="p-6">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-xl font-bold flex items-center gap-2"><Settings size={20}/> Timeline Settings</h2>
          <button onClick={onClose} className="p-1 hover:bg-gray-100 rounded-full"><X size={20} /></button>
        </div>

        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Project Start Date (Week 1)</label>
            <p className="text-xs text-gray-500 mb-2">
              Set the starting anchor for the timeline (Week 1). If cleared, the timeline will start from the earliest task or today.
            </p>
            <input 
              type="date"
              className="w-full border rounded-lg p-2 focus:ring-2 focus:ring-indigo-500 outline-none"
              value={date}
              onChange={e => setDate(e.target.value)}
            />
          </div>
        </div>

        <div className="pt-6 mt-4 border-t flex gap-3">
           <button 
             onClick={() => { onSave(null); onClose(); }}
             className="flex-1 py-2 text-red-600 hover:bg-red-50 font-medium rounded-lg border border-transparent"
           >
             Reset to Auto
           </button>
           <button 
             onClick={() => { onSave(date || null); onClose(); }}
             className="flex-1 py-2 bg-indigo-600 text-white font-medium rounded-lg hover:bg-indigo-700"
           >
             Save Settings
           </button>
        </div>
      </div>
    </ModalOverlay>
  );
};

// --- Add Task Modal ---
interface AddTaskModalProps {
  projects: Project[];
  users: User[];
  onClose: () => void;
  onAdd: (task: Omit<Task, 'id'>) => void;
}

export const AddTaskModal: React.FC<AddTaskModalProps> = ({ projects, users, onClose, onAdd }) => {
  const [form, setForm] = useState({
    title: '',
    projectId: projects[0]?.id || '',
    assigneeId: users[0]?.id || '',
    startDate: format(new Date(), 'yyyy-MM-dd'),
    durationDays: 3,
    progress: 0
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onAdd(form);
    onClose();
  };

  return (
    <ModalOverlay onClose={onClose}>
      <form onSubmit={handleSubmit} className="p-6">
        <h2 className="text-xl font-bold mb-4">Add New Task</h2>
        <div className="space-y-3">
          <input 
            required
            placeholder="Task Title"
            className="w-full border rounded p-2"
            value={form.title}
            onChange={e => setForm({...form, title: e.target.value})}
          />
          <div className="grid grid-cols-2 gap-3">
            <select 
              className="w-full border rounded p-2"
              value={form.projectId}
              onChange={e => setForm({...form, projectId: e.target.value})}
            >
              {projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
            <select 
              className="w-full border rounded p-2"
              value={form.assigneeId}
              onChange={e => setForm({...form, assigneeId: e.target.value})}
            >
              {users.map(u => <option key={u.id} value={u.id}>{u.name}</option>)}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <input 
              type="date"
              className="w-full border rounded p-2"
              value={form.startDate}
              onChange={e => setForm({...form, startDate: e.target.value})}
            />
            <input 
              type="number"
              min="1"
              placeholder="Days"
              className="w-full border rounded p-2"
              value={form.durationDays}
              onChange={e => setForm({...form, durationDays: parseInt(e.target.value)})}
            />
          </div>
          <button type="submit" className="w-full bg-indigo-600 text-white py-2 rounded font-medium hover:bg-indigo-700 mt-2">
            Create Task
          </button>
        </div>
      </form>
    </ModalOverlay>
  );
};

// --- Add Project Modal ---
interface AddProjectModalProps {
  users: User[];
  onClose: () => void;
  onAdd: (project: Omit<Project, 'id'>, tasks: Omit<Task, 'id' | 'projectId'>[]) => void;
}

const COLORS = [
  'bg-slate-500', 'bg-zinc-500', 'bg-red-500', 'bg-orange-500', 
  'bg-amber-500', 'bg-yellow-500', 'bg-lime-500', 'bg-green-500', 
  'bg-emerald-500', 'bg-teal-500', 'bg-cyan-500', 'bg-sky-500', 
  'bg-blue-500', 'bg-indigo-500', 'bg-violet-500', 'bg-purple-500', 
  'bg-fuchsia-500', 'bg-pink-500', 'bg-rose-500'
];

export const AddProjectModal: React.FC<AddProjectModalProps> = ({ users, onClose, onAdd }) => {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [estimatedWeeks, setEstimatedWeeks] = useState(4);
  const [color, setColor] = useState(COLORS[Math.floor(Math.random() * COLORS.length)]);
  
  // Initial tasks state
  const [tasks, setTasks] = useState<{title: string, assigneeId: string, durationDays: number}[]>([
    { title: 'Project Kickoff', assigneeId: users[0]?.id || '', durationDays: 1 }
  ]);

  const handleAddTaskRow = () => {
    setTasks([...tasks, { title: '', assigneeId: users[0]?.id || '', durationDays: 3 }]);
  };

  const updateTaskRow = (idx: number, field: keyof typeof tasks[0], value: any) => {
    const newTasks = [...tasks];
    newTasks[idx] = { ...newTasks[idx], [field]: value };
    setTasks(newTasks);
  };

  const removeTaskRow = (idx: number) => {
    setTasks(tasks.filter((_, i) => i !== idx));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    // Prepare tasks with defaults
    const newTasks = tasks.filter(t => t.title.trim() !== '').map(t => ({
      ...t,
      startDate: format(new Date(), 'yyyy-MM-dd'),
      progress: 0
    }));
    
    onAdd({ name, color, estimatedWeeks, description }, newTasks);
  };

  return (
    <ModalOverlay onClose={onClose}>
      <form onSubmit={handleSubmit} className="flex flex-col h-full">
        <div className="p-6 border-b">
          <div className="flex justify-between items-center mb-4">
             <h2 className="text-xl font-bold flex items-center gap-2"><FolderPlus size={24} className="text-indigo-600"/> Create New Project</h2>
             <button type="button" onClick={onClose} className="p-1 hover:bg-gray-100 rounded-full"><X size={20} /></button>
          </div>

          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Project Name</label>
              <input 
                required
                className="w-full border rounded p-2 focus:ring-2 focus:ring-indigo-500 outline-none"
                placeholder="e.g. Q4 Marketing Campaign"
                value={name}
                onChange={e => setName(e.target.value)}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
              <input 
                className="w-full border rounded p-2 focus:ring-2 focus:ring-indigo-500 outline-none"
                placeholder="Brief description..."
                value={description}
                onChange={e => setDescription(e.target.value)}
              />
            </div>
            
            <div className="flex gap-4">
              <div className="flex-1">
                <label className="block text-sm font-medium text-gray-700 mb-1">Estimated Weeks</label>
                <input 
                  type="number" min="1" max="52"
                  className="w-full border rounded p-2"
                  value={estimatedWeeks}
                  onChange={e => setEstimatedWeeks(parseInt(e.target.value))}
                />
              </div>
            </div>
             
             <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Label Color</label>
                <div className="flex flex-wrap gap-2 mt-2">
                  {COLORS.map(c => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setColor(c)}
                      className={`w-6 h-6 rounded-full ${c} ${color === c ? 'ring-2 ring-offset-2 ring-gray-400 scale-110' : 'hover:scale-105'}`}
                    />
                  ))}
                </div>
              </div>

          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-6 bg-gray-50">
          <div className="flex justify-between items-center mb-2">
            <h3 className="font-semibold text-gray-700">Initial Task List</h3>
            <button type="button" onClick={handleAddTaskRow} className="text-indigo-600 text-sm font-medium flex items-center hover:underline">
              <Plus size={16} className="mr-1"/> Add Row
            </button>
          </div>
          
          <div className="space-y-2">
            {tasks.map((t, idx) => (
              <div key={idx} className="flex gap-2 items-center animate-fade-in">
                <div className="flex-1">
                  <input 
                    placeholder="Task Title"
                    className="w-full border rounded p-2 text-sm"
                    value={t.title}
                    onChange={e => updateTaskRow(idx, 'title', e.target.value)}
                  />
                </div>
                <div className="w-32">
                   <select 
                      className="w-full border rounded p-2 text-sm"
                      value={t.assigneeId}
                      onChange={e => updateTaskRow(idx, 'assigneeId', e.target.value)}
                   >
                     {users.map(u => <option key={u.id} value={u.id}>{u.name}</option>)}
                   </select>
                </div>
                <div className="w-20">
                   <input 
                      type="number" min="1"
                      className="w-full border rounded p-2 text-sm"
                      placeholder="Days"
                      value={t.durationDays}
                      onChange={e => updateTaskRow(idx, 'durationDays', parseInt(e.target.value))}
                   />
                </div>
                <button type="button" onClick={() => removeTaskRow(idx)} className="text-gray-400 hover:text-red-500">
                  <Trash size={16} />
                </button>
              </div>
            ))}
          </div>
        </div>

        <div className="p-4 border-t bg-white">
          <button type="submit" className="w-full bg-indigo-600 text-white py-3 rounded-lg font-bold hover:bg-indigo-700 transition">
            Create Project & Tasks
          </button>
        </div>
      </form>
    </ModalOverlay>
  );
};