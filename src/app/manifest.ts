import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Día a Día",
    short_name: "Día a Día",
    description: "Grelez, calendario, personal, gym y francés en un solo sitio",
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
