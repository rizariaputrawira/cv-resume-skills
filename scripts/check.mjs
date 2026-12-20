import { constants, lstatSync, readdirSync, readFileSync } from 'node:fs';
import { posix, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const inventory = new Map();
const packages = [];
const fields = ['name', 'description', 'license'];
const linkPattern = /(?<!\\)\[([^\[\]\n]*)\]\([ \t]*(?:<([^<>\n]*)>|((?:[^\s()<>]|\([^\s()]*\))*))(?:[ \t]+(?:"[^"\n]*"|'[^'\n]*'))?[ \t]*\)/g;
let errors = 0;

function fail(path, message) {
  console.error(`${path}: ${message}`);
  errors++;
}

function inspect(path, operation) {
  try {
    return operation(resolve(root, path));
  } catch (error) {
    fail(path, error.code ?? error.message);
  }
}

function stat(path) {
  const info = inspect(path, lstatSync);
  if (info?.isSymbolicLink()) {
    fail(path, 'symlink is not allowed');
    return;
  }
  return info;
}

function entries(path, info = stat(path)) {
  if (!info) return [];
  if (!info.isDirectory()) {
    fail(path, 'expected a directory');
    return [];
  }
  return inspect(path, readdirSync)?.sort() ?? [];
}

function isMarkdown(path) {
  return /\.md$/i.test(path);
}

function privateName(name) {
  return name === '.local' || name === '.git' || /^\.env(?:\.|$)/.test(name);
}

function collect(dir, pkg = null, recursive = true, dirInfo) {
  for (const name of entries(dir, dirInfo)) {
    const path = posix.join(dir, name);
    const publicFile = !name.startsWith('.') && (isMarkdown(name) || name === 'LICENSE');
    if (!pkg && (name.startsWith('.') || (!recursive && !publicFile))) continue;
    const info = stat(path);
    if (!info || privateName(name)) continue;
    if (info.isDirectory() && recursive) collect(path, pkg, recursive, info);
    else if (publicFile && info.isFile()) inventory.set(path, { pkg });
    else if (publicFile) fail(path, 'expected a regular file');
  }
}

function readPublicFile(path) {
  return inspect(path, file => {
    const bytes = readFileSync(file, { flag: constants.O_RDONLY | (constants.O_NOFOLLOW ?? 0) });
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes).replaceAll('\r\n', '\n');
  });
}

function checkEntry(path, lines, pkg) {
  const end = lines[0] === '---' ? lines.indexOf('---', 1) : -1;
  if (end === -1) {
    fail(path, 'expected opening and closing --- for frontmatter');
    return 0;
  }
  const metadata = new Map();
  for (let index = 1; index < end; index++) {
    const line = lines[index];
    if (!line.trim()) continue;
    const entry = /^([a-z]+):[ \t]+(.*)$/.exec(line);
    const value = entry?.[2].trim();
    if (!entry || !fields.includes(entry[1]) || !value ||
        /^[\[\]{}#,&*!|>'"%@`]|^[-?:](?:\s|$)|:(?:\s|$)|\s#/.test(value)) {
      fail(path, `line ${index + 1}: unsupported frontmatter ${JSON.stringify(line)}; use plain single-line name, description, and license values`);
      continue;
    }
    const key = entry[1];
    if (metadata.has(key)) fail(path, `duplicate frontmatter field ${key} (line ${index + 1})`);
    else metadata.set(key, value);
  }
  for (const field of fields) {
    if (!metadata.has(field)) fail(path, `missing plain frontmatter field ${field}`);
  }
  const name = metadata.get('name');
  if (name !== undefined) {
    if (name.length > 64 || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(name)) {
      fail(path, `name ${JSON.stringify(name)} must be 1–64 characters, lowercase ASCII letters/digits separated by single hyphens`);
    }
    if (name !== posix.basename(pkg)) fail(path, `name ${JSON.stringify(name)} must match directory ${posix.basename(pkg)}`);
  }
  const description = metadata.get('description');
  if (description !== undefined && [...description].length > 1024) fail(path, 'description exceeds 1024 Unicode characters');
  if (metadata.has('license') && metadata.get('license') !== 'MIT') fail(path, 'license must be MIT');
  if (!lines.slice(end + 1).some(line => line.trim())) fail(path, 'empty Markdown body');
  if (lines.length - Number(lines.at(-1) === '') >= 500) {
    console.warn(`${path}: consider keeping SKILL.md under 500 lines (Agent Skills guidance)`);
  }
  return end + 1;
}

function withoutFences(lines, start) {
  let fence;
  return lines.slice(start).map(line => {
    const marker = /^ {0,3}(`{3,}|~{3,})(.*)$/.exec(line);
    if (fence) {
      if (marker && marker[1][0] === fence[0] && marker[1].length >= fence.length && !marker[2].trim()) fence = undefined;
      return null;
    }
    if (!marker || (marker[1][0] === '`' && marker[2].includes('`'))) return line;
    fence = marker[1];
    return null;
  });
}

function maskCodeSpans(block) {
  const runs = [...block.matchAll(/`+/g)];
  const next = new Map();
  const closing = [];
  for (let index = runs.length - 1; index >= 0; index--) {
    const run = runs[index][0];
    closing[index] = next.get(run);
    next.set(run, index);
  }
  let result = '';
  let cursor = 0;
  for (let index = 0; index < runs.length; index++) {
    const open = runs[index];
    const closeIndex = closing[index];
    if (closeIndex === undefined || (open.index > 0 && block[open.index - 1] === '\\')) continue;
    const close = runs[closeIndex];
    const end = close.index + close[0].length;
    result += block.slice(cursor, open.index) + block.slice(open.index, end).replace(/[^\n]/g, ' ');
    cursor = end;
    index = closeIndex;
  }
  return result + block.slice(cursor);
}

function headings(lines) {
  const anchors = new Set();
  const nextSuffix = new Map();
  for (const line of lines) {
    const heading = line?.match(/^ {0,3}#{1,6}[ \t]+(.*)$/);
    if (!heading) continue;
    const base = heading[1].replace(/(?:^|[ \t]+)#+[ \t]*$/, '').trim()
      .replace(linkPattern, '$1').toLowerCase().replace(/[^\p{L}\p{M}\p{N}\p{Zs}\t_-]/gu, '').replace(/\s/gu, '-');
    let slug = base;
    if (anchors.has(slug)) {
      let suffix = nextSuffix.get(base) ?? 1;
      do { slug = `${base}-${suffix++}`; } while (anchors.has(slug));
      nextSuffix.set(base, suffix);
    }
    anchors.add(slug);
  }
  return anchors;
}

function checkLink(source, line, raw, pkg) {
  const bad = message => fail(source, `line ${line}: link ${JSON.stringify(raw)}: ${message}`);
  const hash = raw.indexOf('#');
  let path, fragment;
  try {
    path = decodeURIComponent(hash === -1 ? raw : raw.slice(0, hash));
    fragment = hash === -1 ? '' : decodeURIComponent(raw.slice(hash + 1));
  } catch {
    return bad('malformed percent escape');
  }
  if (/^(?:\/|[a-z][a-z\d+.-]*:)/i.test(path) || /[\\\u0000-\u001f]/.test(path)) {
    return bad('expected a portable relative path, not an absolute path or non-HTTP(S) scheme');
  }
  const target = path ? posix.join(posix.dirname(source), path) : source;
  if (pkg && !target.startsWith(`${pkg}/`)) return bad(`escapes package ${pkg}`);
  const file = inventory.get(target);
  if (!file) return bad(`no inventoried public file ${target}`);
  if (fragment && !file.anchors?.has(fragment)) return bad(`heading #${fragment} not found in ${target}`);
  return target;
}

for (const name of entries('skills')) {
  const pkg = `skills/${name}`;
  const info = stat(pkg);
  if (!info?.isDirectory() || privateName(name)) continue;
  packages.push(pkg);
  collect(pkg, pkg, true, info);
}
if (!packages.length) fail('skills', 'no package directories found');
collect('.', null, false);
collect('docs');
collect('examples');

const license = inventory.has('LICENSE') ? readPublicFile('LICENSE') : undefined;
if (!license?.startsWith('MIT License\n') || !license.includes('Permission is hereby granted') || !license.includes('THE SOFTWARE IS PROVIDED "AS IS"')) {
  fail('LICENSE', 'missing or invalid root MIT notice');
}
for (const pkg of packages) {
  if (!inventory.has(`${pkg}/SKILL.md`)) fail(`${pkg}/SKILL.md`, 'missing entrypoint');
  const notice = `${pkg}/LICENSE`;
  if (!inventory.has(notice)) fail(notice, 'missing bundled MIT notice');
  else if (readPublicFile(notice) !== license) fail(notice, 'MIT notice differs from root LICENSE');
}

let markdownCount = 0;
for (const [path, file] of inventory) {
  if (!isMarkdown(path)) continue;
  markdownCount++;
  const text = readPublicFile(path);
  if (text === undefined) continue;
  const lines = text.split('\n');
  const start = file.pkg && path === `${file.pkg}/SKILL.md` ? checkEntry(path, lines, file.pkg) : 0;
  const prose = withoutFences(lines, start);
  file.anchors = headings(prose);
  file.start = start;
  // Blank lines and fences bound inline code spans; retain original line numbers.
  file.prose = prose.map(line => line ?? '').join('\n').split(/(\n[ \t]*\n)/).map(maskCodeSpans).join('').split('\n');
}

let linkCount = 0;
for (const [path, file] of inventory) {
  if (!file.prose) continue;
  const entrypoint = file.pkg && path === `${file.pkg}/SKILL.md`;
  const targets = entrypoint ? new Set() : null;
  for (const [index, line] of file.prose.entries()) {
    for (const match of line.matchAll(linkPattern)) {
      const raw = match[2] ?? match[3];
      if (/^https?:\/\//i.test(raw)) continue;
      linkCount++;
      const target = checkLink(path, file.start + index + 1, raw, file.pkg);
      if (target) targets?.add(target);
    }
  }
  if (targets) {
    for (const reference of inventory.keys()) {
      if (reference.startsWith(`${file.pkg}/references/`) && isMarkdown(reference) && !targets.has(reference)) {
        fail(path, `missing direct link to ${posix.relative(file.pkg, reference)}`);
      }
    }
  }
}

if (errors) process.exitCode = 1;
else console.log(`PASS ${packages.length} skill packages; ${markdownCount} Markdown files; ${linkCount} local links`);
