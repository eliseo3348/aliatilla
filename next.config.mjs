/** @type {import('next').NextConfig} */
const nextConfig = {
  typescript: {
    ignoreBuildErrors: true,
  },
  eslint: {
    ignoreDuringBuilds: true,
  },
  images: {
    unoptimized: true,
  },
  serverExternalPackages: ["firebase-admin"],
  env: {
    BUILD_CACHE_BUST: "v2-neon-20260224",
  },
}

export default nextConfig
