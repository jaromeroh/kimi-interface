import { NextRequest } from "next/server";
import { MoonshotClient } from "@/lib/moonshot-client";
import { tools, executeTools } from "@/lib/tools";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  const encoder = new TextEncoder();
  const { query } = await request.json();

  if (!query) {
    return new Response("Query is required", { status: 400 });
  }

  const stream = new ReadableStream({
    async start(controller) {
      let isClosed = false;

      const sendChunk = (type: string, data: any) => {
        if (isClosed) return;
        try {
          const chunk = JSON.stringify({ type, data }) + "\n";
          controller.enqueue(encoder.encode(`data: ${chunk}\n\n`));
        } catch (e) {
          console.error("Error sending chunk:", e);
          isClosed = true;
        }
      };

      try {
        // Ensure API key is passed explicitly
        const apiKey = process.env.MOONSHOT_API_KEY;
        if (!apiKey) {
          throw new Error("MOONSHOT_API_KEY not configured");
        }
        const client = new MoonshotClient(apiKey);

        const systemPrompt = `You are an advanced AI research assistant with extended reasoning and tool-use capabilities.

Your approach to research:
1. Think deeply about the query and plan your research strategy
2. Use available tools as needed to gather comprehensive information:
   - web_search: Search for current information on the web
   - analyze_data: Execute Python code for data analysis and visualization
   - create_pdf_report: Generate professional PDF reports

3. Research process:
   - Use web_search to find relevant information from multiple angles
   - Analyze data when numerical analysis would be helpful
   - Create visualizations to illustrate findings
   - Generate comprehensive reports

4. Final response:
   - After gathering sufficient information, synthesize your findings
   - Provide a detailed, well-structured answer
   - Include sources and citations
   - Structure your response clearly

Take your time to thoroughly research the topic using the tools available.`;

        const messages: Array<{
          role: "system" | "user" | "assistant";
          content: string | any;
        }> = [
          {
            role: "system" as const,
            content: systemPrompt,
          },
          {
            role: "user" as const,
            content: query,
          },
        ];

        let thinkingTokens = 0;
        let inputTokens = 0;
        let outputTokens = 0;
        let toolCallCount = 0;
        let fullResponse = "";
        let currentToolCalls: any[] = [];
        let continueLoop = true;
        let maxIterations = 15; // Allow extended reasoning with multiple tool calls
        let iteration = 0;

        while (continueLoop && iteration < maxIterations) {
          iteration++;
          console.log(`🔄 Starting stream iteration ${iteration}`);
          currentToolCalls = [];

        await client.streamChatCompletion(messages, tools, async (chunk) => {
          if (chunk.usage) {
            inputTokens = chunk.usage.prompt_tokens;
            outputTokens = chunk.usage.completion_tokens;
            thinkingTokens = Math.floor(outputTokens * 0.3); // Estimate thinking tokens

            console.log("📊 Sending metrics:", {
              thinkingTokens,
              inputTokens,
              outputTokens,
              totalTokens: inputTokens + outputTokens,
              toolCalls: toolCallCount,
            });

            // Send metrics update immediately when usage data arrives
            sendChunk("metrics", {
              thinkingTokens,
              inputTokens,
              outputTokens,
              totalTokens: inputTokens + outputTokens,
              toolCalls: toolCallCount,
            });
          }

          const delta = chunk.choices[0]?.delta;

          if (delta?.content) {
            fullResponse += delta.content;
            // Send as thinking in first iteration, content in subsequent
            if (iteration === 1) {
              sendChunk("thinking", { content: delta.content });
            } else {
              sendChunk("content", { content: delta.content });
            }
          }

          if (delta?.tool_calls) {
            for (const toolCall of delta.tool_calls) {
              if (!currentToolCalls[toolCall.index]) {
                currentToolCalls[toolCall.index] = {
                  id: toolCall.id || `call_${Date.now()}_${toolCall.index}`,
                  type: toolCall.type,
                  function: {
                    name: toolCall.function.name || "",
                    arguments: toolCall.function.arguments || "",
                  },
                };
              } else {
                if (toolCall.function.arguments) {
                  currentToolCalls[toolCall.index].function.arguments +=
                    toolCall.function.arguments;
                }
              }
            }
          }

          if (chunk.choices[0]?.finish_reason === "tool_calls") {
            console.log("🔧 Tool calls detected, count:", currentToolCalls.length);

            // Execute tool calls
            for (const toolCall of currentToolCalls) {
              if (!toolCall) continue;

              toolCallCount++;
              const functionName = toolCall.function.name;
              const functionArgs = JSON.parse(toolCall.function.arguments);

              console.log("🔧 Executing tool:", functionName, functionArgs);

              sendChunk("tool_call", {
                id: toolCall.id,
                name: functionName,
                arguments: functionArgs,
                status: "running",
              });

              try {
                const result = await executeTools(functionName, functionArgs);
                console.log("✅ Tool result:", functionName, result ? "success" : "null");

                sendChunk("tool_result", {
                  id: toolCall.id,
                  name: functionName,
                  result,
                  status: "completed",
                });

                // Update metrics after tool execution
                sendChunk("metrics", {
                  thinkingTokens,
                  inputTokens,
                  outputTokens,
                  totalTokens: inputTokens + outputTokens,
                  toolCalls: toolCallCount,
                });

                // Add tool result to messages for next iteration (OpenAI format)
                messages.push({
                  role: "assistant" as const,
                  content: null as any,
                  tool_calls: [
                    {
                      id: toolCall.id,
                      type: "function" as const,
                      function: {
                        name: functionName,
                        arguments: JSON.stringify(functionArgs),
                      },
                    },
                  ],
                });

                messages.push({
                  role: "tool" as any,
                  tool_call_id: toolCall.id,
                  name: functionName,
                  content: JSON.stringify(result),
                });
              } catch (error: any) {
                console.error("❌ Tool error:", functionName, error.message);
                sendChunk("tool_result", {
                  id: toolCall.id,
                  name: functionName,
                  result: { error: error.message },
                  status: "error",
                });
              }
            }
            // Continue loop will happen automatically
          }

          if (chunk.choices[0]?.finish_reason === "stop") {
            console.log("✅ Stream finished with stop, exiting loop");
            continueLoop = false;
            sendChunk("metrics", {
              thinkingTokens,
              inputTokens,
              outputTokens,
              totalTokens: inputTokens + outputTokens,
              toolCalls: toolCallCount,
            });

            sendChunk("done", { finalReport: fullResponse });
          }
        });

        } // End while loop

        console.log(`✅ Completed after ${iteration} iterations`);

        // If we exited due to max iterations, send done anyway
        if (continueLoop && iteration >= maxIterations) {
          console.log("⚠️ Reached max iterations, forcing done");
          sendChunk("metrics", {
            thinkingTokens,
            inputTokens,
            outputTokens,
            totalTokens: inputTokens + outputTokens,
            toolCalls: toolCallCount,
          });
          sendChunk("done", { finalReport: fullResponse || "Research completed after multiple tool calls." });
        }

        if (!isClosed) {
          controller.close();
          isClosed = true;
        }
      } catch (error: any) {
        console.error("Stream error:", error);
        let errorMessage = error.message;

        // Provide more helpful error messages
        if (error.message.includes("429")) {
          errorMessage = "Rate limit exceeded. Please check your Moonshot account balance at https://platform.moonshot.cn";
        } else if (error.message.includes("401")) {
          errorMessage = "Authentication failed. Please check your Moonshot API key.";
        } else if (error.message.includes("500")) {
          errorMessage = "Moonshot API server error. Please try again later.";
        }

        // Send error chunk using sendChunk to respect isClosed flag
        sendChunk("error", { message: errorMessage });

        if (!isClosed) {
          controller.close();
          isClosed = true;
        }
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache",
      Connection: "keep-alive",
    },
  });
}
