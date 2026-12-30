import { build } from "esbuild";

await build({
  entryPoints: ["src/main.ts"],
  outfile: "main.js",
  bundle: true,
  // What organik loads: one CommonJS file, ES2023, with the API left out.
  format: "cjs",
  target: "es2023",
  external: ["@organik/plugin-api"],
});
