import axios from "axios";

const MOONSHOT_API_URL = "https://api.moonshot.ai/v1";
const MOONSHOT_API_KEY = process.env.MOONSHOT_API_KEY;

export interface MoonshotMessage {
  role: "system" | "user" | "assistant";
  content: string | Array<{ type: string; text?: string; tool_use?: any }> | any;
}

export interface MoonshotTool {
  type: "function";
  function: {
    name: string;
    description: string;
    parameters: Record<string, any>;
  };
}

export interface MoonshotStreamChunk {
  id: string;
  object: string;
  created: number;
  model: string;
  choices: Array<{
    index: number;
    delta: {
      role?: string;
      content?: string;
      tool_calls?: Array<{
        index: number;
        id: string;
        type: string;
        function: {
          name: string;
          arguments: string;
        };
      }>;
    };
    finish_reason?: string | null;
  }>;
  usage?: {
    prompt_tokens: number;
    completion_tokens: number;
    total_tokens: number;
  };
}

export class MoonshotClient {
  private apiKey: string;
  private baseUrl: string;

  constructor(apiKey?: string) {
    this.apiKey = apiKey || MOONSHOT_API_KEY || "";
    this.baseUrl = MOONSHOT_API_URL;

    if (!this.apiKey) {
      console.error("❌ Moonshot API key not found!");
    } else {
      console.log("✅ Moonshot client initialized with API key:", this.apiKey.substring(0, 10) + "...");
      console.log("📍 Base URL:", this.baseUrl);
    }
  }

  async createChatCompletion(
    messages: MoonshotMessage[],
    tools?: MoonshotTool[],
    stream: boolean = false
  ) {
    try {
      const response = await axios.post(
        `${this.baseUrl}/chat/completions`,
        {
          model: "kimi-k2-0711-preview", // Kimi K2 Thinking model
          messages,
          tools,
          stream,
          temperature: 0.7,
          max_tokens: 4000,
        },
        {
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${this.apiKey}`,
          },
          responseType: stream ? "stream" : "json",
        }
      );

      return response.data;
    } catch (error: any) {
      console.error("Moonshot API error:", error.response?.data || error.message);
      throw error;
    }
  }

  async streamChatCompletion(
    messages: MoonshotMessage[],
    tools?: MoonshotTool[],
    onChunk?: (chunk: MoonshotStreamChunk) => void
  ) {
    try {
      const response = await fetch(`${this.baseUrl}/chat/completions`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${this.apiKey}`,
        },
        body: JSON.stringify({
          model: "kimi-k2-0711-preview",
          messages,
          tools,
          stream: true,
          stream_options: { include_usage: true }, // Include usage data in streaming
          temperature: 0.7,
          max_tokens: 4000,
        }),
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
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
            if (data === "[DONE]") {
              return;
            }

            try {
              const chunk = JSON.parse(data) as MoonshotStreamChunk;

              // Log when usage data is received
              if (chunk.usage) {
                console.log("📊 Moonshot chunk with usage:", chunk.usage);
              }

              if (onChunk) {
                onChunk(chunk);
              }
            } catch (e) {
              console.error("Error parsing chunk:", e);
            }
          }
        }
      }
    } catch (error: any) {
      console.error("Moonshot streaming error:", error);
      throw error;
    }
  }
}

export const moonshotClient = new MoonshotClient();
