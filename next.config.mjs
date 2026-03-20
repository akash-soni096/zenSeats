/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'export', // Tells Next.js to build static files for Electron
  images: {
    unoptimized: true, // Required for desktop apps
  },
};

export default nextConfig;