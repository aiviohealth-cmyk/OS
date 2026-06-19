#!/usr/bin/env node
/**
 * ICD-10-GM Annual Update Script
 * 
 * Downloads and processes official ICD-10-GM data from BfArM
 * Usage: node scripts/update-icd10-gm.mjs [YEAR] [--file <path>]
 * 
 * Examples:
 *   node scripts/update-icd10-gm.mjs 2025
 *   node scripts/update-icd10-gm.mjs --file /path/to/icd10gm2025klassifikationsdateien.zip
 */

import { existsSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createWriteStream } from 'node:fs';
import { pipeline } from 'node:stream/promises';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { createGunzip } from 'node:zlib';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const ROOT_DIR = join(__dirname, '..');
const JSON_OUTPUT = join(ROOT_DIR, 'apps/web/src/lib/icd10-diagnosen.json');
const DOCS_DIR = join(ROOT_DIR, 'docs');

// Chapter mapping based on ICD-10-GM structure
const CHAPTER_MAP = {
  'A': 'I', 'B': 'I',
  'C': 'II', 'D': 'II',
  'E': 'IV',
  'F': 'V',
  'G': 'VI',
  'H00': 'VII', 'H01': 'VII', 'H02': 'VII', 'H03': 'VII', 'H04': 'VII', 'H05': 'VII',
  'H06': 'VII', 'H07': 'VII', 'H08': 'VII', 'H09': 'VII', 'H10': 'VII', 'H11': 'VII',
  'H12': 'VII', 'H13': 'VII', 'H14': 'VII', 'H15': 'VII', 'H16': 'VII', 'H17': 'VII',
  'H18': 'VII', 'H19': 'VII', 'H20': 'VII', 'H21': 'VII', 'H22': 'VII', 'H23': 'VII',
  'H24': 'VII', 'H25': 'VII', 'H26': 'VII', 'H27': 'VII', 'H28': 'VII', 'H30': 'VII',
  'H31': 'VII', 'H32': 'VII', 'H33': 'VII', 'H34': 'VII', 'H35': 'VII', 'H36': 'VII',
  'H37': 'VII', 'H38': 'VII', 'H39': 'VII', 'H40': 'VII', 'H41': 'VII', 'H42': 'VII',
  'H43': 'VII', 'H44': 'VII', 'H45': 'VII', 'H46': 'VII', 'H47': 'VII', 'H48': 'VII',
  'H49': 'VII', 'H50': 'VII', 'H51': 'VII', 'H52': 'VII', 'H53': 'VII', 'H54': 'VII',
  'H55': 'VII', 'H56': 'VII', 'H57': 'VII', 'H58': 'VII', 'H59': 'VII',
  'H60': 'VIII', 'H61': 'VIII', 'H62': 'VIII', 'H63': 'VIII', 'H64': 'VIII', 'H65': 'VIII',
  'H66': 'VIII', 'H67': 'VIII', 'H68': 'VIII', 'H69': 'VIII', 'H70': 'VIII', 'H71': 'VIII',
  'H72': 'VIII', 'H73': 'VIII', 'H74': 'VIII', 'H75': 'VIII', 'H80': 'VIII', 'H81': 'VIII',
  'H82': 'VIII', 'H83': 'VIII', 'H90': 'VIII', 'H91': 'VIII', 'H92': 'VIII', 'H93': 'VIII',
  'H94': 'VIII', 'H95': 'VIII',
  'I': 'IX',
  'J': 'X',
  'K': 'XI',
  'L': 'XII',
  'M': 'XIII',
  'N': 'XIV',
  'O': 'XV',
  'P': 'XVI',
  'Q': 'XVII',
  'R': 'XVIII',
  'S': 'XIX', 'T': 'XIX',
  'U': 'XX', 'V': 'XX', 'W': 'XX', 'X': 'XX', 'Y': 'XX',
  'Z': 'XXI'
};

function getChapter(code) {
  const prefix = code.charAt(0).toUpperCase();
  if (prefix === 'H') {
    const match = code.match(/^([A-Z])(\d+)/);
    if (match) {
      const num = parseInt(match[2], 10);
      if (num >= 0 && num <= 59) return 'VII';
      if (num >= 60 && num <= 95) return 'VIII';
    }
    return 'VII';
  }
  if (prefix === 'S' || prefix === 'T') return 'XIX';
  if (['U', 'V', 'W', 'X', 'Y'].includes(prefix)) return 'XX';
  return CHAPTER_MAP[prefix] || 'XXI';
}

async function downloadFile(url, outputPath) {
  console.log(`Downloading from: ${url}`);
  try {
    const { download } = await import('node:https');
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }
    const buffer = Buffer.from(await response.arrayBuffer());
    writeFileSync(outputPath, buffer);
    console.log(`Downloaded to: ${outputPath}`);
  } catch (error) {
    console.error('Download failed:', error.message);
    throw error;
  }
}

async function extractZip(zipPath, extractDir) {
  console.log(`Extracting ZIP: ${zipPath}`);
  try {
    const { execSync } = await import('node:child_process');
    execSync(`unzip -o "${zipPath}" -d "${extractDir}"`, { stdio: 'inherit' });
    console.log(`Extracted to: ${extractDir}`);
  } catch (error) {
    console.error('Extraction failed:', error.message);
    throw error;
  }
}

function parseTabFile(filePath) {
  console.log(`Parsing tab-delimited file: ${filePath}`);
  const content = readFileSync(filePath, 'utf-8');
  const lines = content.split('\n');
  const results = [];
  
  for (const line of lines) {
    const parts = line.split('\t');
    if (parts.length >= 2) {
      const code = parts[0]?.trim();
      const description = parts[1]?.trim();
      if (code && description && !code.startsWith('#') && code.match(/^[A-Z]\d{2}/)) {
        results.push({ code, description });
      }
    }
  }
  return results;
}

function parseXMLFile(filePath) {
  console.log(`Parsing XML file: ${filePath}`);
  const content = readFileSync(filePath, 'utf-8');
  const results = [];
  
  const codeRegex = /<Code>([^<]+)<\/Code>/g;
  const descRegex = /<Description>([^<]+)<\/Description>/g;
  
  let codeMatch, descMatch;
  const codes = [];
  const descriptions = [];
  
  while ((codeMatch = codeRegex.exec(content)) !== null) {
    codes.push(codeMatch[1]);
  }
  while ((descMatch = descRegex.exec(content)) !== null) {
    descriptions.push(descMatch[1]);
  }
  
  const minLength = Math.min(codes.length, descriptions.length);
  for (let i = 0; i < minLength; i++) {
    results.push({
      code: codes[i],
      description: descriptions[i]
    });
  }
  
  return results;
}

async function parseICD10Data(extractDir) {
  const files = fs.readdirSync(extractDir);
  let results = [];
  
  const normFile = files.find(f => f.includes('norm') && f.endsWith('.txt'));
  if (normFile) {
    results = parseTabFile(path.join(extractDir, normFile));
    console.log(`Parsed ${results.length} codes from norm file`);
  } else {
    const xmlFile = files.find(f => f.endsWith('.xml'));
    if (xmlFile) {
      results = parseXMLFile(path.join(extractDir, xmlFile));
      console.log(`Parsed ${results.length} codes from XML file`);
    }
  }
  
  if (results.length === 0) {
    console.log('No norm or XML file found, trying all .txt files');
    for (const file of files.filter(f => f.endsWith('.txt'))) {
      const parsed = parseTabFile(path.join(extractDir, file));
      results = [...results, ...parsed];
    }
  }
  
  results = results.map(item => ({
    ...item,
    chapter: getChapter(item.code)
  }));
  
  results.sort((a, b) => a.code.localeCompare(b.code));
  
  const seen = new Set();
  results = results.filter(item => {
    if (seen.has(item.code)) return false;
    seen.add(item.code);
    return true;
  });
  
  return results;
}

async function updateJSONFile(data) {
  console.log('Updating JSON file...');
  const jsonOutput = data.map(({ code, description }) => ({
    code,
    name: description
  }));
  writeFileSync(JSON_OUTPUT, JSON.stringify(jsonOutput, null, 2) + '\n', 'utf-8');
  console.log(`JSON file updated: ${JSON_OUTPUT}`);
}

async function updateDatabase(data) {
  console.log('Updating database...');
  try {
    const { db } = await import('../packages/db/src/client.js');
    const { icd10Codes } = await import('../packages/db/src/schema/icd10_codes.js');
    const { sql } = await import('drizzle-orm');
    
    const rows = data.map(item => ({
      code: item.code,
      description: item.description,
      chapter: item.chapter,
      updatedAt: new Date()
    }));
    
    const BATCH_SIZE = 500;
    let inserted = 0;
    let updated = 0;
    
    for (let i = 0; i < rows.length; i += BATCH_SIZE) {
      const batch = rows.slice(i, i + BATCH_SIZE);
      for (const row of batch) {
        try {
          await db.insert(icd10Codes)
            .values(row)
            .onConflictDoUpdate({
              target: icd10Codes.code,
              set: {
                description: row.description,
                chapter: row.chapter,
                updatedAt: row.updatedAt
              }
            });
          updated++;
        } catch (error) {
          if (error.code === '23505') {
            inserted++;
          } else {
            throw error;
          }
        }
      }
    }
    
    console.log(`Database updated: ${updated} records`);
  } catch (error) {
    console.error('Database update failed:', error.message);
    throw error;
  }
}

async function main() {
  const args = process.argv.slice(2);
  let year = new Date().getFullYear().toString();
  let fileArg = null;
  
  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--file' && args[i + 1]) {
      fileArg = args[++i];
    } else if (!args[i].startsWith('-')) {
      year = args[i];
    }
  }
  
  console.log(`ICD-10-GM Update Script`);
  console.log(`Year: ${year}`);
  if (fileArg) console.log(`Using local file: ${fileArg}`);
  
  let data;
  
  if (fileArg) {
    if (!existsSync(fileArg)) {
      console.error(`File not found: ${fileArg}`);
      process.exit(1);
    }
    
    const tempDir = join('/tmp', 'icd10-extract');
    if (existsSync(tempDir)) {
      fs.rmSync(tempDir, { recursive: true, force: true });
    }
    mkdirSync(tempDir, { recursive: true });
    
    await extractZip(fileArg, tempDir);
    data = await parseICD10Data(tempDir);
    
    fs.rmSync(tempDir, { recursive: true, force: true });
  } else {
    const url = `https://www.bfarm.de/SharedDocs/Downloads/DE/Kodiersysteme/Klassifikationen/ICD/ICD-10-GM/Version${year}/icd10gm${year}klassifikationsdateien.zip`;
    const tempZip = join('/tmp', `icd10gm${year}.zip`);
    const tempDir = join('/tmp', `icd10-extract-${year}`);
    
    if (existsSync(tempDir)) {
      fs.rmSync(tempDir, { recursive: true, force: true });
    }
    mkdirSync(tempDir, { recursive: true });
    
    try {
      await downloadFile(url, tempZip);
      await extractZip(tempZip, tempDir);
      data = await parseICD10Data(tempDir);
    } finally {
      if (existsSync(tempZip)) fs.unlinkSync(tempZip);
      fs.rmSync(tempDir, { recursive: true, force: true });
    }
  }
  
  if (data.length === 0) {
    console.error('No data parsed. Check file format.');
    process.exit(1);
  }
  
  await updateJSONFile(data);
  await updateDatabase(data);
  
  console.log('\nICD-10-GM Update abgeschlossen');
  console.log(`Codes gesamt: ${data.length.toLocaleString()}`);
  console.log(`JSON-Datei: ${JSON_OUTPUT}`);
  console.log('Datenbank: aktualisiert');
}

main().catch(error => {
  console.error('Fehler:', error.message);
  process.exit(1);
});
