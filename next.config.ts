import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  env: {
    MOONSHOT_API_KEY: process.env.MOONSHOT_API_KEY,
    TAVILY_API_KEY: process.env.TAVILY_API_KEY,
  },
};

export default nextConfig;
