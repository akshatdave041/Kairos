import React, { useState } from "react";
import { 
  Calendar, CheckSquare, Clock, Plus, ArrowUp, ArrowDown, Trash2, 
  Sparkles, CheckCircle2, ChevronDown, ChevronUp, AlertCircle, Loader2, ListTodo, PlusSquare,
  Bell, Volume2
} from "lucide-react";
import { Task, Priority } from "../types";
import { motion, AnimatePresence } from "motion/react";
import { playSingleDingDong } from "../utils/soundHelper";

interface TaskDashboardProps {
  tasks: Task[];
  onAddTask: (task: Partial<Task>) => void;
  onToggleComplete: (taskId: string) => void;
  onDeleteTask: (taskId: string) => void;
  onUpdateSubtasks: (taskId: string, subtasks: string[], completedSubtasks: string[]) => void;
  onReorderTasks: (reordered: Task[]) => void;
  onVoiceInputClick?: () => void;
  onAutoPrioritizeClick?: () => void;
}

export default function TaskDashboard({
  tasks,
  onAddTask,
  onToggleComplete,
  onDeleteTask,
  onUpdateSubtasks,
  onReorderTasks,
  onVoiceInputClick,
  onAutoPrioritizeClick
}: TaskDashboardProps) {
  // Manual task form state
  const [title, setTitle] = useState("");
  const [deadline, setDeadline] = useState("");
  const [priority, setPriority] = useState<Priority>("medium");
  const [category, setCategory] = useState("Work");
  const [estimatedMinutes, setEstimatedMinutes] = useState(30);

  // New states for specific time deadline alarm & reminders
  const [deadlineTime, setDeadlineTime] = useState("");
  const [reminderOffset, setReminderOffset] = useState<number>(0); // Default exact time
  const [repetitiveSnooze, setRepetitiveSnooze] = useState<boolean>(false);
  const [snoozeInterval, setSnoozeInterval] = useState<number>(5); // 5 mins repeat
  const [showAlarmConfig, setShowAlarmConfig] = useState<boolean>(false);

  // Expanded tasks for subtask view
  const [expandedTaskIds, setExpandedTaskIds] = useState<Record<string, boolean>>({});

  // Sorting mode
  const [sortBy, setSortBy] = useState<"manual" | "priority" | "deadline" | "completed">("manual");

  // Subtask adding state per task
  const [newSubtaskText, setNewSubtaskText] = useState<Record<string, string>>({});

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    onAddTask({
      title: title.trim(),
      deadline: deadline || new Date().toISOString().split("T")[0],
      deadlineTime: deadlineTime || undefined,
      priority,
      category,
      estimatedMinutes: Number(estimatedMinutes) || 30,
      subtasks: ["Initial planning", "Final polishing"],
      // Set Alarm Settings
      reminderOffsetMinutes: deadlineTime ? reminderOffset : undefined,
      repetitiveSnoozeEnabled: deadlineTime ? repetitiveSnooze : undefined,
      repetitiveSnoozeIntervalMinutes: deadlineTime ? snoozeInterval : undefined,
      alarmDismissed: false
    });

    // Reset form
    setTitle("");
    setDeadline("");
    setDeadlineTime("");
    setPriority("medium");
    setEstimatedMinutes(30);
    setReminderOffset(0);
    setRepetitiveSnooze(false);
    setSnoozeInterval(5);
    setShowAlarmConfig(false);
  };

  const toggleExpand = (taskId: string) => {
    setExpandedTaskIds(prev => ({
      ...prev,
      [taskId]: !prev[taskId]
    }));
  };

  const handleMove = (index: number, direction: "up" | "down") => {
    const newTasks = [...tasks];
    const targetIndex = direction === "up" ? index - 1 : index + 1;

    if (targetIndex < 0 || targetIndex >= newTasks.length) return;

    // Swap order
    const temp = newTasks[index];
    newTasks[index] = newTasks[targetIndex];
    newTasks[targetIndex] = temp;

    // Recalculate order index
    const updated = newTasks.map((t, idx) => ({ ...t, order: idx }));
    onReorderTasks(updated);
  };

  const handleSubtaskToggle = (task: Task, subtask: string) => {
    let completed = [...task.completedSubtasks];
    if (completed.includes(subtask)) {
      completed = completed.filter(s => s !== subtask);
    } else {
      completed.push(subtask);
    }
    onUpdateSubtasks(task.id, task.subtasks, completed);
  };

  const handleAddSubtask = (task: Task) => {
    const text = newSubtaskText[task.id]?.trim();
    if (!text) return;

    const updatedSubtasks = [...task.subtasks, text];
    onUpdateSubtasks(task.id, updatedSubtasks, task.completedSubtasks);
    setNewSubtaskText(prev => ({ ...prev, [task.id]: "" }));
  };

  // Compute visual urgency score (1-100) and color based on deadline & priority
  const getUrgencyMeter = (task: Task) => {
    const today = new Date();
    const taskDate = new Date(task.deadline);
    const msDiff = taskDate.getTime() - today.getTime();
    const daysDiff = Math.ceil(msDiff / (1000 * 60 * 60 * 24));

    let score = 50; // base score

    if (task.priority === "high") score += 25;
    if (task.priority === "low") score -= 15;

    if (daysDiff <= 0) score += 25; // due today or overdue
    else if (daysDiff === 1) score += 15;
    else if (daysDiff <= 3) score += 5;
    else score -= 15;

    score = Math.max(Math.min(score, 100), 10);

    let color = "bg-emerald-500";
    let text = "Optimized";
    if (score > 75) {
      color = "bg-red-500";
      text = "Critical Urgent";
    } else if (score > 45) {
      color = "bg-amber-400";
      text = "Moderate Attention";
    }

    return { score, color, text };
  };

  // Get sorted list of tasks
  const getSortedTasks = () => {
    const list = [...tasks];
    if (sortBy === "priority") {
      const priorityWeight = { high: 3, medium: 2, low: 1 };
      return list.sort((a, b) => priorityWeight[b.priority] - priorityWeight[a.priority]);
    }
    if (sortBy === "deadline") {
      return list.sort((a, b) => new Date(a.deadline).getTime() - new Date(b.deadline).getTime());
    }
    if (sortBy === "completed") {
      return list.sort((a, b) => (a.completed === b.completed ? 0 : a.completed ? 1 : -1));
    }
    // manual default
    return list.sort((a, b) => a.order - b.order);
  };

  const sortedTasks = getSortedTasks();

  return (
    <div className="flex flex-col gap-6 w-full">
      {/* ADD TASK HEADER FORM */}
      <div id="task-creation-card" className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm relative overflow-hidden">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-5 border-b border-slate-100 pb-4 gap-3">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-slate-50 rounded-xl border border-slate-100 text-slate-800">
              <ListTodo className="w-5 h-5 text-black" />
            </div>
            <div>
              <h2 className="font-semibold text-slate-900 text-base leading-none font-serif">Task Engine</h2>
              <span className="text-slate-400 text-xs mt-1 block font-mono">Create, sequence, and execute high impact actions</span>
            </div>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-auto">
            {onVoiceInputClick && (
              <button
                id="voice-transcribe-trigger-btn"
                onClick={onVoiceInputClick}
                className="px-3.5 py-1.5 bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-600 hover:text-slate-950 rounded-xl text-xs flex items-center gap-1.5 transition cursor-pointer font-sans"
              >
                <Sparkles className="w-3.5 h-3.5 text-black animate-pulse" /> Use Voice Input
              </button>
            )}

            {onAutoPrioritizeClick && (
              <button
                id="auto-prioritize-trigger-btn"
                onClick={onAutoPrioritizeClick}
                className="px-3.5 py-1.5 bg-[#000000] hover:bg-[#222222] text-white rounded-xl text-xs flex items-center gap-1.5 transition-colors cursor-pointer font-sans"
              >
                <Sparkles className="w-3.5 h-3.5 text-white" /> AI Priority Sort
              </button>
            )}
          </div>
        </div>

        {/* Manual Addition Form */}
        <form onSubmit={handleSubmit} className="flex flex-col gap-3">
          <div className="relative">
            <input
              id="manual-task-title-input"
              type="text"
              required
              placeholder="What is the high-impact deliverable?"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-black focus:bg-white font-sans transition-all duration-150"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Deadline Date Picker */}
            <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 hover:border-slate-350 transition">
              <Calendar className="w-3.5 h-3.5 text-slate-500" />
              <input
                id="manual-task-deadline-input"
                type="date"
                required
                value={deadline}
                onChange={(e) => setDeadline(e.target.value)}
                className="bg-transparent border-none text-[11px] text-slate-700 focus:outline-none focus:ring-0 w-24 font-sans cursor-pointer"
              />
            </div>

            {/* Priority Select */}
            <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 hover:border-slate-350 transition">
              <AlertCircle className="w-3.5 h-3.5 text-slate-500" />
              <select
                id="manual-task-priority-select"
                value={priority}
                onChange={(e) => setPriority(e.target.value as Priority)}
                className="bg-transparent border-none text-[11px] text-slate-650 focus:outline-none focus:ring-0 font-sans cursor-pointer pr-5"
              >
                <option value="low">Low Priority</option>
                <option value="medium">Medium Priority</option>
                <option value="high">High Priority</option>
              </select>
            </div>

            {/* Estimated Minutes Input */}
            <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 hover:border-slate-350 transition">
              <Clock className="w-3.5 h-3.5 text-slate-500" />
              <input
                id="manual-task-minutes-input"
                type="number"
                placeholder="Mins"
                title="Estimated duration in minutes"
                min={5}
                max={480}
                value={estimatedMinutes}
                onChange={(e) => setEstimatedMinutes(Number(e.target.value) || 30)}
                className="bg-transparent border-none text-[11px] text-slate-700 focus:outline-none focus:ring-0 w-12 font-sans"
              />
              <span className="text-[10px] text-slate-400 font-mono">mins</span>
            </div>

            {/* Category Select */}
            <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 hover:border-slate-350 transition">
              <span className="text-[10px] font-mono text-slate-400 uppercase tracking-wider">Cat:</span>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="bg-transparent border-none text-[11px] text-slate-650 focus:outline-none focus:ring-0 font-sans cursor-pointer pr-5"
              >
                <option value="Work">Work</option>
                <option value="Personal">Personal</option>
                <option value="Education">Education</option>
                <option value="Health">Health</option>
              </select>
            </div>

            {/* Deadline Time Picker (Optional) */}
            <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 hover:border-slate-350 transition">
              <Clock className="w-3.5 h-3.5 text-slate-500" />
              <span className="text-[10px] text-slate-400 font-mono">Time:</span>
              <input
                id="manual-task-deadlinetime-input"
                type="time"
                value={deadlineTime}
                onChange={(e) => {
                  setDeadlineTime(e.target.value);
                  if (e.target.value && !showAlarmConfig) {
                    setShowAlarmConfig(true);
                  }
                }}
                className="bg-transparent border-none text-[11px] text-slate-700 focus:outline-none focus:ring-0 w-20 font-sans cursor-pointer"
                title="Optional: set specific deadline time for alarms"
              />
            </div>

            {/* Submit Button */}
            <button
              id="submit-manual-task-btn"
              type="submit"
              className="ml-auto px-4 py-2 bg-[#000000] hover:bg-[#222222] text-white rounded-xl text-[11px] flex items-center gap-1.5 font-semibold transition cursor-pointer active:scale-95 shadow-sm"
            >
              <Plus className="w-3.5 h-3.5" /> Add Task
            </button>
          </div>

          {/* Optional Alarm & Reminder Setup Panel */}
          {deadlineTime && (
            <div className="bg-slate-50 border border-slate-200 rounded-2xl p-3.5 mt-2 flex flex-col gap-2.5 animate-fade-in">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5 text-xs text-slate-700 font-semibold font-serif">
                  <Bell className="w-3.5 h-3.5 text-[#4F46E5] animate-bounce" />
                  <span>Configure Specific Deadline Alarm</span>
                </div>
                <button
                  type="button"
                  onClick={() => setShowAlarmConfig(!showAlarmConfig)}
                  className="text-[10px] font-mono text-slate-500 hover:text-black uppercase cursor-pointer underline"
                >
                  {showAlarmConfig ? "Hide details" : "Show options"}
                </button>
              </div>

              {showAlarmConfig && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-1 border-t border-slate-200/60 pt-2.5">
                  <div>
                    <label className="block text-[9px] font-mono font-bold uppercase tracking-wider text-slate-400 mb-1">
                      Trigger Alarm Offset
                    </label>
                    <select
                      value={reminderOffset}
                      onChange={(e) => setReminderOffset(Number(e.target.value))}
                      className="w-full bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs text-slate-700 focus:outline-none"
                    >
                      <option value="0">At exact deadline time</option>
                      <option value="5">5 minutes before</option>
                      <option value="15">15 minutes before</option>
                      <option value="30">30 minutes before</option>
                      <option value="60">1 hour before</option>
                      <option value="120">2 hours before</option>
                    </select>
                  </div>

                  <div className="flex flex-col justify-end">
                    <label className="flex items-center gap-2 cursor-pointer py-1 select-none">
                      <input
                        type="checkbox"
                        checked={repetitiveSnooze}
                        onChange={(e) => setRepetitiveSnooze(e.target.checked)}
                        className="rounded border-slate-300 text-black focus:ring-0 cursor-pointer"
                      />
                      <span className="text-[11px] font-sans font-medium text-slate-700">
                        Enable Repetitive Snooze Alert
                      </span>
                    </label>

                    {repetitiveSnooze && (
                      <div className="flex items-center gap-1.5 mt-1.5 pl-5">
                        <span className="text-[10px] font-mono text-slate-450">Repeat every:</span>
                        <select
                          value={snoozeInterval}
                          onChange={(e) => setSnoozeInterval(Number(e.target.value))}
                          className="bg-white border border-slate-200 rounded-lg px-1.5 py-0.5 text-[10px] text-slate-700 focus:outline-none"
                        >
                          <option value="1">1 minute</option>
                          <option value="2">2 minutes</option>
                          <option value="5">5 minutes</option>
                          <option value="10">10 minutes</option>
                          <option value="15">15 minutes</option>
                          <option value="30">30 minutes</option>
                        </select>
                      </div>
                    )}
                  </div>

                  {/* Diagnostic Test Alarm buttons */}
                  <div className="md:col-span-2 mt-2 pt-2.5 border-t border-slate-200/60 flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        playSingleDingDong(0.6);
                      }}
                      className="px-2.5 py-1.5 bg-slate-100 hover:bg-slate-250 text-slate-700 text-[10px] rounded-lg font-medium transition flex items-center gap-1.5 cursor-pointer"
                      title="Test a single chime strike of the alarm bell"
                    >
                      <Volume2 className="w-3.5 h-3.5 text-indigo-500" />
                      Test Alarm Sound Only
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const d = new Date(Date.now() - 65 * 1000); // 65 seconds in past
                        const hours = String(d.getHours()).padStart(2, "0");
                        const mins = String(d.getMinutes()).padStart(2, "0");
                        onAddTask({
                          title: "⏰ Alarm Sound & Popup System Check",
                          deadline: d.toISOString().split("T")[0],
                          deadlineTime: `${hours}:${mins}`,
                          priority: "high",
                          category: "Work",
                          estimatedMinutes: 5,
                          subtasks: ["Review alarm sound", "Confirm popup renders"],
                          reminderOffsetMinutes: 0,
                          alarmDismissed: false
                        });
                      }}
                      className="px-2.5 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-[#4F46E5] text-[10px] rounded-lg font-medium transition flex items-center gap-1.5 cursor-pointer border border-indigo-150"
                      title="Creates a task scheduled in the past to trigger the continuous alarm and full screen notification modal immediately!"
                    >
                      <Bell className="w-3.5 h-3.5 text-indigo-500" />
                      Test Full Alarm & Popup Flow
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </form>
      </div>

      {/* TASK LIST PANEL */}
      <div id="tasks-list-panel" className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm">
        <div className="flex items-center justify-between mb-5 border-b border-slate-100 pb-4">
          <div className="text-slate-800 text-xs font-mono font-semibold">
            Active Focus Queue ({tasks.filter(t => !t.completed).length} items)
          </div>

          {/* Sorters */}
          <div className="flex gap-1 bg-slate-50 p-1 rounded-lg border border-slate-200 text-[10px] font-mono">
            <button
              id="sort-manual-btn"
              onClick={() => setSortBy("manual")}
              className={`px-2 py-1 rounded transition cursor-pointer ${sortBy === "manual" ? "bg-white text-slate-900 shadow-xs font-medium" : "text-slate-500 hover:text-slate-800"}`}
            >
              Sequence
            </button>
            <button
              id="sort-priority-btn"
              onClick={() => setSortBy("priority")}
              className={`px-2 py-1 rounded transition cursor-pointer ${sortBy === "priority" ? "bg-white text-slate-900 shadow-xs font-medium" : "text-slate-500 hover:text-slate-800"}`}
            >
              Priority
            </button>
            <button
              id="sort-deadline-btn"
              onClick={() => setSortBy("deadline")}
              className={`px-2 py-1 rounded transition cursor-pointer ${sortBy === "deadline" ? "bg-white text-slate-900 shadow-xs font-medium" : "text-slate-500 hover:text-slate-800"}`}
            >
              Deadline
            </button>
          </div>
        </div>

        {/* List render */}
        <div className="space-y-3.5 max-h-[500px] overflow-y-auto pr-1">
          {sortedTasks.length === 0 ? (
            <div className="text-center py-16 text-slate-400 text-xs font-sans italic">
              Your focus queue is completely optimized! Add tasks to start planning.
            </div>
          ) : (
            sortedTasks.map((task, index) => {
              const { score, color, text } = getUrgencyMeter(task);
              const isExpanded = !!expandedTaskIds[task.id];

              let priorityBorder = "border-l-indigo-400";
              let priorityBg = "bg-white";
              if (!task.completed) {
                if (task.priority === "high") {
                  priorityBorder = "border-l-red-500";
                  priorityBg = "bg-red-50/5";
                } else if (task.priority === "medium") {
                  priorityBorder = "border-l-amber-500";
                  priorityBg = "bg-amber-50/5";
                } else {
                  priorityBorder = "border-l-emerald-500";
                  priorityBg = "bg-emerald-50/5";
                }
              } else {
                priorityBorder = "border-l-slate-300";
                priorityBg = "bg-slate-50/60";
              }

              return (
                <div
                  key={task.id}
                  className={`border border-l-4 rounded-xl hover:shadow-sm transition-all duration-150 ${priorityBorder} ${priorityBg} ${
                    task.completed ? "opacity-50 border-slate-200" : "border-slate-150"
                  }`}
                >
                  {/* Task Card Header Area */}
                  <div className="p-4 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3.5 min-w-0 flex-1">
                      {/* Completion check */}
                      <button
                        id={`complete-task-${task.id}`}
                        onClick={() => onToggleComplete(task.id)}
                        className={`w-5 h-5 rounded-md border flex items-center justify-center transition shrink-0 cursor-pointer ${
                          task.completed
                            ? "bg-slate-900 border-slate-900 text-white shadow-xs"
                            : "border-slate-300 hover:border-black bg-white"
                        }`}
                      >
                        {task.completed && <CheckSquare className="w-4 h-4" />}
                      </button>

                      <div className="min-w-0 flex-1">
                        <h4 className={`text-sm font-semibold font-sans transition-all duration-150 truncate ${
                          task.completed ? "text-slate-400 line-through" : "text-slate-900"
                        }`}>
                          {task.title}
                        </h4>

                        {/* Sub-details horizontal list */}
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 mt-2 text-[10px] text-slate-500 font-sans">
                          {/* Priority badge */}
                          <span className={`text-[8px] font-mono px-2 py-0.5 rounded uppercase border tracking-wider font-bold ${
                            task.priority === "high" 
                              ? "bg-red-50 text-red-600 border-red-200" 
                              : task.priority === "medium"
                                ? "bg-amber-50 text-amber-700 border-amber-200"
                                : "bg-emerald-50 text-emerald-700 border-emerald-200"
                          }`}>
                            {task.priority}
                          </span>

                          {/* Category */}
                          <span className="text-[9px] text-slate-450 bg-slate-50 border border-slate-200 px-1.5 py-0.5 rounded font-mono uppercase">
                            {task.category}
                          </span>

                          {/* Deadline Date & Time */}
                          <span className="flex items-center gap-1.5 text-slate-600 bg-slate-50 border border-slate-200 px-2 py-0.5 rounded font-medium">
                            <Calendar className="w-3 h-3 text-slate-500" />
                            <span>{task.deadline ? new Date(task.deadline).toLocaleDateString() : 'No date'}</span>
                            {task.deadlineTime && (
                              <span className="font-semibold text-slate-900 border-l border-slate-200 pl-1.5">@{task.deadlineTime}</span>
                            )}
                          </span>

                          {/* Alarm configuration indicator */}
                          {task.deadlineTime && (
                            <span className="flex items-center gap-1 text-[#4F46E5] font-semibold bg-indigo-50 border border-indigo-150 rounded px-1.5 py-0.5 text-[9px] font-mono animate-pulse">
                              <Bell className="w-2.5 h-2.5" />
                              <span>
                                Alarm: {task.reminderOffsetMinutes === 0 ? "Exact" : `${task.reminderOffsetMinutes}m before`}
                                {task.repetitiveSnoozeEnabled ? ` (repeats ${task.repetitiveSnoozeIntervalMinutes}m)` : ""}
                              </span>
                            </span>
                          )}

                          {/* Duration */}
                          <span className="flex items-center gap-1 text-slate-400 font-medium">
                            <Clock className="w-3 h-3 text-slate-400" />
                            {task.estimatedMinutes}m
                          </span>

                          {/* AI Slot */}
                          {task.aiSuggestedSlot && (
                            <span className="flex items-center gap-1 text-black font-semibold bg-slate-50 border border-slate-200 rounded px-1.5 py-0.5 text-[9px] font-mono animate-fade-in">
                              <Sparkles className="w-3 h-3 text-black shrink-0 animate-pulse" />
                              {task.aiSuggestedSlot}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Right utilities & Urgency indicator */}
                    <div className="flex items-center gap-2 shrink-0">
                      {/* Quiet Urgency Status Badge */}
                      {!task.completed && (
                        <div className="shrink-0 mr-1.5">
                          {score > 75 ? (
                            <span className="text-[8px] font-mono font-bold tracking-wider text-red-600 bg-red-50 border border-red-150 px-2 py-1 rounded-lg uppercase">Urgent</span>
                          ) : score > 45 ? (
                            <span className="text-[8px] font-mono font-bold tracking-wider text-amber-600 bg-amber-50 border border-amber-150 px-2 py-1 rounded-lg uppercase">Moderate</span>
                          ) : (
                            <span className="text-[8px] font-mono font-bold tracking-wider text-emerald-600 bg-emerald-50 border border-emerald-150 px-2 py-1 rounded-lg uppercase">Optimal</span>
                          )}
                        </div>
                      )}

                      {/* Manual sorting arrows (Only when manual sort is on) */}
                      {sortBy === "manual" && !task.completed && (
                        <div className="flex items-center gap-0.5 bg-slate-50 border border-slate-150 rounded-lg p-0.5">
                          <button
                            id={`move-up-task-${task.id}`}
                            onClick={() => handleMove(index, "up")}
                            disabled={index === 0}
                            className="p-1 hover:text-slate-950 text-slate-400 hover:bg-white rounded disabled:opacity-20 transition cursor-pointer"
                            title="Move Up"
                          >
                            <ArrowUp className="w-3 h-3" />
                          </button>
                          <button
                            id={`move-down-task-${task.id}`}
                            onClick={() => handleMove(index, "down")}
                            disabled={index === tasks.length - 1}
                            className="p-1 hover:text-slate-950 text-slate-400 hover:bg-white rounded disabled:opacity-20 transition cursor-pointer"
                            title="Move Down"
                          >
                            <ArrowDown className="w-3 h-3" />
                          </button>
                        </div>
                      )}

                      {/* Expand toggle */}
                      <button
                        id={`expand-task-${task.id}`}
                        onClick={() => toggleExpand(task.id)}
                        className={`p-1.5 text-slate-400 hover:text-slate-800 hover:bg-slate-50 border rounded-lg transition-all cursor-pointer ${
                          isExpanded ? "bg-slate-100 border-slate-200 text-slate-800" : "border-transparent"
                        }`}
                        title="Toggle subtasks"
                      >
                        {isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                      </button>

                      {/* Delete */}
                      <button
                        id={`delete-task-${task.id}`}
                        onClick={() => onDeleteTask(task.id)}
                        className="p-1.5 text-slate-400 hover:text-red-500 hover:bg-red-50/50 border border-transparent hover:border-red-100 rounded-lg transition-all cursor-pointer"
                        title="Delete task"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Expanded Subtask Section */}
                  <AnimatePresence>
                    {isExpanded && (
                      <div className="border-t border-slate-100 bg-slate-50/50 p-4 rounded-b-xl space-y-3">
                        <div className="text-xs font-mono text-slate-800 font-semibold flex items-center gap-1">
                          <Sparkles className="w-3 h-3 text-slate-700" /> Subtask Action Breakdown
                        </div>

                        <div className="space-y-2">
                          {task.subtasks.map((sub, sIdx) => {
                            const isSubCompleted = task.completedSubtasks.includes(sub);
                            return (
                              <div key={sIdx} className="flex items-center gap-2.5">
                                <button
                                  id={`toggle-subtask-${task.id}-${sIdx}`}
                                  onClick={() => handleSubtaskToggle(task, sub)}
                                  className={`w-4 h-4 rounded border flex items-center justify-center cursor-pointer transition ${
                                    isSubCompleted 
                                      ? "bg-[#000000] border-[#000000] text-white" 
                                      : "border-slate-300 hover:border-black"
                                  }`}
                                >
                                  {isSubCompleted && <CheckCircle2 className="w-3 h-3" />}
                                </button>
                                <span className={`text-xs font-sans ${
                                  isSubCompleted ? "text-slate-400 line-through" : "text-slate-700 font-medium"
                                }`}>
                                  {sub}
                                </span>
                              </div>
                            );
                          })}
                        </div>

                        {/* Add subtask */}
                        <div className="flex gap-2 pt-2">
                          <input
                            id={`new-subtask-input-${task.id}`}
                            type="text"
                            placeholder="Add action step..."
                            value={newSubtaskText[task.id] || ""}
                            onChange={(e) => setNewSubtaskText(prev => ({ ...prev, [task.id]: e.target.value }))}
                            className="flex-1 bg-white border border-slate-200 rounded-lg px-2.5 py-1 text-xs text-slate-700 focus:outline-none focus:ring-1 focus:ring-black font-sans"
                          />
                          <button
                            id={`add-subtask-btn-${task.id}`}
                            onClick={() => handleAddSubtask(task)}
                            className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-650 rounded-lg text-xs font-semibold cursor-pointer border border-slate-200 shadow-3xs"
                          >
                            Add Step
                          </button>
                        </div>
                      </div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
