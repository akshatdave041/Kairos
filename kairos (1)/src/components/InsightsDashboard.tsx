import React, { useState, useEffect } from "react";
import { 
  ResponsiveContainer, Tooltip, 
  PieChart, Pie, Cell, Legend 
} from "recharts";
import { TrendingUp, Award, Calendar, RefreshCw, Loader2, Target, CheckCircle, Clock } from "lucide-react";
import { getProductivityInsights } from "../utils/api";
import { Task, Goal, Habit } from "../types";
import { motion } from "motion/react";

interface InsightsDashboardProps {
  tasks: Task[];
  goals: Goal[];
  habits: Habit[];
}

export default function InsightsDashboard({ tasks, goals, habits }: InsightsDashboardProps) {
  const [weeklySummary, setWeeklySummary] = useState<string>("");
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  // Compute metrics
  const completedCount = tasks.filter(t => t.completed).length;
  const pendingCount = tasks.filter(t => !t.completed).length;
  const totalCount = tasks.length;
  const completionRate = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

  // Compute dynamic Weekly Performance Score (0-100)
  const computeWeeklyScore = () => {
    let score = 40; // base score

    // Add for completed tasks
    if (totalCount > 0) {
      score += (completedCount / totalCount) * 25;

      // Calculate how many completed tasks were finished early or on time
      const completedTasks = tasks.filter(t => t.completed);
      if (completedTasks.length > 0) {
        const earlyCount = completedTasks.filter(t => {
          if (!t.deadline) return true; // default to early/on-time if no deadline
          const completedDate = t.completedAt ? new Date(t.completedAt) : new Date();
          let deadlineStr = t.deadline;
          if (t.deadlineTime) {
            deadlineStr += `T${t.deadlineTime}:00`;
          } else {
            deadlineStr += `T23:59:59`;
          }
          const deadlineDate = new Date(deadlineStr);
          return completedDate.getTime() <= deadlineDate.getTime();
        }).length;

        // Add up to 15 bonus points based on ratio of early completions
        score += (earlyCount / completedTasks.length) * 15;
      }
    }

    // Add for completed goals
    const completedGoals = goals.filter(g => g.currentCount >= g.targetCount).length;
    if (goals.length > 0) {
      score += (completedGoals / goals.length) * 10;
    }

    // Add for habit streaks
    const maxStreak = habits.reduce((max, h) => Math.max(max, h.streak), 0);
    score += Math.min(maxStreak * 2, 10);

    return Math.min(Math.round(score), 100);
  };

  const weeklyScore = computeWeeklyScore();

  // Load Insights Summary
  const loadSummary = async (force = false) => {
    const today = new Date().toISOString().split("T")[0];
    const savedDate = localStorage.getItem("kairos_insights_date");
    const savedText = localStorage.getItem("kairos_insights_text");

    if (!force && savedDate === today && savedText) {
      setWeeklySummary(savedText);
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const maxStreak = habits.reduce((max, h) => Math.max(max, h.streak), 0);
      const recentTasks = tasks.slice(0, 5);
      
      const summary = await getProductivityInsights(
        completedCount,
        pendingCount,
        weeklyScore,
        maxStreak,
        recentTasks
      );
      setWeeklySummary(summary);
      localStorage.setItem("kairos_insights_date", today);
      localStorage.setItem("kairos_insights_text", summary);
    } catch (e) {
      setError("Failed to retrieve productivity summary.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSummary();
  }, [tasks.length, goals.length, habits.length]);

  // Recharts Data formatting
  const taskStatusData = [
    { name: "Completed", value: completedCount, color: "#000000" },
    { name: "Pending", value: pendingCount, color: "#cbd5e1" }
  ];

  // Create deadline heatmap calendar for next 14 days
  const getHeatmapDays = () => {
    const days = [];
    for (let i = 0; i < 14; i++) {
      const date = new Date();
      date.setDate(date.getDate() + i);
      const isoStr = date.toISOString().split("T")[0];

      // Find tasks due on this date
      const tasksDue = tasks.filter(t => t.deadline === isoStr && !t.completed);
      
      // Compute density level (0 to 3)
      let level = 0;
      if (tasksDue.length > 0) {
        const hasHigh = tasksDue.some(t => t.priority === "high");
        if (hasHigh || tasksDue.length >= 3) {
          level = 3; // Critical workload (Black)
        } else if (tasksDue.length === 2) {
          level = 2; // Medium workload (Dark gray)
        } else {
          level = 1; // Light workload (Light gray)
        }
      }

      days.push({
        dateStr: isoStr,
        dayName: date.toLocaleDateString("en-US", { weekday: "short" }),
        dayNum: date.getDate(),
        level,
        count: tasksDue.length,
        tasksDue
      });
    }
    return days;
  };

  const heatmapDays = getHeatmapDays();

  // Simple formatter
  const renderSummaryMarkdown = (text: string) => {
    if (!text) return null;
    return text.split("\n").map((line, idx) => {
      const trimmed = line.trim();
      if (trimmed.startsWith("###")) {
        return (
          <h4 key={idx} className="text-sm font-semibold text-slate-900 mt-4 mb-2 border-b border-slate-100 pb-1 font-serif">
            {trimmed.replace("###", "").trim()}
          </h4>
        );
      }
      if (trimmed.startsWith("-") || trimmed.startsWith("*")) {
        return (
          <li key={idx} className="ml-4 list-disc text-xs text-slate-700 mb-2 leading-relaxed font-sans">
            {trimmed.substring(1).trim().replace(/\*\*(.*?)\*\*/g, "$1")}
          </li>
        );
      }
      if (trimmed) {
        return (
          <p key={idx} className="text-xs text-slate-700 mb-2 leading-relaxed font-sans">
            {trimmed.replace(/\*\*(.*?)\*\*/g, "$1")}
          </p>
        );
      }
      return <div key={idx} className="h-1" />;
    });
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 w-full text-slate-800">
      {/* COLUMN 1: ANALYTICS CARDS */}
      <div className="lg:col-span-1 space-y-6">
        {/* Weekly score */}
        <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm relative overflow-hidden flex flex-col items-center text-center">
          <Award className="w-10 h-10 text-black mb-3 animate-pulse" />
          <h3 className="font-semibold text-slate-900 text-sm font-serif">Weekly Performance</h3>
          
          <div className="relative w-32 h-32 flex items-center justify-center my-4">
            <svg className="absolute w-full h-full transform -rotate-90">
              <circle
                cx="64"
                cy="64"
                r="50"
                className="stroke-slate-100"
                strokeWidth="6"
                fill="transparent"
              />
              <circle
                cx="64"
                cy="64"
                r="50"
                className="stroke-black transition-all duration-700"
                strokeWidth="6"
                strokeDasharray={2 * Math.PI * 50}
                strokeDashoffset={2 * Math.PI * 50 * (1 - weeklyScore / 100)}
                fill="transparent"
              />
            </svg>
            <span className="text-3xl font-mono font-bold text-slate-900">{weeklyScore}</span>
          </div>

          <p className="text-[11px] text-slate-500 font-sans px-4">
            Your score combines completion rate, milestone habit checks, and a bonus for early work done before deadlines.
          </p>
        </div>

        {/* Completion Pie chart */}
        <div className="bg-white border border-slate-200 rounded-3xl p-5 shadow-sm flex flex-col items-center">
          <h4 className="text-slate-900 text-xs font-mono font-bold self-start mb-4">Completion Index</h4>
          
          <div className="w-full h-44 flex items-center justify-center relative">
            {totalCount === 0 ? (
              <span className="text-xs text-slate-400 italic">No task data available</span>
            ) : (
              <>
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={taskStatusData}
                      cx="50%"
                      cy="50%"
                      innerRadius={50}
                      outerRadius={65}
                      paddingAngle={5}
                      dataKey="value"
                    >
                      {taskStatusData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip 
                      contentStyle={{ backgroundColor: "#ffffff", border: "1px solid #cbd5e1", borderRadius: "12px" }}
                      itemStyle={{ color: "#0f172a", fontSize: "12px" }}
                    />
                    <Legend verticalAlign="bottom" height={24} iconSize={10} style={{ fontSize: "10px" }} />
                  </PieChart>
                </ResponsiveContainer>
                {/* Centered Percentage Display */}
                <div className="absolute top-[42%] left-1/2 transform -translate-x-1/2 -translate-y-1/2 flex flex-col items-center pointer-events-none">
                  <span className="text-2xl font-mono font-bold text-slate-900 leading-none">{completionRate}%</span>
                  <span className="text-[8px] font-mono uppercase tracking-wider text-slate-400 mt-1">Done</span>
                </div>
              </>
            )}
          </div>
          
          <div className="w-full grid grid-cols-3 text-center border-t border-slate-100 pt-4 mt-2">
            <div>
              <span className="block text-slate-455 text-[10px] font-mono uppercase">Completed</span>
              <strong className="text-base text-black font-bold">{completedCount}</strong>
            </div>
            <div>
              <span className="block text-slate-455 text-[10px] font-mono uppercase">Pending</span>
              <strong className="text-base text-slate-450 font-bold">{pendingCount}</strong>
            </div>
            <div>
              <span className="block text-slate-455 text-[10px] font-mono uppercase">Ratio</span>
              <strong className="text-base text-slate-900 font-bold">{completionRate}%</strong>
            </div>
          </div>
        </div>
      </div>

      {/* COLUMN 2: CATEGORY CHART & DEADLINE HEATMAP */}
      <div className="lg:col-span-2 space-y-6">
        {/* Heatmap Calendar */}
        <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h4 className="text-slate-900 text-xs font-mono font-bold">14-Day Deadline Heatmap</h4>
            <span className="text-[10px] text-slate-400 font-sans">Forecasts scheduled friction points</span>
          </div>

          <div className="grid grid-cols-7 sm:grid-cols-14 gap-2">
            {heatmapDays.map((day, idx) => {
              let cellColor = "bg-slate-50 border-slate-100 hover:border-slate-300 text-slate-450";
              if (day.level === 1) cellColor = "bg-slate-100 border border-slate-200 text-slate-650";
              if (day.level === 2) cellColor = "bg-slate-200 border border-slate-300 text-slate-800 font-semibold";
              if (day.level === 3) cellColor = "bg-black border border-black text-white";

              return (
                <div
                  key={idx}
                  className={`flex flex-col items-center justify-center p-2 rounded-xl text-center cursor-pointer transition h-14 border ${cellColor}`}
                  title={day.count > 0 ? `${day.count} tasks due on ${day.dateStr}` : "All clear!"}
                >
                  <span className="text-[8px] font-mono uppercase block">{day.dayName}</span>
                  <span className="text-xs font-mono font-bold mt-1 block">{day.dayNum}</span>
                  {day.count > 0 && (
                    <span className="w-1.5 h-1.5 rounded-full bg-current mt-1 block animate-pulse" />
                  )}
                </div>
              );
            })}
          </div>

          {/* Color Key */}
          <div className="flex justify-end gap-3 mt-4 text-[9px] font-mono text-slate-500">
            <span className="flex items-center gap-1">
              <span className="w-2.5 h-2.5 bg-slate-50 border border-slate-100 rounded" /> Rest / Free
            </span>
            <span className="flex items-center gap-1">
              <span className="w-2.5 h-2.5 bg-slate-100 border border-slate-200 rounded" /> Light
            </span>
            <span className="flex items-center gap-1">
              <span className="w-2.5 h-2.5 bg-slate-200 border border-slate-350 rounded" /> Moderate
            </span>
            <span className="flex items-center gap-1">
              <span className="w-2.5 h-2.5 bg-black rounded" /> Critical
            </span>
          </div>
        </div>

        {/* AI Performance summary */}
        <div id="ai-coaching-insights" className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm relative overflow-hidden">
          <div className="flex items-center justify-between mb-4 border-b border-slate-100 pb-3.5">
            <div className="flex items-center gap-2">
              <TrendingUp className="w-4.5 h-4.5 text-black" />
              <h4 className="text-slate-900 text-sm font-semibold font-serif">Kairos Intelligent Productivity Audit</h4>
            </div>
            <button
              id="refresh-insights-btn"
              onClick={() => loadSummary(true)}
              disabled={loading}
              className="p-1 text-slate-400 hover:text-black rounded transition cursor-pointer"
            >
              {loading ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin text-black" />
              ) : (
                <RefreshCw className="w-3.5 h-3.5" />
              )}
            </button>
          </div>

          {loading ? (
            <div className="flex flex-col items-center justify-center py-12 gap-3 text-slate-500">
              <Loader2 className="w-6 h-6 animate-spin text-black" />
              <span className="text-xs italic font-sans">Synthesizing completing rates and compiling personal recommendations...</span>
            </div>
          ) : error ? (
            <div className="text-center py-8 text-xs text-red-500">{error}</div>
          ) : (
            <div className="max-h-[220px] overflow-y-auto pr-1">
              {renderSummaryMarkdown(weeklySummary)}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
