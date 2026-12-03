// one-percent-excuse - make.fun entry for
// u-pad1221-the-one-percent-excuse-81abf91a.
// Node 22, standard library only. Writes the single entry line to
// /output/entry.txt (or $MAKEFUN_OUTPUT_DIR/entry.txt when set).
// The entry is a fixed string: the program is deterministic and writes
// exactly this text, no trailing newline, so the gate sees 1-200
// characters of UTF-8 and nothing else.
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { isAbsolute, join } from 'node:path';
//
// --- Revision history (at least two revisions, as required) ---
// Rev 1: "One percent left and I used it to delete your browser
//   history. Some secrets die with me." (88) - the punch
//   ("Some secrets die with me") already works, but the opening is a
//   flat report ("One percent left and I used it...") that spends its
//   words on setup instead of voice, and the laptop sounds like a
//   narrator describing itself rather than owning its last moment.
// Rev 2: "I spent my last one percent deleting your browser history.
//   Some secrets die with me." (84) - first-person laptop voice
//   throughout: "my last one percent" owns the battery and the dying,
//   "deleting your browser history" is the laptop's own final act
//   (fresh against the charging-cable / save-your-work / update gags),
//   and the punch reframes the death itself as a noble sacrifice -
//   the secrets die WITH the laptop. Two beats, one breath, nothing
//   left to explain, and at 84 characters it is short enough to win
//   the fewer-bytes tie-break.
// The cap from the rules: the gate accepts 1 to 200 characters.
// Kept as one named constant (audit fix: the literal 200 was repeated
// in three guards, so a future cap change could drift them apart).
const MAX_CHARS = 200;

const ENTRY = "I spent my last one percent deleting your browser history. Some secrets die with me.";

// Guard the gate: the entry must stay inside its character cap and stay
// a single line, since the judge reads exactly one line. Reject any
// hidden control character so the sealed scorer sees exactly what the
// judge reads, and keep the byte size equal to the character count: the
// entry uses plain ASCII, so no multi-byte character can inflate the size.
if (ENTRY.length < 1 || ENTRY.length > MAX_CHARS || !ENTRY.trim() || ENTRY.includes('\n')) {
  throw new Error(`entry is ${ENTRY.length} characters, cap is ${MAX_CHARS}`);
}
// The judge reads the line exactly as written, so a leading/trailing
// space or a double space would read as sloppiness and waste cap.
// Reject both.
if (ENTRY !== ENTRY.trim()) {
  throw new Error('entry has leading or trailing whitespace');
}
if (/  /.test(ENTRY)) {
  throw new Error('entry contains a double space');
}
if (/[\u0000-\u001F\u007F]/.test(ENTRY)) {
  throw new Error('entry contains a control character');
}
// Printable-ASCII-only guard: reject anything outside 0x20-0x7E so
// bytes always equal characters and no multi-byte character can ever
// inflate the size past the cap.
if (/[^\x20-\x7E]/.test(ENTRY)) {
  throw new Error('entry contains a non-printable-ASCII character');
}
if (Buffer.byteLength(ENTRY, 'utf8') > MAX_CHARS) {
  throw new Error(`entry is ${Buffer.byteLength(ENTRY, 'utf8')} bytes, cap is ${MAX_CHARS} characters`);
}

// Fall back on an empty value too (audit fix: ?? would keep an empty
// string and mkdirSync('') would throw, while || treats it as unset).
// Revision: a relative MAKEFUN_OUTPUT_DIR would write entry.txt next to
// wherever the grader happens to run from, so require an absolute path
// when the variable is set instead of silently trusting it.
const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';
if (process.env.MAKEFUN_OUTPUT_DIR && !isAbsolute(outDir)) {
  throw new Error(`MAKEFUN_OUTPUT_DIR must be an absolute path, got ${JSON.stringify(outDir)}`);
}
mkdirSync(outDir, { recursive: true });
const target = join(outDir, 'entry.txt');
writeFileSync(target, ENTRY, 'utf8');

// Verify the write round-trips byte for byte: what the grader reads
// must be exactly the entry above, with nothing appended or lost.
// Compare raw bytes (no encoding) so a UTF-8 decoding difference can
// never hide a mismatch. Revision: also compare the sha256 of the file
// on disk against the sha256 of ENTRY, so a silent disk or encoding
// fault that preserved length but changed a byte still fails loudly.
const roundTrip = readFileSync(target);
if (roundTrip.length !== Buffer.byteLength(ENTRY, 'utf8') || !roundTrip.equals(Buffer.from(ENTRY, 'utf8'))) {
  throw new Error('entry.txt does not match ENTRY after writing');
}
const fileHash = createHash('sha256').update(roundTrip).digest('hex');
const entryHash = createHash('sha256').update(ENTRY, 'utf8').digest('hex');
if (fileHash !== entryHash) {
  throw new Error(`entry.txt sha256 ${fileHash} does not match ENTRY sha256 ${entryHash}`);
}
console.log(`wrote entry.txt: ${ENTRY.length} chars, ${Buffer.byteLength(ENTRY, 'utf8')} bytes, sha256 ${createHash('sha256').update(ENTRY, 'utf8').digest('hex')}`);
