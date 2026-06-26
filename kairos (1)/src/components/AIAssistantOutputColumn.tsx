import React, { useState, useEffect } from "react";
import { 
  Pin, Trash2, Search, CalendarDays, BookOpen, HelpCircle, 
  ChevronDown, ChevronUp, Sparkles, Clock, ArrowRight, ExternalLink,
  Layers, Check, Star
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { ChatSession, ChatMessage } from "../types";

interface AIAssistantOutputColumnProps {
  sessions: ChatSession[];
  onOpenChatAndForm: (formType: "exam_plan" | "timetable" | "general_qa") => void;
}

export default function AIAssistantOutputColumn({ 
  sessions, 
  onOpenChatAndForm 
}: AIAssistantOutputColumnProps) {
  
  const [activeTab, setActiveTab] = useState<"all" | "timetable" | "study_plan" | "qa" | "general">("all");
  const [searchQuery, setSearchQuery] = useState("");
  
  // Pinned items state stored in local storage
  const [pinnedIds, setPinnedIds] = useState<string[]>(() => {
    const saved = localStorage.getItem("kairos_pinned_ai_outputs");
    return saved ? JSON.parse(saved) : [];
  });

  // Track expanded cards
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});

  // Deleted/Dismissed messages state
  const [dismissedIds, setDismissedIds] = useState<string[]>(() => {
    const saved = localStorage.getItem("kairos_dismissed_ai_outputs");
    return saved ? JSON.parse(saved) : [];
  });

  useEffect(() => {
    localStorage.setItem("kairos_pinned_ai_outputs", JSON.stringify(pinnedIds));
  }, [pinnedIds]);

  useEffect(() => {
    localStorage.setItem("kairos_dismissed_ai_outputs", JSON.stringify(dismissedIds));
  }, [dismissedIds]);

  // Helper to classify AI answers
  const classifyOutput = (text: string): "timetable" | "study_plan" | "qa" | "general" => {
    const low = text.toLowerCase();
    
    // Explicit indicators
    if (low.includes("timetable") || low.includes("weekly study timetable") || low.includes("| monday |") || low.includes("| mon |") || low.includes("| day |") || low.includes("| time |") || low.includes("| hour |")) {
      return "timetable";
    }
    if (low.includes("study day plan") || low.includes("study plan") || low.includes("hour-by-hour") || low.includes("revision focus") || low.includes("exam study plan")) {
      return "study_plan";
    }
    if (low.includes("academic tutoring") || low.includes("tutor") || low.includes("step-by-step problem solver") || low.includes("explain a complex concept") || low.includes("study guide") || low.includes("explanation")) {
      return "qa";
    }
    return "general";
  };

  // Extract all AI-generated model messages across all sessions
  const allAIOutputs = React.useMemo(() => {
    const outputs: { 
      message: ChatMessage; 
      sessionTitle: string; 
      sessionId: string; 
      category: "timetable" | "study_plan" | "qa" | "general" 
    }[] = [];

    sessions.forEach(session => {
      session.messages.forEach(msg => {
        // Exclude system/welcome model messages
        if (msg.role === "model" && !msg.id.startsWith("welcome") && !msg.text.includes("I am **Kairos**")) {
          // Check if not dismissed
          if (!dismissedIds.includes(msg.id)) {
            outputs.push({
              message: msg,
              sessionTitle: session.title,
              sessionId: session.id,
              category: classifyOutput(msg.text)
            });
          }
        }
      });
    });

    // Sort by: Pinned first, then by chronological order (we can reverse to show newest first)
    // Note: Since message ids might not be ordered, we can reverse the list as messages are appended.
    return outputs.reverse();
  }, [sessions, dismissedIds]);

  // Filter outputs
  const filteredOutputs = React.useMemo(() => {
    return allAIOutputs.filter(out => {
      // Tab filter
      if (activeTab !== "all" && out.category !== activeTab) {
        return false;
      }
      // Search query filter
      if (searchQuery.trim() !== "") {
        const query = searchQuery.toLowerCase();
        const matchesText = out.message.text.toLowerCase().includes(query);
        const matchesTitle = out.sessionTitle.toLowerCase().includes(query);
        return matchesText || matchesTitle;
      }
      return true;
    }).sort((a, b) => {
      const aPinned = pinnedIds.includes(a.message.id);
      const bPinned = pinnedIds.includes(b.message.id);
      if (aPinned && !bPinned) return -1;
      if (!aPinned && bPinned) return 1;
      return 0; // Maintain recent-first order
    });
  }, [allAIOutputs, activeTab, searchQuery, pinnedIds]);

  const togglePin = (msgId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setPinnedIds(prev => 
      prev.includes(msgId) ? prev.filter(id => id !== msgId) : [...prev, msgId]
    );
  };

  const dismissOutput = (msgId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setDismissedIds(prev => [...prev, msgId]);
  };

  const toggleExpand = (msgId: string) => {
    setExpandedIds(prev => ({
      ...prev,
      [msgId]: !prev[msgId]
    }));
  };

  // Beautiful parsing engine matching AIChatBubble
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

  const getCategoryMeta = (cat: string) => {
    switch (cat) {
      case "timetable":
        return {
          icon: <CalendarDays className="w-3.5 h-3.5 text-emerald-600" />,
          label: "Weekly Timetable",
          badgeClass: "bg-emerald-50 text-emerald-700 border-emerald-150"
        };
      case "study_plan":
        return {
          icon: <BookOpen className="w-3.5 h-3.5 text-[#4F46E5]" />,
          label: "Study Plan",
          badgeClass: "bg-[#4F46E5]/10 text-[#4F46E5] border-[#4F46E5]/20"
        };
      case "qa":
        return {
          icon: <HelpCircle className="w-3.5 h-3.5 text-purple-600" />,
          label: "Tutoring Q&A",
          badgeClass: "bg-purple-50 text-purple-700 border-purple-150"
        };
      default:
        return {
          icon: <Sparkles className="w-3.5 h-3.5 text-slate-500" />,
          label: "Executive Plan",
          badgeClass: "bg-slate-50 text-slate-700 border-slate-200"
        };
    }
  };

  return (
    <div className="bg-white border border-slate-200 rounded-3xl p-5 shadow-sm flex flex-col h-[580px]">
      {/* Title block */}
      <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-3 shrink-0">
        <div className="flex items-center gap-2">
          <div className="p-1.5 bg-[#4F46E5]/10 rounded-xl text-[#4F46E5]">
            <Sparkles className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-900 font-sans leading-tight">AI Generated Output</h3>
            <span className="text-[10px] text-slate-500 font-serif italic block">Active Timetables, study plans & tutorials</span>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {dismissedIds.length > 0 && (
            <button
              onClick={() => setDismissedIds([])}
              className="text-[10px] font-sans font-semibold text-slate-500 hover:text-[#4F46E5] hover:underline cursor-pointer transition mr-1"
              title="Restore all archived items"
            >
              Restore All
            </button>
          )}
          <span className="text-[10px] font-mono bg-slate-100 border border-slate-200 text-slate-600 px-2 py-0.5 rounded-full font-semibold">
            {filteredOutputs.length} Entries
          </span>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 bg-slate-100 p-1 rounded-xl mb-3 border border-slate-200/60 text-[11px] font-semibold shrink-0">
        <button
          onClick={() => setActiveTab("all")}
          className={`flex-1 py-1.5 text-center rounded-lg transition cursor-pointer ${
            activeTab === "all" ? "bg-white text-slate-950 shadow-3xs font-bold" : "text-slate-600 hover:text-slate-900"
          }`}
        >
          All
        </button>
        <button
          onClick={() => setActiveTab("timetable")}
          className={`flex-1 py-1.5 text-center rounded-lg transition cursor-pointer ${
            activeTab === "timetable" ? "bg-emerald-50 text-emerald-800 shadow-3xs font-bold" : "text-slate-650 hover:text-emerald-700"
          }`}
        >
          Timetables
        </button>
        <button
          onClick={() => setActiveTab("study_plan")}
          className={`flex-1 py-1.5 text-center rounded-lg transition cursor-pointer ${
            activeTab === "study_plan" ? "bg-[#4F46E5]/10 text-[#4F46E5] shadow-3xs font-bold" : "text-slate-650 hover:text-[#4F46E5]"
          }`}
        >
          Study Plans
        </button>
        <button
          onClick={() => setActiveTab("qa")}
          className={`flex-1 py-1.5 text-center rounded-lg transition cursor-pointer ${
            activeTab === "qa" ? "bg-purple-50 text-purple-800 shadow-3xs font-bold" : "text-slate-650 hover:text-purple-700"
          }`}
        >
          Q&A
        </button>
      </div>

      {/* Search Input */}
      <div className="relative mb-3 shrink-0">
        <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
          <Search className="w-3.5 h-3.5" />
        </span>
        <input
          type="text"
          placeholder="Search timetables, subjects, topics..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-4 py-2 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-[#4F46E5] focus:bg-white transition"
        />
      </div>

      {/* List content */}
      <div className="flex-1 overflow-y-auto pr-1 space-y-3 scrollbar-thin">
        {filteredOutputs.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center p-6 bg-slate-50 border border-slate-100 rounded-2xl">
            <div className="p-3 bg-white rounded-full border border-slate-200/50 shadow-sm mb-3">
              <Sparkles className="w-6 h-6 text-[#4F46E5] animate-pulse" />
            </div>
            <h4 className="text-xs font-bold text-slate-800 font-sans">No Custom AI Outputs</h4>
            <p className="text-[10px] text-slate-500 max-w-[200px] mt-1 mb-4 leading-relaxed">
              Generate customizable study plans, schedules, and tutorial summaries using our Kairos Wizards.
            </p>
            
            <div className="w-full space-y-1.5">
              <button
                onClick={() => onOpenChatAndForm("exam_plan")}
                className="w-full py-2 bg-white hover:bg-indigo-50 border border-slate-200 text-slate-750 font-semibold text-[10px] rounded-xl flex items-center justify-center gap-1.5 transition cursor-pointer shadow-3xs"
              >
                <BookOpen className="w-3.5 h-3.5 text-[#4F46E5]" /> Build Exam Study Plan
              </button>
              <button
                onClick={() => onOpenChatAndForm("timetable")}
                className="w-full py-2 bg-white hover:bg-emerald-50 border border-slate-200 text-slate-750 font-semibold text-[10px] rounded-xl flex items-center justify-center gap-1.5 transition cursor-pointer shadow-3xs"
              >
                <CalendarDays className="w-3.5 h-3.5 text-emerald-600" /> Create Weekly Timetable
              </button>
              <button
                onClick={() => onOpenChatAndForm("general_qa")}
                className="w-full py-2 bg-white hover:bg-purple-50 border border-slate-200 text-slate-750 font-semibold text-[10px] rounded-xl flex items-center justify-center gap-1.5 transition cursor-pointer shadow-3xs"
              >
                <HelpCircle className="w-3.5 h-3.5 text-purple-600" /> Ask Tutors Question
              </button>
            </div>
          </div>
        ) : (
          filteredOutputs.map(({ message, sessionTitle, category }) => {
            const isPinned = pinnedIds.includes(message.id);
            const isExpanded = !!expandedIds[message.id];
            const meta = getCategoryMeta(category);
            
            return (
              <div 
                key={message.id}
                className={`border rounded-2xl transition-all duration-200 overflow-hidden ${
                  isPinned 
                    ? "bg-amber-50/25 border-amber-200 shadow-3xs hover:bg-amber-50/40" 
                    : "bg-slate-50/35 border-slate-200/80 hover:bg-slate-50/80 hover:border-slate-300"
                }`}
              >
                {/* Card Header (always visible) */}
                <div 
                  onClick={() => toggleExpand(message.id)}
                  className="p-3.5 cursor-pointer flex items-start justify-between gap-2 select-none"
                >
                  <div className="flex-1 space-y-1.5 min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className={`text-[9px] font-semibold px-2 py-0.5 rounded-full border flex items-center gap-1 font-sans ${meta.badgeClass}`}>
                        {meta.icon}
                        {meta.label}
                      </span>
                      
                      {isPinned && (
                        <span className="text-[9px] font-bold text-amber-700 bg-amber-100/60 border border-amber-200 px-1.5 py-0.5 rounded-full flex items-center gap-0.5 font-sans">
                          <Pin className="w-2.5 h-2.5 shrink-0 fill-current" /> Pinned
                        </span>
                      )}
                    </div>

                    {/* Preview / Snippet */}
                    <div className="text-xs font-semibold text-slate-850 line-clamp-1 leading-normal font-sans pr-4">
                      {sessionTitle}
                    </div>

                    <div className="flex items-center gap-2 text-[9px] font-mono text-slate-400">
                      <Clock className="w-3 h-3 text-slate-350" />
                      <span>{message.timestamp}</span>
                    </div>
                  </div>

                  {/* Actions buttons */}
                  <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                    <button
                      onClick={(e) => togglePin(message.id, e)}
                      className={`p-1.5 rounded-lg border cursor-pointer transition ${
                        isPinned 
                          ? "bg-amber-50 border-amber-200 text-amber-600 hover:bg-amber-100" 
                          : "bg-white border-slate-200 text-slate-400 hover:text-slate-850 hover:bg-slate-100"
                      }`}
                      title={isPinned ? "Unpin output" : "Pin output to top"}
                    >
                      <Pin className={`w-3.5 h-3.5 ${isPinned ? "fill-current" : ""}`} />
                    </button>
                    
                    <button
                      onClick={(e) => dismissOutput(message.id, e)}
                      className="p-1.5 bg-white border border-slate-200 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 hover:border-red-100 cursor-pointer transition"
                      title="Archive output"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>

                    <button
                      onClick={() => toggleExpand(message.id)}
                      className="p-1.5 bg-white border border-slate-200 rounded-lg text-slate-600 hover:text-slate-900 cursor-pointer transition ml-0.5"
                    >
                      {isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                </div>

                {/* Collapsible content container */}
                <AnimatePresence initial={false}>
                  {isExpanded && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.2 }}
                      className="border-t border-slate-200 bg-white"
                    >
                      <div className="p-4 overflow-x-auto text-xs font-sans max-h-[350px] overflow-y-auto select-text scrollbar-thin">
                        <div className="prose prose-slate prose-xs max-w-none text-slate-700 leading-relaxed space-y-1.5">
                          {renderMessageContent(message.text)}
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
