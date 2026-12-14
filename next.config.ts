import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  // «*» заменяет одну часть адреса, поэтому у IP нужны две звёздочки
  allowedDevOrigins: ['192.168.0.15', '192.168.*.*', '10.*.*.*', '172.16.*.*', '*.local'],
}

export default nextConfig
