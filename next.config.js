/** @type {import('next').NextConfig} */
const nextConfig = {
    modularizeImports: {
        '@mui/icons-material': {
            transform: '@mui/icons-material/{{member}}',
        },
        '@mui/material': {
            transform: '@mui/material/{{member}}',
        },
    },
    async rewrites() {
        return [
            {
                source: '/login',
                destination: '/Login',
            },
            {
                source: '/blog/:path*',
                destination: '/blog', // The :path parameter isn't used here so will be automatically passed in the query
            }
        ]
    },
    env: {
        DOMAIN: process.env.DOMAIN,
        NEXT_PUBLIC_API_BASE: process.env.NEXT_PUBLIC_API_BASE,
        NEXT_PUBLIC_API_URL: process.env.NEXT_PUBLIC_API_URL,
      },
}

module.exports = nextConfig
