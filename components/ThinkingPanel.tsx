"use client";

import { ThinkingBlock } from "@/types";
import { Brain } from "lucide-react";
import { useEffect, useRef } from "react";

interface ThinkingPanelProps {
  thinking: ThinkingBlock[];
  isStreaming: boolean;
}

export function ThinkingPanel({ thinking, isStreaming }: ThinkingPanelProps) {
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [thinking]);

  return (
    <div className="flex flex-col h-full bg-white dark:bg-gray-900 rounded-lg border border-gray-200 dark:border-gray-700 shadow-sm">
      <div className="flex items-center gap-2 px-4 py-3 border-b border-gray-200 dark:border-gray-700 bg-purple-50 dark:bg-purple-900/20">
        <Brain className="w-5 h-5 text-purple-600 dark:text-purple-400" />
        <h3 className="font-semibold text-gray-900 dark:text-gray-100">
          Pensamiento
        </h3>
        {isStreaming && (
          <div className="ml-auto">
            <div className="flex items-center gap-1">
              <div className="w-2 h-2 bg-purple-600 rounded-full animate-pulse"></div>
              <span className="text-xs text-gray-600 dark:text-gray-400">
                Pensando...
              </span>
            </div>
          </div>
        )}
      </div>

      <div
        ref={scrollRef}
        className="flex-1 overflow-y-auto p-4 custom-scrollbar"
        style={{ height: "600px" }}
      >
        {thinking.length === 0 ? (
          <div className="flex items-center justify-center h-full text-gray-400 dark:text-gray-600">
            <div className="text-center">
              <Brain className="w-12 h-12 mx-auto mb-2 opacity-50" />
              <p className="text-sm">Esperando consulta...</p>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            {thinking.map((block) => (
              <div
                key={block.id}
                className="p-3 bg-purple-50 dark:bg-purple-900/10 rounded-lg border border-purple-200 dark:border-purple-800 animate-fade-in"
              >
                <p className="text-sm text-gray-800 dark:text-gray-200 whitespace-pre-wrap">
                  {block.content}
                </p>
                <p className="text-xs text-gray-500 dark:text-gray-500 mt-2" suppressHydrationWarning>
                  {new Date(block.timestamp).toLocaleTimeString()}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
