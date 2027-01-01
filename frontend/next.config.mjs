/** @type {import('next').NextConfig} */
const nextConfig = {
  poweredByHeader: false,
  // Older addresses kept working after duplicate pages were combined.
  async redirects() {
    return [
      { source: '/dfu', destination: '/dashboard/wound', permanent: false },
      { source: '/wound', destination: '/dashboard/wound', permanent: false },
      { source: '/dashboard/diabetes', destination: '/diabetes', permanent: false },
      { source: '/dashboard/retinopathy', destination: '/retinopathy', permanent: false },
      { source: '/dashboard/diet', destination: '/diet', permanent: false },
      { source: '/retino', destination: '/retinopathy', permanent: false },
    ];
  },
};

export default nextConfig;
