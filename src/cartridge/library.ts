import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { NG3 } from "../shared";

export interface LibraryRom {
  name: string;
  file: string;
  url: string;
  mapper: number;
  sha256: string;
  title: string;
}

const dir = "public/roms";
const titles: Record<string, string> = {
  "240pee": "240p Test Suite",
};

function label(name: string) {
  if (titles[name]) return titles[name];
  return name
    .replace(/[_-]+/g, " ")
    .replace(/\b[a-z]/g, (c) => c.toUpperCase());
}

export function scanRoms(): LibraryRom[] {
  if (!existsSync(dir)) return [];
  const files = readdirSync(dir)
    .filter((f) => /\.nes$/i.test(f))
    .sort((a, b) => {
      if (a.toLowerCase() === "thwaite.nes") return -1;
      if (b.toLowerCase() === "thwaite.nes") return 1;
      return a.localeCompare(b, "en");
    });
  const seen = new Set<string>();
  return files.map((file) => {
    const key = file.toLowerCase();
    if (seen.has(key)) throw Error("Duplicate ROM filename: " + file);
    seen.add(key);
    const buf = readFileSync(join(dir, file));
    if (buf.length < 16 || buf.readUInt32BE(0) !== 0x4e45531a)
      throw Error("Invalid iNES header: " + file);
    const prgSize = buf[4] * 16384,
      chrSize = buf[5] * 8192;
    if (
      !prgSize ||
      buf.length < 16 + prgSize + chrSize + (buf[6] & 4 ? 512 : 0)
    )
      throw Error("Truncated ROM: " + file);
    const sha256 = createHash("sha256").update(buf).digest("hex");
    if (sha256 === NG3)
      throw Error("Commercial NG3 ROM is forbidden in public/roms/: " + file);
    const mapper = (buf[6] >> 4) | (buf[7] & 240);
    const name = file.replace(/\.nes$/i, "");
    return {
      name,
      file,
      url: "/roms/" + encodeURIComponent(file),
      mapper,
      sha256,
      title: label(name),
    };
  });
}
