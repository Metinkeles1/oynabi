// Bütün kural testlerini aynı anda çalıştırır; biri kalırsa komut hata verir.
import { spawn } from "node:child_process";
import { readdirSync } from "node:fs";

const files = readdirSync("scripts").filter((name) => name.startsWith("test-") && name !== "test-all.mts");
const codes = await Promise.all(
  files.map(
    (name) =>
      new Promise<number>((resolve) => {
        spawn(process.execPath, [`scripts/${name}`], { stdio: "inherit" }).on("close", (code) => {
          if (code !== 0) console.error(`BAŞARISIZ: ${name}`);
          resolve(code ?? 1);
        });
      }),
  ),
);
process.exit(codes.some((code) => code !== 0) ? 1 : 0);
