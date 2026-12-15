import fs from "node:fs";
import { introScript } from "./app/intro.mjs";
import { build } from "esbuild";
import { execSync } from "node:child_process";
execSync(
  "node_modules/.bin/tailwindcss -i app/style.css -o /tmp/vel.css --minify",
);
const script = (
  await build({
    stdin: {
      contents: `import {createRoot} from 'react-dom/client';import Shop from './app/shop';import {demo,defaults} from './app/data';createRoot(document.getElementById('root')).render(<Shop items={demo} settings={defaults} live={false} offline/>)`,
      loader: "tsx",
      resolveDir: process.cwd(),
    },
    plugins: [
      {
        name: "image",
        setup(b) {
          b.onResolve({ filter: /^next.image$/ }, () => ({
            path: "img",
            namespace: "stub",
          }));
          b.onLoad({ filter: /.*/, namespace: "stub" }, () => ({
            contents:
              'export default function Image({fill,unoptimized,...props}){return <img loading="lazy" {...props}/>}',
            resolveDir: process.cwd(),
            loader: "jsx",
          }));
        },
      },
    ],
    write: false,
    bundle: true,
    jsx: "automatic",
    minify: true,
    define: {
      "process.env.NODE_ENV": '"production"',
    },
  })
).outputFiles[0].text;
const imgs = Object.fromEntries(
  fs
    .readdirSync("public")
    .map((file) => [
      "/" + file,
      "data:image/webp;base64," + fs.readFileSync("public/" + file, "base64"),
    ]),
);
fs.writeFileSync(
  "../Velisse.html",
  '<!doctype html><html lang="es"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>VÉLISSE</title><script>' +
    introScript(true) +
    "</script><style>" +
    fs.readFileSync("/tmp/vel.css") +
    '</style><body><div class="intro" aria-hidden="true"><b>VÉLISSE</b></div><div id="root"></div><script>const images=' +
    JSON.stringify(imgs) +
    ';const set=Element.prototype.setAttribute;Element.prototype.setAttribute=function(k,v){return set.call(this,k,k==="src"&&images[v]||v)};const prop=Object.getOwnPropertyDescriptor(HTMLImageElement.prototype,"src");Object.defineProperty(HTMLImageElement.prototype,"src",{...prop,set(v){prop.set.call(this,images[v]||v)}});' +
    script.replaceAll("</script", "<\\/script") +
    "</script></body></html>",
);
