// Empaqueta src/ en www/app.js (lo usan tanto la app Android como la versión web)
import { build } from "esbuild";
await build({ entryPoints: ["src/app.js"], bundle: true, format: "iife", target: ["chrome90"], outfile: "www/app.js", minify: process.argv.includes("--min"), sourcemap: false, logLevel: "warning" });
console.log("www/app.js listo");
