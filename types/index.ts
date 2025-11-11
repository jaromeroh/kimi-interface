export interface Message {
  id: string;
  role: "user" | "assistant" | "system";
  content: string;
  timestamp: Date;
}

export interface ThinkingBlock {
  id: string;
  content: string;
  timestamp: Date;
  isComplete?: boolean;
}

export interface ToolCall {
  id: string;
  name: string;
  arguments: Record<string, any>;
  result?: any;
  status: "pending" | "running" | "completed" | "error";
  timestamp: Date;
  duration?: number;
}

export interface Metrics {
  thinkingTokens: number;
  inputTokens: number;
  outputTokens: number;
  totalTokens: number;
  toolCalls: number;
  elapsedTime: number;
}

export interface ResearchResult {
  thinking: ThinkingBlock[];
  toolCalls: ToolCall[];
  finalReport: string;
  metrics: Metrics;
  timestamp: Date;
}

export interface ExamplePrompt {
  title: string;
  query: string;
  description: string;
}

export interface HistoryItem {
  id: string;
  query: string;
  result: ResearchResult;
  timestamp: Date;
}

export type ExportFormat = "pdf" | "json" | "csv" | "markdown";

export interface StreamChunk {
  type: "thinking" | "tool_call" | "tool_result" | "content" | "metrics" | "done";
  data: any;
}
