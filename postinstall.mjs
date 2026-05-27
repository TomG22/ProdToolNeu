// @ts-check
import fs from "fs";
import process from "process";
import path from "path";

const postinstallPath = "../postinstall";
const appName = path.basename(process.cwd());
const normalizedAppName = appName.replaceAll(/\s+/g, "-");

try {
  process.chdir("app");
} catch (e) {
  error(
    "app folder not found, please create a SvelteKit app with: npx sv create app"
  );
}

/////////////////////////////////////////////////////////////////////

copyUnlessExists("src/hooks.ts");
copyUnlessExists("src/routes/+layout.ts");
copyUnlessExists("app-icon.png");
copyUnlessExists("static/favicon.ico");

patchFile("src/app.html", "__neutralino_globals.js", (content) =>
  content.replace(
    /(\s*)(%sveltekit.head%)/,
    `$1<script src="%PUBLIC_URL%/__neutralino_globals.js"></script>$1$2`
  )
);

patchFile("vite.config.ts", "import neutralino", (content) => {
  content = content.replace(
    /(import.*)/,
    `$1\nimport neutralino from "vite-plugin-neutralino";`
  );
  return content.replace(/(plugins:[\s\r\n]*\[)/, `$1neutralino(), `);
});

patchFile("svelte.config.js", "adapter-static", (content) => {
  content = content.replace(
    /(import adapter from .*)/,
    `import adapter from '@sveltejs/adapter-static';`
  );
  return content.replace(/adapter\(\)/, `adapter({ fallback: 'index.html' })`);
});

patchFile(
  "../neutralino.config.json",
  `js.neutralino.${normalizedAppName}`,
  (content) => {
    content = content.replace(
      /"js\.neutralino\.MYAPP"/,
      `"js.neutralino.${normalizedAppName}"`
    );
    return content.replaceAll("MYAPP", appName);
  }
);

console.log(`
Patching done! Finish by installing the required modules:
cd app && npm install -D vite-plugin-neutralino @sveltejs/adapter-static @neutralinojs/lib && cd ..

Then start the project (substitutes npm run dev):
neu run -- --window-enable-inspector`);

/////////////////////////////////////////////////////////////////////

/**
 * @param {fs.PathOrFileDescriptor} file
 * @param {string} skipCheck
 * @param {(content : string) => string} replacer
 */
function patchFile(file, skipCheck, replacer) {
  let content = fs.readFileSync(file, "utf8");
  if (skipCheck && content.includes(skipCheck)) {
    console.log(`[SKIP]  ${file} (already patched)`);
    return;
  }
  fs.writeFileSync(file, replacer(content));
  console.log(`[PATCH] ${file}`);
}

/**
 * @param {any} e
 */
function error(e) {
  console.error(e);
  process.exit(1);
}

function copyUnlessExists(file) {
  if (fs.existsSync(file)) {
    console.log(`[SKIP]  ${file} (already exists)`);
    return false;
  }
  fs.copyFileSync(`${postinstallPath}/${file}`, file);
  console.log(`[COPY]  ${file}`);
  return true;
}
