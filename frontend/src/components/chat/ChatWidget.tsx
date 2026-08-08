"use client";

import React, { useState, useRef, useEffect } from "react";
import { MessageSquare, X, Send, Bot, ArrowRight, Sparkles, RefreshCw, AlertCircle } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

interface ChatMessage {
  role: "user" | "assistant";
  content: string;
  isError?: boolean;
}

const STARTER_PROMPTS = [
  "What is your return policy?",
  "How much does shipping cost?",
  "Can I pay via UPI/Paytm?",
  "Check status of order #1",
];

export function ChatWidget() {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: "assistant",
      content: "Hello! I'm your ShopyCart Concierge. Ask me about our products, store policies, or track an existing order.",
    },
  ]);
  const [inputValue, setInputValue] = useState("");
  const [isThinking, setIsThinking] = useState(false);
  const [isStreaming, setIsStreaming] = useState(false);
  const [lastUserMessage, setLastUserMessage] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);
  const chatRef = useRef<HTMLDivElement>(null);

  // Automatically scroll to bottom on new messages / tokens
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isThinking, isStreaming]);

  // Handle Escape key for keyboard accessibility
  useEffect(() => {
    function handleKeyDown(evt: KeyboardEvent) {
      if (evt.key === "Escape" && isOpen) {
        setIsOpen(false);
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen]);

  const handleSend = async (text: string) => {
    if (!text.trim()) return;

    setLastUserMessage(text);
    const userMsg: ChatMessage = { role: "user", content: text };
    const updatedHistory = [...messages, userMsg];
    setMessages(updatedHistory);
    setInputValue("");
    setIsThinking(true);
    setIsStreaming(false);

    let assistantResponse = "";
    const assistantMsgIndex = updatedHistory.length;

    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 15000); // 15s timeout

      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: text,
          history: messages.slice(1),
        }),
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (!res.ok) {
        throw new Error("Temporary connection issue with AI support server.");
      }

      const reader = res.body?.getReader();
      const decoder = new TextDecoder("utf-8");
      if (!reader) throw new Error("Unable to initialize message stream.");

      setIsThinking(false);
      setIsStreaming(true);

      // Add empty assistant response to state
      setMessages((prev) => [...prev, { role: "assistant", content: "" }]);

      let buffer = "";
      while (true) {
        const { value, done } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n\n");
        buffer = lines.pop() || "";

        for (const line of lines) {
          if (!line.trim()) continue;
          if (line.startsWith("data: ")) {
            try {
              const data = JSON.parse(line.substring(6));
              
              if (data.error) {
                assistantResponse += `\n${data.error}`;
              } else if (data.text) {
                assistantResponse += data.text;
              }

              setMessages((prev) => {
                const next = [...prev];
                next[assistantMsgIndex] = { role: "assistant", content: assistantResponse };
                return next;
              });
            } catch {
              // ignore json parse error on split chunk
            }
          }
        }
      }

      setIsStreaming(false);

    } catch (err: any) {
      setIsThinking(false);
      setIsStreaming(false);
      
      const isAbort = err.name === "AbortError";
      const errorText = isAbort
        ? "Response timed out. Our AI assistant is experiencing high traffic. Please retry your message."
        : "Something went sideways with our support service. Let's get you back on track.";

      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: errorText,
          isError: true,
        },
      ]);
    }
  };

  const handleRetry = () => {
    if (lastUserMessage) {
      handleSend(lastUserMessage);
    }
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    handleSend(inputValue);
  };

  return (
    <div className="fixed bottom-6 right-6 sm:bottom-8 sm:right-8 z-50 font-sans-dtc">
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 30, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 30, scale: 0.95 }}
            transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
            ref={chatRef}
            role="dialog"
            aria-modal="true"
            aria-label="Customer Support AI Assistant"
            className="mb-4 w-[calc(100vw-3rem)] sm:w-[400px] h-[550px] max-h-[80vh] bg-warm-sand dark:bg-[#0F1713] border border-border-dtc dark:border-neutral-800 shadow-2xl flex flex-col relative overflow-hidden text-foreground transition-colors"
          >
            {/* Header */}
            <div className="bg-white dark:bg-[#16221C] border-b border-border-dtc dark:border-neutral-800 p-4 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 bg-gradient-to-br from-emerald-800 to-accent-dtc dark:from-emerald-600 dark:to-teal-800 text-white flex items-center justify-center shadow-xs">
                  <Sparkles className="w-4 h-4 text-amber-300" />
                </div>
                <div>
                  <h4 className="text-xs font-bold uppercase tracking-wider text-neutral-900 dark:text-neutral-100 leading-none">
                    ShopyCart AI Concierge
                  </h4>
                  <span className="text-[9px] uppercase tracking-wider text-emerald-600 dark:text-emerald-400 font-bold block mt-1">
                    ● Smart Assistant
                  </span>
                </div>
              </div>
              <button
                onClick={() => setIsOpen(false)}
                className="p-1 hover:text-accent-dtc dark:hover:text-emerald-400 transition-colors cursor-pointer rounded-sm"
                aria-label="Close support chat"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Chat Messages */}
            <div
              ref={scrollRef}
              className="flex-1 overflow-y-auto p-4 space-y-4 select-text"
            >
              {messages.map((msg, index) => (
                <div
                  key={index}
                  className={`flex ${
                    msg.role === "user" ? "justify-end" : "justify-start"
                  }`}
                >
                  <div
                    className={`max-w-[85%] p-3.5 text-xs border leading-relaxed ${
                      msg.role === "user"
                        ? "bg-primary dark:bg-emerald-500 text-primary-foreground dark:text-neutral-950 border-primary dark:border-emerald-500"
                        : msg.isError
                        ? "bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-300 border-red-200 dark:border-red-900"
                        : "bg-white dark:bg-[#16221C] text-neutral-800 dark:text-neutral-200 border-border-dtc dark:border-neutral-800 shadow-xs"
                    }`}
                  >
                    {msg.isError && (
                      <div className="flex items-center gap-1.5 font-bold mb-1 text-red-600 dark:text-red-400">
                        <AlertCircle className="w-3.5 h-3.5" />
                        <span>System Notice</span>
                      </div>
                    )}
                    <span>{msg.content}</span>

                    {msg.isError && (
                      <button
                        onClick={handleRetry}
                        className="mt-2 text-[10px] uppercase font-bold tracking-wider text-red-700 dark:text-red-300 hover:underline flex items-center gap-1 cursor-pointer"
                      >
                        <RefreshCw className="w-3 h-3" />
                        <span>Retry Message</span>
                      </button>
                    )}
                  </div>
                </div>
              ))}

              {/* Thinking Indicator State (Before first streamed token) */}
              {isThinking && (
                <div className="flex justify-start">
                  <div className="bg-white dark:bg-[#16221C] border border-border-dtc dark:border-neutral-800 p-3.5 flex items-center gap-2 text-xs text-muted-dtc dark:text-neutral-400 shadow-xs">
                    <Sparkles className="w-3.5 h-3.5 text-accent-dtc dark:text-emerald-400 animate-spin" />
                    <span className="text-[11px] font-medium tracking-wide">Concierge is thinking...</span>
                  </div>
                </div>
              )}
            </div>

            {/* Starter prompts */}
            {messages.length === 1 && !isThinking && !isStreaming && (
              <div className="px-4 pb-3 pt-2 border-t border-border-dtc dark:border-neutral-800/60 space-y-2">
                <span className="block text-[8px] uppercase tracking-widest text-muted-dtc dark:text-neutral-400 font-bold">
                  Suggested Questions
                </span>
                <div className="grid grid-cols-2 gap-2">
                  {STARTER_PROMPTS.map((prompt) => (
                    <button
                      key={prompt}
                      onClick={() => handleSend(prompt)}
                      className="text-left text-[10px] bg-white dark:bg-[#16221C] border border-border-dtc dark:border-neutral-800 p-2 hover:bg-neutral-50 dark:hover:bg-neutral-800 text-neutral-800 dark:text-neutral-200 font-medium transition-all flex items-center justify-between gap-1.5 cursor-pointer"
                    >
                      <span className="line-clamp-1">{prompt}</span>
                      <ArrowRight className="w-3 h-3 text-muted-dtc dark:text-neutral-400 flex-shrink-0" />
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Input form */}
            <form onSubmit={handleFormSubmit} className="p-3.5 border-t border-border-dtc dark:border-neutral-800 bg-white dark:bg-[#16221C]">
              <div className="relative flex items-center">
                <input
                  type="text"
                  placeholder="Ask a question..."
                  value={inputValue}
                  onChange={(e) => setInputValue(e.target.value)}
                  className="w-full bg-warm-sand dark:bg-[#0F1713] border border-border-dtc dark:border-neutral-700 text-xs px-3 py-2.5 pr-10 focus:outline-none focus:border-accent-dtc dark:focus:border-emerald-400 text-foreground placeholder:text-neutral-400"
                  disabled={isThinking || isStreaming}
                />
                <button
                  type="submit"
                  disabled={!inputValue.trim() || isThinking || isStreaming}
                  className="absolute right-2 text-neutral-400 hover:text-accent-dtc dark:hover:text-emerald-400 disabled:opacity-40 disabled:pointer-events-none cursor-pointer p-1"
                  aria-label="Send message to AI support"
                >
                  <Send className="w-4 h-4" />
                </button>
              </div>
            </form>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Floating Toggle Button */}
      <motion.button
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        onClick={() => setIsOpen(!isOpen)}
        className="w-14 h-14 bg-gradient-to-br from-emerald-800 to-accent-dtc dark:from-emerald-600 dark:to-teal-800 text-white flex items-center justify-center shadow-2xl transition-all duration-300 border border-emerald-900 cursor-pointer rounded-full"
        aria-label="Toggle Support Chatbot"
        title="Open Support Chatbot"
      >
        <AnimatePresence mode="wait">
          {isOpen ? (
            <motion.div
              key="close"
              initial={{ rotate: -45, opacity: 0 }}
              animate={{ rotate: 0, opacity: 1 }}
              exit={{ rotate: 45, opacity: 0 }}
              transition={{ duration: 0.2 }}
            >
              <X className="w-6 h-6" />
            </motion.div>
          ) : (
            <motion.div
              key="chat"
              initial={{ rotate: 45, opacity: 0 }}
              animate={{ rotate: 0, opacity: 1 }}
              exit={{ rotate: -45, opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="relative"
            >
              <MessageSquare className="w-6 h-6" />
              <span className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-emerald-400 rounded-full border-2 border-accent-dtc animate-ping" />
            </motion.div>
          )}
        </AnimatePresence>
      </motion.button>
    </div>
  );
}
