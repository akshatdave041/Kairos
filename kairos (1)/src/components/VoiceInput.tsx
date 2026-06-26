import React, { useState, useEffect, useRef } from "react";
import { Mic, MicOff, AlertCircle, Loader2, Sparkles, Send } from "lucide-react";
import { parseNaturalLanguageTask } from "../utils/api";
import { Task } from "../types";
import { motion, AnimatePresence } from "motion/react";

interface VoiceInputProps {
  existingTasks: Task[];
  onTaskCreated: (task: Task) => void;
  onClose?: () => void;
}

export default function VoiceInput({ existingTasks, onTaskCreated, onClose }: VoiceInputProps) {
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [textInput, setTextInput] = useState("");
  const recognitionRef = useRef<any>(null);

  useEffect(() => {
    // Check Web Speech API availability
    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (!SpeechRecognition) {
      setError("Web Speech API is not supported in this browser. You can still type in natural language below!");
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = "en-US";

    recognition.onstart = () => {
      setIsListening(true);
      setError(null);
    };

    recognition.onerror = (event: any) => {
      console.error("Speech Recognition Error", event);
      if (event.error === "not-allowed") {
        setError("Microphone permission denied. Please allow microphone access.");
      } else {
        setError(`Speech recognition error: ${event.error}`);
      }
      setIsListening(false);
    };

    recognition.onend = () => {
      setIsListening(false);
    };

    recognition.onresult = (event: any) => {
      let interimTranscript = "";
      let finalTranscript = "";

      for (let i = event.resultIndex; i < event.results.length; ++i) {
        if (event.results[i].isFinal) {
          finalTranscript += event.results[i][0].transcript;
        } else {
          interimTranscript += event.results[i][0].transcript;
        }
      }

      const activeTranscript = finalTranscript || interimTranscript;
      setTranscript(activeTranscript);
      setTextInput(activeTranscript);
    };

    recognitionRef.current = recognition;

    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.stop();
      }
    };
  }, []);

  const toggleListening = () => {
    if (!recognitionRef.current) {
      setError("Speech recognition is not available.");
      return;
    }

    if (isListening) {
      recognitionRef.current.stop();
    } else {
      setTranscript("");
      setError(null);
      try {
        recognitionRef.current.start();
      } catch (e) {
        console.error(e);
        setError("Could not start speech recognition. Please try again.");
      }
    }
  };

  const handleProcessText = async (inputText: string) => {
    if (!inputText.trim()) return;

    setIsProcessing(true);
    setError(null);

    try {
      const parsedTask = await parseNaturalLanguageTask(inputText, existingTasks);
      if (parsedTask) {
        const newTask: Task = {
          ...parsedTask,
          id: Math.random().toString(36).substring(2, 9),
          completed: false,
          completedSubtasks: [],
          order: existingTasks.length
        };
        onTaskCreated(newTask);
        setTranscript("");
        setTextInput("");
        if (onClose) onClose();
      } else {
        setError("AI could not extract a valid task structure. Try clarifying the deadline or task title.");
      }
    } catch (e: any) {
      setError("Failed to communicate with Kairos Parser server. Please retry.");
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div id="voice-input-container" className="bg-slate-900/90 border border-slate-800 rounded-2xl p-6 backdrop-blur-md shadow-2xl max-w-lg w-full text-white">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <Sparkles className="w-5 h-5 text-indigo-400 animate-pulse" />
          <h3 className="font-semibold text-lg text-slate-100 font-sans">Speak to Kairos</h3>
        </div>
        {onClose && (
          <button 
            id="close-voice-input-btn"
            onClick={onClose} 
            className="text-slate-400 hover:text-slate-100 transition text-sm cursor-pointer"
          >
            Cancel
          </button>
        )}
      </div>

      <p className="text-xs text-slate-400 mb-4 font-sans leading-relaxed">
        Describe your task naturally. For example: <span className="text-indigo-300 italic">"Add high priority task to prepare physics slides by tomorrow at 5pm, takes two hours"</span>.
      </p>

      {/* Visual Feedback Stage */}
      <div className="relative bg-slate-950 rounded-xl p-6 mb-4 min-h-[120px] flex flex-col justify-between border border-slate-800">
        <div className="text-sm font-sans text-slate-200 break-words leading-relaxed">
          {textInput || (
            <span className="text-slate-600 italic">
              {isListening ? "Listening... start speaking now" : "Your transcription or custom natural text will appear here..."}
            </span>
          )}
        </div>

        {/* Listening Ripple Waves */}
        {isListening && (
          <div className="flex items-center justify-center gap-1.5 h-6 mt-4">
            <span className="w-1 h-3 bg-indigo-500 rounded-full animate-[bounce_0.6s_infinite_100ms]" />
            <span className="w-1 h-5 bg-indigo-400 rounded-full animate-[bounce_0.6s_infinite_200ms]" />
            <span className="w-1 h-4 bg-indigo-300 rounded-full animate-[bounce_0.6s_infinite_300ms]" />
            <span className="w-1 h-6 bg-purple-400 rounded-full animate-[bounce_0.6s_infinite_400ms]" />
            <span className="w-1 h-3 bg-purple-500 rounded-full animate-[bounce_0.6s_infinite_500ms]" />
          </div>
        )}
      </div>

      {error && (
        <div id="voice-error-banner" className="flex items-start gap-2 text-xs bg-red-950/50 text-red-400 p-3 rounded-lg border border-red-900 mb-4 font-sans">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {/* Control Buttons */}
      <div className="flex items-center gap-3">
        <button
          id="toggle-listening-btn"
          onClick={toggleListening}
          disabled={isProcessing}
          className={`flex-1 py-3 px-4 rounded-xl font-medium font-sans flex items-center justify-center gap-2 transition-all cursor-pointer ${
            isListening
              ? "bg-red-600 hover:bg-red-700 text-white shadow-lg shadow-red-900/40"
              : "bg-indigo-600 hover:bg-indigo-700 text-white shadow-lg shadow-indigo-900/40"
          }`}
        >
          {isListening ? (
            <>
              <MicOff className="w-4 h-4" /> Stop Recording
            </>
          ) : (
            <>
              <Mic className="w-4 h-4" /> Click to Speak
            </>
          )}
        </button>

        {/* Optional Manual Type & Process Input */}
        <div className="flex-none flex items-center gap-2">
          <button
            id="submit-transcript-btn"
            onClick={() => handleProcessText(textInput)}
            disabled={isProcessing || !textInput.trim()}
            className="p-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl disabled:opacity-50 disabled:cursor-not-allowed transition cursor-pointer"
            title="Parse input with Kairos AI"
          >
            {isProcessing ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : (
              <Send className="w-5 h-5" />
            )}
          </button>
        </div>
      </div>

      {!recognitionRef.current && (
        <div className="mt-4">
          <textarea
            id="voice-fallback-textarea"
            className="w-full bg-slate-950 border border-slate-800 rounded-lg p-3 text-sm text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-none font-sans"
            placeholder="No mic? Paste or write your natural sentence here and click the send button above..."
            rows={2}
            value={textInput}
            onChange={(e) => setTextInput(e.target.value)}
          />
        </div>
      )}
    </div>
  );
}
