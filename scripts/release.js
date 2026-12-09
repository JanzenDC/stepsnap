const { execSync } = require('node:child_process');
const { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } = require('node:fs');
const { join } = require('node:path');

const root = join(__dirname, '..');
const site = join(root, '..', 'stepsnap-website');
const pack = join(root, 'dist', 'pack', 'chromium');
const stage = join(root, 'dist', 'pack-stage');
const folder = join(stage, 'StepSnap');

execSync('npx extension build --out-dir dist/pack', {
  cwd: root,
  stdio: 'inherit',
  shell: true,
});

rmSync(stage, { recursive: true, force: true });
mkdirSync(folder, { recursive: true });
cpSync(pack, folder, { recursive: true });

const manifest = JSON.parse(readFileSync(join(folder, 'manifest.json'), 'utf8'));
const release = {
  version: manifest.version,
  file: 'https://github.com/JanzenDC/stepsnap/releases/latest/download/stepsnap.zip',
  download: 'https://github.com/JanzenDC/stepsnap/releases/latest/download/stepsnap.zip',
  notes: 'Unzip and load the StepSnap folder. A newer release shows in the side panel.',
};

const releases = join(site, 'public', 'releases');
mkdirSync(releases, { recursive: true });
mkdirSync(join(site, 'content'), { recursive: true });

const zip = join(releases, 'stepsnap.zip');
rmSync(zip, { force: true });
execSync(`tar -a -c -f "${zip}" -C "${stage}" StepSnap`, {
  cwd: root,
  stdio: 'inherit',
  shell: true,
});
cpSync(zip, join(releases, `stepsnap-${manifest.version}.zip`));

const json = `${JSON.stringify(release, null, 2)}\n`;
writeFileSync(join(releases, 'latest.json'), json);
writeFileSync(join(site, 'content', 'release.json'), json);

try {
  cpSync(pack, join(root, 'dist', 'chromium'), { recursive: true });
} catch (error) {
  console.warn('The live dist/chromium folder is in use. The website zip is ready.');
  console.warn(error.message);
}

console.log(`Release ${manifest.version} written to the website.`);
