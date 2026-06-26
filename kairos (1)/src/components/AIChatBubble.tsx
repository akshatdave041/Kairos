import React, { useState, useEffect, useRef } from "react";
import { 
  MessageSquare, Send, Sparkles, Loader2, Bot, Calendar, PlusSquare, User, Clock, 
  History, Trash2, Plus, MessageCircle, ChevronLeft, ChevronRight,
  BookOpen, CalendarDays, HelpCircle, X, Check, ArrowRight, Pencil
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { sendChatMessage } from "../utils/api";
import { Task, Goal, ChatMessage, ChatSession } from "../types";

interface AIChatBubbleProps {
  tasks: Task[];
  goals: Goal[];
  onExecuteAction: (actionType: string, actionData: any) => void;
  isFloating?: boolean;
  sessions: ChatSession[];
  setSessions: React.Dispatch<React.SetStateAction<ChatSession[]>>;
  activeSessionId: string;
  setActiveSessionId: (id: string) => void;
  initialForm?: "exam_plan" | "timetable" | "general_qa" | null;
  onFormOpened?: () => void;
}

export default function AIChatBubble({ 
  tasks, 
  goals, 
  onExecuteAction, 
  isFloating = false,
  sessions,
  setSessions,
  activeSessionId,
  setActiveSessionId,
  initialForm = null,
  onFormOpened
}: AIChatBubbleProps) {

  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [input, setInput] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  // States for renaming sessions
  const [editingSessionId, setEditingSessionId] = useState<string | null>(null);
  const [editingSessionTitle, setEditingSessionTitle] = useState("");

  // Form states for new smart assistants
  const [activeForm, setActiveForm] = useState<"exam_plan" | "timetable" | "general_qa" | null>(null);

  useEffect(() => {
    if (initialForm) {
      setActiveForm(initialForm);
      onFormOpened?.();
    }
  }, [initialForm]);
  
  const [examSubject, setExamSubject] = useState("");
  const [examDate, setExamDate] = useState("");
  const [examHours, setExamHours] = useState("4 hours");
  const [examFocus, setExamFocus] = useState("Past Exam Papers and sample problems solving");

  const [ttSubjects, setTtSubjects] = useState("");
  const [ttType, setTtType] = useState("Balanced Study & Rest Routine");
  const [ttDays, setTtDays] = useState("Monday to Friday");
  const [ttHours, setTtHours] = useState("09:00 to 17:00");

  const [qaCategory, setQaCategory] = useState("Explain a Complex Concept");
  const [qaTopic, setQaTopic] = useState("");

  const triggerChatSend = async (messageText: string) => {
    if (isTyping) return;

    const userMessage: ChatMessage = {
      id: Math.random().toString(),
      role: "user",
      text: messageText,
      timestamp: new Date().toLocaleTimeString()
    };

    setSessions(prev => {
      return prev.map(s => {
        if (s.id === activeSessionId) {
          const updatedMessages = [...s.messages, userMessage];
          const isDefaultTitle = s.title === "New Planning Session" || s.title === "New Chat";
          const updatedTitle = isDefaultTitle && s.messages.length <= 1 
            ? "Custom AI Request"
            : s.title;

          return {
            ...s,
            title: updatedTitle,
            messages: updatedMessages
          };
        }
        return s;
      });
    });

    setIsTyping(true);

    try {
      const response = await sendChatMessage(messageText, messages, tasks, goals);
      
      const assistantMessage: ChatMessage = {
        id: Math.random().toString(),
        role: "model",
        text: response.text || "I have optimized your strategy.",
        timestamp: new Date().toLocaleTimeString(),
        suggestedAction: response.suggestedAction
      };

      setSessions(prev => {
        return prev.map(s => {
          if (s.id === activeSessionId) {
            return {
              ...s,
              messages: [...s.messages, assistantMessage]
            };
          }
          return s;
        });
      });

      if (response.suggestedAction && response.suggestedAction.type !== "NONE") {
        onExecuteAction(response.suggestedAction.type, response.suggestedAction);
      }
    } catch (err) {
      console.error(err);
      const errorMessage: ChatMessage = {
        id: Math.random().toString(),
        role: "model",
        text: "I experienced an analytical buffer error. Let's try restructuring your query.",
        timestamp: new Date().toLocaleTimeString()
      };
      setSessions(prev => {
        return prev.map(s => {
          if (s.id === activeSessionId) {
            return {
              ...s,
              messages: [...s.messages, errorMessage]
            };
          }
          return s;
        });
      });
    } finally {
      setIsTyping(false);
    }
  };

  const handleGenerateExamPlan = () => {
    if (!examSubject.trim()) return;
    const promptText = `Create a highly detailed, customized, hour-by-hour exam study day plan and preparation timetable for my **${examSubject}**.\n\n` +
      `- **Date/Timeline**: ${examDate || "unspecified"}\n` +
      `- **Available Study Time**: ${examHours}\n` +
      `- **Revision Focus**: ${examFocus}\n\n` +
      `*Formatting requirements: Please provide a gorgeous, realistic hourly timetable using a markdown table. Include specific Pomodoro active study blocks, structured spacing review cycles, rest segments, and a final confidence-assessment drill. Proactively offer an actionable schedule slot!*`;
    
    setActiveForm(null);
    triggerChatSend(promptText);
  };

  const handleGenerateTimetable = () => {
    if (!ttSubjects.trim()) return;
    const promptText = `Please generate a highly structured weekly study timetable for my studies.\n\n` +
      `- **Subjects/Activities to Include**: ${ttSubjects}\n` +
      `- **Vibe/Routine Type**: ${ttType}\n` +
      `- **Days Covered**: ${ttDays}\n` +
      `- **Active Study Windows**: ${ttHours}\n\n` +
      `*Formatting requirements: Render a beautiful and clean weekly Markdown table with daily hours as rows and columns representing your days. Ensure you highlight morning motivation sessions, spaced repetition review blocks, task buffers, and mandatory hydration breaks.*`;
    
    setActiveForm(null);
    triggerChatSend(promptText);
  };

  const handleGenerateQA = () => {
    if (!qaTopic.trim()) return;
    const promptText = `Please answer my question or perform this tutoring task as an expert AI tutor:\n\n` +
      `- **Category**: ${qaCategory}\n` +
      `- **Topic/Problem Details**: ${qaTopic}\n\n` +
      `*Focus on explaining the subject matter thoroughly, breaking it down into simple concepts with first principles, illustrating with real-world analogies, and rendering any equations, math formulas, or code blocks in clean, beautiful markdown elements.*`;
    
    setActiveForm(null);
    triggerChatSend(promptText);
  };

  // Keep track of active session messages
  const activeSession = sessions.find(s => s.id === activeSessionId) || sessions[0] || {
    id: "fallback",
    title: "New Chat",
    messages: []
  };
  const messages = activeSession.messages;

  useEffect(() => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, isTyping]);

  // Persist sessions is now managed by the parent App component

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isTyping) return;

    const userMsgText = input.trim();
    setInput("");

    const userMessage: ChatMessage = {
      id: Math.random().toString(),
      role: "user",
      text: userMsgText,
      timestamp: new Date().toLocaleTimeString()
    };

    // Update active session messages
    setSessions(prev => {
      return prev.map(s => {
        if (s.id === activeSessionId) {
          const updatedMessages = [...s.messages, userMessage];
          // Auto-rename title if it was the default template and this is the first real message
          const isDefaultTitle = s.title === "New Planning Session" || s.title === "New Chat";
          const updatedTitle = isDefaultTitle && s.messages.length <= 1 
            ? (userMsgText.length > 28 ? userMsgText.slice(0, 25) + "..." : userMsgText)
            : s.title;

          return {
            ...s,
            title: updatedTitle,
            messages: updatedMessages
          };
        }
        return s;
      });
    });

    setIsTyping(true);

    try {
      const response = await sendChatMessage(userMsgText, messages, tasks, goals);
      
      const assistantMessage: ChatMessage = {
        id: Math.random().toString(),
        role: "model",
        text: response.text || "I have optimized your strategy.",
        timestamp: new Date().toLocaleTimeString(),
        suggestedAction: response.suggestedAction
      };

      setSessions(prev => {
        return prev.map(s => {
          if (s.id === activeSessionId) {
            return {
              ...s,
              messages: [...s.messages, assistantMessage]
            };
          }
          return s;
        });
      });

      // If there is an actionable suggested update from the Gemini API, execute it!
      if (response.suggestedAction && response.suggestedAction.type !== "NONE") {
        onExecuteAction(response.suggestedAction.type, response.suggestedAction);
      }
    } catch (err) {
      console.error(err);
      const errorMessage: ChatMessage = {
        id: Math.random().toString(),
        role: "model",
        text: "I experienced an analytical buffer error. Let's try restructuring your query.",
        timestamp: new Date().toLocaleTimeString()
      };
      setSessions(prev => {
        return prev.map(s => {
          if (s.id === activeSessionId) {
            return {
              ...s,
              messages: [...s.messages, errorMessage]
            };
          }
          return s;
        });
      });
    } finally {
      setIsTyping(false);
    }
  };

  const handleStartNewSession = () => {
    const newSession: ChatSession = {
      id: Math.random().toString(),
      title: "New Planning Session",
      createdAt: new Date().toLocaleString(),
      messages: [
        {
          id: "welcome-" + Date.now(),
          role: "model",
          text: "Hello! I am **Kairos**, your executive planning assistant. Tell me what's on your mind today — you can ask me to **create an hour-by-hour exam study plan**, **generate a smart weekly timetable**, or **answer any academic question (just like Gemini)**!",
          timestamp: new Date().toLocaleTimeString()
        }
      ]
    };
    setSessions(prev => [newSession, ...prev]);
    setActiveSessionId(newSession.id);
  };

  const handleDeleteSession = (idToDelete: string, e: React.MouseEvent) => {
    e.stopPropagation(); // prevent selecting the session
    
    setSessions(prev => {
      const filtered = prev.filter(s => s.id !== idToDelete);
      if (filtered.length === 0) {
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
      }
      return filtered;
    });

    if (activeSessionId === idToDelete) {
      const remaining = sessions.filter(s => s.id !== idToDelete);
      if (remaining.length > 0) {
        setActiveSessionId(remaining[0].id);
      } else {
        setActiveSessionId("default-session-id");
      }
    }
  };

  const handleStartRename = (id: string, currentTitle: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setEditingSessionId(id);
    setEditingSessionTitle(currentTitle);
  };

  const handleSaveRename = (id: string) => {
    if (!editingSessionTitle.trim()) {
      setEditingSessionId(null);
      return;
    }
    setSessions(prev => prev.map(s => {
      if (s.id === id) {
        return { ...s, title: editingSessionTitle.trim() };
      }
      return s;
    }));
    setEditingSessionId(null);
  };

  const renderMessageContent = (text: string) => {
    const lines = text.split("\n");
    let inTable = false;
    let tableHeaders: string[] = [];
    let tableRows: string[][] = [];
    let inCodeBlock = false;
    let codeContent: string[] = [];
    
    const elements: React.ReactNode[] = [];
    
    const parseInlineBoldAndCode = (inlineText: string) => {
      let parts: { type: 'text' | 'bold' | 'code'; text: string }[] = [{ type: 'text', text: inlineText }];
      
      let nextParts: typeof parts = [];
      for (const p of parts) {
        if (p.type === 'text') {
          const split = p.text.split(/\*\*(.*?)\*\*/g);
          split.forEach((t, i) => {
            if (i % 2 === 1) {
              nextParts.push({ type: 'bold', text: t });
            } else if (t) {
              nextParts.push({ type: 'text', text: t });
            }
          });
        } else {
          nextParts.push(p);
        }
      }
      parts = nextParts;
      
      nextParts = [];
      for (const p of parts) {
        if (p.type === 'text') {
          const split = p.text.split(/`(.*?)`/g);
          split.forEach((t, i) => {
            if (i % 2 === 1) {
              nextParts.push({ type: 'code', text: t });
            } else if (t) {
              nextParts.push({ type: 'text', text: t });
            }
          });
        } else {
          nextParts.push(p);
        }
      }
      parts = nextParts;
      
      return parts.map((p, idx) => {
        if (p.type === 'bold') {
          return <strong key={idx} className="font-bold text-slate-900">{p.text}</strong>;
        }
        if (p.type === 'code') {
          return <code key={idx} className="font-mono bg-slate-100 text-red-600 px-1 py-0.5 rounded text-xs">{p.text}</code>;
        }
        return p.text;
      });
    };

    const flushTable = (key: string | number) => {
      if (tableRows.length === 0 && tableHeaders.length === 0) return null;
      const el = (
        <div key={`table-${key}`} className="my-3 overflow-x-auto border border-slate-200 rounded-xl">
          <table className="min-w-full divide-y divide-slate-200 text-left text-xs font-sans">
            <thead className="bg-slate-50 text-slate-700 font-semibold font-mono uppercase tracking-wider text-[10px]">
              <tr>
                {tableHeaders.map((h, i) => (
                  <th key={i} className="px-4 py-3 border-b border-slate-200">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white text-slate-700">
              {tableRows.map((row, rIdx) => (
                <tr key={rIdx} className="hover:bg-slate-50/50 transition">
                  {row.map((cell, cIdx) => (
                    <td key={cIdx} className="px-4 py-2.5 font-medium">
                      {parseInlineBoldAndCode(cell)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
      tableHeaders = [];
      tableRows = [];
      inTable = false;
      return el;
    };

    const flushCodeBlock = (key: string | number) => {
      const el = (
        <pre key={`code-${key}`} className="my-3 p-4 bg-slate-950 text-slate-100 rounded-xl overflow-x-auto font-mono text-xs border border-slate-800 leading-relaxed shadow-sm">
          <code>{codeContent.join("\n")}</code>
        </pre>
      );
      codeContent = [];
      inCodeBlock = false;
      return el;
    };

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      const trimmed = line.trim();

      if (trimmed.startsWith("```")) {
        if (inCodeBlock) {
          elements.push(flushCodeBlock(i));
        } else {
          if (inTable) elements.push(flushTable(i));
          inCodeBlock = true;
        }
        continue;
      }

      if (inCodeBlock) {
        codeContent.push(line);
        continue;
      }

      if (trimmed.startsWith("|") && trimmed.endsWith("|")) {
        const cells = line.split("|").map(c => c.trim()).filter((_, idx, arr) => idx > 0 && idx < arr.length - 1);
        const isSeparator = cells.every(c => c.startsWith(":") || c.endsWith(":") || c.startsWith("-"));
        if (isSeparator) {
          continue;
        }

        if (!inTable) {
          inTable = true;
          tableHeaders = cells;
        } else {
          tableRows.push(cells);
        }
        continue;
      } else {
        if (inTable) {
          elements.push(flushTable(i));
        }
      }

      if (trimmed.startsWith("### ")) {
        elements.push(
          <h3 key={i} className="text-sm font-bold font-serif text-slate-900 mt-4 mb-2 first:mt-0">
            {parseInlineBoldAndCode(trimmed.slice(4))}
          </h3>
        );
        continue;
      }
      if (trimmed.startsWith("#### ")) {
        elements.push(
          <h4 key={i} className="text-xs font-bold font-sans uppercase tracking-wider text-slate-850 mt-3 mb-1.5">
            {parseInlineBoldAndCode(trimmed.slice(5))}
          </h4>
        );
        continue;
      }
      if (trimmed.startsWith("## ")) {
        elements.push(
          <h2 key={i} className="text-base font-bold font-serif text-slate-900 mt-5 mb-2.5 first:mt-0">
            {parseInlineBoldAndCode(trimmed.slice(3))}
          </h2>
        );
        continue;
      }
      if (trimmed.startsWith("# ")) {
        elements.push(
          <h1 key={i} className="text-lg font-bold font-serif text-slate-900 mt-6 mb-3 first:mt-0">
            {parseInlineBoldAndCode(trimmed.slice(2))}
          </h1>
        );
        continue;
      }

      if (trimmed.startsWith("* ") || trimmed.startsWith("- ")) {
        elements.push(
          <div key={i} className="flex items-start gap-2 ml-3 my-1">
            <span className="text-slate-400 select-none mt-1 shrink-0">•</span>
            <span className="text-xs sm:text-sm text-slate-700 leading-relaxed">
              {parseInlineBoldAndCode(trimmed.slice(2))}
            </span>
          </div>
        );
        continue;
      }

      const numberedMatch = trimmed.match(/^(\d+)\.\s(.*)/);
      if (numberedMatch) {
        elements.push(
          <div key={i} className="flex items-start gap-2 ml-3 my-1">
            <span className="font-mono text-[11px] font-bold text-slate-400 select-none mt-1 shrink-0">{numberedMatch[1]}.</span>
            <span className="text-xs sm:text-sm text-slate-700 leading-relaxed">
              {parseInlineBoldAndCode(numberedMatch[2])}
            </span>
          </div>
        );
        continue;
      }

      if (trimmed === "") {
        elements.push(<div key={i} className="h-2" />);
      } else {
        elements.push(
          <p key={i} className="text-xs sm:text-sm text-slate-750 leading-relaxed mb-2 last:mb-0">
            {parseInlineBoldAndCode(line)}
          </p>
        );
      }
    }

    if (inTable) elements.push(flushTable("final"));
    if (inCodeBlock) elements.push(flushCodeBlock("final"));

    return elements;
  };

  const suggestions = [
    "Reschedule my low priority tasks because today is overloaded.",
    "Draft a 30-minute breakdown plan for my physics task.",
    "Add a high priority goal to study calculus for 2 hours.",
    "Help me schedule a slot today for my essay writing."
  ];

  const handleSuggestionClick = (suggest: string) => {
    setInput(suggest);
  };

  return (
    <div className="flex bg-white border border-slate-200 rounded-3xl h-[640px] overflow-hidden shadow-xs relative">
      {/* Sessions History Sidebar */}
      <div 
        className={`${
          isSidebarOpen ? "w-64 border-r border-slate-150" : "w-0"
        } shrink-0 bg-slate-50 transition-all duration-300 flex flex-col h-full overflow-hidden`}
      >
        <div className="p-4 border-b border-slate-150 flex items-center justify-between">
          <div className="flex items-center gap-1.5 text-slate-800">
            <History className="w-4 h-4 text-slate-500" />
            <span className="text-xs font-mono font-bold uppercase tracking-wider">Chat History</span>
          </div>
          <button
            id="new-chat-sidebar-btn"
            onClick={handleStartNewSession}
            className="p-1.5 bg-black hover:bg-slate-800 text-white rounded-lg transition-all active:scale-95 cursor-pointer flex items-center gap-1"
            title="New Chat"
          >
            <Plus className="w-3.5 h-3.5" />
            <span className="text-[10px] font-semibold pr-1">New</span>
          </button>
        </div>

        {/* Sessions List */}
        <div className="flex-1 overflow-y-auto p-2.5 space-y-1.5 custom-scrollbar">
          {sessions.map((s) => {
            const isActive = s.id === activeSessionId;
            const isEditing = s.id === editingSessionId;
            return (
              <div
                id={`chat-session-${s.id}`}
                key={s.id}
                onClick={() => !isEditing && setActiveSessionId(s.id)}
                className={`group flex items-center justify-between p-3 rounded-xl cursor-pointer transition-all ${
                  isActive 
                    ? "bg-white border border-slate-200 shadow-3xs text-black" 
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                }`}
              >
                {isEditing ? (
                  <div className="flex items-center gap-2 min-w-0 flex-1" onClick={(e) => e.stopPropagation()}>
                    <MessageCircle className="w-4 h-4 shrink-0 text-indigo-500 animate-pulse" />
                    <div className="min-w-0 flex-1">
                      <input
                        type="text"
                        className="w-full text-xs font-medium px-1.5 py-0.5 border border-indigo-400 rounded-lg focus:outline-none focus:ring-1 focus:ring-indigo-500 bg-white text-slate-900 font-sans"
                        value={editingSessionTitle}
                        onChange={(e) => setEditingSessionTitle(e.target.value)}
                        onBlur={() => handleSaveRename(s.id)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") handleSaveRename(s.id);
                          if (e.key === "Escape") setEditingSessionId(null);
                        }}
                        autoFocus
                      />
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center gap-2 min-w-0 flex-1">
                    <MessageCircle className={`w-4 h-4 shrink-0 ${isActive ? "text-black" : "text-slate-400"}`} />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-medium truncate leading-none">
                        {s.title}
                      </p>
                      <span className="text-[9px] text-slate-400 font-mono mt-1 block">
                        {s.messages.length} messages
                      </span>
                    </div>
                  </div>
                )}

                {isEditing ? (
                  <div className="flex items-center gap-0.5 shrink-0 ml-1.5" onClick={(e) => e.stopPropagation()}>
                    <button
                      onClick={() => handleSaveRename(s.id)}
                      className="p-1 text-green-600 hover:bg-green-50 rounded-lg transition-all"
                      title="Save Name"
                    >
                      <Check className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => setEditingSessionId(null)}
                      className="p-1 text-slate-400 hover:bg-slate-100 rounded-lg transition-all"
                      title="Cancel"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ) : (
                  <div className="flex items-center gap-0.5 shrink-0 ml-1.5">
                    <button
                      id={`edit-session-btn-${s.id}`}
                      onClick={(e) => handleStartRename(s.id, s.title, e)}
                      className="opacity-0 group-hover:opacity-100 p-1 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-all"
                      title="Rename Chat"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      id={`delete-session-btn-${s.id}`}
                      onClick={(e) => handleDeleteSession(s.id, e)}
                      className="opacity-0 group-hover:opacity-100 p-1 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-all shrink-0"
                      title="Delete Session"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Main Chat Container */}
      <div className="flex-1 flex flex-col h-full bg-white relative min-w-0">
        {/* Toggle Sidebar Button */}
        <button
          id="toggle-history-sidebar-btn"
          onClick={() => setIsSidebarOpen(!isSidebarOpen)}
          className="absolute left-3 top-3.5 z-10 p-1.5 bg-white border border-slate-200 hover:border-slate-350 text-slate-600 rounded-lg hover:bg-slate-50 transition cursor-pointer flex items-center gap-1.5 shadow-2xs"
          title={isSidebarOpen ? "Collapse history" : "Expand history"}
        >
          {isSidebarOpen ? <ChevronLeft className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
          <span className="text-[10px] font-mono uppercase tracking-wider pr-1">History</span>
        </button>

        {/* Header */}
        <div className="flex items-center justify-between p-4 pl-24 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-slate-50 text-slate-800 rounded-xl border border-slate-200">
              <Bot className="w-5 h-5 animate-pulse text-[#000000]" />
            </div>
            <div>
              <h3 className="font-semibold text-slate-900 text-sm font-serif">Kairos Assistant</h3>
              <div className="flex items-center gap-1.5 mt-0.5">
                <span className="text-[9px] text-[#6F6F6F] font-mono block">
                  Executive AI Intelligence • {activeSession.title}
                </span>
                <button
                  id="rename-active-session-header-btn"
                  onClick={() => handleStartRename(activeSession.id, activeSession.title)}
                  className="p-0.5 hover:bg-slate-100 rounded text-slate-400 hover:text-slate-700 transition"
                  title="Rename Current Chat"
                >
                  <Pencil className="w-2.5 h-2.5" />
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Suggestion Grid (Only show on new chat / 1 welcome message) */}
        {messages.length === 1 && (
          <div className="px-6 pt-4 pb-2 space-y-2.5">
            <span className="text-[10px] font-mono font-semibold text-slate-400 uppercase tracking-wider block">Suggested Actions</span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {suggestions.map((s, idx) => {
                let icon = <Sparkles className="w-4 h-4 text-slate-700" />;
                if (idx === 0) icon = <Clock className="w-4 h-4 text-amber-500 animate-pulse" />;
                if (idx === 1) icon = <Bot className="w-4 h-4 text-indigo-500" />;
                if (idx === 2) icon = <PlusSquare className="w-4 h-4 text-emerald-600" />;
                if (idx === 3) icon = <Calendar className="w-4 h-4 text-blue-500" />;

                return (
                  <button
                    id={`suggestion-chip-${idx}`}
                    key={idx}
                    onClick={() => handleSuggestionClick(s)}
                    className="text-left text-xs font-sans text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-200 hover:border-slate-350 p-3 rounded-2xl transition-all hover:shadow-2xs cursor-pointer flex items-start gap-2.5 group active:scale-[0.98]"
                  >
                    <div className="p-1.5 bg-white border border-slate-200 rounded-xl group-hover:bg-slate-50 transition shrink-0">
                      {icon}
                    </div>
                    <span className="font-medium leading-relaxed">{s}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-6 space-y-4 custom-scrollbar">
          {messages.map((m) => {
            const isModel = m.role === "model";
            return (
              <div
                key={m.id}
                className={`flex items-start gap-2.5 max-w-[85%] ${isModel ? "mr-auto" : "ml-auto flex-row-reverse"}`}
              >
                <div className={`p-1.5 rounded-lg shrink-0 ${isModel ? "bg-slate-50 border border-slate-250 text-slate-850" : "bg-slate-100 text-slate-600"}`}>
                  {isModel ? <Bot className="w-4 h-4" /> : <User className="w-4 h-4" />}
                </div>

                <div className="flex flex-col gap-1">
                  <div className={`p-3.5 rounded-2xl text-slate-800 ${
                    isModel 
                      ? "bg-slate-50 border border-slate-150 rounded-tl-sm" 
                      : "bg-[#000000] text-white rounded-tr-sm"
                  }`}>
                    {renderMessageContent(m.text)}
                    
                    {/* Action execution prompt inside bubble */}
                    {isModel && m.suggestedAction && m.suggestedAction.type !== "NONE" && (
                      <div className="mt-2.5 bg-white border border-slate-200 rounded-xl p-2.5 flex items-center justify-between gap-2 shadow-3xs">
                        <div className="flex items-center gap-1.5">
                          <Calendar className="w-3.5 h-3.5 text-slate-600" />
                          <span className="text-[10px] font-mono text-slate-500 font-semibold">Trigger: {m.suggestedAction.type}</span>
                        </div>
                        <span className="text-[9px] px-1.5 py-0.5 bg-emerald-50 text-emerald-700 font-bold border border-emerald-100 rounded">Action Enabled</span>
                      </div>
                    )}
                  </div>
                  <span className={`text-[9px] text-slate-400 font-sans ${isModel ? "self-start" : "self-end"}`}>
                    {m.timestamp}
                  </span>
                </div>
              </div>
            );
          })}

          {isTyping && (
            <div className="flex items-start gap-2.5 max-w-[80%]">
              <div className="p-1.5 bg-slate-50 text-slate-800 rounded-lg border border-slate-200 shrink-0">
                <Bot className="w-4 h-4 animate-bounce" />
              </div>
              <div className="bg-slate-50 border border-slate-150 p-3 rounded-2xl rounded-tl-sm flex items-center gap-1.5">
                <Loader2 className="w-4 h-4 animate-spin text-slate-800" />
                <span className="text-xs text-slate-400 italic font-sans">Kairos is compiling...</span>
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Dynamic Wizard Inline Slide-up Drawer */}
        <AnimatePresence>
          {activeForm && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ type: "spring", duration: 0.4, bounce: 0.1 }}
              className="absolute bottom-[115px] left-0 right-0 bg-slate-50 border-t border-slate-200 z-30 shadow-lg overflow-hidden"
            >
              <div className="p-5 space-y-4 max-h-[360px] overflow-y-auto">
                {activeForm === "exam_plan" && (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <div className="p-1.5 bg-[#4F46E5]/10 rounded-lg text-[#4F46E5]">
                          <BookOpen className="w-4 h-4" />
                        </div>
                        <h4 className="text-xs font-bold font-sans uppercase tracking-wider text-slate-800">Exam Study Plan & Timeline Generator</h4>
                      </div>
                      <span className="text-[10px] font-mono text-slate-400">Generates custom day-plans</span>
                    </div>
                    
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[10px] font-mono text-slate-500 uppercase tracking-wider mb-1">Subject / Exam Title</label>
                        <input
                          id="input-exam-subject"
                          type="text"
                          placeholder="e.g. Physics Midterm, Calculus"
                          value={examSubject}
                          onChange={(e) => setExamSubject(e.target.value)}
                          className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-800 focus:outline-none focus:ring-1 focus:ring-[#4F46E5]"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-mono text-slate-500 uppercase tracking-wider mb-1">Exam Date / Timeline</label>
                        <input
                          id="input-exam-date"
                          type="text"
                          placeholder="e.g. July 5th, Next Monday"
                          value={examDate}
                          onChange={(e) => setExamDate(e.target.value)}
                          className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-800 focus:outline-none focus:ring-1 focus:ring-[#4F46E5]"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[10px] font-mono text-slate-500 uppercase tracking-wider mb-1">Total Prep Time Available</label>
                        <select
                          id="select-exam-hours"
                          value={examHours}
                          onChange={(e) => setExamHours(e.target.value)}
                          className="w-full bg-white border border-slate-200 rounded-xl px-2 py-2 text-xs text-slate-850 focus:outline-none focus:ring-1 focus:ring-[#4F46E5]"
                        >
                          <option value="2 hours">2 Hours (Express Revision)</option>
                          <option value="4 hours">4 Hours (Standard Sprint)</option>
                          <option value="6 hours">6 Hours (Deep Focus Plan)</option>
                          <option value="Full day">Full Day Study block</option>
                          <option value="3 Days block">3-Day Progressive block</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-[10px] font-mono text-slate-500 uppercase tracking-wider mb-1">Primary Preparation Focus</label>
                        <select
                          id="select-exam-focus"
                          value={examFocus}
                          onChange={(e) => setExamFocus(e.target.value)}
                          className="w-full bg-white border border-slate-200 rounded-xl px-2 py-2 text-xs text-slate-850 focus:outline-none focus:ring-1 focus:ring-[#4F46E5]"
                        >
                          <option value="Reviewing core theoretical concepts & summaries">Theoretical revision</option>
                          <option value="Past Exam Papers and sample problems solving">Past papers practice</option>
                          <option value="Targeting and drilling weak topics & equations">Weakness deep drill</option>
                          <option value="Active recall tests, flashcard run and speed practice">Active recall test sprint</option>
                        </select>
                      </div>
                    </div>

                    <button
                      id="btn-generate-exam-plan"
                      type="button"
                      onClick={() => handleGenerateExamPlan()}
                      disabled={!examSubject.trim()}
                      className="w-full py-2 bg-[#4F46E5] hover:bg-[#4338CA] text-white rounded-xl text-xs font-semibold cursor-pointer transition disabled:opacity-45 disabled:cursor-not-allowed flex items-center justify-center gap-1.5"
                    >
                      <Sparkles className="w-3.5 h-3.5" /> Generate Professional Exam Study Plan
                    </button>
                  </div>
                )}

                {activeForm === "timetable" && (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <div className="p-1.5 bg-emerald-50 rounded-lg text-emerald-600">
                          <CalendarDays className="w-4 h-4" />
                        </div>
                        <h4 className="text-xs font-bold font-sans uppercase tracking-wider text-slate-800">Smart Study Timetable Builder</h4>
                      </div>
                      <span className="text-[10px] font-mono text-slate-400">Clean Markdown matrices</span>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[10px] font-mono text-slate-500 uppercase tracking-wider mb-1">Subjects to Include</label>
                        <input
                          id="input-tt-subjects"
                          type="text"
                          placeholder="e.g. Math, Biology, English, Coding"
                          value={ttSubjects}
                          onChange={(e) => setTtSubjects(e.target.value)}
                          className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-800 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-mono text-slate-500 uppercase tracking-wider mb-1">Days of Week</label>
                        <input
                          id="input-tt-days"
                          type="text"
                          placeholder="e.g. Monday to Friday, Full 7 Days"
                          value={ttDays}
                          onChange={(e) => setTtDays(e.target.value)}
                          className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-800 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[10px] font-mono text-slate-500 uppercase tracking-wider mb-1">Routine Target Vibe</label>
                        <select
                          id="select-tt-type"
                          value={ttType}
                          onChange={(e) => setTtType(e.target.value)}
                          className="w-full bg-white border border-slate-200 rounded-xl px-2 py-2 text-xs text-slate-850 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                        >
                          <option value="Balanced Study & Rest Routine">Balanced Study & Play</option>
                          <option value="Intense Study Bootcamp (High focus)">Intense Bootcamp Sprint</option>
                          <option value="Productive Morning-Oriented routine">Early Morning Grind</option>
                          <option value="Late Night focused study timetable">Night Owl Special</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-[10px] font-mono text-slate-500 uppercase tracking-wider mb-1">Daily Available Study Window</label>
                        <input
                          id="input-tt-hours"
                          type="text"
                          placeholder="e.g. 09:00 to 17:00, 16:00 to 22:00"
                          value={ttHours}
                          onChange={(e) => setTtHours(e.target.value)}
                          className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-800 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                        />
                      </div>
                    </div>

                    <button
                      id="btn-generate-timetable"
                      type="button"
                      onClick={() => handleGenerateTimetable()}
                      disabled={!ttSubjects.trim()}
                      className="w-full py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-semibold cursor-pointer transition disabled:opacity-45 disabled:cursor-not-allowed flex items-center justify-center gap-1.5"
                    >
                      <Sparkles className="w-3.5 h-3.5" /> Compile Customized Weekly Timetable
                    </button>
                  </div>
                )}

                {activeForm === "general_qa" && (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <div className="p-1.5 bg-indigo-50 rounded-lg text-indigo-600">
                          <HelpCircle className="w-4 h-4" />
                        </div>
                        <h4 className="text-xs font-bold font-sans uppercase tracking-wider text-slate-800">Academic Tutoring & General Q&A</h4>
                      </div>
                      <span className="text-[10px] font-mono text-slate-400">Just like Gemini</span>
                    </div>

                    <div>
                      <label className="block text-[10px] font-mono text-slate-500 uppercase tracking-wider mb-1">I want Kairos to:</label>
                      <div className="grid grid-cols-3 gap-1.5 mb-2.5">
                        <button
                          type="button"
                          onClick={() => {
                            setQaCategory("Explain a Complex Concept");
                            setQaTopic("Explain the concept of recursion from first principles with clear real-world examples.");
                          }}
                          className={`py-1.5 rounded-lg text-[10px] font-medium border text-center transition cursor-pointer ${
                            qaCategory === "Explain a Complex Concept"
                              ? "bg-indigo-50 text-indigo-700 border-indigo-200 font-semibold"
                              : "bg-white text-slate-650 border-slate-200 hover:bg-slate-50"
                          }`}
                        >
                          🧠 Explain Concept
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setQaCategory("Create a Condensed Study Guide");
                            setQaTopic("Create a quick-reference study guide for Classical Mechanics including standard formulas.");
                          }}
                          className={`py-1.5 rounded-lg text-[10px] font-medium border text-center transition cursor-pointer ${
                            qaCategory === "Create a Condensed Study Guide"
                              ? "bg-indigo-50 text-indigo-700 border-indigo-200 font-semibold"
                              : "bg-white text-slate-650 border-slate-200 hover:bg-slate-50"
                          }`}
                        >
                          📝 Make Study Guide
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setQaCategory("Step-by-Step Problem Solver");
                            setQaTopic("Solve the derivative of x^2 * sin(x) showing every intermediate logical step clearly.");
                          }}
                          className={`py-1.5 rounded-lg text-[10px] font-medium border text-center transition cursor-pointer ${
                            qaCategory === "Step-by-Step Problem Solver"
                              ? "bg-indigo-50 text-indigo-700 border-indigo-200 font-semibold"
                              : "bg-white text-slate-650 border-slate-200 hover:bg-slate-50"
                          }`}
                        >
                          🔬 Solve Problem
                        </button>
                      </div>

                      <label className="block text-[10px] font-mono text-slate-500 uppercase tracking-wider mb-1">Your Question or Topic Description</label>
                      <textarea
                        id="textarea-qa-topic"
                        rows={3}
                        placeholder="Type any conceptual question, complex topic, writing prompt, or math exercise here..."
                        value={qaTopic}
                        onChange={(e) => setQaTopic(e.target.value)}
                        className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-850 focus:outline-none focus:ring-1 focus:ring-indigo-500 font-sans"
                      />
                    </div>

                    <button
                      id="btn-submit-qa"
                      type="button"
                      onClick={() => handleGenerateQA()}
                      disabled={!qaTopic.trim()}
                      className="w-full py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-semibold cursor-pointer transition disabled:opacity-45 disabled:cursor-not-allowed flex items-center justify-center gap-1.5"
                    >
                      <Sparkles className="w-3.5 h-3.5" /> Send Query to Gemini AI
                    </button>
                  </div>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* AI Tools Selection Row */}
        <div className="px-4 py-2 border-t border-slate-100 bg-slate-50/50 flex items-center justify-between">
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5">
            <span className="text-[9px] font-mono font-bold text-slate-400 uppercase tracking-wider shrink-0 mr-1.5">AI Wizards:</span>
            
            <button
              id="btn-exam-wizard"
              type="button"
              onClick={() => setActiveForm(activeForm === "exam_plan" ? null : "exam_plan")}
              className={`px-3 py-1.5 rounded-full text-[11px] font-medium font-sans flex items-center gap-1.5 transition shrink-0 cursor-pointer ${
                activeForm === "exam_plan" 
                  ? "bg-[#4F46E5]/10 text-[#4F46E5] border border-[#4F46E5]/30 shadow-3xs"
                  : "bg-white border border-slate-200 text-slate-650 hover:bg-slate-100 hover:text-slate-800"
              }`}
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>Exam Study Plan</span>
            </button>

            <button
              id="btn-timetable-wizard"
              type="button"
              onClick={() => setActiveForm(activeForm === "timetable" ? null : "timetable")}
              className={`px-3 py-1.5 rounded-full text-[11px] font-medium font-sans flex items-center gap-1.5 transition shrink-0 cursor-pointer ${
                activeForm === "timetable" 
                  ? "bg-emerald-50 text-emerald-700 border border-emerald-200 shadow-3xs"
                  : "bg-white border border-slate-200 text-slate-650 hover:bg-slate-100 hover:text-slate-800"
              }`}
            >
              <CalendarDays className="w-3.5 h-3.5" />
              <span>Smart Timetable</span>
            </button>

            <button
              id="btn-qa-wizard"
              type="button"
              onClick={() => setActiveForm(activeForm === "general_qa" ? null : "general_qa")}
              className={`px-3 py-1.5 rounded-full text-[11px] font-medium font-sans flex items-center gap-1.5 transition shrink-0 cursor-pointer ${
                activeForm === "general_qa" 
                  ? "bg-indigo-50 text-indigo-700 border border-indigo-200 shadow-3xs"
                  : "bg-white border border-slate-200 text-slate-650 hover:bg-slate-100 hover:text-slate-800"
              }`}
            >
              <HelpCircle className="w-3.5 h-3.5" />
              <span>Academic Q&A</span>
            </button>
          </div>
          
          {activeForm && (
            <button
              id="btn-close-active-wizard"
              type="button"
              onClick={() => setActiveForm(null)}
              className="text-[10px] font-mono text-slate-400 hover:text-red-500 flex items-center gap-0.5 cursor-pointer shrink-0"
            >
              <X className="w-3.5 h-3.5" /> Close Tool
            </button>
          )}
        </div>

        {/* Input */}
        <form onSubmit={handleSend} className="p-4 border-t border-slate-100 flex gap-2">
          <input
            id="chat-user-input"
            type="text"
            placeholder="Ask Kairos to schedule, warn, or reorder..."
            value={input}
            onChange={(e) => setInput(e.target.value)}
            className="flex-1 bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm text-slate-800 focus:outline-none focus:ring-1 focus:ring-black focus:bg-white font-sans"
          />
          <button
            id="submit-chat-msg-btn"
            type="submit"
            disabled={!input.trim() || isTyping}
            className="p-3 bg-[#000000] hover:bg-[#222222] text-white rounded-xl disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer flex items-center justify-center"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      </div>
    </div>
  );
}
