import axios from "axios";

const TAVILY_API_URL = "https://api.tavily.com/search";
const TAVILY_API_KEY = process.env.TAVILY_API_KEY;

export interface TavilySearchParams {
  query: string;
  search_depth?: "basic" | "advanced";
  max_results?: number;
  include_images?: boolean;
  include_answer?: boolean;
}

export interface TavilySearchResult {
  title: string;
  url: string;
  content: string;
  score: number;
  published_date?: string;
}

export interface TavilyResponse {
  query: string;
  answer?: string;
  results: TavilySearchResult[];
  images?: string[];
  response_time: number;
}

export class TavilyClient {
  private apiKey: string;
  private baseUrl: string;

  constructor(apiKey?: string) {
    this.apiKey = apiKey || TAVILY_API_KEY || "";
    this.baseUrl = TAVILY_API_URL;

    if (!this.apiKey) {
      console.warn("Tavily API key not found");
    }
  }

  async search(params: TavilySearchParams): Promise<TavilyResponse> {
    try {
      const response = await axios.post(
        this.baseUrl,
        {
          api_key: this.apiKey,
          query: params.query,
          search_depth: params.search_depth || "advanced",
          max_results: params.max_results || 5,
          include_images: params.include_images || false,
          include_answer: params.include_answer || true,
        },
        {
          headers: {
            "Content-Type": "application/json",
          },
        }
      );

      return response.data;
    } catch (error: any) {
      console.error("Tavily API error:", error.response?.data || error.message);
      throw new Error(`Tavily search failed: ${error.message}`);
    }
  }

  async quickSearch(query: string): Promise<string> {
    const response = await this.search({
      query,
      search_depth: "basic",
      max_results: 3,
      include_answer: true,
    });

    let result = "";

    if (response.answer) {
      result += `Answer: ${response.answer}\n\n`;
    }

    result += "Top Results:\n";
    response.results.forEach((res, index) => {
      result += `${index + 1}. ${res.title}\n`;
      result += `   URL: ${res.url}\n`;
      result += `   ${res.content.substring(0, 200)}...\n\n`;
    });

    return result;
  }
}

export const tavilyClient = new TavilyClient();
