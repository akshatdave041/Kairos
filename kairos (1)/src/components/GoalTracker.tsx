import React, { useState } from "react";
import { Award, Plus, Calendar, Flame, Check, CheckSquare, Target, Trophy, PlusSquare, Trash2 } from "lucide-react";
import { Goal, Habit } from "../types";
import { motion, AnimatePresence } from "motion/react";

interface GoalTrackerProps {
  goals: Goal[];
  habits: Habit[];
  onAddGoal: (title: string, category: string, targetCount: number) => void;
  onAddHabit: (title: string) => void;
  onCheckInHabit: (habitId: string) => void;
  onIncrementGoal: (goalId: string) => void;
  onDeleteGoal: (goalId: string) => void;
  onDeleteHabit: (habitId: string) => void;
}

export default function GoalTracker({
  goals,
  habits,
  onAddGoal,
  onAddHabit,
  onCheckInHabit,
  onIncrementGoal,
  onDeleteGoal,
  onDeleteHabit
}: GoalTrackerProps) {
  // Goal Modal State
  const [goalTitle, setGoalTitle] = useState("");
  const [goalTarget, setGoalTarget] = useState(3);
  const [goalCategory, setGoalCategory] = useState("Work");

  // Habit Modal State
  const [habitTitle, setHabitTitle] = useState("");

  const handleCreateGoal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!goalTitle.trim()) return;
    onAddGoal(goalTitle.trim(), goalCategory, goalTarget);
    setGoalTitle("");
  };

  const handleCreateHabit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!habitTitle.trim()) return;
    onAddHabit(habitTitle.trim());
    setHabitTitle("");
  };

  const isCheckedInToday = (habit: Habit) => {
    const today = new Date().toISOString().split("T")[0];
    return habit.lastCheckedIn === today;
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 w-full">
      {/* HABIT TRACKER PANEL */}
      <div id="habits-panel" className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm flex flex-col">
        <div className="flex items-center justify-between mb-5 border-b border-slate-100 pb-4">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-slate-50 rounded-xl border border-slate-100 text-slate-850">
              <Flame className="w-5 h-5 fill-current animate-pulse text-slate-800" />
            </div>
            <div>
              <h2 className="font-semibold text-slate-900 text-base leading-none font-serif">Daily Habits</h2>
              <span className="text-slate-400 text-xs mt-1 block font-mono">Consistencies build compounding gains</span>
            </div>
          </div>
        </div>

        {/* Create Habit form */}
        <form onSubmit={handleCreateHabit} className="flex gap-2 mb-5">
          <input
            id="habit-title-input"
            type="text"
            placeholder="E.g., Read 15 pages, Workout, Code, Meditate..."
            value={habitTitle}
            onChange={(e) => setHabitTitle(e.target.value)}
            className="flex-1 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm text-slate-800 focus:outline-none focus:ring-1 focus:ring-black focus:bg-white font-sans"
          />
          <button
            id="add-habit-btn"
            type="submit"
            className="px-4 py-2 bg-black hover:bg-slate-900 text-white font-semibold rounded-xl text-xs flex items-center gap-1.5 transition-colors cursor-pointer shrink-0 shadow-xs"
          >
            <Plus className="w-4 h-4" /> Add Habit
          </button>
        </form>

        {/* Habit List */}
        <div className="flex-1 space-y-3 max-h-[300px] overflow-y-auto pr-1">
          {habits.length === 0 ? (
            <div className="text-center py-12 text-slate-400 text-xs font-sans italic">
              No daily habits added yet. Track routines to build focus streaks!
            </div>
          ) : (
            habits.map((habit) => {
              const checkedToday = isCheckedInToday(habit);
              
              // Calculate visual streak ratio (e.g. circle percentage up to max 7 days)
              const maxStreakGoal = 7;
              const ratio = Math.min(habit.streak / maxStreakGoal, 1);
              const dashoffset = 2 * Math.PI * 18 * (1 - ratio);

              return (
                <div
                  key={habit.id}
                  className="flex items-center justify-between bg-slate-50 border border-slate-150 p-3.5 rounded-2xl hover:bg-white hover:shadow-2xs transition"
                >
                  <div className="flex items-center gap-3">
                    {/* Visual Streak Ring */}
                    <div className="relative w-11 h-11 flex items-center justify-center shrink-0">
                      <svg className="absolute w-full h-full transform -rotate-90">
                        <circle
                          cx="22"
                          cy="22"
                          r="18"
                          className="stroke-slate-200"
                          strokeWidth="3.5"
                          fill="transparent"
                        />
                        <circle
                          cx="22"
                          cy="22"
                          r="18"
                          className="stroke-black transition-all duration-500"
                          strokeWidth="3.5"
                          strokeDasharray={2 * Math.PI * 18}
                          strokeDashoffset={dashoffset}
                          fill="transparent"
                        />
                      </svg>
                      <div className="flex flex-col items-center justify-center z-10 text-center">
                        <Flame className="w-4 h-4 text-black fill-current" />
                      </div>
                    </div>

                    <div>
                      <h4 className={`text-sm font-sans font-bold transition ${checkedToday ? "text-slate-400 line-through" : "text-slate-800"}`}>
                        {habit.title}
                      </h4>
                      <p className="text-[10px] text-slate-450 font-sans flex items-center gap-1 mt-0.5">
                        <span className="text-slate-900 font-bold">{habit.streak} day streak</span> 
                        {checkedToday && <span className="text-slate-500">• Complete today</span>}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      id={`checkin-habit-${habit.id}`}
                      onClick={() => onCheckInHabit(habit.id)}
                      disabled={checkedToday}
                      className={`p-2.5 rounded-lg border font-semibold flex items-center justify-center transition cursor-pointer ${
                        checkedToday
                          ? "bg-slate-900 border-slate-900 text-white"
                          : "bg-white border-slate-200 text-slate-500 hover:border-slate-350 hover:text-slate-800 hover:bg-slate-50 shadow-3xs"
                      }`}
                    >
                      <Check className="w-4 h-4" />
                    </button>
                    <button
                      id={`delete-habit-${habit.id}`}
                      onClick={() => onDeleteHabit(habit.id)}
                      className="p-2 text-slate-400 hover:text-red-500 rounded-lg transition hover:bg-slate-100 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* WEEKLY GOALS PANEL */}
      <div id="goals-panel" className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm flex flex-col">
        <div className="flex items-center justify-between mb-5 border-b border-slate-100 pb-4">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-slate-50 rounded-xl border border-slate-100 text-slate-850">
              <Target className="w-5 h-5 animate-pulse text-slate-850" />
            </div>
            <div>
              <h2 className="font-semibold text-slate-900 text-base leading-none font-serif">Weekly Goals</h2>
              <span className="text-slate-400 text-xs mt-1 block font-mono">Micro targets build milestone results</span>
            </div>
          </div>
        </div>

        {/* Create Goal form */}
        <form onSubmit={handleCreateGoal} className="space-y-3 mb-5 bg-slate-50 border border-slate-200 p-3.5 rounded-2xl">
          <div className="flex gap-2">
            <input
              id="goal-title-input"
              type="text"
              placeholder="E.g., Complete 4 study blocks..."
              value={goalTitle}
              onChange={(e) => setGoalTitle(e.target.value)}
              className="flex-1 bg-white border border-slate-200 rounded-lg px-3 py-1.5 text-xs text-slate-800 focus:outline-none focus:ring-1 focus:ring-black font-sans"
            />
            <select
              id="goal-category-select"
              value={goalCategory}
              onChange={(e) => setGoalCategory(e.target.value)}
              className="bg-white border border-slate-200 rounded-lg px-2 py-1.5 text-xs text-slate-600 focus:outline-none font-sans"
            >
              <option value="Work">Work</option>
              <option value="Personal">Personal</option>
              <option value="Health">Health</option>
              <option value="Study">Study</option>
            </select>
          </div>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <span>Target:</span>
              <input
                id="goal-target-input"
                type="number"
                min={1}
                max={50}
                value={goalTarget}
                onChange={(e) => setGoalTarget(parseInt(e.target.value) || 1)}
                className="w-12 bg-white border border-slate-200 rounded px-1.5 py-0.5 text-center text-slate-800 font-sans focus:outline-none"
              />
              <span>times this week</span>
            </div>
            <button
              id="add-goal-btn"
              type="submit"
              className="px-3.5 py-1.5 bg-black hover:bg-slate-900 text-white font-semibold rounded-lg text-xs flex items-center gap-1 transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> Add Goal
            </button>
          </div>
        </form>

        {/* Goals List */}
        <div className="flex-1 space-y-3 max-h-[300px] overflow-y-auto pr-1">
          {goals.length === 0 ? (
            <div className="text-center py-12 text-slate-400 text-xs font-sans italic">
              No weekly goals active. Target milestones to track progress!
            </div>
          ) : (
            goals.map((goal) => {
              const progressPercentage = Math.min((goal.currentCount / goal.targetCount) * 100, 100);
              const completed = goal.currentCount >= goal.targetCount;

              return (
                <div
                  key={goal.id}
                  className="bg-slate-50 border border-slate-150 p-4 rounded-2xl flex flex-col gap-2.5 hover:bg-white hover:shadow-2xs transition"
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="text-[10px] font-mono px-2 py-0.5 bg-white text-slate-500 rounded-full border border-slate-200">
                        {goal.category}
                      </span>
                      <h4 className={`text-sm font-sans font-bold mt-1.5 ${completed ? "text-black" : "text-slate-800"}`}>
                        {goal.title}
                      </h4>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        id={`increment-goal-${goal.id}`}
                        onClick={() => onIncrementGoal(goal.id)}
                        disabled={completed}
                        className={`p-1.5 rounded-lg text-xs font-semibold cursor-pointer transition ${
                          completed
                            ? "bg-slate-900 text-white border border-slate-900"
                            : "bg-white text-slate-650 border border-slate-200 hover:border-slate-350 shadow-3xs"
                        }`}
                      >
                        {completed ? <Check className="w-3.5 h-3.5" /> : `+1 Log`}
                      </button>
                      <button
                        id={`delete-goal-${goal.id}`}
                        onClick={() => onDeleteGoal(goal.id)}
                        className="p-1.5 text-slate-400 hover:text-red-500 rounded-lg transition hover:bg-slate-100 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Progress Bar */}
                  <div>
                    <div className="flex justify-between text-[10px] text-slate-450 font-sans mb-1">
                      <span>Progress</span>
                      <span>{goal.currentCount} / {goal.targetCount} times</span>
                    </div>
                    <div className="w-full bg-slate-200 h-2 rounded-full overflow-hidden border border-slate-200">
                      <div
                        className={`h-full transition-all duration-500 rounded-full ${completed ? "bg-slate-900" : "bg-black"}`}
                        style={{ width: `${progressPercentage}%` }}
                      />
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
