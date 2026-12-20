// Dry-run validator for the Steklo Clipboard Tauri v2 desktop contour.
// Verifies frontend single-file bundle, tauri.conf.json paths & schema rules,
// Cargo.toml binary/version parity, capabilities, and RGBA/ICO binary headers.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const tauriDir = path.join(__dirname, 'src-tauri');

let passed = 0;
let failed = 0;

function check(label, ok, detail = '') {
  if (ok) {
    passed++;
    console.log(`  [OK]   ${label}${detail ? ` (${detail})` : ''}`);
  } else {
    failed++;
    console.error(`  [FAIL] ${label}${detail ? ` — ${detail}` : ''}`);
  }
}

console.log('=== Steklo Clipboard — Desktop Config Dry-Run Validation ===');

// 1. Parse tauri.conf.json
const confPath = path.join(tauriDir, 'tauri.conf.json');
check('src-tauri/tauri.conf.json exists', fs.existsSync(confPath));
const conf = JSON.parse(fs.readFileSync(confPath, 'utf8'));

check('identifier is valid reverse-domain (not com.tauri.dev)', /^[a-z0-9.-]+\.[a-z0-9-]+$/i.test(conf.identifier) && conf.identifier !== 'com.tauri.dev', conf.identifier);
check('mainBinaryName is explicitly Steklo-Clipboard', conf.mainBinaryName === 'Steklo-Clipboard', conf.mainBinaryName);
check('productName is set', Boolean(conf.productName), conf.productName);
check('semver version is valid', /^\d+\.\d+\.\d+$/.test(conf.version), conf.version);

// 2. Verify frontendDist -> ../../dist/index.html
const distDir = path.resolve(tauriDir, conf.build?.frontendDist || '');
const indexHtml = path.join(distDir, 'index.html');
check('frontendDist directory exists', fs.existsSync(distDir), path.relative( path.resolve(__dirname, '..'), distDir));
check('dist/index.html exists', fs.existsSync(indexHtml));
if (fs.existsSync(indexHtml)) {
  const html = fs.readFileSync(indexHtml, 'utf8');
  const sizeKb = (Buffer.byteLength(html, 'utf8') / 1024).toFixed(1);
  check('dist/index.html is a self-contained singlefile bundle (>500 KB)', html.length > 500_000, `${sizeKb} KB`);
  const hasExternalScript = /<script[^>]+src=/i.test(html);
  const hasExternalCss = /<link[^>]+rel=["']stylesheet["']/i.test(html);
  check('dist/index.html has zero external script/stylesheet tags', !hasExternalScript && !hasExternalCss);
}

// 3. Verify Cargo.toml, build.rs, src/main.rs
const cargoPath = path.join(tauriDir, 'Cargo.toml');
const buildRsPath = path.join(tauriDir, 'build.rs');
const mainRsPath = path.join(tauriDir, 'src', 'main.rs');
check('src-tauri/Cargo.toml exists', fs.existsSync(cargoPath));
check('src-tauri/build.rs exists', fs.existsSync(buildRsPath));
check('src-tauri/src/main.rs exists', fs.existsSync(mainRsPath));

if (fs.existsSync(cargoPath)) {
  const cargo = fs.readFileSync(cargoPath, 'utf8');
  const verMatch = cargo.match(/^version\s*=\s*"([^"]+)"/m);
  const binMatch = cargo.match(/\[\[bin\]\][\s\S]*?name\s*=\s*"([^"]+)"/);
  check('Cargo.toml version matches tauri.conf.json', verMatch?.[1] === conf.version, `${verMatch?.[1]} === ${conf.version}`);
  check('Cargo.toml [[bin]] name matches mainBinaryName', binMatch?.[1] === conf.mainBinaryName, binMatch?.[1]);
}

// 4. Verify capabilities
const caps = conf.app?.security?.capabilities || [];
check('app.security.capabilities is non-empty', caps.length > 0, caps.join(', '));
for (const capId of caps) {
  const capFile = path.join(tauriDir, 'capabilities', `${capId}.json`);
  const exists = fs.existsSync(capFile);
  check(`capability "${capId}" file exists`, exists);
  if (exists) {
    const cap = JSON.parse(fs.readFileSync(capFile, 'utf8'));
    check(`capability "${capId}" covers "main" window`, Array.isArray(cap.windows) && cap.windows.includes('main'));
    check(`capability "${capId}" includes core:default`, Array.isArray(cap.permissions) && cap.permissions.includes('core:default'));
  }
}

// 5. Verify icons (PNG RGBA colorType=6 & Windows multi-layer ICO)
const iconList = [...(conf.bundle?.icon || [])];
const nsisIcon = conf.bundle?.windows?.nsis?.installerIcon;
if (nsisIcon && !iconList.includes(nsisIcon)) iconList.push(nsisIcon);

for (const relIcon of iconList) {
  const p = path.join(tauriDir, relIcon);
  const exists = fs.existsSync(p);
  check(`icon ${relIcon} exists`, exists);
  if (!exists) continue;
  const buf = fs.readFileSync(p);
  if (relIcon.endsWith('.png')) {
    const isPng = buf.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
    const w = buf.readUInt32BE(16);
    const h = buf.readUInt32BE(20);
    const bitDepth = buf[24];
    const colorType = buf[25];
    check(`  ${relIcon} is 8-bit RGBA PNG (colorType=6)`, isPng && bitDepth === 8 && colorType === 6, `${w}x${h}, depth=${bitDepth}, type=${colorType}`);
  } else if (relIcon.endsWith('.ico')) {
    const reserved = buf.readUInt16LE(0);
    const type = buf.readUInt16LE(2);
    const count = buf.readUInt16LE(4);
    check(`  ${relIcon} is valid multi-size Windows ICO`, reserved === 0 && type === 1 && count >= 4, `${count} embedded layers`);
  }
}

console.log('\nExpected Windows x64 build outputs:');
console.log(`  • Executable : desktop/src-tauri/target/release/${conf.mainBinaryName}.exe`);
console.log(`  • NSIS Setup : desktop/src-tauri/target/release/bundle/nsis/${conf.productName}_${conf.version}_x64-setup.exe`);
console.log(`  • MSI Package: desktop/src-tauri/target/release/bundle/msi/${conf.productName}_${conf.version}_x64_en-US.msi`);
console.log(`\nValidation summary: ${passed} passed, ${failed} failed.`);

if (failed > 0) process.exit(1);
