const fs = require("fs");
const path = require("path");

const root = path.join("node_modules", "next", "dist");
const pairs = [
  [
    "{ objectLimit: 2 * key.length + 1 },\n              { name: counter, message: ref, stack: key, env: env }",
    "{ objectLimit: 2 * key.length + 2 },\n              { name: counter, message: ref, stack: key, env: env }",
  ],
  [
    "{objectLimit:2*key.length+1},{name:counter,message:ref,stack:key,env:env}",
    "{objectLimit:2*key.length+2},{name:counter,message:ref,stack:key,env:env}",
  ],
  [
    'var frame = stack[i],\n          frameKey =\n            frame.join("-")',
    'var frame = stack[i];\n        if (!Array.isArray(frame)) continue;\n        var frameKey =\n            frame.join("-")',
  ],
  [
    'var frame=stack[i],frameKey=frame.join("-")',
    'var frame=stack[i];if(!Array.isArray(frame))continue;var frameKey=frame.join("-")',
  ],
];

function walk(dir, out) {
  if (!fs.existsSync(dir)) return;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, out);
    else if (entry.name.endsWith(".js")) out.push(full);
  }
}

const files = [];
walk(root, files);
let patched = 0;
for (const file of files) {
  const source = fs.readFileSync(file, "utf8");
  let next = source;
  for (const [from, to] of pairs) {
    if (next.includes(from)) next = next.split(from).join(to);
  }
  if (next !== source) {
    fs.writeFileSync(file, next);
    patched += 1;
  }
}
console.log(`flight stack patch: ${patched} file(s)`);
