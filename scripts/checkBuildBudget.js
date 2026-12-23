const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const staticDir = path.join(root, 'build', 'static');
const MAX_JS_BYTES = 5 * 1024 * 1024;
const MAX_CSS_BYTES = 1 * 1024 * 1024;

const sumDirByExt = (dir, ext) => {
  if (!fs.existsSync(dir)) return { total: 0, files: 0 };
  let total = 0;
  let files = 0;
  for (const name of fs.readdirSync(dir)) {
    if (!name.endsWith(ext) || name.endsWith('.map')) continue;
    const stat = fs.statSync(path.join(dir, name));
    if (stat.isFile()) {
      total += stat.size;
      files += 1;
    }
  }
  return { total, files };
};

if (!fs.existsSync(staticDir)) {
  console.error('BUILD_BUDGET_FAILED: build/static not found. Run npm run build first.');
  process.exit(1);
}

const js = sumDirByExt(path.join(staticDir, 'js'), '.js');
const css = sumDirByExt(path.join(staticDir, 'css'), '.css');
const toKb = (bytes) => (bytes / 1024).toFixed(1);

console.log(`JS bundles (${js.files}): ${toKb(js.total)} KB / limit ${toKb(MAX_JS_BYTES)} KB`);
console.log(`CSS bundles (${css.files}): ${toKb(css.total)} KB / limit ${toKb(MAX_CSS_BYTES)} KB`);

if (js.total > MAX_JS_BYTES || css.total > MAX_CSS_BYTES) {
  console.error('BUILD_BUDGET_FAILED: bundle size limit exceeded');
  process.exit(1);
}

console.log('BUILD_BUDGET_OK');
