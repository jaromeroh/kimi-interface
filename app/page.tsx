"use client";

import { useState, useEffect } from "react";
import { ThinkingPanel } from "@/components/ThinkingPanel";
import { ToolsPanel } from "@/components/ToolsPanel";
import { ResultsPanel } from "@/components/ResultsPanel";
import { MetricsPanel } from "@/components/MetricsPanel";
import { ThemeToggle } from "@/components/ThemeToggle";
import { ExamplePrompt, ThinkingBlock, ToolCall, Metrics, HistoryItem } from "@/types";
import { Send, Download, History, Share2, Sparkles } from "lucide-react";

const examplePrompts: ExamplePrompt[] = [
  {
    title: "Comparar herramientas de notas",
    query: "Investiga Notion, Obsidian y Roam Research. Encuentra precios, crea un gráfico comparativo y genera un informe PDF.",
    description: "Análisis completo de herramientas de productividad",
  },
  {
    title: "Asistentes de codificación IA",
    query: "Analiza los 3 mejores asistentes de codificación con IA. Investiga precios y características, crea visualizaciones y exporta un PDF.",
    description: "Comparación de herramientas de desarrollo",
  },
  {
    title: "Proveedores de almacenamiento",
    query: "Investiga proveedores de almacenamiento en la nube. Encuentra niveles de precios, calcula costo por GB, crea un gráfico y genera una matriz de decisión en PDF.",
    description: "Análisis de servicios cloud storage",
  },
];

export default function Home() {
  const [query, setQuery] = useState("");
  const [thinking, setThinking] = useState<ThinkingBlock[]>([]);
  const [toolCalls, setToolCalls] = useState<ToolCall[]>([]);
  const [results, setResults] = useState("");
  const [metrics, setMetrics] = useState<Metrics>({
    thinkingTokens: 0,
    inputTokens: 0,
    outputTokens: 0,
    totalTokens: 0,
    toolCalls: 0,
    elapsedTime: 0,
  });
  const [isStreaming, setIsStreaming] = useState(false);
  const [elapsedTime, setElapsedTime] = useState(0);
  const [startTime, setStartTime] = useState<number | null>(null);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [showHistory, setShowHistory] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    // Load history from localStorage
    const savedHistory = localStorage.getItem("research-history");
    if (savedHistory) {
      setHistory(JSON.parse(savedHistory));
    }
  }, []);

  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (isStreaming && startTime) {
      interval = setInterval(() => {
        setElapsedTime(Date.now() - startTime);
      }, 100);
    }
    return () => clearInterval(interval);
  }, [isStreaming, startTime]);

  const handleSubmit = async (promptQuery?: string) => {
    const queryToUse = promptQuery || query;
    if (!queryToUse.trim()) return;

    // Reset state
    setThinking([]);
    setToolCalls([]);
    setResults("");
    setError(null);
    setMetrics({
      thinkingTokens: 0,
      inputTokens: 0,
      outputTokens: 0,
      totalTokens: 0,
      toolCalls: 0,
      elapsedTime: 0,
    });
    setIsStreaming(true);
    setStartTime(Date.now());

    try {
      const response = await fetch("/api/research", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ query: queryToUse }),
      });

      if (!response.ok) {
        throw new Error("Failed to start research");
      }

      const reader = response.body?.getReader();
      const decoder = new TextDecoder();

      if (!reader) {
        throw new Error("No reader available");
      }

      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() || "";

        for (const line of lines) {
          if (line.startsWith("data: ")) {
            const data = line.slice(6).trim();
            if (!data) continue;

            try {
              const chunk = JSON.parse(data);

              switch (chunk.type) {
                case "thinking":
                  setThinking((prev) => {
                    // Check if we should append to last block or create new one
                    if (prev.length === 0) {
                      // First chunk - create initial block
                      return [{
                        id: `thinking-${Date.now()}`,
                        content: chunk.data.content,
                        timestamp: new Date(),
                        isComplete: false,
                      }];
                    }

                    const lastBlock = prev[prev.length - 1];

                    // If last block is marked complete, create new one
                    if (lastBlock.isComplete) {
                      return [
                        ...prev,
                        {
                          id: `thinking-${Date.now()}`,
                          content: chunk.data.content,
                          timestamp: new Date(),
                          isComplete: false,
                        },
                      ];
                    }

                    // Append to existing block
                    const updatedContent = lastBlock.content + chunk.data.content;

                    // Check if content ends with sentence boundary
                    const endsWithSentence = /[.!?]\s*$|[\n]{2,}/.test(updatedContent);
                    const isLongEnough = updatedContent.length > 100; // Min 100 chars per block

                    // Decide whether to mark as complete and start new block
                    const shouldFinalize = endsWithSentence && isLongEnough;

                    if (shouldFinalize) {
                      // Mark current block as complete
                      return [
                        ...prev.slice(0, -1),
                        {
                          ...lastBlock,
                          content: updatedContent,
                          isComplete: true,
                        },
                      ];
                    }

                    // Continue appending to current block
                    return [
                      ...prev.slice(0, -1),
                      {
                        ...lastBlock,
                        content: updatedContent,
                        timestamp: lastBlock.timestamp, // Keep original timestamp
                      },
                    ];
                  });
                  break;

                case "tool_call":
                  setToolCalls((prev) => {
                    const existing = prev.find((t) => t.id === chunk.data.id);
                    if (existing) {
                      return prev.map((t) =>
                        t.id === chunk.data.id ? { ...t, ...chunk.data } : t
                      );
                    }
                    return [
                      ...prev,
                      {
                        ...chunk.data,
                        timestamp: new Date(),
                      },
                    ];
                  });
                  break;

                case "tool_result":
                  setToolCalls((prev) =>
                    prev.map((t) =>
                      t.id === chunk.data.id
                        ? {
                            ...t,
                            result: chunk.data.result,
                            status: chunk.data.status,
                          }
                        : t
                    )
                  );

                  // Auto-download PDF if created
                  if (chunk.data.result?.pdf_base64 && chunk.data.name === "create_pdf_report") {
                    const pdfData = chunk.data.result.pdf_base64;
                    const binaryString = atob(pdfData);
                    const bytes = new Uint8Array(binaryString.length);
                    for (let i = 0; i < binaryString.length; i++) {
                      bytes[i] = binaryString.charCodeAt(i);
                    }
                    const blob = new Blob([bytes], { type: "application/pdf" });
                    const url = URL.createObjectURL(blob);
                    const a = document.createElement("a");
                    a.href = url;
                    a.download = `research-report-${Date.now()}.pdf`;
                    document.body.appendChild(a);
                    a.click();
                    document.body.removeChild(a);
                    URL.revokeObjectURL(url);
                    console.log("📄 PDF descargado automáticamente");
                  }
                  break;

                case "content":
                  setResults((prev) => prev + chunk.data.content);
                  break;

                case "metrics":
                  console.log("📊 Received metrics:", chunk.data);
                  setMetrics(chunk.data);
                  break;

                case "done":
                  // Finalize any incomplete thinking block
                  setThinking((prev) => {
                    if (prev.length === 0) return prev;
                    const lastBlock = prev[prev.length - 1];
                    if (!lastBlock.isComplete) {
                      return [
                        ...prev.slice(0, -1),
                        { ...lastBlock, isComplete: true },
                      ];
                    }
                    return prev;
                  });

                  setIsStreaming(false);

                  // Save to history
                  const newItem: HistoryItem = {
                    id: `history-${Date.now()}`,
                    query: queryToUse,
                    result: {
                      thinking: thinking,
                      toolCalls: toolCalls,
                      finalReport: chunk.data.finalReport,
                      metrics: metrics,
                      timestamp: new Date(),
                    },
                    timestamp: new Date(),
                  };

                  const updatedHistory = [newItem, ...history].slice(0, 10);
                  setHistory(updatedHistory);
                  localStorage.setItem("research-history", JSON.stringify(updatedHistory));
                  break;

                case "error":
                  console.error("Stream error:", chunk.data.message);
                  setError(chunk.data.message);
                  setIsStreaming(false);
                  break;
              }
            } catch (e) {
              console.error("Error parsing chunk:", e);
            }
          }
        }
      }
    } catch (error: any) {
      console.error("Research error:", error);
      setError(error.message || "An error occurred during research");
      setIsStreaming(false);
    }
  };

  const handleExport = (format: "json" | "csv" | "markdown") => {
    const data = {
      query,
      thinking,
      toolCalls,
      results,
      metrics,
      timestamp: new Date().toISOString(),
    };

    let content: string;
    let filename: string;
    let type: string;

    switch (format) {
      case "json":
        content = JSON.stringify(data, null, 2);
        filename = `research-${Date.now()}.json`;
        type = "application/json";
        break;

      case "csv":
        // Simple CSV export of tool calls
        const csvRows = [
          ["Tool", "Arguments", "Result", "Status", "Timestamp"],
          ...toolCalls.map((call) => [
            call.name,
            JSON.stringify(call.arguments),
            JSON.stringify(call.result),
            call.status,
            call.timestamp.toISOString(),
          ]),
        ];
        content = csvRows.map((row) => row.join(",")).join("\n");
        filename = `research-${Date.now()}.csv`;
        type = "text/csv";
        break;

      case "markdown":
        content = `# Research Report\n\n**Query:** ${query}\n\n## Results\n\n${results}\n\n## Metrics\n\n- Thinking Tokens: ${metrics.thinkingTokens}\n- Input Tokens: ${metrics.inputTokens}\n- Output Tokens: ${metrics.outputTokens}\n- Tool Calls: ${metrics.toolCalls}\n- Elapsed Time: ${metrics.elapsedTime}ms`;
        filename = `research-${Date.now()}.md`;
        type = "text/markdown";
        break;

      default:
        return;
    }

    const blob = new Blob([content], { type });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleShare = () => {
    const data = {
      q: query,
      r: results.substring(0, 500), // Limit for URL
    };
    const params = new URLSearchParams(data);
    const shareUrl = `${window.location.origin}?${params.toString()}`;

    navigator.clipboard.writeText(shareUrl);
    alert("URL copiada al portapapeles!");
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950">
      <div className="container mx-auto px-4 py-6">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <Sparkles className="w-8 h-8 text-purple-600 dark:text-purple-400" />
            <div>
              <h1 className="text-3xl font-bold text-gray-900 dark:text-gray-100">
                Kimi K2 Thinking
              </h1>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                Asistente de investigación avanzado con razonamiento extendido
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowHistory(!showHistory)}
              className="p-2 rounded-lg bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
              aria-label="Toggle history"
            >
              <History className="w-5 h-5 text-gray-700 dark:text-gray-300" />
            </button>
            <ThemeToggle />
          </div>
        </div>

        {/* Query Input */}
        <div className="mb-6">
          <div className="flex gap-2">
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyPress={(e) => e.key === "Enter" && !isStreaming && handleSubmit()}
              placeholder="Ingresa tu consulta de investigación..."
              className="flex-1 px-4 py-3 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-purple-500"
              disabled={isStreaming}
            />
            <button
              onClick={() => handleSubmit()}
              disabled={isStreaming || !query.trim()}
              className="px-6 py-3 bg-purple-600 hover:bg-purple-700 disabled:bg-gray-400 text-white rounded-lg font-medium transition-colors flex items-center gap-2"
            >
              <Send className="w-5 h-5" />
              Investigar
            </button>
          </div>

          {/* Example Prompts */}
          <div className="mt-4 grid grid-cols-1 md:grid-cols-3 gap-3">
            {examplePrompts.map((prompt, index) => (
              <button
                key={index}
                onClick={() => {
                  setQuery(prompt.query);
                  handleSubmit(prompt.query);
                }}
                disabled={isStreaming}
                className="p-3 text-left bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg hover:border-purple-500 dark:hover:border-purple-500 transition-colors disabled:opacity-50"
              >
                <p className="font-medium text-sm text-gray-900 dark:text-gray-100 mb-1">
                  {prompt.title}
                </p>
                <p className="text-xs text-gray-600 dark:text-gray-400">
                  {prompt.description}
                </p>
              </button>
            ))}
          </div>
        </div>

        {/* Metrics */}
        <MetricsPanel metrics={metrics} elapsedTime={elapsedTime} />

        {/* Error Alert */}
        {error && (
          <div className="mb-6 p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg flex items-start gap-3">
            <svg className="w-5 h-5 text-red-600 dark:text-red-400 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <div className="flex-1">
              <h3 className="font-semibold text-red-900 dark:text-red-100 mb-1">Error</h3>
              <p className="text-sm text-red-800 dark:text-red-200">{error}</p>
            </div>
            <button
              onClick={() => setError(null)}
              className="text-red-600 dark:text-red-400 hover:text-red-800 dark:hover:text-red-200"
            >
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        )}

        {/* Export Buttons */}
        {results && (
          <div className="flex gap-2 mb-6">
            <button
              onClick={() => handleExport("json")}
              className="px-4 py-2 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors flex items-center gap-2 text-sm"
            >
              <Download className="w-4 h-4" />
              Exportar JSON
            </button>
            <button
              onClick={() => handleExport("csv")}
              className="px-4 py-2 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors flex items-center gap-2 text-sm"
            >
              <Download className="w-4 h-4" />
              Exportar CSV
            </button>
            <button
              onClick={() => handleExport("markdown")}
              className="px-4 py-2 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors flex items-center gap-2 text-sm"
            >
              <Download className="w-4 h-4" />
              Exportar Markdown
            </button>
            <button
              onClick={handleShare}
              className="px-4 py-2 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors flex items-center gap-2 text-sm"
            >
              <Share2 className="w-4 h-4" />
              Compartir
            </button>
          </div>
        )}

        {/* Three Column Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <ThinkingPanel thinking={thinking} isStreaming={isStreaming} />
          <ToolsPanel toolCalls={toolCalls} />
          <ResultsPanel content={results} isStreaming={isStreaming} />
        </div>

        {/* History Sidebar */}
        {showHistory && (
          <div className="fixed inset-y-0 right-0 w-80 bg-white dark:bg-gray-900 border-l border-gray-200 dark:border-gray-700 shadow-lg p-4 overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-semibold text-gray-900 dark:text-gray-100">
                Historial
              </h3>
              <button
                onClick={() => setShowHistory(false)}
                className="text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-100"
              >
                ✕
              </button>
            </div>
            {history.length === 0 ? (
              <p className="text-sm text-gray-600 dark:text-gray-400">
                No hay historial aún
              </p>
            ) : (
              <div className="space-y-3">
                {history.map((item) => (
                  <div
                    key={item.id}
                    onClick={() => {
                      setQuery(item.query);
                      setShowHistory(false);
                    }}
                    className="p-3 bg-gray-50 dark:bg-gray-800 rounded-lg cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-700"
                  >
                    <p className="text-sm text-gray-900 dark:text-gray-100 mb-1">
                      {item.query.substring(0, 100)}...
                    </p>
                    <p className="text-xs text-gray-500 dark:text-gray-500" suppressHydrationWarning>
                      {mounted && new Date(item.timestamp).toLocaleString()}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
