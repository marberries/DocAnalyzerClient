const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const srcDir = path.join(root, 'src');
const issues = [];

const walk = (dir) => {
  const results = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) results.push(...walk(full));
    else if (/\.(js|jsx)$/.test(entry.name)) results.push(full);
  }
  return results;
};

const stripComments = (code) =>
  code.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1');

const checks = [
  { name: 'browser alert()', re: /\balert\s*\(/ },
  { name: 'direct document.querySelector()', re: /\bdocument\.querySelector\s*\(/ },
  { name: 'potential Google API key', re: /AIza[0-9A-Za-z_-]{30,}/ },
  { name: 'potential OpenAI/secret key', re: /sk-[0-9A-Za-z]{20,}/ },
  { name: 'MongoDB SRV URI', re: /mongodb\+srv:\/\//i },
];

for (const file of walk(srcDir)) {
  const rel = path.relative(root, file);
  const raw = fs.readFileSync(file, 'utf8');
  const code = stripComments(raw);
  for (const check of checks) {
    if (check.re.test(code)) {
      issues.push(`${rel}: detected ${check.name}`);
    }
  }
}

const nginxPath = path.join(root, 'nginx.conf');
if (!fs.existsSync(nginxPath)) {
  issues.push('nginx.conf: missing');
} else {
  const nginx = fs.readFileSync(nginxPath, 'utf8');
  if (!nginx.includes('client_max_body_size')) issues.push('nginx.conf: missing client_max_body_size');
  if (!nginx.includes('location /api/')) issues.push('nginx.conf: missing /api/ proxy location');
}

if (issues.length > 0) {
  console.error('CLIENT_HYGIENE_FAILED');
  for (const issue of issues) console.error(' -', issue);
  process.exit(1);
}

console.log('CLIENT_HYGIENE_OK');
