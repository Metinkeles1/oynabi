// Next.js 16.5 Windows'ta ön yükleme dosyalarını "__next.a.b.txt" yerine "__next.a/b.txt" olarak
// yazar ve tarayıcı 404 alır. Bu betik dosyaları doğru ada taşır. Linux'ta yapacak iş bulmaz.
import { readdirSync, renameSync, rmSync } from "node:fs";
import { join, relative, sep } from "node:path";

let moved = 0;

function flatten(segmentDir: string) {
  for (const entry of readdirSync(segmentDir, { recursive: true, withFileTypes: true })) {
    if (!entry.isFile()) continue;
    const file = join(entry.parentPath, entry.name);
    renameSync(file, `${segmentDir}.${relative(segmentDir, file).split(sep).join(".")}`);
    moved++;
  }
  rmSync(segmentDir, { recursive: true });
}

function walk(dir: string) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (!entry.isDirectory() || entry.name === "_next") continue;
    const path = join(dir, entry.name);
    if (entry.name.startsWith("__next.")) flatten(path);
    else walk(path);
  }
}

walk("out");
console.log(`Ön yükleme dosyaları: ${moved} dosya düzeltildi.`);
