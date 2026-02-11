import React, { useState } from 'react';
import { Task, Project, User } from '../types';
import { ChevronLeft, ChevronRight, Folder, User as UserIcon, List } from 'lucide-react';
import clsx from 'clsx';

interface SidebarProps {
  tasks: Task[];
  projects: Project[];
  users: User[];
  isOpen: boolean;
  toggle: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ tasks, projects, users, isOpen, toggle }) => {
  const [groupBy, setGroupBy] = useState<'PROJECT' | 'ASSIGNEE'>('PROJECT');

  if (!isOpen) {
    return (
      <div className="w-12 border-r bg-white flex flex-col items-center py-4 space-y-4">
        <button onClick={toggle} className="p-2 hover:bg-gray-100 rounded">
          <ChevronRight size={20} />
        </button>
        <div className="h-px w-8 bg-gray-200" />
        <button className="p-2 text-indigo-600">
           <List size={20} />
        </button>
      </div>
    );
  }

  return (
    <div className="w-64 border-r bg-white flex flex-col h-full animate-fade-in-right">
      <div className="h-14 border-b flex items-center justify-between px-4">
        <span className="font-bold text-gray-700">Task List</span>
        <button onClick={toggle} className="p-1 hover:bg-gray-100 rounded">
          <ChevronLeft size={18} />
        </button>
      </div>
      
      {/* Filters */}
      <div className="p-2 flex space-x-2 bg-gray-50 border-b">
        <button 
          onClick={() => setGroupBy('PROJECT')}
          className={clsx("flex-1 text-xs py-1.5 rounded flex items-center justify-center space-x-1", groupBy === 'PROJECT' ? "bg-white shadow text-indigo-600 font-medium" : "text-gray-500 hover:bg-gray-200")}
        >
          <Folder size={12} /> <span>Project</span>
        </button>
        <button 
          onClick={() => setGroupBy('ASSIGNEE')}
          className={clsx("flex-1 text-xs py-1.5 rounded flex items-center justify-center space-x-1", groupBy === 'ASSIGNEE' ? "bg-white shadow text-indigo-600 font-medium" : "text-gray-500 hover:bg-gray-200")}
        >
          <UserIcon size={12} /> <span>Person</span>
        </button>
      </div>

      {/* List */}
      <div className="flex-1 overflow-y-auto p-2 space-y-4">
        {groupBy === 'PROJECT' && projects.map(p => (
          <div key={p.id}>
             <div className="flex items-center space-x-2 mb-2 px-2">
               <div className={`w-3 h-3 rounded-full ${p.color}`} />
               <span className="font-semibold text-sm text-gray-700">{p.name}</span>
             </div>
             <div className="space-y-1 pl-4 border-l-2 border-gray-100 ml-3">
               {tasks.filter(t => t.projectId === p.id).map(t => (
                 <div key={t.id} className="text-xs p-2 bg-gray-50 rounded border border-gray-100 hover:border-indigo-200 cursor-pointer">
                   {t.title}
                 </div>
               ))}
               {tasks.filter(t => t.projectId === p.id).length === 0 && (
                 <div className="text-xs text-gray-400 italic pl-2">No tasks</div>
               )}
             </div>
          </div>
        ))}

        {groupBy === 'ASSIGNEE' && users.map(u => (
          <div key={u.id}>
             <div className="flex items-center space-x-2 mb-2 px-2">
               <img src={u.avatar} className="w-5 h-5 rounded-full" />
               <span className="font-semibold text-sm text-gray-700">{u.name}</span>
             </div>
             <div className="space-y-1 pl-4 border-l-2 border-gray-100 ml-3">
               {tasks.filter(t => t.assigneeId === u.id).map(t => (
                 <div key={t.id} className="text-xs p-2 bg-gray-50 rounded border border-gray-100 hover:border-indigo-200 cursor-pointer flex justify-between">
                   <span>{t.title}</span>
                   <span className={`w-2 h-2 rounded-full ${projects.find(p => p.id === t.projectId)?.color}`} />
                 </div>
               ))}
             </div>
          </div>
        ))}
      </div>
    </div>
  );
};