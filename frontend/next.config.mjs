/** @type {import('next').NextConfig} */
const nextConfig = {
  poweredByHeader: false,
  // Older addresses kept working after duplicate pages were combined.
  async redirects() {
    return [
      { source: '/dfu', destination: '/dashboard/wound', permanent: false },
      { source: '/wound', destination: '/dashboard/wound', permanent: false },
      { source: '/retino', destination: '/retinopathy', permanent: false },
    ];
  },
};

export default nextConfig;
