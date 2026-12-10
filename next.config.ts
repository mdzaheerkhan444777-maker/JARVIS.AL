import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  allowedDevOrigins: ["*.e2b.app"],
  agentRules: false,
  experimental: { agentUpgrade: false },
};

export default nextConfig;
