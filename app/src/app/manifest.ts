import type { MetadataRoute } from "next";

export default function manifest():MetadataRoute.Manifest{
  return {
    id:"/",name:"Mycelium · Ventas",short_name:"Mycelium",lang:"es",
    description:"Tu espacio de trabajo comercial, con el contexto de cada cliente.",
    start_url:"/",scope:"/",display:"standalone",background_color:"#FBF9F6",theme_color:"#556746",
    icons:[
      {src:"/pwa/icon-192.png?v=2",sizes:"192x192",type:"image/png",purpose:"any"},
      {src:"/pwa/icon-512.png?v=2",sizes:"512x512",type:"image/png",purpose:"any"},
      {src:"/pwa/maskable-512.png?v=2",sizes:"512x512",type:"image/png",purpose:"maskable"},
    ],
  };
}
