import React, { useState, useEffect, useRef } from "react";
import { 
  Sparkles, ListTodo, Calendar, Bot, Shield, Flame, 
  TrendingUp, Award, Bell, Clock, Mic, AlertTriangle, 
  Terminal, Play, HelpCircle, ChevronRight, CheckCircle2, RefreshCw, Volume2,
  LogOut
} from "lucide-react";
import { Task, Goal, Habit, ChatMessage, SmartNudge, ChatSession } from "./types";
import TaskDashboard from "./components/TaskDashboard";
import PomodoroTimer from "./components/PomodoroTimer";
import GoalTracker from "./components/GoalTracker";
import InsightsDashboard from "./components/InsightsDashboard";
import AIChatBubble from "./components/AIChatBubble";
import AIAssistantOutputColumn from "./components/AIAssistantOutputColumn";
import VoiceInput from "./components/VoiceInput";
import { getSmartNudge } from "./utils/api";
import { startContinuousAlarm } from "./utils/soundHelper";
import { motion, AnimatePresence } from "motion/react";
import { VideoBackground } from "./components/VideoBackground";
import { KairosLogoIcon, KairosLogoHorizontal, KairosLogoFull } from "./components/KairosLogo";

import AuthPage from "./components/AuthPage";
import { auth } from "./lib/firebase";

// Default seed data for immediate visualization
const initialTasks: Task[] = [
  {
    id: "task-1",
    title: "Finalize Kairos Core System Architecture",
    deadline: new Date().toISOString().split("T")[0], // Due Today
    priority: "high",
    estimatedMinutes: 90,
    completed: false,
    category: "Work",
    subtasks: ["Design backend AI proxies", "Formulate React dashboard state", "Configure Web Speech API handlers"],
    completedSubtasks: ["Design backend AI proxies"],
    aiSuggestedSlot: "09:30 - 11:00",
    order: 0
  },
  {
    id: "task-2",
    title: "Complete Chemistry Slide Revisions",
    deadline: new Date(Date.now() + 86400000).toISOString().split("T")[0], // Due Tomorrow
    priority: "medium",
    estimatedMinutes: 45,
    completed: false,
    category: "Education",
    subtasks: ["Illustrate molecular pathways", "Proofread reaction balanced tables"],
    completedSubtasks: [],
    aiSuggestedSlot: "14:00 - 14:45",
    order: 1
  },
  {
    id: "task-3",
    title: "Polishing Kairos Typography & Color Palette",
    deadline: new Date(Date.now() + 86400000 * 2).toISOString().split("T")[0], // 2 Days out
    priority: "low",
    estimatedMinutes: 30,
    completed: false,
    category: "Personal",
    subtasks: ["Integrate Inter & Space Grotesk fonts", "Validate WCAG contrast scores"],
    completedSubtasks: ["Integrate Inter & Space Grotesk fonts"],
    aiSuggestedSlot: "16:00 - 16:30",
    order: 2
  }
];

const initialGoals: Goal[] = [
  { id: "goal-1", title: "Complete 4 Deep Focus blocks", targetCount: 4, currentCount: 2, completed: false, category: "Work" },
  { id: "goal-2", title: "Review 10 research papers", targetCount: 10, currentCount: 6, completed: false, category: "Study" }
];

const initialHabits: Habit[] = [
  { id: "habit-1", title: "Diaphragmatic loop breathing", streak: 5, lastCheckedIn: new Date(Date.now() - 86400000).toISOString().split("T")[0], history: [] },
  { id: "habit-2", title: "20-minute morning workout", streak: 3, lastCheckedIn: new Date(Date.now() - 86400000).toISOString().split("T")[0], history: [] },
  { id: "habit-3", title: "Write daily micro-journal", streak: 1, lastCheckedIn: "", history: [] }
];

export default function App() {
  // Authentication & Security States
  const [user, setUser] = useState<{ email?: string; phone?: string; provider: string; name: string } | null>(() => {
    const saved = localStorage.getItem("kairos_auth_user");
    return saved ? JSON.parse(saved) : null;
  });

  // Sync Data to Secure Server Profile
  const syncToServer = async (
    currentUser: typeof user,
    updatedTasks: Task[],
    updatedGoals: Goal[],
    updatedHabits: Habit[],
    updatedSessions: ChatSession[]
  ) => {
    if (!currentUser) return;
    const identifier = currentUser.email || currentUser.phone || `local_${currentUser.name.replace(/\s+/g, "_").toLowerCase()}`;
    if (!identifier) return;

    try {
      await fetch("/api/user/save-data", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          identifier,
          data: {
            tasks: updatedTasks,
            goals: updatedGoals,
            habits: updatedHabits,
            chat_sessions: updatedSessions
          }
        })
      });
    } catch (e) {
      console.error("Failed to sync workspace to secure server:", e);
    }
  };

  const handleLoginSuccess = (
    userData: { email?: string; phone?: string; provider: string; name: string },
    serverData?: { tasks?: Task[]; goals?: Goal[]; habits?: Habit[]; chat_sessions?: ChatSession[] }
  ) => {
    setUser(userData);
    localStorage.setItem("kairos_auth_user", JSON.stringify(userData));

    if (serverData) {
      if (Array.isArray(serverData.tasks) && serverData.tasks.length > 0) {
        setTasks(serverData.tasks);
        localStorage.setItem("kairos_tasks", JSON.stringify(serverData.tasks));
      }
      if (Array.isArray(serverData.goals) && serverData.goals.length > 0) {
        setGoals(serverData.goals);
        localStorage.setItem("kairos_goals", JSON.stringify(serverData.goals));
      }
      if (Array.isArray(serverData.habits) && serverData.habits.length > 0) {
        setHabits(serverData.habits);
        localStorage.setItem("kairos_habits", JSON.stringify(serverData.habits));
      }
      if (Array.isArray(serverData.chat_sessions) && serverData.chat_sessions.length > 0) {
        setSessions(serverData.chat_sessions);
        localStorage.setItem("kairos_chat_sessions", JSON.stringify(serverData.chat_sessions));
        if (serverData.chat_sessions[0]) {
          setActiveSessionId(serverData.chat_sessions[0].id);
        }
      }
    } else {
      // Sync current local state up to start their profile
      syncToServer(userData, tasks, goals, habits, sessions);
    }
  };

  const handleLogout = () => {
    auth.signOut().catch((e) => console.error("Firebase signout failed:", e));
    setUser(null);
    localStorage.removeItem("kairos_auth_user");
    setCurrentView("landing");
  };

  // Navigation Routing State
  const [currentView, setCurrentView] = useState<"landing" | "dashboard" | "chat" | "focus" | "goals" | "insights">("landing");
  const [initialChatForm, setInitialChatForm] = useState<"exam_plan" | "timetable" | "general_qa" | null>(null);

  const handleOpenChatAndForm = (formType: "exam_plan" | "timetable" | "general_qa") => {
    setInitialChatForm(formType);
    setCurrentView("chat");
  };

  // Core Data State
  const [tasks, setTasks] = useState<Task[]>([]);
  const [goals, setGoals] = useState<Goal[]>([]);
  const [habits, setHabits] = useState<Habit[]>([]);

  // UI state
  const [isVoiceInputOpen, setIsVoiceInputOpen] = useState(false);
  const [activeNotification, setActiveNotification] = useState<string | null>(null);
  const [notificationsList, setNotificationsList] = useState<SmartNudge[]>([]);
  const [activePomodoroTaskId, setActivePomodoroTaskId] = useState<string>("");

  // Real-time alarm notification system states
  const [ringingTasks, setRingingTasks] = useState<Task[]>([]);
  const stopAlarmSoundRef = useRef<(() => void) | null>(null);

  // Load and sync sessions state
  const [sessions, setSessions] = useState<ChatSession[]>(() => {
    const saved = localStorage.getItem("kairos_chat_sessions");
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      } catch (e) {
        console.error("Failed to parse chat sessions", e);
      }
    }
    const defaultSession: ChatSession = {
      id: "default-session-id",
      title: "New Planning Session",
      createdAt: new Date().toLocaleString(),
      messages: [
        {
          id: "welcome",
          role: "model",
          text: "Hello! I am **Kairos**, your executive planning assistant. Tell me what's on your mind today — you can ask me to **create an hour-by-hour exam study plan**, **generate a smart weekly timetable**, or **answer any academic question (just like Gemini)**!",
          timestamp: new Date().toLocaleTimeString()
        }
      ]
    };
    return [defaultSession];
  });

  const [activeSessionId, setActiveSessionId] = useState<string>(() => {
    return sessions[0]?.id || "default-session-id";
  });

  useEffect(() => {
    localStorage.setItem("kairos_chat_sessions", JSON.stringify(sessions));
    if (user) {
      syncToServer(user, tasks, goals, habits, sessions);
    }
  }, [sessions]);

  // Load and save state from localStorage
  useEffect(() => {
    const savedTasks = localStorage.getItem("kairos_tasks");
    const savedGoals = localStorage.getItem("kairos_goals");
    const savedHabits = localStorage.getItem("kairos_habits");

    if (savedTasks) setTasks(JSON.parse(savedTasks));
    else {
      setTasks(initialTasks);
      localStorage.setItem("kairos_tasks", JSON.stringify(initialTasks));
    }

    if (savedGoals) setGoals(JSON.parse(savedGoals));
    else {
      setGoals(initialGoals);
      localStorage.setItem("kairos_goals", JSON.stringify(initialGoals));
    }

    if (savedHabits) setHabits(JSON.parse(savedHabits));
    else {
      setHabits(initialHabits);
      localStorage.setItem("kairos_habits", JSON.stringify(initialHabits));
    }
  }, []);

  // Fetch remote synchronized server state when user changes
  useEffect(() => {
    const fetchLatestServerData = async () => {
      if (!user) return;
      const identifier = user.email || user.phone || `local_${user.name.replace(/\s+/g, "_").toLowerCase()}`;
      if (!identifier) return;

      try {
        const response = await fetch("/api/user/load-data", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ identifier })
        });
        const resData = await response.json();
        if (response.ok && resData.success && resData.data) {
          const sData = resData.data;
          if (Array.isArray(sData.tasks)) {
            setTasks(sData.tasks);
            localStorage.setItem("kairos_tasks", JSON.stringify(sData.tasks));
          }
          if (Array.isArray(sData.goals)) {
            setGoals(sData.goals);
            localStorage.setItem("kairos_goals", JSON.stringify(sData.goals));
          }
          if (Array.isArray(sData.habits)) {
            setHabits(sData.habits);
            localStorage.setItem("kairos_habits", JSON.stringify(sData.habits));
          }
          if (Array.isArray(sData.chat_sessions) && sData.chat_sessions.length > 0) {
            setSessions(sData.chat_sessions);
            localStorage.setItem("kairos_chat_sessions", JSON.stringify(sData.chat_sessions));
          }
        }
      } catch (e) {
        console.error("Failed to load synced server data on mount:", e);
      }
    };

    fetchLatestServerData();
  }, [user]);

  // Sync to local storage and server
  const syncTasks = (updated: Task[]) => {
    setTasks(updated);
    localStorage.setItem("kairos_tasks", JSON.stringify(updated));
    syncToServer(user, updated, goals, habits, sessions);
  };

  const syncGoals = (updated: Goal[]) => {
    setGoals(updated);
    localStorage.setItem("kairos_goals", JSON.stringify(updated));
    syncToServer(user, tasks, updated, habits, sessions);
  };

  const syncHabits = (updated: Habit[]) => {
    setHabits(updated);
    localStorage.setItem("kairos_habits", JSON.stringify(updated));
    syncToServer(user, tasks, goals, updated, sessions);
  };

  // 1. Alarm Audio Playback Manager
  useEffect(() => {
    if (ringingTasks.length > 0) {
      if (!stopAlarmSoundRef.current) {
        stopAlarmSoundRef.current = startContinuousAlarm(0.85);
      }
    } else {
      if (stopAlarmSoundRef.current) {
        stopAlarmSoundRef.current();
        stopAlarmSoundRef.current = null;
      }
    }
    return () => {
      if (stopAlarmSoundRef.current) {
        stopAlarmSoundRef.current();
        stopAlarmSoundRef.current = null;
      }
    };
  }, [ringingTasks]);

  // 2. Real-time Alarm Polling Checker (every 3 seconds for snappy responsiveness)
  useEffect(() => {
    const checkInterval = setInterval(() => {
      const now = new Date();
      const nowTime = now.getTime();

      setTasks(prevTasks => {
        if (!prevTasks || prevTasks.length === 0) return prevTasks;
        
        let updated = [...prevTasks];
        let hasChanges = false;
        let triggeredList: Task[] = [];

        updated = updated.map(task => {
          // If task completed, bypass
          if (task.completed || !task.deadline) {
            return task;
          }

          // Parse deadline datetime in local timezone
          // task.deadline: YYYY-MM-DD, task.deadlineTime: HH:MM (fallback to 18:00 if not specified)
          const [hours, minutes] = (task.deadlineTime || "18:00").split(":").map(Number);
          const deadlineDate = new Date(task.deadline);
          // Set specific time
          deadlineDate.setHours(hours, minutes, 0, 0);
          const deadlineDateTime = deadlineDate.getTime();

          if (isNaN(deadlineDateTime)) {
            return task;
          }

          // 1. Check for approaching deadline alerts (1 hour and 2 hours left)
          const diffMs = deadlineDateTime - nowTime;
          const diffHrs = diffMs / (1000 * 60 * 60);

          let isApproachingAlertDue = false;
          let hoursLeft: number | undefined = undefined;

          if (diffHrs > 0 && diffHrs <= 2) {
            if (diffHrs <= 1) {
              if (!task.approachingAlert1HrTriggered) {
                isApproachingAlertDue = true;
                hoursLeft = 1;
              }
            } else {
              if (!task.approachingAlert2HrTriggered) {
                isApproachingAlertDue = true;
                hoursLeft = 2;
              }
            }
          }

          if (isApproachingAlertDue && hoursLeft !== undefined) {
            const updatedTask: Task = {
              ...task,
              approachingAlert1HrTriggered: hoursLeft === 1 ? true : task.approachingAlert1HrTriggered,
              approachingAlert2HrTriggered: hoursLeft === 2 ? true : task.approachingAlert2HrTriggered,
              isApproachingAlert: true,
              approachingHoursLeft: hoursLeft
            };
            triggeredList.push(updatedTask);
            hasChanges = true;
            return updatedTask;
          }

          // 2. Standard Alarm Check
          if (task.alarmDismissed || !task.deadlineTime) {
            return task;
          }

          // Calculate offset in milliseconds
          const offsetMs = (task.reminderOffsetMinutes || 0) * 60 * 1000;
          const triggerTime = deadlineDateTime - offsetMs;

          let isAlarmDue = false;

          if (task.alarmSnoozeTime) {
            // Check if snooze time has elapsed
            const snoozeMs = new Date(task.alarmSnoozeTime).getTime();
            if (nowTime >= snoozeMs) {
              isAlarmDue = true;
            }
          } else {
            // Check if initial alarm trigger time has elapsed, and it hasn't fired yet
            if (nowTime >= triggerTime && !task.alarmLastTriggeredAt) {
              isAlarmDue = true;
            }
          }

          if (isAlarmDue) {
            const updatedTask: Task = {
              ...task,
              isApproachingAlert: false,
              alarmLastTriggeredAt: now.toISOString(),
              alarmSnoozeTime: undefined // Clear current snooze so it doesn't immediately double-trigger
            };
            triggeredList.push(updatedTask);
            hasChanges = true;
            return updatedTask;
          }

          return task;
        });

        // Add to active ringing list
        if (triggeredList.length > 0) {
          setRingingTasks(currentRinging => {
            const existingIds = new Set(currentRinging.map(r => r.id));
            const freshRingings = triggeredList.filter(t => !existingIds.has(t.id));
            if (freshRingings.length > 0) {
              return [...currentRinging, ...freshRingings];
            }
            return currentRinging;
          });
        }

        if (hasChanges) {
          localStorage.setItem("kairos_tasks", JSON.stringify(updated));
          return updated;
        }

        return prevTasks;
      });
    }, 3000);

    return () => clearInterval(checkInterval);
  }, [ringingTasks]);

  // 3. Alarm Actions: Snooze, Dismiss, or Complete
  const handleSnoozeAlarm = (taskId: string, snoozeMinutes: number) => {
    const now = new Date();
    const nextSnoozeIso = new Date(now.getTime() + snoozeMinutes * 60 * 1000).toISOString();

    const updated = tasks.map(t => {
      if (t.id === taskId) {
        return {
          ...t,
          alarmSnoozeTime: nextSnoozeIso,
          alarmDismissed: false
        };
      }
      return t;
    });

    syncTasks(updated);
    // Remove from active ringing popups
    setRingingTasks(prev => prev.filter(rt => rt.id !== taskId));
  };

  const handleDismissAlarm = (taskId: string, forceStopAllRepetitive: boolean = false) => {
    const now = new Date();
    const updated = tasks.map(t => {
      if (t.id === taskId) {
        if (t.repetitiveSnoozeEnabled && !forceStopAllRepetitive) {
          // Alarm is silenced for now, but scheduled to repeat based on interval
          const repeatInterval = t.repetitiveSnoozeIntervalMinutes || 5;
          const nextSnoozeIso = new Date(now.getTime() + repeatInterval * 60 * 1000).toISOString();
          return {
            ...t,
            alarmSnoozeTime: nextSnoozeIso,
            alarmDismissed: false
          };
        } else {
          // Permanently turn off alarm for this task
          return {
            ...t,
            alarmDismissed: true,
            alarmSnoozeTime: undefined
          };
        }
      }
      return t;
    });

    syncTasks(updated);
    setRingingTasks(prev => prev.filter(rt => rt.id !== taskId));
  };

  const handleCompleteRingingTask = (taskId: string) => {
    const updated = tasks.map(t => {
      if (t.id === taskId) {
        return {
          ...t,
          completed: true,
          completedAt: new Date().toISOString(),
          alarmDismissed: true,
          alarmSnoozeTime: undefined
        };
      }
      return t;
    });

    syncTasks(updated);
    setRingingTasks(prev => prev.filter(rt => rt.id !== taskId));
  };

  // CHECKOVERLOADS AND AUTO-REARRANGE AGENTIC LOGIC
  const checkPlannerOverloadAndAlerts = (allTasks: Task[]) => {
    const pending = allTasks.filter(t => !t.completed);
    
    // 1. Check overloaded hours (e.g. sum of estimated minutes today > 3.5 hours / 210 mins)
    const todayStr = new Date().toISOString().split("T")[0];
    const todayTasks = pending.filter(t => t.deadline === todayStr);
    const todayMinutes = todayTasks.reduce((acc, curr) => acc + curr.estimatedMinutes, 0);

    if (todayMinutes > 210) {
      triggerAgentToast(
        "⚠️ Planner Overload Detected!",
        `You have over 3.5 hours (${todayMinutes} mins) scheduled for today. Let's ask Kairos to re-plan or push low-priority tasks back.`
      );
    }
  };

  const triggerAgentToast = (title: string, message: string) => {
    setActiveNotification(`${title}: ${message}`);
    setTimeout(() => {
      setActiveNotification(null);
    }, 8500);
  };

  // 1. ADD TASK WITH AGENT ACTIONS
  const handleAddTask = (newTaskData: Partial<Task>) => {
    const freshTask: Task = {
      id: Math.random().toString(36).substring(2, 9),
      title: newTaskData.title || "New Task",
      deadline: newTaskData.deadline || new Date().toISOString().split("T")[0],
      priority: newTaskData.priority || "medium",
      estimatedMinutes: newTaskData.estimatedMinutes || 30,
      completed: false,
      category: newTaskData.category || "Work",
      subtasks: newTaskData.subtasks || ["Create draft outline", "Polish content"],
      completedSubtasks: [],
      aiSuggestedSlot: newTaskData.aiSuggestedSlot || "13:00 - 13:45",
      order: tasks.length
    };

    let updatedTasks = [...tasks, freshTask];

    // Agentic reschedule trigger: If high priority task added, push low priority tasks forward
    if (freshTask.priority === "high") {
      let rescheduledCount = 0;
      updatedTasks = updatedTasks.map(t => {
        if (t.id !== freshTask.id && t.priority === "low" && t.deadline === freshTask.deadline) {
          // Reschedule by pushing deadline 1 day forward
          rescheduledCount++;
          const nextDay = new Date(new Date(t.deadline).getTime() + 86400000).toISOString().split("T")[0];
          return {
            ...t,
            deadline: nextDay,
            aiSuggestedSlot: "16:00 - 17:00 (Rescheduled by Kairos)"
          };
        }
        return t;
      });

      if (rescheduledCount > 0) {
        triggerAgentToast(
          "⚡ Kairos Autonomously Adjusted Schedule!",
          `Detected conflict with high-priority item "${freshTask.title}". shifted ${rescheduledCount} low priority task(s) to tomorrow to protect your cognitive bandwidth.`
        );
      }
    }

    syncTasks(updatedTasks);
    checkPlannerOverloadAndAlerts(updatedTasks);
  };

  // 2. TOGGLE COMPLETION
  const handleToggleComplete = (taskId: string) => {
    const updated = tasks.map(t => {
      if (t.id === taskId) {
        const nextCompleted = !t.completed;
        return { 
          ...t, 
          completed: nextCompleted,
          completedAt: nextCompleted ? new Date().toISOString() : undefined
        };
      }
      return t;
    });
    syncTasks(updated);
  };

  // 3. DELETE TASK
  const handleDeleteTask = (taskId: string) => {
    const updated = tasks.filter(t => t.id !== taskId);
    syncTasks(updated);
  };

  // 4. REORDER TASKS (DRAG & DROP OR ACTIONS)
  const handleReorderTasks = (reordered: Task[]) => {
    syncTasks(reordered);
  };

  // 5. SUBTASK UPDATE
  const handleUpdateSubtasks = (taskId: string, subtasks: string[], completedSubtasks: string[]) => {
    const updated = tasks.map(t => {
      if (t.id === taskId) {
        return { ...t, subtasks, completedSubtasks };
      }
      return t;
    });
    syncTasks(updated);
  };

  // 6. HABITS CHECK-IN
  const handleCheckInHabit = (habitId: string) => {
    const today = new Date().toISOString().split("T")[0];
    const updated = habits.map(h => {
      if (h.id === habitId) {
        const historyCopy = [...h.history];
        if (!historyCopy.includes(today)) {
          historyCopy.push(today);
        }
        return {
          ...h,
          streak: h.streak + 1,
          lastCheckedIn: today,
          history: historyCopy
        };
      }
      return h;
    });
    syncHabits(updated);
    triggerAgentToast("🔥 Habit Compounded!", "Outstanding discipline. Streak updated in tracking rings!");
  };

  // 7. WEEKLY GOALS LOGGING
  const handleAddGoal = (title: string, category: string, targetCount: number) => {
    const freshGoal: Goal = {
      id: Math.random().toString(36).substring(2, 9),
      title,
      category,
      targetCount,
      currentCount: 0,
      completed: false
    };
    syncGoals([...goals, freshGoal]);
  };

  const handleIncrementGoal = (goalId: string) => {
    const updated = goals.map(g => {
      if (g.id === goalId) {
        const currentCount = g.currentCount + 1;
        return {
          ...g,
          currentCount,
          completed: currentCount >= g.targetCount
        };
      }
      return g;
    });
    syncGoals(updated);
  };

  const handleDeleteGoal = (goalId: string) => {
    const updated = goals.filter(g => g.id !== goalId);
    syncGoals(updated);
  };

  const handleAddHabit = (title: string) => {
    const freshHabit: Habit = {
      id: Math.random().toString(36).substring(2, 9),
      title,
      streak: 0,
      history: []
    };
    syncHabits([...habits, freshHabit]);
  };

  const handleDeleteHabit = (habitId: string) => {
    const updated = habits.filter(h => h.id !== habitId);
    syncHabits(updated);
  };

  // 8. CHAT ACTION EXECUTOR
  const handleExecuteAction = (actionType: string, actionData: any) => {
    if (actionType === "ADD_TASK" && actionData.taskData) {
      handleAddTask(actionData.taskData);
    } else if (actionType === "RESCHEDULE_LOW") {
      // Find low priority tasks and push back
      let rescheduledCount = 0;
      const updated = tasks.map(t => {
        if (!t.completed && t.priority === "low") {
          rescheduledCount++;
          const nextDay = new Date(new Date(t.deadline).getTime() + 86400000).toISOString().split("T")[0];
          return { ...t, deadline: nextDay };
        }
        return t;
      });
      syncTasks(updated);
      triggerAgentToast(
        "🔄 AI Executive Action Taken",
        `Pushed back ${rescheduledCount} low priority task(s) to protect your focus buffer today.`
      );
    }
  };

  // 9. AUTOMATED DEADLINE PROACTIVE NUDGES
  useEffect(() => {
    // Check pending tasks with deadlines due in less than 6 hours
    const checkDeadlinesAndNudge = async () => {
      const pending = tasks.filter(t => !t.completed);
      if (pending.length === 0) return;

      const now = new Date();
      for (const task of pending) {
        const taskDeadline = new Date(task.deadline + "T23:59:59");
        const diffMs = taskDeadline.getTime() - now.getTime();
        const diffHours = diffMs / (1000 * 60 * 60);

        // If deadline is in less than 12 hours, generate a smart nudge!
        if (diffHours > 0 && diffHours < 12) {
          // Check if we already nudged for this task in last 4 hours
          const lastNudgeTime = localStorage.getItem(`kairos_nudge_${task.id}`);
          if (lastNudgeTime && now.getTime() - Number(lastNudgeTime) < 14400000) {
            continue;
          }

          try {
            const nudge = await getSmartNudge(task, diffHours);
            const freshNudge: SmartNudge = {
              taskId: task.id,
              taskTitle: task.title,
              nudgeText: nudge.nudgeText,
              shortPlan: nudge.shortPlan,
              timestamp: new Date().toLocaleTimeString()
            };

            setNotificationsList(prev => [freshNudge, ...prev]);
            triggerAgentToast("🔔 Smart Nudge Generated", nudge.nudgeText);
            localStorage.setItem(`kairos_nudge_${task.id}`, now.getTime().toString());
            break; // trigger one nudge at a time to prevent UI spam
          } catch (e) {
            // Save the timestamp anyway so we do not spam the backend with failed requests every 60s
            localStorage.setItem(`kairos_nudge_${task.id}`, now.getTime().toString());
            console.log("Nudge handled via local scheduler fallback.");
          }
        }
      }
    };

    const interval = setInterval(checkDeadlinesAndNudge, 60000); // Check every minute
    // Initial check after delay
    const delay = setTimeout(checkDeadlinesAndNudge, 5000);

    return () => {
      clearInterval(interval);
      clearTimeout(delay);
    };
  }, [tasks]);

  // Pomodoro Completion Callback
  const handleCompletePomodoroSession = (taskId: string, minutesCompleted: number) => {
    // Add progress or mark subtask completed
    triggerAgentToast("🏆 Focus Block Finalized!", `Completed ${minutesCompleted} mins on linked task! Logging progress metrics.`);
  };

  // AI Sorting Sort Option
  const handleAISortTrigger = () => {
    // Elegant prioritize: High -> Medium -> Low, sorted chronologically
    const priorityWeight = { high: 3, medium: 2, low: 1 };
    const sorted = [...tasks].sort((a, b) => {
      if (a.completed !== b.completed) {
        return a.completed ? 1 : -1;
      }
      // Priority first
      const weightDiff = priorityWeight[b.priority] - priorityWeight[a.priority];
      if (weightDiff !== 0) return weightDiff;
      // Deadline second
      return new Date(a.deadline).getTime() - new Date(b.deadline).getTime();
    });

    const updated = sorted.map((t, idx) => ({ ...t, order: idx }));
    syncTasks(updated);
    triggerAgentToast("✨ AI Prioritized Complete", "Auto-arranged active tasks by priority weight and deadlines.");
  };

  if (!user) {
    return <AuthPage onLoginSuccess={handleLoginSuccess} />;
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans selection:bg-slate-200 selection:text-black">
      
      {/* GLOBAL HUD NUDGE BANNER */}
      <AnimatePresence>
        {activeNotification && (
          <motion.div
            id="global-agent-toast"
            initial={{ opacity: 0, y: -50 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -50 }}
            className="fixed top-5 left-1/2 transform -translate-x-1/2 z-50 bg-white border border-slate-200 p-4 rounded-xl shadow-xl max-w-md w-[90%] flex items-start gap-3"
          >
            <Bell className="w-5 h-5 text-black shrink-0 mt-0.5 animate-bounce" />
            <div>
              <p className="text-xs font-semibold text-slate-900">{activeNotification.split(": ")[0]}</p>
              <p className="text-[11px] text-slate-650 mt-0.5 leading-relaxed">{activeNotification.split(": ").slice(1).join(": ")}</p>
            </div>
            <button
              onClick={() => setActiveNotification(null)}
              className="text-slate-400 hover:text-slate-600 text-xs ml-auto cursor-pointer"
            >
              ✕
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* VIEWPORT CONTROLLER */}
      {currentView === "landing" ? (
        /* CINEMATIC HERO SECTION WITH LOOPING VIDEO BACKGROUND */
        <div id="landing-stage" className="relative min-h-screen w-full bg-white overflow-hidden flex flex-col justify-between">
          {/* Background video layer and gradient overlay */}
          <VideoBackground />

          {/* Navigation Bar */}
          <nav className="relative z-10 w-full max-w-7xl mx-auto px-8 py-6 flex justify-between items-center">
            <div className="cursor-pointer" onClick={() => setCurrentView("landing")}>
              <KairosLogoHorizontal size={60} />
            </div>
          </nav>

          {/* Hero Section Content */}
          <main className="relative z-10 flex-1 flex flex-col items-center justify-center text-center px-6" style={{ paddingTop: 'calc(5rem - 75px)', paddingBottom: '8rem' }}>

            <h1 className="text-5xl sm:text-7xl md:text-8xl max-w-7xl font-serif font-normal leading-[0.95] tracking-[-2.46px] text-[#000000] animate-fade-rise">
              Stop Surviving <span className="italic text-[#6F6F6F]">Deadlines.</span> Start Owning <span className="italic text-[#6F6F6F]">Them.</span>
            </h1>

            <p className="text-base sm:text-lg text-[#6F6F6F] max-w-2xl mt-8 leading-relaxed font-sans animate-fade-rise-delay">
              "Most tools remind you. Kairos prepares you. Tell it your goals, and watch it build your path to getting there — automatically."
            </p>

            <button
              onClick={() => setCurrentView("dashboard")}
              className="rounded-full px-14 py-5 text-base mt-12 bg-[#000000] text-white hover:scale-103 transition-transform cursor-pointer font-sans animate-fade-rise-delay-2"
            >
              Begin Journey
            </button>
          </main>
        </div>
      ) : (
        /* CORE DASHBOARD COMMAND SYSTEM */
        <div className="flex flex-col min-h-screen">
          {/* Top Workspace Header Navigation */}
          <header className="bg-white border-b border-slate-200 px-6 py-4 flex flex-col md:flex-row items-center justify-between gap-4 z-20">
            <div className="flex items-center gap-3 cursor-pointer" onClick={() => setCurrentView("landing")}>
              <KairosLogoIcon size={64} />
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-extrabold tracking-[0.2em] text-slate-950 text-base">K<span className="text-[#4F46E5]">A</span>IROS</span>
                  <span className="text-[9px] font-mono text-slate-500 bg-slate-100 border border-slate-200 px-1.5 py-0.5 rounded uppercase">Command Workspace</span>
                </div>
                <span className="text-[10px] text-slate-500 block font-serif italic">Stop Surviving Deadlines. Start Owning Them.</span>
              </div>
            </div>

            {/* Navigation Tabs */}
            <nav className="flex flex-wrap items-center gap-1.5 bg-slate-100 p-1 rounded-xl border border-slate-200 text-xs font-medium">
              <button
                id="nav-dashboard"
                onClick={() => setCurrentView("dashboard")}
                className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer flex items-center gap-1.5 ${currentView === "dashboard" ? "bg-black text-white font-semibold shadow-xs" : "text-slate-600 hover:text-slate-900 hover:bg-white/60"}`}
              >
                <Calendar className={`w-3.5 h-3.5 ${currentView === "dashboard" ? "text-white" : "text-slate-500"}`} />
                <span>Planner</span>
              </button>
              <button
                id="nav-chat"
                onClick={() => setCurrentView("chat")}
                className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer flex items-center gap-1.5 ${currentView === "chat" ? "bg-black text-white font-semibold shadow-xs" : "text-slate-600 hover:text-slate-900 hover:bg-white/60"}`}
              >
                <Bot className={`w-3.5 h-3.5 ${currentView === "chat" ? "text-white" : "text-slate-500"}`} />
                <span>AI Assistant</span>
              </button>
              <button
                id="nav-focus"
                onClick={() => setCurrentView("focus")}
                className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer flex items-center gap-1.5 ${currentView === "focus" ? "bg-black text-white font-semibold shadow-xs" : "text-slate-600 hover:text-slate-900 hover:bg-white/60"}`}
              >
                <Clock className={`w-3.5 h-3.5 ${currentView === "focus" ? "text-white" : "text-slate-500"}`} />
                <span>Focus</span>
              </button>
              <button
                id="nav-goals"
                onClick={() => setCurrentView("goals")}
                className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer flex items-center gap-1.5 ${currentView === "goals" ? "bg-black text-white font-semibold shadow-xs" : "text-slate-600 hover:text-slate-900 hover:bg-white/60"}`}
              >
                <Award className={`w-3.5 h-3.5 ${currentView === "goals" ? "text-white" : "text-slate-500"}`} />
                <span>Goals</span>
              </button>
              <button
                id="nav-insights"
                onClick={() => setCurrentView("insights")}
                className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer flex items-center gap-1.5 ${currentView === "insights" ? "bg-black text-white font-semibold shadow-xs" : "text-slate-600 hover:text-slate-900 hover:bg-white/60"}`}
              >
                <TrendingUp className={`w-3.5 h-3.5 ${currentView === "insights" ? "text-white" : "text-slate-500"}`} />
                <span>Insights</span>
              </button>
            </nav>

            <div className="flex items-center gap-3">
              <button
                id="voice-transcribe-hud-btn"
                onClick={() => setIsVoiceInputOpen(true)}
                className="p-2 bg-slate-50 hover:bg-slate-100 text-slate-700 hover:text-slate-900 rounded-lg border border-slate-200 cursor-pointer transition"
                title="Speak a Task"
              >
                <Mic className="w-4 h-4 text-black" />
              </button>
              <button
                id="logout-hud-btn"
                onClick={handleLogout}
                className="p-2 bg-slate-50 hover:bg-rose-50 text-slate-700 hover:text-rose-600 rounded-lg border border-slate-200 cursor-pointer transition"
                title="Log Out"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          </header>

          {/* Main Workspace Frame */}
          <main className="flex-1 max-w-7xl w-full mx-auto p-6">
            
            {/* VOICE INPUT MODAL OVERLAY */}
            <AnimatePresence>
              {isVoiceInputOpen && (
                <div className="fixed inset-0 bg-slate-950/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
                  <motion.div
                    initial={{ scale: 0.95, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    exit={{ scale: 0.95, opacity: 0 }}
                  >
                    <VoiceInput
                      existingTasks={tasks}
                      onTaskCreated={handleAddTask}
                      onClose={() => setIsVoiceInputOpen(false)}
                    />
                  </motion.div>
                </div>
              )}
            </AnimatePresence>

            {/* REAL-TIME DEADLINE ALARM OVERLAY */}
            <AnimatePresence>
              {ringingTasks.length > 0 && (
                <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-md z-50 flex items-center justify-center p-4">
                  <motion.div
                    initial={{ scale: 0.9, opacity: 0, y: 20 }}
                    animate={{ scale: 1, opacity: 1, y: 0 }}
                    exit={{ scale: 0.9, opacity: 0, y: 20 }}
                    transition={{ type: "spring", duration: 0.5 }}
                    className="bg-white border border-slate-200 shadow-2xl rounded-3xl p-6 max-w-md w-full relative overflow-hidden"
                  >
                    {/* Top ambient color bar based on priority */}
                    <div className={`absolute top-0 left-0 right-0 h-2 ${
                      ringingTasks[0].priority === "high" ? "bg-red-500" : "bg-amber-500"
                    }`} />

                    <div className="flex flex-col items-center text-center mt-3">
                      {/* Pulsing Bell container */}
                      <div className="relative mb-4">
                        <div className="absolute inset-0 bg-indigo-500/20 rounded-full animate-ping scale-150" />
                        <div className="relative p-4 bg-indigo-50 border border-indigo-150 rounded-full text-[#4F46E5] animate-bounce">
                          <Bell className="w-8 h-8" />
                        </div>
                      </div>

                      <span className="text-[10px] font-mono font-bold text-red-500 uppercase tracking-widest animate-pulse flex items-center gap-1.5">
                        <Volume2 className="w-3.5 h-3.5" /> {ringingTasks[0].isApproachingAlert ? "⚠️ Urgent Deadline Warning" : "Continuous Deadline Alert"}
                      </span>
                      
                      <h3 className="text-xl font-bold font-sans text-slate-900 mt-2 line-clamp-2 px-1">
                        {ringingTasks[0].title}
                      </h3>

                      <div className="flex items-center gap-2 mt-3 text-xs">
                        {ringingTasks[0].isApproachingAlert && (
                          <span className="text-[10px] font-bold text-red-600 bg-red-50 border border-red-200 px-2 py-0.5 rounded-lg animate-pulse">
                            DUE IN UNDER {ringingTasks[0].approachingHoursLeft} HOUR{ringingTasks[0].approachingHoursLeft !== 1 ? "S" : ""}!
                          </span>
                        )}
                        <span className="text-[9px] font-mono px-2 py-0.5 rounded bg-slate-100 border border-slate-200 text-slate-500 font-bold uppercase">
                          {ringingTasks[0].category}
                        </span>
                        <span className={`text-[9px] font-mono px-2 py-0.5 rounded font-bold uppercase border ${
                          ringingTasks[0].priority === "high" ? "bg-red-50 text-red-600 border-red-200" : "bg-amber-50 text-amber-700 border-amber-200"
                        }`}>
                          {ringingTasks[0].priority} Priority
                        </span>
                        {ringingTasks[0].deadlineTime && (
                          <span className="text-[10px] font-semibold text-slate-600">
                            Due at {ringingTasks[0].deadlineTime}
                          </span>
                        )}
                      </div>

                      <p className="text-xs text-slate-500 mt-4 leading-relaxed max-w-sm">
                        {ringingTasks[0].isApproachingAlert 
                          ? `The deadline for this deliverable is in less than ${ringingTasks[0].approachingHoursLeft} hour(s)! The notification chime is sounding to make sure you start working on this right away.`
                          : "This deliverable's alarm trigger has been reached! You must explicitly dismiss the sound, snooze it, or complete the task to prevent forgetting your work."}
                      </p>

                      {/* Repetitive Alarm Status note */}
                      {ringingTasks[0].repetitiveSnoozeEnabled && (
                        <div className="w-full bg-slate-50 border border-slate-100 rounded-xl p-2 mt-3.5 text-[10px] text-slate-650 font-sans flex items-center justify-center gap-1">
                          <span>🔄 Repetitive reminder enabled (repeats every {ringingTasks[0].repetitiveSnoozeIntervalMinutes} mins)</span>
                        </div>
                      )}

                      {/* Controls Box */}
                      <div className="w-full mt-6 space-y-2.5">
                        {/* 1. Complete Task (Gold standard) */}
                        <button
                          onClick={() => handleCompleteRingingTask(ringingTasks[0].id)}
                          className="w-full py-3 bg-black hover:bg-slate-900 text-white font-semibold text-xs rounded-xl transition cursor-pointer flex items-center justify-center gap-2"
                        >
                          <CheckCircle2 className="w-4 h-4 text-emerald-400" /> Done! Mark Task Complete
                        </button>

                        <div className="grid grid-cols-2 gap-2">
                          {/* 2. Turn Off alarm striking (Snoozes if repetitive is active) */}
                          <button
                            onClick={() => handleDismissAlarm(ringingTasks[0].id, false)}
                            className="py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 hover:text-slate-900 font-semibold text-xs rounded-xl transition cursor-pointer"
                            title="Mute current strike. If repetitive alert is set, it will repeat."
                          >
                            Silence Alarm
                          </button>

                          {/* 3. Turn off permanently (Stop repeating alerts) */}
                          <button
                            onClick={() => handleDismissAlarm(ringingTasks[0].id, true)}
                            className="py-2.5 bg-red-50 hover:bg-red-100 text-red-600 hover:text-red-700 font-semibold text-xs rounded-xl border border-red-200/50 transition cursor-pointer"
                            title="Mute alarm and disable further reminders"
                          >
                            Turn Off Permanently
                          </button>
                        </div>

                        {/* Quick Adjust Snooze section */}
                        <div className="pt-3 border-t border-slate-150">
                          <span className="block text-[10px] font-mono text-slate-450 uppercase tracking-wider mb-2">Adjust reminder / Snooze</span>
                          <div className="grid grid-cols-3 gap-1.5">
                            <button
                              onClick={() => handleSnoozeAlarm(ringingTasks[0].id, 5)}
                              className="py-1.5 bg-slate-50 hover:bg-indigo-50 hover:text-[#4F46E5] text-[10px] font-sans font-medium rounded-lg text-slate-600 transition cursor-pointer border border-slate-200/60"
                            >
                              5 Minutes
                            </button>
                            <button
                              onClick={() => handleSnoozeAlarm(ringingTasks[0].id, 15)}
                              className="py-1.5 bg-slate-50 hover:bg-indigo-50 hover:text-[#4F46E5] text-[10px] font-sans font-medium rounded-lg text-slate-600 transition cursor-pointer border border-slate-200/60"
                            >
                              15 Minutes
                            </button>
                            <button
                              onClick={() => handleSnoozeAlarm(ringingTasks[0].id, 60)}
                              className="py-1.5 bg-slate-50 hover:bg-indigo-50 hover:text-[#4F46E5] text-[10px] font-sans font-medium rounded-lg text-slate-600 transition cursor-pointer border border-slate-200/60"
                            >
                              Within 1 Hour
                            </button>
                          </div>
                        </div>
                      </div>

                      {/* Queue info footer */}
                      {ringingTasks.length > 1 && (
                        <span className="text-[9px] font-mono text-slate-400 mt-4">
                          + {ringingTasks.length - 1} other active alarm(s) waiting in queue
                        </span>
                      )}
                    </div>
                  </motion.div>
                </div>
              )}
            </AnimatePresence>

            {/* VIEWS SWITCHBOARD */}
            {currentView === "dashboard" && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                {/* Left col: Executive Nudges */}
                <div className="lg:col-span-3">
                  {/* Proactive Notification log list */}
                  <div className="bg-white border border-slate-200 rounded-3xl p-5 shadow-sm">
                    <h4 className="text-slate-800 text-xs font-mono font-medium mb-3 flex items-center gap-1.5">
                      <Bell className="w-4 h-4 text-black" /> Executive Nudges History
                    </h4>
                    <div className="space-y-3 max-h-[160px] overflow-y-auto pr-1">
                      {notificationsList.length === 0 ? (
                        <p className="text-[11px] text-slate-500 italic font-sans py-4">No proactive nudges triggered. They'll generate automatically as deadlines approach.</p>
                      ) : (
                        notificationsList.map((n, idx) => (
                          <div key={idx} className="bg-slate-50 border border-slate-100 p-3 rounded-xl">
                            <span className="text-[9px] font-mono text-black font-semibold">{n.timestamp} • {n.taskTitle}</span>
                            <p className="text-[11px] text-slate-700 mt-1 font-sans">{n.nudgeText}</p>
                            <div className="mt-2 pl-2 border-l border-slate-300 text-[10px] text-slate-500 font-sans space-y-0.5">
                              {n.shortPlan.map((step, sIdx) => (
                                <div key={sIdx}>- {step}</div>
                              ))}
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                </div>

                {/* Middle col: Task list & creator */}
                <div className="lg:col-span-5">
                  <TaskDashboard
                    tasks={tasks}
                    onAddTask={handleAddTask}
                    onToggleComplete={handleToggleComplete}
                    onDeleteTask={handleDeleteTask}
                    onUpdateSubtasks={handleUpdateSubtasks}
                    onReorderTasks={handleReorderTasks}
                    onVoiceInputClick={() => setIsVoiceInputOpen(true)}
                    onAutoPrioritizeClick={handleAISortTrigger}
                  />
                </div>

                {/* Right col: AI Assistant Output Feed */}
                <div className="lg:col-span-4">
                  <AIAssistantOutputColumn
                    sessions={sessions}
                    onOpenChatAndForm={handleOpenChatAndForm}
                  />
                </div>
              </div>
            )}

            {currentView === "chat" && (
              <div className="max-w-3xl mx-auto">
                <AIChatBubble
                  tasks={tasks}
                  goals={goals}
                  onExecuteAction={handleExecuteAction}
                  isFloating={false}
                  sessions={sessions}
                  setSessions={setSessions}
                  activeSessionId={activeSessionId}
                  setActiveSessionId={setActiveSessionId}
                  initialForm={initialChatForm}
                  onFormOpened={() => setInitialChatForm(null)}
                />
              </div>
            )}

            {currentView === "focus" && (
              <div className="max-w-lg mx-auto">
                <PomodoroTimer
                  tasks={tasks}
                  activeTaskId={activePomodoroTaskId}
                  onCompleteSession={handleCompletePomodoroSession}
                  onTaskChange={(id) => setActivePomodoroTaskId(id)}
                />
              </div>
            )}

            {currentView === "goals" && (
              <GoalTracker
                goals={goals}
                habits={habits}
                onAddGoal={handleAddGoal}
                onAddHabit={handleAddHabit}
                onCheckInHabit={handleCheckInHabit}
                onIncrementGoal={handleIncrementGoal}
                onDeleteGoal={handleDeleteGoal}
                onDeleteHabit={handleDeleteHabit}
              />
            )}

            {currentView === "insights" && (
              <InsightsDashboard
                tasks={tasks}
                goals={goals}
                habits={habits}
              />
            )}

          </main>

          {/* Bottom Footer */}
          <footer className="bg-white border-t border-slate-200 px-6 py-4 text-center mt-6">
            <span className="text-[10px] font-mono text-slate-400 uppercase tracking-widest">
              Kairos • Crafted with Absolute Design Precision
            </span>
          </footer>
        </div>
      )}

    </div>
  );
}
