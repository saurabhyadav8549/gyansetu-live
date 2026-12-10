import fs from "fs";
import path from "path";

const chatbotComponent = String.raw`"use client";

import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { siteConfig } from "@/config/siteConfig";
import {
  MessageSquare,
  X,
  Send,
  Sparkles,
  MessageCircle,
  ArrowRight,
} from "lucide-react";

interface ChatMessage {
  id: string;
  sender: "bot" | "user";
  text: string;
  action?: {
    label: string;
    href: string;
    external?: boolean;
  };
}

const quickQuestions = [
  "How does the 2-Day Free Demo work?",
  "What are the monthly fees?",
  "Which classes & subjects are taught?",
  "What if we want to change the tutor?",
  "How can I join as a Tutor?",
];

function getBotReply(query: string): Omit<ChatMessage, "id" | "sender"> {
  const q = query.toLowerCase();

  if (q.includes("fee") || q.includes("price") || q.includes("charge") || q.includes("cost") || q.includes("paise") || q.includes("kitna")) {
    return {
      text: "We believe you should experience the teaching quality first! There is zero advance fee. Monthly plans depend on the student's class, board, and subjects, and our academic coordinator discusses customized fee options directly with you after your 2-Day Free Demo Class.",
      action: {
        label: "Book 2-Day Free Demo",
        href: "/#demo-form",
      },
    };
  }

  if (q.includes("demo") || q.includes("trial") || q.includes("free") || q.includes("book")) {
    return {
      text: "Booking is super simple! Fill out the 2-Day Free Demo form with your child's class and subjects. Our coordinator will arrange a personalized 1-on-1 live trial session on Google Meet at your preferred evening or afternoon slot.",
      action: {
        label: "Fill Free Demo Form",
        href: "/#demo-form",
      },
    };
  }

  if (q.includes("tutor") || q.includes("teacher") || q.includes("job") || q.includes("apply") || q.includes("join") || q.includes("padhana")) {
    return {
      text: "Want to teach 1-on-1 live classes from home? Click below to submit your qualification, subjects, and teaching experience. Once verified by our team, you will receive your Tutor Portal Login PIN.",
      action: {
        label: "Apply as a Tutor",
        href: "/join-teacher",
      },
    };
  }

  if (q.includes("change") || q.includes("replace") || q.includes("pasand") || q.includes("understand") || q.includes("quality")) {
    return {
      text: "Your child's comfort comes first. If you are not satisfied during or after the 2-day demo—or even later—we provide a free tutor replacement with zero extra charges.",
      action: {
        label: "Chat on WhatsApp",
        href: "https://wa.me/" + siteConfig.whatsappNumber,
        external: true,
      },
    };
  }

  if (q.includes("class") || q.includes("subject") || q.includes("board") || q.includes("cbse") || q.includes("icse") || q.includes("computer") || q.includes("python") || q.includes("java") || q.includes("math") || q.includes("science")) {
    return {
      text: "We cover Classes 1st to 10th across CBSE, ICSE, UP Board & State Boards:\n• Classes 1st–5th: All Subjects (Maths, Science, English, Hindi, Computer)\n• Classes 6th–10th: Maths, Science, English, Hindi, Social Science & Computer / Coding (Python, Java, C).",
      action: {
        label: "Select Subjects & Book Demo",
        href: "/#demo-form",
      },
    };
  }

  if (q.includes("time") || q.includes("timing") || q.includes("slot") || q.includes("meet") || q.includes("zoom") || q.includes("online")) {
    return {
      text: "All classes are 100% live 1-on-1 sessions via Google Meet. You can choose Morning (7–10 AM), Afternoon (3–5 PM), Evening (5–8 PM), or Night (8–10 PM) slots based on your child's school schedule.",
      action: {
        label: "Choose Preferred Slot",
        href: "/#demo-form",
      },
    };
  }

  return {
    text: "I can help you book a 2-Day Free 1-on-1 Demo Class, check subjects for Classes 1st–10th, or connect directly with our academic coordinator on WhatsApp!",
    action: {
      label: "Chat Directly on WhatsApp",
      href: "https://wa.me/" + siteConfig.whatsappNumber,
      external: true,
    },
  };
}

export default function HelpChatbot() {
  const [isOpen, setIsOpen] = useState(false);
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: "welcome",
      sender: "bot",
      text: "Hi! 👋 Welcome to " + siteConfig.brandName + ". How can I help you with 1-on-1 online home tuition today?",
    },
  ]);

  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, isOpen]);

  const handleSend = (textToSend: string) => {
    const trimmed = textToSend.trim();
    if (!trimmed) return;

    const userMsg: ChatMessage = {
      id: "u-" + Date.now(),
      sender: "user",
      text: trimmed,
    };

    const reply = getBotReply(trimmed);
    const botMsg: ChatMessage = {
      id: "b-" + (Date.now() + 1),
      sender: "bot",
      text: reply.text,
      action: reply.action,
    };

    setMessages((prev) => [...prev, userMsg, botMsg]);
    setInput("");
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    handleSend(input);
  };

  return (
    <div className="fixed bottom-4 right-4 z-50 flex flex-col items-end">
      {/* Chat Window */}
      {isOpen && (
        <div className="mb-3 w-[340px] sm:w-[370px] bg-white rounded-2xl border border-slate-200 shadow-2xl overflow-hidden flex flex-col max-h-[520px]">
          {/* Header */}
          <div className="bg-indigo-600 text-white px-4 py-3.5 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-full bg-white/15 flex items-center justify-center">
                <Sparkles className="w-4 h-4 text-amber-300" />
              </div>
              <div>
                <h3 className="font-bold text-sm leading-tight">
                  {siteConfig.brandName} Assistant
                </h3>
                <p className="text-[11px] text-indigo-100">
                  Instant Help • Classes 1st–10th
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              className="p-1.5 rounded-lg hover:bg-white/15 transition cursor-pointer"
              aria-label="Close chat"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Messages Area */}
          <div className="flex-1 overflow-y-auto p-3.5 space-y-3 bg-slate-50 max-h-[310px]">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={
                  msg.sender === "user"
                    ? "flex justify-end"
                    : "flex justify-start"
                }
              >
                <div
                  className={[
                    "max-w-[85%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed whitespace-pre-line",
                    msg.sender === "user"
                      ? "bg-indigo-600 text-white rounded-br-sm"
                      : "bg-white text-slate-800 border border-slate-200 rounded-bl-sm shadow-2xs",
                  ].join(" ")}
                >
                  <p>{msg.text}</p>

                  {msg.action && (
                    <div className="mt-2.5 pt-2 border-t border-slate-100">
                      {msg.action.external ? (
                        <a
                          href={msg.action.href}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={() => setIsOpen(false)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[11px] transition"
                        >
                          <MessageCircle className="w-3.5 h-3.5" />
                          <span>{msg.action.label}</span>
                        </a>
                      ) : (
                        <Link
                          href={msg.action.href}
                          onClick={() => setIsOpen(false)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-bold text-[11px] transition"
                        >
                          <span>{msg.action.label}</span>
                          <ArrowRight className="w-3 h-3" />
                        </Link>
                      )}
                    </div>
                  )}
                </div>
              </div>
            ))}
            <div ref={messagesEndRef} />
          </div>

          {/* Quick Question Chips */}
          <div className="px-3 py-2 bg-white border-t border-slate-100 flex gap-1.5 overflow-x-auto">
            {quickQuestions.map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => handleSend(q)}
                className="shrink-0 px-2.5 py-1 rounded-full bg-slate-100 hover:bg-indigo-50 hover:text-indigo-700 text-slate-700 text-[11px] font-medium border border-slate-200 transition cursor-pointer"
              >
                {q}
              </button>
            ))}
          </div>

          {/* Text Input */}
          <form
            onSubmit={handleFormSubmit}
            className="p-2.5 bg-white border-t border-slate-200 flex items-center gap-2"
          >
            <input
              type="text"
              placeholder="Ask about demo, subjects, fees..."
              value={input}
              onChange={(e) => setInput(e.target.value)}
              className="flex-1 px-3 py-2 rounded-xl border border-slate-300 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
            <button
              type="submit"
              className="p-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white transition cursor-pointer"
              aria-label="Send message"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      )}

      {/* Floating Toggle Button */}
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="inline-flex items-center gap-2 px-4 py-3 rounded-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs sm:text-sm shadow-lg shadow-indigo-300/60 transition cursor-pointer"
      >
        {isOpen ? (
          <>
            <X className="w-4 h-4" />
            <span>Close Help</span>
          </>
        ) : (
          <>
            <MessageSquare className="w-4 h-4" />
            <span>Need Help? Ask Us</span>
          </>
        )}
      </button>
    </div>
  );
}
`;

// 1. Write HelpChatbot.tsx
const chatbotPath = path.join(process.cwd(), "src/components/HelpChatbot.tsx");
fs.mkdirSync(path.dirname(chatbotPath), { recursive: true });
fs.writeFileSync(chatbotPath, chatbotComponent, "utf8");
console.log("✅ Created: src/components/HelpChatbot.tsx");

// 2. Safely inject <HelpChatbot /> into src/app/layout.tsx without touching anything else
const layoutPath = path.join(process.cwd(), "src/app/layout.tsx");
if (fs.existsSync(layoutPath)) {
  let layoutCode = fs.readFileSync(layoutPath, "utf8");

  if (!layoutCode.includes("HelpChatbot")) {
    layoutCode =
      'import HelpChatbot from "@/components/HelpChatbot";\n' + layoutCode;
    layoutCode = layoutCode.replace(
      "</body>",
      "        <HelpChatbot />\n      </body>"
    );
    fs.writeFileSync(layoutPath, layoutCode, "utf8");
    console.log("✅ Updated: src/app/layout.tsx with <HelpChatbot />");
  } else {
    console.log("ℹ️ HelpChatbot already present in src/app/layout.tsx");
  }
}