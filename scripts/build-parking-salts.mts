// Otoparktan Çık bölümlerinin tohumlarını önceden bulur: node scripts/build-parking-salts.mts
// Yerleştirme kuralı değişirse yeniden çalıştırılır. Yaklaşık bir dakika sürer.
import { writeFileSync } from "node:fs";
import { Worker, isMainThread, parentPort, workerData } from "node:worker_threads";
import { dayFromNumber, dayNumber } from "../src/lib/day.ts";
import { levelKey } from "../src/lib/level.ts";
import { findSalt } from "../src/games/otoparktan-cik/rules.ts";

const FIRST_DAY = "2026-12-25";
const DAYS = 1096;
const LEVELS = 30;
const WORKERS = 5;

if (isMainThread) {
  const salts: number[] = [];
  await Promise.all(
    Array.from(
      { length: WORKERS },
      (_, first) =>
        new Promise((resolve, reject) => {
          new Worker(new URL(import.meta.url), { workerData: first })
            .on("message", ([index, salt]) => (salts[index] = salt))
            .on("error", reject)
            .on("exit", resolve);
        }),
    ),
  );
  const rows = Array.from({ length: Math.ceil(DAYS / 28) }, (_, i) => `  ${salts.slice(i * 28, i * 28 + 28).join(", ")},`);
  writeFileSync(
    "src/games/otoparktan-cik/salts.ts",
    `// scripts/build-parking-salts.mts yazar; elle değiştirilmez.\nexport const FIRST_DAY = "${FIRST_DAY}";\nexport const salts = [\n${rows.join("\n")}\n];\nexport const levelSalts = [${Array.from({ length: LEVELS }, (_, i) => findSalt(levelKey(i + 1))).join(", ")}];\n`,
  );
  console.log(`${salts.filter(Number.isInteger).length} tohum yazıldı.`);
} else {
  for (let i = workerData; i < DAYS; i += WORKERS) parentPort!.postMessage([i, findSalt(dayFromNumber(dayNumber(FIRST_DAY) + i))]);
}
