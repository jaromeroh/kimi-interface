"use client";

import { ToolCall } from "@/types";
import { Wrench, CheckCircle, XCircle, Loader2, Search, Code, FileText } from "lucide-react";
import { useEffect, useRef } from "react";

interface ToolsPanelProps {
  toolCalls: ToolCall[];
}

const toolIcons: Record<string, any> = {
  web_search: Search,
  analyze_data: Code,
  create_pdf_report: FileText,
};

export function ToolsPanel({ toolCalls }: ToolsPanelProps) {
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [toolCalls]);

  const getStatusIcon = (status: ToolCall["status"]) => {
    switch (status) {
      case "completed":
        return <CheckCircle className="w-4 h-4 text-green-600" />;
      case "error":
        return <XCircle className="w-4 h-4 text-red-600" />;
      case "running":
        return <Loader2 className="w-4 h-4 text-blue-600 animate-spin" />;
      default:
        return <Loader2 className="w-4 h-4 text-gray-400" />;
    }
  };

  const getStatusColor = (status: ToolCall["status"]) => {
    switch (status) {
      case "completed":
        return "bg-green-50 dark:bg-green-900/10 border-green-200 dark:border-green-800";
      case "error":
        return "bg-red-50 dark:bg-red-900/10 border-red-200 dark:border-red-800";
      case "running":
        return "bg-blue-50 dark:bg-blue-900/10 border-blue-200 dark:border-blue-800";
      default:
        return "bg-gray-50 dark:bg-gray-800/10 border-gray-200 dark:border-gray-700";
    }
  };

  return (
    <div className="flex flex-col h-full bg-white dark:bg-gray-900 rounded-lg border border-gray-200 dark:border-gray-700 shadow-sm">
      <div className="flex items-center gap-2 px-4 py-3 border-b border-gray-200 dark:border-gray-700 bg-blue-50 dark:bg-blue-900/20">
        <Wrench className="w-5 h-5 text-blue-600 dark:text-blue-400" />
        <h3 className="font-semibold text-gray-900 dark:text-gray-100">
          Herramientas
        </h3>
        {toolCalls.length > 0 && (
          <span className="ml-auto text-xs text-gray-600 dark:text-gray-400 bg-white dark:bg-gray-800 px-2 py-1 rounded-full">
            {toolCalls.length} llamadas
          </span>
        )}
      </div>

      <div
        ref={scrollRef}
        className="flex-1 overflow-y-auto p-4 custom-scrollbar"
        style={{ height: "600px" }}
      >
        {toolCalls.length === 0 ? (
          <div className="flex items-center justify-center h-full text-gray-400 dark:text-gray-600">
            <div className="text-center">
              <Wrench className="w-12 h-12 mx-auto mb-2 opacity-50" />
              <p className="text-sm">No hay herramientas ejecutadas</p>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            {toolCalls.map((call) => {
              const Icon = toolIcons[call.name] || Wrench;
              return (
                <div
                  key={call.id}
                  className={`p-3 rounded-lg border ${getStatusColor(call.status)} animate-fade-in`}
                >
                  <div className="flex items-start gap-2 mb-2">
                    <Icon className="w-4 h-4 mt-0.5 text-gray-700 dark:text-gray-300" />
                    <div className="flex-1">
                      <div className="flex items-center justify-between">
                        <h4 className="font-medium text-sm text-gray-900 dark:text-gray-100">
                          {call.name}
                        </h4>
                        <div className="flex items-center gap-1">
                          {getStatusIcon(call.status)}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Arguments */}
                  <div className="mt-2">
                    <p className="text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1">
                      Argumentos:
                    </p>
                    <pre className="text-xs bg-white dark:bg-gray-800 p-2 rounded overflow-x-auto">
                      {JSON.stringify(call.arguments, null, 2)}
                    </pre>
                  </div>

                  {/* Result */}
                  {call.result && (
                    <div className="mt-2">
                      <p className="text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1">
                        Resultado:
                      </p>
                      <pre className="text-xs bg-white dark:bg-gray-800 p-2 rounded overflow-x-auto max-h-40">
                        {typeof call.result === "string"
                          ? call.result
                          : JSON.stringify(call.result, null, 2)}
                      </pre>
                    </div>
                  )}

                  {/* Duration */}
                  {call.duration && (
                    <p className="text-xs text-gray-500 dark:text-gray-500 mt-2">
                      Duración: {call.duration}ms
                    </p>
                  )}

                  <p className="text-xs text-gray-500 dark:text-gray-500 mt-1" suppressHydrationWarning>
                    {new Date(call.timestamp).toLocaleTimeString()}
                  </p>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
