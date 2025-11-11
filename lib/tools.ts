import { tavilyClient } from "./tavily-client";
import axios from "axios";

export interface Tool {
  type: "function";
  function: {
    name: string;
    description: string;
    parameters: {
      type: "object";
      properties: Record<string, any>;
      required: string[];
    };
  };
}

export const tools: Tool[] = [
  {
    type: "function",
    function: {
      name: "web_search",
      description:
        "Search the web for information using Tavily API. Use this to find current information, pricing, features, comparisons, etc.",
      parameters: {
        type: "object",
        properties: {
          query: {
            type: "string",
            description: "The search query to look up on the web",
          },
          max_results: {
            type: "number",
            description: "Maximum number of search results to return (default: 5)",
          },
        },
        required: ["query"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "analyze_data",
      description:
        "Execute Python code for data analysis and visualization. Can create charts, process data, perform calculations, etc. Returns the result and any generated images.",
      parameters: {
        type: "object",
        properties: {
          code: {
            type: "string",
            description:
              "Python code to execute. Can use pandas, matplotlib, numpy, etc. Use matplotlib to create charts and save them with plt.savefig()",
          },
          data: {
            type: "object",
            description: "Optional data to pass to the Python script as a JSON object",
          },
        },
        required: ["code"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "create_pdf_report",
      description:
        "Generate a professional PDF report from the research findings. Can include text, tables, images, and charts.",
      parameters: {
        type: "object",
        properties: {
          title: {
            type: "string",
            description: "Title of the PDF report",
          },
          content: {
            type: "string",
            description: "Main content of the report in markdown format",
          },
          images: {
            type: "array",
            items: {
              type: "string",
            },
            description: "Optional array of image URLs or base64 encoded images to include",
          },
        },
        required: ["title", "content"],
      },
    },
  },
];

export async function executeTools(toolName: string, args: any): Promise<any> {
  const PYTHON_SERVICE_URL = process.env.PYTHON_SERVICE_URL || "http://localhost:8000";

  try {
    switch (toolName) {
      case "web_search":
        const searchResult = await tavilyClient.search({
          query: args.query,
          max_results: args.max_results || 5,
          include_answer: true,
        });

        return {
          query: searchResult.query,
          answer: searchResult.answer,
          results: searchResult.results.map((r) => ({
            title: r.title,
            url: r.url,
            content: r.content.substring(0, 500),
          })),
        };

      case "analyze_data":
        const analyzeResponse = await axios.post(`${PYTHON_SERVICE_URL}/execute-python`, {
          code: args.code,
          data: args.data || {},
        });

        return analyzeResponse.data;

      case "create_pdf_report":
        const pdfResponse = await axios.post(
          `${PYTHON_SERVICE_URL}/create-pdf`,
          {
            title: args.title,
            content: args.content,
            images: args.images || [],
          },
          {
            responseType: "arraybuffer",
          }
        );

        // Convert to base64
        const base64 = Buffer.from(pdfResponse.data, "binary").toString("base64");
        return {
          success: true,
          pdf_base64: base64,
          message: "PDF created successfully",
        };

      default:
        throw new Error(`Unknown tool: ${toolName}`);
    }
  } catch (error: any) {
    console.error(`Error executing tool ${toolName}:`, error.message);
    return {
      error: true,
      message: error.message,
    };
  }
}
