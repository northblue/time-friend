import type { NextConfig } from "next";
import { initOpenNextCloudflareForDev } from "@opennextjs/cloudflare";

initOpenNextCloudflareForDev({ configPath: "wrangler.local.jsonc" });

const nextConfig: NextConfig = {
  allowedDevOrigins: ["192.168.4.21"],
};
export default nextConfig;
