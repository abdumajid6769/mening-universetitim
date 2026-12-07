import { randomBytes, scryptSync } from "node:crypto";
import { readFileSync } from "node:fs";

const password = readFileSync(0, "utf8").replace(/\r?\n$/, "");
if ([...password].length < 14 || Buffer.byteLength(password) > 256) {
  console.error("Parol kamida 14 belgi va ko‘pi bilan 256 bayt bo‘lishi kerak.");
  process.exitCode = 1;
} else {
  const salt = randomBytes(16).toString("hex");
  const key = scryptSync(password, salt, 64, { N: 32768, r: 8, p: 3, maxmem: 64 * 1024 * 1024 });
  console.log(`scrypt$${salt}$${key.toString("hex")}`);
}
