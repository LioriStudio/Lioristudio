/** @type {import('next').NextConfig} */
const previewOrigins = [
  "localhost:3000",
  "localhost:3001",
  "127.0.0.1:3000",
  "127.0.0.1:3001",
  "192.168.50.142:3001",
  "192.168.91.233:3001"
];

const nextConfig = {
  reactStrictMode: true,
  allowedDevOrigins: previewOrigins,
  images: {
    localPatterns: [
      { pathname: "/brand/**" },
      { pathname: "/payment/**" },
      { pathname: "/contact/**" },
      { pathname: "/qr/**" },
      { pathname: "/uploads/**" }
    ]
  },
  experimental: {
    serverActions: {
      allowedOrigins: previewOrigins,
      bodySizeLimit: "60mb"
    }
  }
};

export default nextConfig;
