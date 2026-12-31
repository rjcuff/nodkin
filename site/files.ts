import { STATES } from 'boolings/ghosts';
import type { MarkState } from 'boolings/ghosts';
import { toSvg } from 'boolings/vanilla';
import type { GhostName, MarbleName } from 'boolings/vanilla';
import { NAME, capital } from './name.ts';
import type { SitePack } from './packs.ts';

const fileOf = (name: string, state: MarkState) => `${name}-${state}.svg`;
const drawingOf = (name: string, state: MarkState) => toSvg({ name: name as GhostName | MarbleName, state, size: 328, label: `${capital(name)}, ${state}` });

const CRC = Array.from({ length: 256 }, (_, byte) => {
  let value = byte;
  for (let i = 0; i < 8; i += 1) value = value & 1 ? (value >>> 1) ^ 0xedb88320 : value >>> 1;
  return value;
});
const crcOf = (bytes: Uint8Array) => (bytes.reduce((crc, byte) => CRC[(crc ^ byte) & 255] ^ (crc >>> 8), -1) ^ -1) >>> 0;

/** Numbers as a zip file has them: [value, bytes], the smallest byte first. */
const pack = (...numbers: [value: number, size: 2 | 4][]) => Uint8Array.from(numbers.flatMap(([value, size]) => Array.from({ length: size }, (_, i) => (value >>> (8 * i)) & 255)));

/** A zip file without compression. */
function zip(files: { name: string; text: string }[]) {
  const encoder = new TextEncoder();
  const DAY = 0x5c21; // 1 January 2026
  const body: Uint8Array<ArrayBuffer>[] = [];
  const list: Uint8Array<ArrayBuffer>[] = [];
  let at = 0;
  for (const file of files) {
    const name = encoder.encode(file.name);
    const bytes = encoder.encode(file.text);
    const facts: [number, 2 | 4][] = [[20, 2], [0x800, 2], [0, 2], [0, 2], [DAY, 2], [crcOf(bytes), 4], [bytes.length, 4], [bytes.length, 4], [name.length, 2], [0, 2]];
    body.push(pack([0x04034b50, 4], ...facts), name, bytes);
    list.push(pack([0x02014b50, 4], [20, 2], ...facts, [0, 2], [0, 2], [0, 2], [0, 4], [at, 4]), name);
    at += 30 + name.length + bytes.length;
  }
  const size = list.reduce((sum, part) => sum + part.length, 0);
  return new Blob([...body, ...list, pack([0x06054b50, 4], [0, 2], [0, 2], [files.length, 2], [files.length, 2], [size, 4], [at, 4], [0, 2])], { type: 'application/zip' });
}

function save(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  Object.assign(document.createElement('a'), { href: url, download: name }).click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export const saveOne = (name: string, state: MarkState) => save(new Blob([drawingOf(name, state)], { type: 'image/svg+xml' }), fileOf(name, state));
export const savePack = (pack: SitePack) => save(zip(pack.names.flatMap((name) => STATES.map((state) => ({ name: fileOf(name, state), text: drawingOf(name, state) })))), `${NAME}-${pack.id}.zip`);
