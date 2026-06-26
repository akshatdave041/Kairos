import React, { useState, useEffect, useRef } from "react";
import { Play, Pause, RotateCcw, CheckCircle, Sparkles, Volume2, VolumeX, Shield, Trophy } from "lucide-react";
import { Task } from "../types";

interface PomodoroTimerProps {
  tasks: Task[];
  onCompleteSession: (taskId: string, minutesCompleted: number) => void;
  activeTaskId?: string;
  onTaskChange?: (taskId: string) => void;
}

export default function PomodoroTimer({ tasks, onCompleteSession, activeTaskId, onTaskChange }: PomodoroTimerProps) {
  // Save/Load selectedTaskId from localStorage
  const [selectedTaskId, setSelectedTaskId] = useState<string>(() => {
    const saved = localStorage.getItem("kairos_selected_task_id");
    return saved || activeTaskId || "";
  });

  // Save/Load timerMode from localStorage
  const [timerMode, setTimerMode] = useState<"focus" | "break">(() => {
    const saved = localStorage.getItem("kairos_timer_mode");
    return (saved === "focus" || saved === "break") ? saved : "focus";
  });

  const [isRunning, setIsRunning] = useState<boolean>(false);

  // Save/Load totalFocusMinutes from localStorage, scoped by today's date so it persists but resets each new day
  const [totalFocusMinutes, setTotalFocusMinutes] = useState<number>(() => {
    const saved = localStorage.getItem("kairos_total_focus_minutes");
    const savedDate = localStorage.getItem("kairos_total_focus_minutes_date");
    const today = new Date().toISOString().split("T")[0];
    if (saved && savedDate === today) {
      return parseInt(saved, 10);
    }
    return 0;
  });

  // Save/Load soundEnabled from localStorage
  const [soundEnabled, setSoundEnabled] = useState<boolean>(() => {
    const saved = localStorage.getItem("kairos_sound_enabled");
    return saved ? saved === "true" : true;
  });

  // Save/Load isDistractionBlocked from localStorage
  const [isDistractionBlocked, setIsDistractionBlocked] = useState<boolean>(() => {
    const saved = localStorage.getItem("kairos_distraction_blocked");
    return saved ? saved === "true" : false;
  });
  
  // Stopwatch mode vs Countdown mode (default to true)
  const [isStopwatchMode, setIsStopwatchMode] = useState<boolean>(() => {
    const saved = localStorage.getItem("kairos_is_stopwatch_mode");
    return saved ? saved === "true" : true;
  });

  // Custom timing configuration loaded from and saved to localStorage
  const [focusLength, setFocusLength] = useState<number>(() => {
    const saved = localStorage.getItem("kairos_focus_length");
    return saved ? parseInt(saved, 10) : 25;
  });
  const [breakLength, setBreakLength] = useState<number>(() => {
    const saved = localStorage.getItem("kairos_break_length") || localStorage.getItem("kairos_short_break_length");
    return saved ? parseInt(saved, 10) : 5;
  });

  // Local string inputs for interval length text fields to allow backspacing/clearing freely!
  const [focusInput, setFocusInput] = useState<string>(focusLength.toString());
  const [breakInput, setBreakInput] = useState<string>(breakLength.toString());

  // Save/Load timeLeft from localStorage so progress is never lost even if component unmounts
  const [timeLeft, setTimeLeft] = useState<number>(() => {
    const savedTimeLeft = localStorage.getItem("kairos_time_left");
    if (savedTimeLeft !== null) {
      return parseInt(savedTimeLeft, 10);
    }
    return isStopwatchMode ? 0 : focusLength * 60;
  });

  const [aiSuggestionMessage, setAiSuggestionMessage] = useState<string>("");

  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  const currentTask = tasks.find(t => t.id === selectedTaskId);

  // Sync state if prop changes
  useEffect(() => {
    if (activeTaskId) {
      setSelectedTaskId(activeTaskId);
    }
  }, [activeTaskId]);

  // Save selectedTaskId setting
  useEffect(() => {
    localStorage.setItem("kairos_selected_task_id", selectedTaskId);
  }, [selectedTaskId]);

  // Save timerMode setting
  useEffect(() => {
    localStorage.setItem("kairos_timer_mode", timerMode);
  }, [timerMode]);

  // Save totalFocusMinutes setting along with date
  useEffect(() => {
    const today = new Date().toISOString().split("T")[0];
    localStorage.setItem("kairos_total_focus_minutes", totalFocusMinutes.toString());
    localStorage.setItem("kairos_total_focus_minutes_date", today);
  }, [totalFocusMinutes]);

  // Save soundEnabled setting
  useEffect(() => {
    localStorage.setItem("kairos_sound_enabled", soundEnabled.toString());
  }, [soundEnabled]);

  // Save isDistractionBlocked setting
  useEffect(() => {
    localStorage.setItem("kairos_distraction_blocked", isDistractionBlocked.toString());
  }, [isDistractionBlocked]);

  // Save stopwatch setting
  useEffect(() => {
    localStorage.setItem("kairos_is_stopwatch_mode", isStopwatchMode.toString());
  }, [isStopwatchMode]);

  // Save timing changes to localStorage
  useEffect(() => {
    localStorage.setItem("kairos_focus_length", focusLength.toString());
  }, [focusLength]);

  useEffect(() => {
    localStorage.setItem("kairos_break_length", breakLength.toString());
    localStorage.setItem("kairos_short_break_length", breakLength.toString()); // For backward compatibility
  }, [breakLength]);

  // Save timeLeft setting on every tick/change
  useEffect(() => {
    localStorage.setItem("kairos_time_left", timeLeft.toString());
  }, [timeLeft]);

  // Handle syncing text inputs when state changes (e.g. from buttons or AI recommendations)
  useEffect(() => {
    setFocusInput(focusLength.toString());
  }, [focusLength]);

  useEffect(() => {
    setBreakInput(breakLength.toString());
  }, [breakLength]);

  // Reset timer on mode change (only if they choose to change the mode manually)
  const changeModeAndReset = (mode: "focus" | "break") => {
    setIsRunning(false);
    setTimerMode(mode);
    const newTime = mode === "focus" 
      ? (isStopwatchMode ? 0 : focusLength * 60)
      : breakLength * 60;
    setTimeLeft(newTime);
  };

  // Reset timer on stopwatch mode toggle
  const toggleStopwatchModeAndReset = (isStopwatch: boolean) => {
    setIsRunning(false);
    setIsStopwatchMode(isStopwatch);
    if (timerMode === "focus") {
      const newTime = isStopwatch ? 0 : focusLength * 60;
      setTimeLeft(newTime);
    }
  };

  // Sync timeLeft when focusLength changes ONLY if not running and in focus mode (and NOT stopwatch)
  useEffect(() => {
    if (!isRunning && timerMode === "focus" && !isStopwatchMode) {
      setTimeLeft(focusLength * 60);
    }
  }, [focusLength]);

  // Sync timeLeft when breakLength changes ONLY if not running and in break mode
  useEffect(() => {
    if (!isRunning && timerMode === "break") {
      setTimeLeft(breakLength * 60);
    }
  }, [breakLength]);

  // AI suggestions for pomodoro session duration based on task properties
  useEffect(() => {
    if (!currentTask) {
      setAiSuggestionMessage("Standard 25-minute Pomodoro session recommended for balanced attention.");
      return;
    }

    let recommendedMinutes = 25;
    let message = "";

    if (currentTask.priority === "high") {
      if (currentTask.estimatedMinutes >= 90) {
        recommendedMinutes = 50;
        message = "💡 Intense Task: AI recommends a 50-minute deep work session with a 10-minute break.";
      } else if (currentTask.estimatedMinutes >= 45) {
        recommendedMinutes = 40;
        message = "💡 High Priority: AI recommends a 40-minute push to maximize cognitive flow.";
      } else {
        recommendedMinutes = 30;
        message = "💡 Short & High Impact: AI recommends a 30-minute block to wrap this up.";
      }
    } else if (currentTask.priority === "medium") {
      recommendedMinutes = 25;
      message = "💡 Balanced Focus: Standard 25-minute block. Ideal for sustained cognitive effort.";
    } else {
      recommendedMinutes = 15;
      message = "💡 Quick Win: AI recommends a focused 15-minute blitz for low priority checklist items.";
    }

    setAiSuggestionMessage(message);
    if (!isRunning) {
      setFocusLength(recommendedMinutes);
    }
  }, [selectedTaskId]);

  useEffect(() => {
    if (isRunning) {
      intervalRef.current = setInterval(() => {
        if (timerMode === "focus" && isStopwatchMode) {
          // Stopwatch counts UP
          setTimeLeft(prev => prev + 1);
        } else {
          // Regular timers count DOWN
          setTimeLeft(prev => {
            if (prev <= 1) {
              handleTimerComplete();
              return 0;
            }
            return prev - 1;
          });
        }
      }, 1000);
    } else {
      if (intervalRef.current) clearInterval(intervalRef.current);
    }

    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [isRunning, timerMode, isStopwatchMode]);

  // Synthesize a beautiful, rich multi-tone analog bell and digital alarm chime (high-quality)
  const playBeep = (force: boolean = false) => {
    if (!soundEnabled && !force) return;
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioCtx) return;
      
      const ctx = new AudioCtx();
      
      // Helper to synthesize a single rich resonance bell strike
      const playStrike = (timeOffset: number, baseFreq: number, duration: number, volume: number = 0.5) => {
        const startTime = ctx.currentTime + timeOffset;
        
        // Create a parent gain node for this strike to handle natural exponential decay
        const strikeGain = ctx.createGain();
        strikeGain.connect(ctx.destination);
        strikeGain.gain.setValueAtTime(0, startTime);
        // Instant attack
        strikeGain.gain.linearRampToValueAtTime(volume, startTime + 0.01);
        // Exponential ring-out decay
        strikeGain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);

        // Mix multiple harmonic frequencies to simulate a rich, metallic bell resonance (not a flat pure sine beep)
        const partials = [
          { ratio: 1.0, vol: 0.6, type: "sine" as OscillatorType },
          { ratio: 2.0, vol: 0.3, type: "sine" as OscillatorType },
          { ratio: 3.0, vol: 0.15, type: "sine" as OscillatorType },
          { ratio: 4.2, vol: 0.12, type: "triangle" as OscillatorType }, // adds crisp metallic resonance
          { ratio: 5.4, vol: 0.06, type: "triangle" as OscillatorType }
        ];

        partials.forEach(partial => {
          const osc = ctx.createOscillator();
          const partialGain = ctx.createGain();
          
          osc.type = partial.type;
          osc.frequency.setValueAtTime(baseFreq * partial.ratio, startTime);
          
          // Slight pitch drift over time for a lively organic bell ring
          osc.frequency.linearRampToValueAtTime(baseFreq * partial.ratio - 3, startTime + duration);

          partialGain.gain.setValueAtTime(partial.vol, startTime);
          
          osc.connect(partialGain);
          partialGain.connect(strikeGain);
          
          osc.start(startTime);
          osc.stop(startTime + duration + 0.1);
        });
      };

      // Play a beautiful, dual-strike "Ding-Dong!" bell sequence with high resonance and volume
      for (let i = 0; i < 6; i++) {
        const cycleDelay = i * 1.7;
        playStrike(cycleDelay, 880, 1.2, 0.65);
        playStrike(cycleDelay + 0.35, 587.33, 1.8, 0.8);
      }

    } catch (e) {
      console.error("Web Audio bell synthesis failed:", e);
    }
  };

  const handleTimerComplete = () => {
    setIsRunning(false);
    playBeep();

    if (timerMode === "focus") {
      setTotalFocusMinutes(prev => prev + focusLength);
      if (selectedTaskId) {
        onCompleteSession(selectedTaskId, focusLength);
      }
      // Auto switch to break
      setTimerMode("break");
      setTimeLeft(breakLength * 60);
    } else {
      setTimerMode("focus");
      setTimeLeft(isStopwatchMode ? 0 : focusLength * 60);
    }
  };

  const handleFinishStopwatchSession = () => {
    setIsRunning(false);
    const secondsWorked = timeLeft;
    const minutesWorked = Math.round(secondsWorked / 60);

    // If they have worked at least 5 seconds, log it (minimum 1 minute)
    if (secondsWorked >= 5) {
      const minutesToLog = Math.max(1, minutesWorked);
      setTotalFocusMinutes(prev => prev + minutesToLog);
      if (selectedTaskId) {
        onCompleteSession(selectedTaskId, minutesToLog);
      }
      playBeep();
      // Auto switch to break
      setTimerMode("break");
      setTimeLeft(breakLength * 60);
    } else {
      // Just reset to 0
      setTimeLeft(0);
    }
  };

  const toggleTimer = () => {
    setIsRunning(!isRunning);
  };

  const resetTimer = () => {
    setIsRunning(false);
    if (timerMode === "focus") {
      const defaultTime = isStopwatchMode ? 0 : focusLength * 60;
      setTimeLeft(defaultTime);
    } else {
      setTimeLeft(breakLength * 60);
    }
  };

  const formatTime = (seconds: number) => {
    const hrs = Math.floor(seconds / 3600);
    const mins = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    return `${hrs.toString().padStart(2, "0")}:${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
  };

  // Compute progress percentage
  const totalSeconds = timerMode === "focus" 
    ? focusLength * 60 
    : breakLength * 60;
  
  let percentage = 0;
  if (timerMode === "focus" && isStopwatchMode) {
    // Fill up to target focusLength
    const targetSeconds = focusLength * 60;
    percentage = targetSeconds > 0 ? Math.min(100, (timeLeft / targetSeconds) * 100) : 0;
  } else {
    // Count down (starts full, gets empty)
    percentage = totalSeconds > 0 ? (timeLeft / totalSeconds) * 100 : 0;
  }
  const strokeDashoffset = 2 * Math.PI * 90 * (percentage / 100);

  const handleTaskSelection = (id: string) => {
    setSelectedTaskId(id);
    if (onTaskChange) onTaskChange(id);
  };

  return (
    <div id="pomodoro-timer-card" className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm flex flex-col items-center">
      {/* Modes Selection */}
      <div className="flex gap-2 mb-4 bg-slate-50 p-1.5 rounded-2xl border border-slate-200">
        <button
          id="focus-mode-btn"
          onClick={() => changeModeAndReset("focus")}
          className={`px-4 py-1.5 text-xs font-semibold font-sans rounded-xl transition-all cursor-pointer ${
            timerMode === "focus"
              ? "bg-black text-white shadow-sm"
              : "text-slate-500 hover:text-slate-800"
          }`}
          type="button"
        >
          Focus Space
        </button>
        <button
          id="break-mode-btn"
          onClick={() => changeModeAndReset("break")}
          className={`px-4 py-1.5 text-xs font-semibold font-sans rounded-xl transition-all cursor-pointer ${
            timerMode === "break"
              ? "bg-slate-700 text-white shadow-sm"
              : "text-slate-500 hover:text-slate-800"
          }`}
          type="button"
        >
          Break
        </button>
      </div>

      {/* Stopwatch vs Countdown Mode toggle (Only shown when on Focus Space) */}
      {timerMode === "focus" && (
        <div id="focus-clock-style-selector" className="flex gap-2 mb-4 bg-slate-100/70 p-1 rounded-xl border border-slate-250">
          <button
            type="button"
            id="switch-stopwatch-mode-btn"
            onClick={() => toggleStopwatchModeAndReset(true)}
            className={`px-3 py-1 text-[10px] font-bold font-sans rounded-lg transition cursor-pointer ${
              isStopwatchMode
                ? "bg-white text-slate-900 shadow-3xs border border-slate-200"
                : "text-slate-500 hover:text-slate-800"
            }`}
          >
            Stopwatch Mode ⏱️
          </button>
          <button
            type="button"
            id="switch-countdown-mode-btn"
            onClick={() => toggleStopwatchModeAndReset(false)}
            className={`px-3 py-1 text-[10px] font-bold font-sans rounded-lg transition cursor-pointer ${
              !isStopwatchMode
                ? "bg-white text-slate-900 shadow-3xs border border-slate-200"
                : "text-slate-500 hover:text-slate-800"
            }`}
          >
            Countdown Timer ⏰
          </button>
        </div>
      )}

      {/* Main Timer Display */}
      <div className="relative w-56 h-56 flex items-center justify-center mb-6">
        {/* Glow behind timer */}
        <div className={`absolute w-44 h-44 rounded-full blur-2xl transition-all duration-700 opacity-10 ${
          timerMode === "focus" ? "bg-black" : "bg-slate-600"
        }`} />

        <svg className="absolute w-full h-full transform -rotate-90">
          <circle
            cx="112"
            cy="112"
            r="90"
            className="stroke-slate-100"
            strokeWidth="8"
            fill="transparent"
          />
          <circle
            id="timer-progress-circle"
            cx="112"
            cy="112"
            r="90"
            className={`transition-all duration-300 ${
              timerMode === "focus" ? "stroke-black" : "stroke-slate-600"
            }`}
            strokeWidth="8"
            strokeDasharray={2 * Math.PI * 90}
            strokeDashoffset={2 * Math.PI * 90 - strokeDashoffset}
            strokeLinecap="round"
            fill="transparent"
          />
        </svg>

        <div className="flex flex-col items-center justify-center z-10 text-center">
          <span className="text-4xl font-mono font-bold tracking-tight text-slate-900 mb-1">
            {formatTime(timeLeft)}
          </span>
          <span className="text-[10px] font-mono uppercase tracking-widest text-slate-400">
            {timerMode === "focus" ? (isStopwatchMode ? "Stopwatch Work" : "Deep Focus") : "Rest Mode"}
          </span>
        </div>
      </div>

      {/* Control Buttons */}
      <div className="flex flex-col items-center gap-2.5 mb-6 w-full">
        <div className="flex gap-3">
          <button
            id="toggle-timer-play-btn"
            onClick={toggleTimer}
            className={`p-3 rounded-full shadow-md cursor-pointer transition ${
              isRunning 
                ? "bg-slate-100 hover:bg-slate-250 border border-slate-200 text-slate-700 hover:text-slate-900" 
                : "bg-black text-white hover:bg-slate-900 shadow-sm hover:scale-105"
            }`}
          >
            {isRunning ? <Pause className="w-6 h-6" /> : <Play className="w-6 h-6 fill-current" />}
          </button>
          <button
            id="reset-timer-btn"
            onClick={resetTimer}
            className="p-3 bg-slate-50 hover:bg-slate-100 text-slate-500 hover:text-slate-800 rounded-full transition cursor-pointer border border-slate-200 shadow-3xs"
            title="Reset Timer"
          >
            <RotateCcw className="w-6 h-6" />
          </button>
          <button
            id="toggle-timer-sound-btn"
            onClick={() => setSoundEnabled(!soundEnabled)}
            className={`p-3 rounded-full transition cursor-pointer border shadow-3xs ${
              soundEnabled 
                ? "bg-slate-100 border-slate-300 text-slate-850 hover:bg-slate-200" 
                : "bg-slate-50 border-slate-200 text-slate-400 hover:text-slate-650"
            }`}
            title={soundEnabled ? "Mute Bell" : "Enable Bell"}
          >
            {soundEnabled ? <Volume2 className="w-6 h-6" /> : <VolumeX className="w-6 h-6" />}
          </button>
        </div>

        {/* Stopwatch log focus session shortcut button */}
        {timerMode === "focus" && isStopwatchMode && (
          <button
            type="button"
            id="finish-stopwatch-session-btn"
            onClick={handleFinishStopwatchSession}
            disabled={timeLeft < 5}
            className={`mt-1 px-4 py-2 text-[11px] font-bold rounded-xl transition flex items-center gap-1.5 shadow-3xs ${
              timeLeft >= 5
                ? "bg-indigo-600 hover:bg-indigo-700 text-white cursor-pointer active:scale-95"
                : "bg-slate-100 text-slate-400 cursor-not-allowed"
            }`}
            title="Complete your work and log your active minutes"
          >
            <CheckCircle className="w-3.5 h-3.5" /> Finish & Log Focus ({Math.max(1, Math.round(timeLeft / 60))}m)
          </button>
        )}
        
        {/* Test chime action link */}
        <button
          type="button"
          id="test-chime-sound-btn"
          onClick={() => playBeep(true)}
          className="text-[10px] font-mono font-bold uppercase tracking-wider text-slate-500 hover:text-black hover:underline cursor-pointer flex items-center gap-1 transition-all active:scale-95"
          title="Play sample sound to check volume"
        >
          <Sparkles className="w-3 h-3 text-[#4F46E5] animate-pulse" /> Test Premium Chime
        </button>
      </div>

      {/* Customizable Interval Adjuster Panel */}
      <div id="pomodoro-intervals-config" className="w-full bg-slate-50 border border-slate-200 rounded-2xl p-4 mb-5">
        <div className="flex items-center gap-1.5 mb-3 text-slate-700">
          <Sparkles className="w-3.5 h-3.5 text-black animate-pulse" />
          <span className="text-xs font-mono font-bold uppercase tracking-wider">Adjust Interval Lengths (Mins)</span>
        </div>
        
        <div className="grid grid-cols-2 gap-3">
          {/* Focus space adjuster */}
          <div className="bg-white border border-slate-150 p-2.5 rounded-xl flex flex-col items-center">
            <span className="text-[10px] font-mono text-slate-450 font-bold uppercase tracking-tight mb-1">Focus</span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                id="adjust-focus-dec"
                onClick={() => {
                  const newLen = Math.max(1, focusLength - 1);
                  setFocusLength(newLen);
                }}
                className="w-5 h-5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded flex items-center justify-center transition active:scale-95 cursor-pointer text-xs select-none"
                title="Decrease Focus Duration"
              >
                -
              </button>
              <input
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                id="adjust-focus-input"
                value={focusInput}
                onChange={(e) => {
                  const rawVal = e.target.value;
                  if (rawVal === "" || /^\d+$/.test(rawVal)) {
                    setFocusInput(rawVal);
                    if (rawVal !== "") {
                      const parsed = parseInt(rawVal, 10);
                      if (!isNaN(parsed) && parsed >= 1 && parsed <= 180) {
                        setFocusLength(parsed);
                      }
                    }
                  }
                }}
                onBlur={() => {
                  let parsed = parseInt(focusInput, 10);
                  if (isNaN(parsed) || parsed < 1) {
                    parsed = 1;
                  } else if (parsed > 180) {
                    parsed = 180;
                  }
                  setFocusLength(parsed);
                  setFocusInput(parsed.toString());
                }}
                className="w-10 text-center font-mono font-bold text-xs bg-slate-50 border border-slate-200 rounded-lg p-0.5 focus:outline-none focus:ring-1 focus:ring-black"
                title="Focus duration in minutes"
              />
              <button
                type="button"
                id="adjust-focus-inc"
                onClick={() => {
                  const newLen = Math.min(180, focusLength + 1);
                  setFocusLength(newLen);
                }}
                className="w-5 h-5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded flex items-center justify-center transition active:scale-95 cursor-pointer text-xs select-none"
                title="Increase Focus Duration"
              >
                +
              </button>
            </div>
          </div>

          {/* Break adjuster */}
          <div className="bg-white border border-slate-150 p-2.5 rounded-xl flex flex-col items-center">
            <span className="text-[10px] font-mono text-slate-450 font-bold uppercase tracking-tight mb-1">Break</span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                id="adjust-break-dec"
                onClick={() => {
                  const newLen = Math.max(1, breakLength - 1);
                  setBreakLength(newLen);
                }}
                className="w-5 h-5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded flex items-center justify-center transition active:scale-95 cursor-pointer text-xs select-none"
                title="Decrease Break Duration"
              >
                -
              </button>
              <input
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                id="adjust-break-input"
                value={breakInput}
                onChange={(e) => {
                  const rawVal = e.target.value;
                  if (rawVal === "" || /^\d+$/.test(rawVal)) {
                    setBreakInput(rawVal);
                    if (rawVal !== "") {
                      const parsed = parseInt(rawVal, 10);
                      if (!isNaN(parsed) && parsed >= 1 && parsed <= 120) {
                        setBreakLength(parsed);
                      }
                    }
                  }
                }}
                onBlur={() => {
                  let parsed = parseInt(breakInput, 10);
                  if (isNaN(parsed) || parsed < 1) {
                    parsed = 1;
                  } else if (parsed > 120) {
                    parsed = 120;
                  }
                  setBreakLength(parsed);
                  setBreakInput(parsed.toString());
                }}
                className="w-10 text-center font-mono font-bold text-xs bg-slate-50 border border-slate-200 rounded-lg p-0.5 focus:outline-none focus:ring-1 focus:ring-black"
                title="Break duration in minutes"
              />
              <button
                type="button"
                id="adjust-break-inc"
                onClick={() => {
                  const newLen = Math.min(120, breakLength + 1);
                  setBreakLength(newLen);
                }}
                className="w-5 h-5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded flex items-center justify-center transition active:scale-95 cursor-pointer text-xs select-none"
                title="Increase Break Duration"
              >
                +
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Select task focus */}
      <div className="w-full border-t border-slate-100 pt-5">
        <label className="block text-xs text-slate-500 mb-2 font-sans font-semibold">Link Focus Session to Task</label>
        <select
          id="pomodoro-task-select"
          value={selectedTaskId}
          onChange={(e) => handleTaskSelection(e.target.value)}
          className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm text-slate-800 focus:outline-none focus:ring-1 focus:ring-black focus:bg-white font-sans"
        >
          <option value="">-- Single Session (No linked task) --</option>
          {tasks.filter(t => !t.completed).map(t => (
            <option key={t.id} value={t.id}>
              [{t.priority.toUpperCase()}] {t.title} ({t.estimatedMinutes}m)
            </option>
          ))}
        </select>
      </div>

      {/* AI Suggestion Panel */}
      <div id="pomodoro-ai-advice" className="w-full mt-4 bg-slate-50 border border-slate-200 rounded-2xl p-3.5 flex gap-2.5">
        <Sparkles className="w-4 h-4 text-black shrink-0 mt-0.5" />
        <div className="text-[11px] font-sans text-slate-900 leading-normal font-medium">
          {aiSuggestionMessage}
        </div>
      </div>

      {/* Focus Mode Shield Block Distraction Toggle */}
      <div className="w-full mt-3 flex items-center justify-between bg-slate-50 p-3 border border-slate-200 rounded-xl">
        <div className="flex items-center gap-2">
          <Shield className={`w-4 h-4 ${isDistractionBlocked ? "text-slate-900" : "text-slate-400"}`} />
          <span className="text-[11px] font-semibold text-slate-700 font-sans">Distraction Shield</span>
        </div>
        <button
          id="toggle-shield-btn"
          onClick={() => setIsDistractionBlocked(!isDistractionBlocked)}
          className={`w-9 h-5 rounded-full p-0.5 transition-colors cursor-pointer ${
            isDistractionBlocked ? "bg-black flex justify-end" : "bg-slate-200 flex justify-start"
          }`}
        >
          <span className="w-4 h-4 rounded-full bg-white block shadow-xs" />
        </button>
      </div>

      {/* Daily Accumulation Stats */}
      <div className="flex items-center gap-2 mt-4 text-[11px] text-slate-400 font-sans font-semibold">
        <Trophy className="w-3.5 h-3.5 text-black" />
        <span>Today's focus blocks: {totalFocusMinutes} mins completed</span>
      </div>
    </div>
  );
}
