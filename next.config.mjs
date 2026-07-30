/** @type {import('next').NextConfig} */
const nextConfig = {
  experimental: {
    serverComponentsExternalPackages: ["better-sqlite3"],
  },
  // El panel del profesional vive en /panel; /app queda como alias por comodidad.
  async redirects() {
    return [
      { source: "/app", destination: "/panel", permanent: false },
      { source: "/app/:path*", destination: "/panel/:path*", permanent: false },
    ];
  },
};

export default nextConfig;
