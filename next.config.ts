import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /** sharp + cheerio — unikaj problemów bundlera na Vercel (Node). */
  serverExternalPackages: ["sharp", "cheerio"],
  /** Zezwól na HMR / zasoby dev przy wejściu z innego urządzenia w LAN (inne IP niż localhost). */
  allowedDevOrigins: ["192.168.1.164"],
};

export default nextConfig;
