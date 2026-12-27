import { readFile, writeFile } from "node:fs/promises";
import { metadata, render, routes, origin } from "./build/server/public.js";
const dir = "build/client";
const template = await readFile(dir + "/index.html", "utf8");
const shell = (path, body) => template.replace("<!--head-->", metadata(path)).replace("<!--body-->", body);
for (const path of Object.keys(routes)) await writeFile(dir + path + ".html", shell(path, render(path)));
await writeFile(dir + "/index.html", shell("/", ""));
await writeFile(
  dir + "/404.html",
  shell("/", '<main><h1>Page not found</h1><a href="/login">Partner login</a></main>').replace(
    /<script type="module".*?<\/script>/,
    "",
  ),
);
await writeFile(
  dir + "/sitemap.xml",
  '<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">' +
    Object.keys(routes)
      .map(
        (path) =>
          "<url><loc>" +
          origin +
          path +
          "</loc><image:image><image:loc>" +
          origin +
          "/images" +
          path +
          ".png</image:loc></image:image></url>",
      )
      .join("") +
    "</urlset>",
);
