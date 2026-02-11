import React, { useState, useEffect } from 'react';
import { backend } from './services/mockBackend';
import { AppState, User, Task, Project } from './types';
import { Timeline } from './components/Timeline/Timeline';
import { Sidebar } from './components/Sidebar';
import { TaskDetailModal, AddTaskModal, AddProjectModal, ProjectDetailModal, SettingsModal } from './components/Modals';
import { Bell, Plus, Users, LogOut, Briefcase, FolderPlus, Settings } from 'lucide-react';
import { format } from 'date-fns';

const App: React.FC = () => {
  const [data, setData] = useState<AppState>(backend.state);
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  
  // Modals state
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [selectedProject, setSelectedProject] = useState<Project | null>(null);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isAddProjectModalOpen, setIsAddProjectModalOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  
  // Auth state
  const [email, setEmail] = useState('alice@team.com');
  const [isLoggedIn, setIsLoggedIn] = useState(false);

  // Sync with backend
  useEffect(() => {
    const handleUpdate = () => setData({ ...backend.state });
    window.addEventListener('backend-update', handleUpdate);
    // Initial check
    if (backend.state.currentUser) {
      setIsLoggedIn(true);
    }
    return () => window.removeEventListener('backend-update', handleUpdate);
  }, []);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    const user = backend.login(email);
    if (user) setIsLoggedIn(true);
  };

  const handleLogout = () => {
    backend.logout();
    setIsLoggedIn(false);
  };

  const handleAddProject = (projectData: any, tasksData: any[]) => {
    const newProjectId = `p${Date.now()}`;
    const newProject = { ...projectData, id: newProjectId };
    backend.addProject(newProject);
    
    tasksData.forEach((t, idx) => {
        backend.addTask({
            id: `t${Date.now()}-${idx}`,
            projectId: newProjectId,
            ...t,
        });
    });
    setIsAddProjectModalOpen(false);
  };

  const notifications = data.currentUser ? backend.getNotifications(data.currentUser.id) : [];

  if (!isLoggedIn) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center p-4">
        <div className="bg-white p-8 rounded-2xl shadow-xl w-full max-w-md">
          <div className="text-center mb-8">
            <h1 className="text-3xl font-bold text-indigo-600 mb-2">TeamGantt</h1>
            <p className="text-gray-500">Project planning made simple</p>
          </div>
          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Email Address</label>
              <input 
                type="email" 
                className="w-full border rounded-lg p-3 focus:ring-2 focus:ring-indigo-500 outline-none"
                placeholder="alice@team.com"
                value={email}
                onChange={e => setEmail(e.target.value)}
              />
              <p className="text-xs text-gray-400 mt-1">Try: alice@team.com, bob@team.com</p>
            </div>
            <button className="w-full bg-indigo-600 text-white py-3 rounded-lg font-bold hover:bg-indigo-700 transition">
              Log In
            </button>
          </form>
        </div>
      </div>
    );
  }

  const currentUser = data.currentUser!;

  return (
    <div className="flex flex-col h-screen bg-gray-50 text-gray-800 font-sans overflow-hidden">
      {/* Top Navigation */}
      <header className="h-16 bg-white border-b flex items-center justify-between px-6 shadow-sm z-30">
        <div className="flex items-center space-x-4">
           <div className="bg-indigo-600 p-2 rounded-lg text-white font-bold text-lg">TG</div>
           <h1 className="font-bold text-xl text-gray-800 hidden md:block">Team Project Plan</h1>
        </div>

        <div className="flex items-center space-x-4">
          
          <button onClick={() => setIsAddProjectModalOpen(true)} className="flex items-center space-x-1 bg-white text-indigo-600 border border-indigo-200 px-4 py-2 rounded-lg hover:bg-indigo-50 transition shadow-sm">
            <FolderPlus size={18} />
            <span className="hidden sm:inline">Add Project</span>
          </button>

          <button onClick={() => setIsAddModalOpen(true)} className="flex items-center space-x-1 bg-indigo-600 text-white px-4 py-2 rounded-lg hover:bg-indigo-700 transition shadow-sm">
            <Plus size={18} />
            <span className="hidden sm:inline">Add Task</span>
          </button>

           {/* Settings */}
           <button onClick={() => setIsSettingsOpen(true)} className="p-2 text-gray-500 hover:bg-gray-100 rounded-full">
            <Settings size={20} />
          </button>

          {/* Notifications */}
          <div className="relative">
            <button onClick={() => setShowNotifications(!showNotifications)} className="p-2 text-gray-500 hover:bg-gray-100 rounded-full relative">
               <Bell size={20} />
               {notifications.length > 0 && <span className="absolute top-1 right-1 w-2.5 h-2.5 bg-red-500 rounded-full border border-white" />}
            </button>

            {showNotifications && (
              <div className="absolute right-0 top-12 w-80 bg-white rounded-xl shadow-xl border border-gray-100 p-4 z-50 animate-fade-in-up">
                <h3 className="font-bold mb-3">Notifications</h3>
                {notifications.length === 0 && <p className="text-sm text-gray-400">No new notifications.</p>}
                <div className="space-y-3">
                  {notifications.map(n => {
                    const isReceiver = n.receiverId === currentUser.id;
                    const otherUser = data.users.find(u => u.id === (isReceiver ? n.requesterId : n.receiverId));
                    const task = data.tasks.find(t => t.id === n.originalTaskId);
                    
                    if (n.status === 'PENDING' && isReceiver) {
                      return (
                        <div key={n.id} className="bg-indigo-50 p-3 rounded-lg text-sm border border-indigo-100">
                          <p className="mb-2"><strong>{otherUser?.name}</strong> wants to swap task "{task?.title}" with you.</p>
                          <div className="flex space-x-2">
                             <button onClick={() => backend.resolveSwapRequest(n.id, 'ACCEPTED')} className="flex-1 bg-indigo-600 text-white py-1 rounded text-xs">Accept</button>
                             <button onClick={() => backend.resolveSwapRequest(n.id, 'REJECTED')} className="flex-1 bg-white border border-gray-300 py-1 rounded text-xs">Deny</button>
                          </div>
                        </div>
                      );
                    }
                    if (!isReceiver) {
                      return (
                         <div key={n.id} className="p-2 border-b text-sm">
                           Your request to {otherUser?.name} was <strong>{n.status.toLowerCase()}</strong>.
                         </div>
                      );
                    }
                    return null;
                  })}
                </div>
              </div>
            )}
          </div>

          <div className="h-8 w-px bg-gray-200 mx-2" />
          
          <div className="flex items-center space-x-2">
            <img src={currentUser.avatar} className="w-8 h-8 rounded-full border border-gray-200" />
            <div className="text-sm hidden sm:block">
              <p className="font-semibold leading-none">{currentUser.name}</p>
              <button onClick={handleLogout} className="text-xs text-red-500 hover:underline flex items-center mt-1">
                <LogOut size={10} className="mr-1"/> Log out
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <div className="flex flex-1 overflow-hidden">
        <Sidebar 
          tasks={data.tasks} 
          projects={data.projects} 
          users={data.users}
          isOpen={isSidebarOpen}
          toggle={() => setIsSidebarOpen(!isSidebarOpen)}
        />
        <main className="flex-1 overflow-hidden flex flex-col">
          <Timeline 
            data={data}
            customStartDate={data.projectStartDate}
            onUpdateTask={(t) => backend.updateTask(t.id, t)}
            onTaskClick={setSelectedTask}
            onProjectClick={setSelectedProject}
          />
        </main>
      </div>

      {/* Modals */}
      {selectedTask && (
        <TaskDetailModal
          task={selectedTask}
          project={data.projects.find(p => p.id === selectedTask.projectId)!}
          currentUser={currentUser}
          users={data.users}
          isOwner={selectedTask.assigneeId === currentUser.id}
          onClose={() => setSelectedTask(null)}
          onUpdate={(t) => backend.updateTask(t.id, t)}
          onRequestSwap={(taskId, targetUserId) => {
            backend.createSwapRequest({
              id: Date.now().toString(),
              requesterId: currentUser.id,
              receiverId: targetUserId,
              originalTaskId: taskId,
              status: 'PENDING',
              createdAt: new Date().toISOString()
            });
            alert('Swap request sent!');
          }}
        />
      )}

      {selectedProject && (
        <ProjectDetailModal
          project={selectedProject}
          tasks={data.tasks}
          users={data.users}
          onClose={() => setSelectedProject(null)}
        />
      )}

      {isSettingsOpen && (
        <SettingsModal
          currentStartDate={data.projectStartDate}
          onSave={(date) => backend.updateSettings({ projectStartDate: date })}
          onClose={() => setIsSettingsOpen(false)}
        />
      )}

      {isAddModalOpen && (
        <AddTaskModal
          projects={data.projects}
          users={data.users}
          onClose={() => setIsAddModalOpen(false)}
          onAdd={(newTask) => {
            backend.addTask({
              id: `t${Date.now()}`,
              ...newTask
            } as Task);
          }}
        />
      )}

      {isAddProjectModalOpen && (
        <AddProjectModal
          users={data.users}
          onClose={() => setIsAddProjectModalOpen(false)}
          onAdd={handleAddProject}
        />
      )}
    </div>
  );
};

export default App;