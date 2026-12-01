// build-game.mjs — bundle the game sources into game/game.js.
// three.js is imported from game/vendor/three.min.js (a minified, vendored ESM
// build) and inlined, so the final game.js is a single, self-contained classic
// script that runs from file:// with no network and no module CORS.
import { build } from "esbuild";

await build({
  entryPoints: ["game/src/boot.ts"],
  outfile: "game/game.js",
  bundle: true,
  format: "iife",
  target: "es2022",
  minify: false,
  sourcemap: false,
  legalComments: "none",
  define: {
    "process.env.NODE_ENV": '"production"',
  },
  logLevel: "info",
});

console.log("built game/game.js");
