import { Task, Goal, Habit, ChatMessage } from "../types";

// Call backend server to generate a morning briefing
export async function getMorningBriefing(tasks: Task[], goals: Goal[], habits: Habit[]) {
  try {
    const response = await fetch("/api/gemini/briefing", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ tasks, goals, habits }),
    });
    if (!response.ok) throw new Error("Server error");
    const data = await response.json();
    return data.briefing || "Failed to generate briefing.";
  } catch (error) {
    console.error("Error fetching morning briefing:", error);
    return "Error connecting to AI. Please check your network or server configuration.";
  }
}

// Call backend to parse speech transcription or text into a task
export async function parseNaturalLanguageTask(text: string, existingTasks: Task[]) {
  try {
    const response = await fetch("/api/gemini/parse-voice", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text, existingTasks }),
    });
    if (!response.ok) throw new Error("Server error");
    const data = await response.json();
    return data.task || null;
  } catch (error) {
    console.error("Error parsing natural language task:", error);
    return null;
  }
}

// Call backend to interact with chat assistant
export async function sendChatMessage(message: string, history: ChatMessage[], tasks: Task[], goals: Goal[]) {
  try {
    const formattedHistory = history.map(h => ({
      role: h.role,
      text: h.text
    }));
    
    const response = await fetch("/api/gemini/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message, history: formattedHistory, tasks, goals }),
    });
    if (!response.ok) throw new Error("Server error");
    return await response.json();
  } catch (error) {
    console.error("Error sending chat message:", error);
    return {
      text: "Sorry, I am having trouble connecting to my central planning matrix. I can still help you organize manually!",
      suggestedAction: { type: "NONE" }
    };
  }
}

// Call backend to generate an actionable Smart Nudge
export async function getSmartNudge(task: Task, hoursLeft: number) {
  try {
    const response = await fetch("/api/gemini/nudge", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ task, hoursLeft }),
    });
    if (!response.ok) throw new Error("Server error");
    return await response.json();
  } catch (error) {
    console.error("Error getting smart nudge:", error);
    return {
      nudgeText: `🔔 Urgency warning for **${task.title}**: Due very soon!`,
      shortPlan: ["Set timer for 25 minutes", "Focus exclusively on subtasks"]
    };
  }
}

// Call backend to generate productivity insights
export async function getProductivityInsights(
  completedCount: number,
  pendingCount: number,
  weeklyScore: number,
  habitsStreak: number,
  recentTasks: Task[]
) {
  try {
    const response = await fetch("/api/gemini/insights", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ completedCount, pendingCount, weeklyScore, habitsStreak, recentTasks }),
    });
    if (!response.ok) throw new Error("Server error");
    const data = await response.json();
    return data.summary || "No insights generated yet.";
  } catch (error) {
    console.error("Error getting insights:", error);
    return "Failed to compile your personal productivity insights. Continue checking off tasks to gather data!";
  }
}
