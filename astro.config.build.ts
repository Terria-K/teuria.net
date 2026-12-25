import tailwind from "@tailwindcss/vite";
import { defineConfig, sharpImageService } from 'astro/config';
import { teuriaIntegrations } from './astro.config.all';
import cloudflare from '@astrojs/cloudflare';

export default defineConfig({
    integrations: teuriaIntegrations(),
    output: 'static',
    session: false,
    image: {
        service: sharpImageService()
    },
    site: "https://teuria.net",
    vite: {
        plugins: [
            tailwind() as any
        ],
        ssr: {
            external: ["assert", "buffer", "crypto", "child_process", "dns", "fs", "http", "https", "path", "tls", "net", "events", "util", "stream", "os", "zlib"]
        },
        define: {
            "process.env.NODE_ENV": `'${process.env.NODE_ENV}'`,
        }
    },
    adapter: cloudflare({
        imageService: "custom"
    }),
    markdown: {
        shikiConfig: {
            theme: "tokyo-night",
            wrap: false
        }
    },
});

