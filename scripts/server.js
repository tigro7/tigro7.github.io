#!/usr/bin/env node
import express from 'express';
import { readFileSync, writeFileSync, existsSync } from 'fs';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';
import { execSync } from 'child_process';
import Anthropic from '@anthropic-ai/sdk';

const __dir = dirname(fileURLToPath(import.meta.url));
const root = resolve(__dir, '..');

// Load .env if present
const envPath = resolve(root, '.env');
if (existsSync(envPath)) {
  for (const line of readFileSync(envPath, 'utf8').split('\n')) {
    const m = line.match(/^\s*([A-Z_][A-Z0-9_]*)\s*=\s*(.*)\s*$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
  }
}

const ANTHROPIC_API_KEY = process.env.ANTHROPIC_API_KEY;
const NOTES_PATH = process.env.NOTES_PATH
  ? resolve(process.env.NOTES_PATH.replace(/^~/, process.env.HOME))
  : resolve(process.env.HOME, 'notes.md');

const app = express();
app.use(express.json());
app.use(express.static(root));

function parseNoteSections(content) {
  const sections = [];
  const lines = content.split('\n');
  let current = null;

  for (const line of lines) {
    const dateMatch = line.match(/^##\s+(\d{4}-\d{2}-\d{2})/);
    if (dateMatch) {
      if (current) sections.push(current);
      current = { date: dateMatch[1], lines: [] };
    } else if (current) {
      current.lines.push(line);
    }
  }
  if (current) sections.push(current);

  return sections;
}

function notesInRange(sections, since) {
  const sinceDate = new Date(since);
  return sections.filter(s => new Date(s.date) >= sinceDate);
}

app.post('/api/suggest', async (req, res) => {
  if (!ANTHROPIC_API_KEY) {
    return res.status(500).send('ANTHROPIC_API_KEY not set in environment. Add it to .env and restart.');
  }

  if (!existsSync(NOTES_PATH)) {
    return res.status(404).send(`Notes file not found at: ${NOTES_PATH}\nSet NOTES_PATH in .env to point to your notes file.`);
  }

  const resumeData = JSON.parse(readFileSync(resolve(root, 'data/resume.json'), 'utf8'));
  const lastUpdated = resumeData.meta?.lastUpdated || '2000-01-01';

  const notesContent = readFileSync(NOTES_PATH, 'utf8');
  const allSections = parseNoteSections(notesContent);
  const relevantSections = notesInRange(allSections, lastUpdated);

  if (relevantSections.length === 0) {
    return res.json({
      changes: [],
      notesRange: `since ${lastUpdated} (no dated entries found after this date)`
    });
  }

  const notesText = relevantSections
    .map(s => `### ${s.date}\n${s.lines.join('\n')}`)
    .join('\n\n');

  const earliestDate = relevantSections[relevantSections.length - 1].date;
  const latestDate = relevantSections[0].date;

  const client = new Anthropic({ apiKey: ANTHROPIC_API_KEY });

  const prompt = `You are helping a developer keep their resume up to date.

Here is their current resume as JSON:
<resume>
${JSON.stringify(resumeData, null, 2)}
</resume>

Here are their daily work notes from ${earliestDate} to ${latestDate}:
<notes>
${notesText}
</notes>

Analyze the notes and suggest specific, concrete updates to the resume. Focus on:
- New technical skills or tools used
- Significant achievements with measurable impact
- New responsibilities or scope expansion
- Projects or initiatives worth highlighting
- New bullet points for the most recent experience entry

Return a JSON array of changes. Each change must have:
- "section": the resume section (e.g. "experience", "skills", "about", "projects")
- "action": a short label (e.g. "Add bullet point", "Add skill", "Update trait")
- "description": a human-readable explanation of the proposed change (1-2 sentences)
- "patch": a JSON object describing the change with these possible shapes:
  - For adding a bullet to experience: { "type": "add_bullet", "experienceIndex": 0, "bullet": "text" }
  - For adding a skill: { "type": "add_skill", "skill": { "name": "...", "level": 4 } }
  - For updating an about paragraph: { "type": "update_about", "index": 0, "text": "new text" }
  - For adding a trait: { "type": "add_trait", "trait": "..." }
  - For adding a project: { "type": "add_project", "project": { "name": "...", "url": "...", "urlDisplay": "...", "desc": "...", "tech": [] } }
  - For updating an experience bullet: { "type": "update_bullet", "experienceIndex": 0, "bulletIndex": 0, "bullet": "new text" }
  - For updating skill level: { "type": "update_skill", "skillIndex": 0, "level": 5 }

Only suggest changes that are clearly supported by the notes. Skip anything vague or speculative.
Return ONLY valid JSON — no markdown, no explanation.`;

  try {
    const message = await client.messages.create({
      model: 'claude-sonnet-4-5',
      max_tokens: 2048,
      messages: [{ role: 'user', content: prompt }]
    });

    const responseText = message.content[0].text.trim();
    const changes = JSON.parse(responseText);

    res.json({
      changes,
      notesRange: `${earliestDate} to ${latestDate}`
    });
  } catch (err) {
    console.error('Claude API error:', err);
    res.status(500).send('Claude API error: ' + err.message);
  }
});

app.post('/api/apply', (req, res) => {
  const { changes } = req.body;
  if (!Array.isArray(changes) || changes.length === 0) {
    return res.status(400).send('No changes provided');
  }

  const resumePath = resolve(root, 'data/resume.json');
  const resumeData = JSON.parse(readFileSync(resumePath, 'utf8'));

  for (const change of changes) {
    const p = change.patch;
    if (!p) continue;

    switch (p.type) {
      case 'add_bullet':
        if (resumeData.experience[p.experienceIndex]) {
          resumeData.experience[p.experienceIndex].bullets.push(p.bullet);
        }
        break;
      case 'add_skill':
        if (!resumeData.skills.find(s => s.name === p.skill.name)) {
          resumeData.skills.push(p.skill);
        }
        break;
      case 'update_skill':
        if (resumeData.skills[p.skillIndex]) {
          resumeData.skills[p.skillIndex].level = p.level;
        }
        break;
      case 'update_about':
        if (resumeData.about[p.index] !== undefined) {
          resumeData.about[p.index] = p.text;
        }
        break;
      case 'add_trait':
        if (!resumeData.traits.includes(p.trait)) {
          resumeData.traits.push(p.trait);
        }
        break;
      case 'add_project':
        resumeData.projects.push(p.project);
        break;
      case 'update_bullet':
        if (
          resumeData.experience[p.experienceIndex]?.bullets[p.bulletIndex] !== undefined
        ) {
          resumeData.experience[p.experienceIndex].bullets[p.bulletIndex] = p.bullet;
        }
        break;
    }
  }

  resumeData.meta.lastUpdated = new Date().toISOString().split('T')[0];

  writeFileSync(resumePath, JSON.stringify(resumeData, null, 2), 'utf8');

  try {
    execSync('node scripts/build.js', { cwd: root, stdio: 'inherit' });
  } catch (err) {
    return res.status(500).send('Changes saved but build failed: ' + err.message);
  }

  res.json({ ok: true });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`\nResume dev server running at http://localhost:${PORT}`);
  console.log('Open in your browser and click "✦ Update Resume" to sync notes.\n');
  console.log(`Notes file: ${NOTES_PATH}`);
  console.log(`Last resume update: ${
    JSON.parse(readFileSync(resolve(root, 'data/resume.json'), 'utf8')).meta?.lastUpdated
  }\n`);
});
