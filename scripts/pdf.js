#!/usr/bin/env node
import puppeteer from 'puppeteer';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { readFileSync } from 'node:fs';

const __dir = dirname(fileURLToPath(import.meta.url));
const root = resolve(__dir, '..');

const data = JSON.parse(readFileSync(resolve(root, 'data/resume.json'), 'utf8'));
const { firstName, lastName } = data.header;
const filename = `${firstName}_${lastName}_Full_Stack_Developer.pdf`;
const outPath = resolve(root, filename);

const browser = await puppeteer.launch({ headless: true });
const page = await browser.newPage();

const fileUrl = `file://${resolve(root, 'index.html')}`;
await page.goto(fileUrl, { waitUntil: 'networkidle0' });

await page.pdf({
  path: outPath,
  format: 'A4',
  printBackground: false,
  margin: { top: '14mm', bottom: '14mm', left: '14mm', right: '14mm' }
});

await browser.close();
console.log(`PDF saved: ${filename}`);
