#!/usr/bin/env node
/* Build the shipped frontend assets.

   Sources live in frontend/js-src, frontend/css-src, frontend/fonts-src and
   frontend/img-src. The build writes minified files with content-hashed names
   into frontend/js, frontend/css, frontend/fonts and frontend/img, then
   rewrites frontend/index.html from frontend/index.template.html with SRI
   attributes and records every shipped file hash in frontend/assets-manifest.json.

   Route bundles (reporter and investigator) are separate ES modules, loaded
   on demand by the app bundle. They never load on the landing page. Entry
   scripts and styles are protected by SRI in index.html; route chunks are
   protected by content-hashed filenames and verified in CI against the
   manifest.

   Usage:
     node scripts/build-frontend.cjs
*/

const crypto = require("node:crypto");
const fs = require("node:fs");
const path = require("node:path");

const root = path.resolve(__dirname, "..");
const frontend = path.join(root, "frontend");
const esbuild = require(path.join(frontend, "node_modules", "esbuild"));

const CSS_ORDER = ["tokens", "base", "components", "pages", "site"];
const PRELOAD_FONTS = ["inter.woff2", "jetbrains-mono.woff2"];
// Social preview tags need an absolute URL, so the public origin is fixed here.
const SITE_ORIGIN = "https://veildrop.dpdns.org";

const hash8 = (buf) => crypto.createHash("sha256").update(buf).digest("hex").slice(0, 8);
const sri384 = (buf) => "sha384-" + crypto.createHash("sha384").update(buf).digest("base64");
const toPosix = (p) => p.split(path.sep).join("/");

function writeAsset(rel, data) {
  const target = path.join(frontend, rel);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, data);
  return target;
}

function cleanGenerated() {
  const jsDir = path.join(frontend, "js");
  const cssDir = path.join(frontend, "css");
  for (const dir of [jsDir, cssDir]) {
    if (!fs.existsSync(dir)) continue;
    for (const name of fs.readdirSync(dir)) {
      const p = path.join(dir, name);
      if (fs.statSync(p).isFile()) fs.unlinkSync(p);
    }
  }
  for (const [dir, keep] of [
    [path.join(frontend, "fonts"), (n) => !n.endsWith(".woff2")],
    [path.join(frontend, "img"), () => false],
  ]) {
    if (!fs.existsSync(dir)) continue;
    for (const name of fs.readdirSync(dir)) {
      const p = path.join(dir, name);
      if (fs.statSync(p).isFile() && !keep(name)) fs.unlinkSync(p);
    }
  }
  fs.mkdirSync(jsDir, { recursive: true });
  fs.mkdirSync(cssDir, { recursive: true });
}

async function main() {
  cleanGenerated();

  // 1. Fonts: copy with content-hashed names.
  const fontMap = {};
  const builtFiles = [];
  for (const name of fs.readdirSync(path.join(frontend, "fonts-src")).filter((n) => n.endsWith(".woff2")).sort()) {
    const buf = fs.readFileSync(path.join(frontend, "fonts-src", name));
    const ext = path.extname(name);
    const outName = `${name.slice(0, -ext.length)}.${hash8(buf)}${ext}`;
    const rel = `fonts/${outName}`;
    writeAsset(rel, buf);
    fontMap[name] = outName;
    builtFiles.push({ rel, buf });
  }

  // 2. Logo: copy with a content-hashed name.
  const logoBuf = fs.readFileSync(path.join(frontend, "img-src", "logo.png"));
  const logoRel = `img/logo.${hash8(logoBuf)}.png`;
  writeAsset(logoRel, logoBuf);
  builtFiles.push({ rel: logoRel, buf: logoBuf });

  // 2b. Social preview card (1200x630): copy with a content-hashed name.
  const ogBuf = fs.readFileSync(path.join(frontend, "img-src", "og-card.png"));
  const ogRel = `img/og-card.${hash8(ogBuf)}.png`;
  writeAsset(ogRel, ogBuf);
  builtFiles.push({ rel: ogRel, buf: ogBuf });

  // 3. CSS: rewrite font URLs, minify, hash.
  const styles = [];
  for (const name of CSS_ORDER) {
    const source = fs.readFileSync(path.join(frontend, "css-src", `${name}.css`), "utf8");
    const rewritten = source.replace(/url\("\.\.\/fonts\/([^"]+)"\)/g, (match, font) => {
      if (!fontMap[font]) throw new Error(`unknown font reference: ${font}`);
      return `url("../fonts/${fontMap[font]}")`;
    });
    const result = await esbuild.transform(rewritten, { loader: "css", minify: true });
    const buf = Buffer.from(result.code.trim() + "\n", "utf8");
    const rel = `css/${name}.${hash8(buf)}.css`;
    writeAsset(rel, buf);
    builtFiles.push({ rel, buf });
    styles.push({ rel, buf });
  }

  // 4. Route bundles: reporter and investigator, code-split, ES modules.
  const logoPlugin = {
    name: "logo-url",
    setup(build) {
      build.onLoad({ filter: /\.js$/ }, async (args) => {
        const resolved = path.resolve(args.path);
        if (!resolved.startsWith(path.join(frontend, "js-src") + path.sep)) return undefined;
        let text = await fs.promises.readFile(resolved, "utf8");
        if (text.includes("img/logo.png")) text = text.split("img/logo.png").join(logoRel);
        return { contents: text, loader: "js" };
      });
    },
  };

  const routeBuild = await esbuild.build({
    absWorkingDir: frontend,
    entryPoints: {
      reporter: "js-src/reporter-entry.js",
      investigator: "js-src/investigator-entry.js",
    },
    outdir: "js",
    bundle: true,
    splitting: true,
    format: "esm",
    minify: true,
    target: ["es2020"],
    entryNames: "[name]-[hash]",
    chunkNames: "chunk-[hash]",
    metafile: true,
    plugins: [logoPlugin],
    logLevel: "warning",
  });

  const outputFiles = Object.keys(routeBuild.metafile.outputs)
    .map((p) => toPosix(path.relative(frontend, path.resolve(frontend, p))))
    .filter((p) => p.endsWith(".js"))
    .sort();
  const routeEntry = (suffix) => {
    const found = Object.entries(routeBuild.metafile.outputs).find(
      ([, info]) => info.entryPoint && toPosix(info.entryPoint).endsWith(suffix)
    );
    if (!found) throw new Error(`route entry not found: ${suffix}`);
    return toPosix(path.relative(frontend, path.resolve(frontend, found[0])));
  };
  const reporterRel = routeEntry("reporter-entry.js");
  const investigatorRel = routeEntry("investigator-entry.js");

  for (const rel of outputFiles) {
    builtFiles.push({ rel, buf: fs.readFileSync(path.join(frontend, rel)) });
  }

  // 5. App bundle: landing/public shell plus a small dynamic import map.
  const routeMap = `window.VeilRouteBundles={reporter:()=>import("./${path.basename(reporterRel)}"),investigator:()=>import("./${path.basename(investigatorRel)}")};`;
  const appBuild = await esbuild.build({
    absWorkingDir: frontend,
    entryPoints: ["js-src/app-entry.js"],
    outdir: "js",
    bundle: true,
    format: "iife",
    minify: true,
    target: ["es2020"],
    entryNames: "app-[hash]",
    banner: { js: routeMap },
    metafile: true,
    plugins: [logoPlugin],
    logLevel: "warning",
  });
  const appRel = toPosix(
    path.relative(frontend, path.resolve(frontend, Object.keys(appBuild.metafile.outputs).find((p) => p.endsWith(".js"))))
  );
  const appBuf = fs.readFileSync(path.join(frontend, appRel));
  builtFiles.push({ rel: appRel, buf: appBuf });

  // 6. Manifest with integrity for every shipped asset.
  const files = {};
  for (const file of builtFiles.sort((a, b) => a.rel.localeCompare(b.rel))) {
    files[file.rel] = sri384(file.buf);
  }
  const manifest = {
    generated_by: "scripts/build-frontend.cjs",
    entry: { app: appRel },
    routes: { reporter: reporterRel, investigator: investigatorRel },
    styles: styles.map((s) => s.rel),
    fonts: Object.fromEntries(PRELOAD_FONTS.map((f) => [f.replace(".woff2", ""), `fonts/${fontMap[f]}`])),
    files,
  };
  writeAsset("assets-manifest.json", Buffer.from(JSON.stringify(manifest, null, 2) + "\n", "utf8"));

  // 7. index.html from the template, with SRI on entry scripts and styles.
  const preloads = PRELOAD_FONTS.map(
    (f) => `<link rel="preload" href="fonts/${fontMap[f]}" as="font" type="font/woff2" crossorigin="anonymous" />`
  ).join("\n  ");
  const styleTags = styles
    .map(
      (s) => `<link rel="stylesheet" href="${s.rel}?v=1" integrity="${sri384(s.buf)}" crossorigin="anonymous" />`
    )
    .join("\n  ");
  const scriptTag = `<script src="${appRel}?v=1" integrity="${sri384(appBuf)}" crossorigin="anonymous"></script>`;
  let html = fs.readFileSync(path.join(frontend, "index.template.html"), "utf8");
  if (!html.includes("__OG_IMAGE_URL__")) throw new Error("index.template.html has no og:image placeholder");
  html = html
    .replace("<!-- PRELOAD_FONTS -->", preloads)
    .replace("<!-- STYLES -->", styleTags)
    .replace("<!-- SCRIPTS -->", scriptTag)
    .split("__OG_IMAGE_URL__")
    .join(`${SITE_ORIGIN}/${ogRel}`);
  writeAsset("index.html", Buffer.from(html, "utf8"));

  console.log("build-frontend: wrote");
  console.log(`  app: ${appRel}`);
  console.log(`  routes: ${reporterRel}, ${investigatorRel}`);
  console.log(`  styles: ${styles.map((s) => s.rel).join(", ")}`);
  console.log(`  fonts: ${Object.values(fontMap).join(", ")}`);
  console.log(`  logo: ${logoRel}`);
  console.log(`  og card: ${SITE_ORIGIN}/${ogRel}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
