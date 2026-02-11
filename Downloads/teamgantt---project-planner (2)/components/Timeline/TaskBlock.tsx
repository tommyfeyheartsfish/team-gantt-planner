import React from 'react';
import { Task, Project } from '../../types';
import clsx from 'clsx';
import { GripVertical } from 'lucide-react';

interface TaskBlockProps {
  task: Task;
  project: Project;
  left: number;
  width: number;
  height: number;
  isEditable: boolean;
  onMouseDown: (e: React.MouseEvent, type: 'MOVE' | 'RESIZE_L' | 'RESIZE_R', task: Task) => void;
  onClick: (task: Task) => void;
}

export const TaskBlock: React.FC<TaskBlockProps> = ({ 
  task, 
  project, 
  left, 
  width, 
  height,
  isEditable, 
  onMouseDown,
  onClick
}) => {
  // Determine color style based on project color class
  // We assume project.color is a tailwind bg class like 'bg-indigo-500'
  // We will derive a lighter border and background for the block
  
  const baseColor = project.color.replace('bg-', '');
  
  return (
    <div
      className={clsx(
        "absolute rounded-md border shadow-sm flex items-center px-2 select-none transition-shadow",
        isEditable ? "cursor-move hover:shadow-md hover:z-10" : "cursor-pointer opacity-90",
        // Dynamic dynamic tailwind colors are tricky, so we use inline styles for generic or map specific classes.
        // For simplicity in this generated code, we'll map a few common ones or fallback.
        // But here we rely on the passed project.color (e.g., bg-indigo-500)
        project.color,
        "text-white text-xs font-medium truncate overflow-hidden"
      )}
      style={{
        left: `${left}px`,
        width: `${width}px`,
        height: `${height - 6}px`, // slightly smaller than row
        top: '3px'
      }}
      onMouseDown={(e) => isEditable && onMouseDown(e, 'MOVE', task)}
      onClick={(e) => {
        e.stopPropagation();
        onClick(task);
      }}
    >
      {isEditable && (
        <>
           {/* Left Resize Handle */}
          <div 
            className="absolute left-0 top-0 bottom-0 w-2 cursor-w-resize hover:bg-black/20 z-20"
            onMouseDown={(e) => {
              e.stopPropagation();
              onMouseDown(e, 'RESIZE_L', task);
            }}
          />
          {/* Right Resize Handle */}
          <div 
            className="absolute right-0 top-0 bottom-0 w-2 cursor-e-resize hover:bg-black/20 z-20"
            onMouseDown={(e) => {
              e.stopPropagation();
              onMouseDown(e, 'RESIZE_R', task);
            }}
          />
        </>
      )}
      
      <span className="pointer-events-none drop-shadow-md">
        [{project.name.split(' ')[0]}] {task.title}
      </span>
    </div>
  );
};