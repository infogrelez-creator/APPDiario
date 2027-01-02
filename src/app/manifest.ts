import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Trabajo",
    short_name: "Trabajo",
    description: "Tu empresa, tu calendario, tu casa y tu deporte en un solo sitio",
    start_url: "/",
    display: "standalone",
    background_color: "#dce6ea",
    theme_color: "#dce6ea",
    lang: "es",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
  };
}
