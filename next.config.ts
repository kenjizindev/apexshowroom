import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // GLB aceita até 30 MB; deixa margem para o envelope multipart do formulário.
  experimental: {
    proxyClientMaxBodySize: "35mb",
  },
  async redirects() {
    // A raiz do domínio ainda não tem página própria: leva ao painel até a Fase 4.
    return [{ source: "/", destination: "/painel", permanent: false }];
  },
  async headers() {
    const headers = [
      { key: "X-Content-Type-Options", value: "nosniff" },
      { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
      { key: "X-Frame-Options", value: "DENY" },
      { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
    ];
    if (process.env.NODE_ENV === "production") {
      headers.push({ key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" });
    }
    return [{ source: "/:path*", headers }];
  },
};

export default nextConfig;
