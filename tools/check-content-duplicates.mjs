import { readdir, readFile } from 'node:fs/promises';
import { extname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const dataRoot = fileURLToPath(new URL('../public/data/', import.meta.url));

async function jsonFiles(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const nested = await Promise.all(entries.map(entry => {
    const path = join(directory, entry.name);
    return entry.isDirectory() ? jsonFiles(path) : extname(entry.name) === '.json' ? [path] : [];
  }));
  return nested.flat();
}

function normalize(value) {
  return value
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[’‘]/g, "'")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function questionsFrom(data) {
  const direct = Array.isArray(data.items) ? data.items : [];
  const grouped = Array.isArray(data.sets) ? data.sets.flatMap(set => set.questions ?? []) : [];
  return [...direct, ...grouped];
}

const seenIds = new Map();
const seenQuestionSignatures = new Map();
const seenKeys = new Map();
const duplicates = [];
let questionCount = 0;

for (const file of await jsonFiles(dataRoot)) {
  const data = JSON.parse(await readFile(file, 'utf8'));
  for (const question of questionsFrom(data)) {
    questionCount += 1;
    const location = `${relative(dataRoot, file)}:${question.id ?? 'missing-id'}`;
    const optionSignature = Array.isArray(question.options)
      ? question.options.map(option => normalize(option.text ?? '')).join('|')
      : '';
    const questionSignature = question.prompt
      ? `${normalize(question.prompt)}::${optionSignature}`
      : null;
    for (const [label, value, registry] of [
      ['id', question.id, seenIds],
      ['question', questionSignature, seenQuestionSignatures],
      ['dedupeKey', question.dedupeKey, seenKeys]
    ]) {
      if (!value) continue;
      if (registry.has(value)) duplicates.push(`${label} duplicate: ${location} matches ${registry.get(value)}`);
      else registry.set(value, location);
    }
  }
}

if (duplicates.length) {
  console.error(duplicates.join('\n'));
  process.exit(1);
}

console.log(`Content check passed: ${questionCount} questions, no exact duplicates.`);
