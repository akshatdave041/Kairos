export type Priority = "low" | "medium" | "high";

export interface Task {
  id: string;
  title: string;
  deadline: string; // YYYY-MM-DD
  deadlineTime?: string; // HH:MM (24-hour)
  priority: Priority;
  estimatedMinutes: number;
  completed: boolean;
  category: string;
  subtasks: string[];
  completedSubtasks: string[]; // List of subtask text or indices that are completed
  aiSuggestedSlot?: string;
  order: number;
  // Alarm/Reminder configurations
  reminderOffsetMinutes?: number; // minutes before deadline to trigger (e.g., 0, 15, 60, 1440)
  repetitiveSnoozeEnabled?: boolean; // snooze/repeat if not marked complete or dismissed
  repetitiveSnoozeIntervalMinutes?: number; // minutes to repeat (e.g., 5, 10, 15)
  alarmDismissed?: boolean; // has the user manually fully dismissed this alarm
  alarmLastTriggeredAt?: string; // ISO string when it was last chimed/alerted
  alarmSnoozeTime?: string; // ISO string of when next snoozed alarm should fire
  completedAt?: string; // ISO string when completed
  approachingAlert1HrTriggered?: boolean;
  approachingAlert2HrTriggered?: boolean;
  isApproachingAlert?: boolean;
  approachingHoursLeft?: number;
}

export interface Goal {
  id: string;
  title: string;
  targetCount: number;
  currentCount: number;
  completed: boolean;
  category: string;
}

export interface Habit {
  id: string;
  title: string;
  streak: number;
  lastCheckedIn?: string; // YYYY-MM-DD
  history: string[]; // List of YYYY-MM-DD dates checked in
}

export interface ChatMessage {
  id: string;
  role: "user" | "model";
  text: string;
  timestamp: string;
  suggestedAction?: {
    type: string;
    taskData?: Partial<Task>;
    targetTaskTitle?: string;
  };
}

export interface ChatSession {
  id: string;
  title: string;
  messages: ChatMessage[];
  createdAt: string;
}

export interface SmartNudge {
  taskId: string;
  taskTitle: string;
  nudgeText: string;
  shortPlan: string[];
  timestamp: string;
}
