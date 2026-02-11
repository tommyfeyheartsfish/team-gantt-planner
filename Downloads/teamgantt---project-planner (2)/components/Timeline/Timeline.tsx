import React, { useState, useRef, useEffect, useMemo, useLayoutEffect } from 'react';
import { AppState, Task, User, Project, DragItem } from '../../types';
import { addDays, differenceInDays, format, parseISO, startOfToday, addWeeks, subWeeks, startOfWeek, differenceInCalendarWeeks, isSameDay } from 'date-fns';
import { ChevronLeft, ChevronRight, ZoomIn, ZoomOut, Calendar, Hash } from 'lucide-react';
import { TaskBlock } from './TaskBlock';

interface TimelineProps {
  data: AppState;
  customStartDate?: string | null;
  onUpdateTask: (task: Task) => void;
  onTaskClick: (task: Task) => void;
  onProjectClick: (project: Project) => void;
}

export const Timeline: React.FC<TimelineProps> = ({ data, customStartDate, onUpdateTask, onTaskClick, onProjectClick }) => {
  const { tasks, users, projects, currentUser } = data;

  // -- 1. Calculate Project Start (Earliest Task or Today or Custom) --
  // This ensures the view is anchored to the project, not arbitrary "today"
  const projectStartDate = useMemo(() => {
    if (customStartDate) {
      return startOfWeek(parseISO(customStartDate));
    }

    if (tasks.length === 0) return startOfWeek(startOfToday());
    
    // Find earliest task date
    let minDate = parseISO(tasks[0].startDate);
    tasks.forEach(t => {
      const d = parseISO(t.startDate);
      if (d < minDate) minDate = d;
    });
    
    // Align to start of that week
    return startOfWeek(minDate);
  }, [tasks, customStartDate]);

  // -- 2. Calculate Dynamic Timeline Duration --
  // Determine length based on the latest task end date or project estimated duration
  const timelineDurationWeeks = useMemo(() => {
    let maxDate = addWeeks(projectStartDate, 4); // Default minimum horizon

    // Check all task end dates
    tasks.forEach(t => {
      const end = addDays(parseISO(t.startDate), t.durationDays);
      if (end > maxDate) maxDate = end;
    });

    // Check project estimates
    projects.forEach(p => {
       if (p.estimatedWeeks) {
         // Determine project start (earliest task of this project, or global start if empty)
         const pTasks = tasks.filter(t => t.projectId === p.id);
         let pStart = projectStartDate;
         
         if (pTasks.length > 0) {
            pStart = parseISO(pTasks[0].startDate);
            for(const pt of pTasks) {
                const d = parseISO(pt.startDate);
                if(d < pStart) pStart = d;
            }
         }
         
         // Project extends from its start + estimated weeks
         const pEnd = addWeeks(pStart, p.estimatedWeeks);
         if (pEnd > maxDate) maxDate = pEnd;
       }
    });

    const diffWeeks = differenceInCalendarWeeks(maxDate, projectStartDate);
    return Math.max(diffWeeks + 2, 8); // Minimum 8 weeks, plus 2 weeks buffer
  }, [tasks, projects, projectStartDate]);

  // -- View State --
  const [zoom, setZoom] = useState(40); // pixels per day
  // Initialize view to project start
  const [viewStartDate, setViewStartDate] = useState(projectStartDate);
  const [viewMode, setViewMode] = useState<'DATES' | 'WEEKS'>('WEEKS');

  // Sync view start if project start changes (e.g. initial load or settings change)
  useEffect(() => {
    setViewStartDate(projectStartDate);
  }, [projectStartDate]);

  // -- Drag State --
  const [dragItem, setDragItem] = useState<DragItem | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [tempTaskState, setTempTaskState] = useState<Task | null>(null); 

  // -- Zoom Scroll Preservation --
  const scrollRestorationRef = useRef<number | null>(null);

  useLayoutEffect(() => {
    if (scrollRestorationRef.current !== null && containerRef.current) {
      const container = containerRef.current;
      const centerInDays = scrollRestorationRef.current;
      const newScrollLeft = (centerInDays * zoom) - container.clientWidth / 2;
      container.scrollLeft = newScrollLeft;
      scrollRestorationRef.current = null;
    }
  }, [zoom]);

  const handleZoom = (newZoom: number) => {
    const clamped = Math.min(150, Math.max(10, newZoom));
    if (clamped === zoom) return;

    if (containerRef.current) {
      const container = containerRef.current;
      const centerOffsetPx = container.scrollLeft + container.clientWidth / 2;
      const centerInDays = centerOffsetPx / zoom;
      scrollRestorationRef.current = centerInDays;
    }
    setZoom(clamped);
  };

  // -- Wheel Zoom Handler --
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const handleWheel = (e: WheelEvent) => {
      // If Ctrl key is pressed, zoom
      if (e.ctrlKey) {
        e.preventDefault();
        const delta = e.deltaY > 0 ? -5 : 5;
        // Access latest zoom via state updater would be ideal, 
        // but here we need to be careful with closure. 
        // Since we include `zoom` in dependency array, this effect re-binds.
        // Re-binding is cheap enough for this use case.
        const nextZoom = Math.min(150, Math.max(10, zoom + delta));
        
        // Manual restoration logic here because we are in the event loop
        // Reuse handleZoom logic but we need to trigger state update
        const centerOffsetPx = container.scrollLeft + container.clientWidth / 2;
        const centerInDays = centerOffsetPx / zoom;
        scrollRestorationRef.current = centerInDays;
        
        setZoom(nextZoom);
      }
    };

    container.addEventListener('wheel', handleWheel, { passive: false });
    return () => {
      container.removeEventListener('wheel', handleWheel);
    };
  }, [zoom]);

  // -- Derived Metrics --
  const timelineDays = timelineDurationWeeks * 7;
  const totalWidth = timelineDays * zoom;
  const rowHeight = 60;
  const headerHeight = 50;
  
  // -- Grouping Logic --
  const rows = useMemo(() => {
    const r: { user: User; project: Project; rowTasks: Task[] }[] = [];
    users.forEach(user => {
      projects.forEach(project => {
        const userProjectTasks = tasks.filter(t => t.assigneeId === user.id && t.projectId === project.id);
        r.push({ user, project, rowTasks: userProjectTasks });
      });
    });
    return r;
  }, [users, projects, tasks]);

  // -- Helpers --
  const dateToX = (dateStr: string) => {
    const date = parseISO(dateStr);
    const diff = differenceInDays(date, viewStartDate);
    return diff * zoom;
  };

  // -- Event Handlers --
  const handleMouseDown = (e: React.MouseEvent, type: 'MOVE' | 'RESIZE_L' | 'RESIZE_R', task: Task) => {
    if (e.button !== 0) return;
    setDragItem({
      type,
      taskId: task.id,
      initialX: e.clientX,
      initialStartDate: parseISO(task.startDate),
      initialDuration: task.durationDays
    });
    setTempTaskState(task);
  };

  const handleMouseMove = (e: MouseEvent) => {
    if (!dragItem || !tempTaskState) return;

    const deltaX = e.clientX - dragItem.initialX;
    const deltaDays = Math.round(deltaX / zoom);

    if (dragItem.type === 'MOVE') {
      const newStartDate = addDays(dragItem.initialStartDate, deltaDays);
      setTempTaskState({
        ...tempTaskState,
        startDate: format(newStartDate, 'yyyy-MM-dd')
      });
    } else if (dragItem.type === 'RESIZE_R') {
      const newDuration = Math.max(1, dragItem.initialDuration + deltaDays);
      setTempTaskState({
        ...tempTaskState,
        durationDays: newDuration
      });
    } else if (dragItem.type === 'RESIZE_L') {
       const newStartDate = addDays(dragItem.initialStartDate, deltaDays);
       const newDuration = Math.max(1, dragItem.initialDuration - deltaDays);
       setTempTaskState({
         ...tempTaskState,
         startDate: format(newStartDate, 'yyyy-MM-dd'),
         durationDays: newDuration
       });
    }
  };

  const handleMouseUp = () => {
    if (dragItem && tempTaskState) {
      onUpdateTask(tempTaskState);
    }
    setDragItem(null);
    setTempTaskState(null);
  };

  useEffect(() => {
    if (dragItem) {
      window.addEventListener('mousemove', handleMouseMove);
      window.addEventListener('mouseup', handleMouseUp);
    } else {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    }
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [dragItem, tempTaskState]);

  // -- Render Methods --

  const renderHeaderTicks = () => {
    const ticks = [];
    for (let i = 0; i < timelineDays; i++) {
      const date = addDays(viewStartDate, i);
      const isStartOfWeek = i % 7 === 0; // Assumes viewStartDate is aligned to week start

      // Determine content based on View Mode
      let label = null;
      let subLabel = null;
      const isVisible = isStartOfWeek || zoom > 30; // Hide daily ticks if zoomed far out

      if (viewMode === 'WEEKS') {
        if (isStartOfWeek) {
           const weekNum = differenceInCalendarWeeks(date, projectStartDate) + 1;
           label = <span className="text-gray-800 font-bold">Week {weekNum}</span>;
        }
        // In Weeks mode, we don't show daily numbers unless zoomed in very close
        if (zoom > 60 && !isStartOfWeek) {
           subLabel = format(date, 'd');
        }
      } else {
        // Dates Mode
        if (isStartOfWeek) {
           label = <span className="text-gray-800 font-bold">{format(date, 'MMM d')}</span>;
           subLabel = format(date, 'd');
        } else if (isVisible) {
           subLabel = format(date, 'd');
        }
      }

      ticks.push(
        <div 
          key={i} 
          className={`absolute bottom-0 border-l border-gray-200 h-full text-[10px] text-gray-500 pl-1 ${isStartOfWeek ? 'border-gray-400 bg-gray-50/50' : ''}`}
          style={{ left: i * zoom, width: zoom }}
        >
          {subLabel}
          {label && <div className="absolute -top-6 whitespace-nowrap z-10">{label}</div>}
        </div>
      );
    }
    return ticks;
  };

  const renderGridLines = () => {
    const lines = [];
    for (let i = 0; i < timelineDays; i++) {
       lines.push(
         <div 
           key={i}
           className={`absolute top-0 bottom-0 border-r border-gray-100 ${i % 7 === 0 ? 'border-r-gray-300' : ''}`}
           style={{ left: (i + 1) * zoom - 1, width: 1 }}
         />
       );
    }
    return lines;
  };

  return (
    <div className="flex flex-col h-full bg-white select-none">
      {/* Toolbar */}
      <div className="h-14 border-b flex items-center justify-between px-4 bg-gray-50 flex-shrink-0">
        <div className="flex items-center space-x-4">
          <h2 className="text-lg font-bold text-gray-700">Timeline</h2>
          
          {/* View Toggle */}
          <div className="flex bg-gray-200 rounded-lg p-1 space-x-1">
             <button 
               onClick={() => setViewMode('WEEKS')}
               className={`px-3 py-1 rounded-md text-xs font-medium flex items-center space-x-1 transition ${viewMode === 'WEEKS' ? 'bg-white shadow text-indigo-600' : 'text-gray-500 hover:text-gray-700'}`}
             >
               <Hash size={12} /> <span>Weeks</span>
             </button>
             <button 
               onClick={() => setViewMode('DATES')}
               className={`px-3 py-1 rounded-md text-xs font-medium flex items-center space-x-1 transition ${viewMode === 'DATES' ? 'bg-white shadow text-indigo-600' : 'text-gray-500 hover:text-gray-700'}`}
             >
               <Calendar size={12} /> <span>Dates</span>
             </button>
          </div>

          {/* Navigation (Manual) */}
          <div className="flex space-x-1 border rounded bg-white ml-2">
            <button onClick={() => setViewStartDate(d => subWeeks(d, 1))} className="p-1 hover:bg-gray-100"><ChevronLeft size={16}/></button>
            <button onClick={() => setViewStartDate(d => addWeeks(d, 1))} className="p-1 hover:bg-gray-100"><ChevronRight size={16}/></button>
          </div>
        </div>

        <div className="flex items-center space-x-2">
           <span className="text-xs text-gray-400 mr-2 hidden sm:inline">Use Ctrl+Scroll to Zoom</span>
           <button onClick={() => handleZoom(zoom - 10)} className="p-1.5 rounded hover:bg-gray-200"><ZoomOut size={18}/></button>
           <button onClick={() => handleZoom(zoom + 10)} className="p-1.5 rounded hover:bg-gray-200"><ZoomIn size={18}/></button>
        </div>
      </div>

      {/* Main Timeline Area */}
      <div className="flex flex-1 overflow-hidden relative">
        
        {/* Left Column (Sticky Names) */}
        <div className="w-48 flex-shrink-0 bg-white border-r z-20 shadow-lg overflow-hidden flex flex-col mt-[50px]">
           <div className="overflow-hidden">
             {rows.map((row, idx) => {
               const isFirstForUser = idx === 0 || rows[idx - 1].user.id !== row.user.id;
               return (
                 <div key={`${row.user.id}-${row.project.id}`} style={{ height: rowHeight }} className="border-b relative group">
                   {isFirstForUser && (
                     <div className="absolute left-0 top-0 bottom-0 w-1 bg-gray-300 z-10" />
                   )}
                   <div className="flex items-center h-full px-3">
                     {isFirstForUser && (
                       <div className="flex items-center w-24 mr-2">
                         <img src={row.user.id === currentUser?.id ? 'https://ui-avatars.com/api/?name=Me&background=6366f1&color=fff' : row.user.avatar} className="w-8 h-8 rounded-full mr-2 shadow-sm" alt="" />
                         <span className="text-sm font-semibold truncate">{row.user.name}</span>
                       </div>
                     )}
                     {!isFirstForUser && <div className="w-24 mr-2" />} 
                     
                     <div 
                       onClick={() => onProjectClick(row.project)}
                       className={`text-[10px] px-2 py-0.5 rounded-full text-white w-full truncate text-center ${row.project.color} cursor-pointer hover:opacity-80 transition-opacity`}
                       title="Click for project details"
                     >
                       {row.project.name}
                     </div>
                   </div>
                 </div>
               );
             })}
           </div>
        </div>

        {/* Scrollable Timeline Grid */}
        <div 
          className="flex-1 overflow-auto timeline-scroll relative bg-slate-50"
          ref={containerRef}
        >
          <div style={{ width: totalWidth, height: rows.length * rowHeight + headerHeight }} className="relative">
            
            {/* Header Dates */}
            <div className="sticky top-0 h-[50px] bg-white border-b z-10 shadow-sm" style={{ width: totalWidth }}>
               {renderHeaderTicks()}
            </div>

            {/* Grid Body */}
            <div className="relative">
               {renderGridLines()}

               {/* Task Rows */}
               {rows.map((row) => (
                 <div 
                   key={`${row.user.id}-${row.project.id}`}
                   className="border-b border-gray-100 relative hover:bg-indigo-50/30 transition-colors"
                   style={{ height: rowHeight, top: 0 }} 
                 >
                    {row.rowTasks.map(task => {
                      const displayTask = (dragItem?.taskId === task.id && tempTaskState) ? tempTaskState : task;
                      const left = dateToX(displayTask.startDate);
                      const width = displayTask.durationDays * zoom;
                      const isOwner = currentUser?.id === task.assigneeId;

                      return (
                        <TaskBlock
                          key={task.id}
                          task={displayTask}
                          project={row.project}
                          left={left}
                          width={width}
                          height={rowHeight}
                          isEditable={isOwner}
                          onMouseDown={handleMouseDown}
                          onClick={onTaskClick}
                        />
                      );
                    })}
                 </div>
               ))}
               
               {/* Current Time Indicator (Visual Only) */}
               <div 
                 className="absolute top-0 bottom-0 w-0.5 bg-red-500 z-30 pointer-events-none opacity-50"
                 style={{ left: dateToX(format(new Date(), 'yyyy-MM-dd')) }}
               >
                 <div className="absolute -top-1 -translate-x-1/2 w-3 h-3 bg-red-500 rounded-full" />
               </div>

            </div>
          </div>
        </div>
      </div>
    </div>
  );
};