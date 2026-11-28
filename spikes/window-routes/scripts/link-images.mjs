// Links public/static/images to <CONTENT_DIR>/images, as the real build will (SDD 4.7.1).
// A junction on Windows (no admin rights needed), a symlink elsewhere.
import fs from 'node:fs';
import path from 'node:path';

const content = path.resolve(process.env.CONTENT_DIR ?? 'fixtures/content');
const target = path.join(content, 'images');
const link = path.resolve('public/static/images');
fs.mkdirSync(path.dirname(link), { recursive: true });
fs.rmSync(link, { recursive: false, force: true });
fs.symlinkSync(target, link, process.platform === 'win32' ? 'junction' : 'dir');
console.log(`linked ${link} -> ${target}`);
