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
};

export default nextConfig;
