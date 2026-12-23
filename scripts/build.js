#!/usr/bin/env node
import { readFileSync, writeFileSync } from 'fs';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dir = dirname(fileURLToPath(import.meta.url));
const root = resolve(__dir, '..');

const data = JSON.parse(readFileSync(resolve(root, 'data/resume.json'), 'utf8'));

function dots(level, max = 5) {
  return Array.from({ length: max }, (_, i) =>
    `<span class="dot${i < level ? ' filled' : ''}"></span>`
  ).join('');
}

function skillList(skills) {
  return skills.map(s =>
    `<li class="skill-item">${s.name} <span class="skill-dots">${dots(s.level)}</span></li>`
  ).join('\n        ');
}

function langList(langs) {
  return langs.map(l =>
    `<div class="lang-item">${l.name} <span class="skill-dots">${dots(l.level)}</span></div>`
  ).join('\n      ');
}

function eduList(edu) {
  return edu.map(e => `<div class="edu-item">
        <div class="edu-degree">${e.degree}</div>
        <div class="edu-school">${e.school}</div>
        <div class="edu-year">${e.years}</div>
      </div>`).join('\n      ');
}

function aboutParagraphs(paragraphs) {
  return paragraphs.map(p => `<p>${p}</p>`).join('\n        ');
}

function techTags(tech) {
  return tech.map(t => `<span class="tech-tag">${t}</span>`).join('\n          ');
}

function expItems(experience) {
  return experience.map(e => `
      <div class="exp-item">
        <div class="exp-role">${e.role}</div>
        <div class="exp-company">${e.company}</div>
        <div class="exp-meta">
          <span class="exp-date">${e.dateStart} – ${e.dateEnd}</span>
          <span class="exp-location">${e.location}</span>
        </div>
        <ul class="exp-bullets">
          ${e.bullets.map(b => `<li>${b}</li>`).join('\n          ')}
        </ul>
        <div class="tech-tags">
          ${techTags(e.tech)}
        </div>
      </div>`).join('\n');
}

function projectItems(projects) {
  return projects.map(p => `
      <div class="project-item">
        <div class="project-header">
          <span class="project-name">${p.name}</span>
          <a href="${p.url}" target="_blank" rel="noopener" class="project-link">${p.urlDisplay} ↗</a>
        </div>
        <p class="project-desc">${p.desc}</p>
        <div class="tech-tags">
          ${techTags(p.tech)}
        </div>
      </div>`).join('\n');
}

function certItems(certs) {
  return certs.map(c => `
      <div class="cert-item">
        <div class="cert-badge">${c.badge}</div>
        <div>
          <div class="cert-name">${c.name}</div>
          <div class="cert-issuer">${c.issuer}</div>
        </div>
      </div>`).join('\n');
}

const { header: h, skills, traits, languages, education, about, experience, projects, certifications } = data;

const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${h.firstName} ${h.lastName}</title>
  <meta name="description" content="Full Stack Developer specializing in Node.js and React. Resume and portfolio of ${h.firstName} ${h.lastName}.">
  <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@300;400;500;600;700&family=Inter:wght@300;400;500&display=swap">
  <link rel="stylesheet" href="styles.css">
</head>
<body>

<header class="hero">
  <div class="hero-inner">
    <img src="avatar.jpg" alt="${h.firstName} ${h.lastName}" class="hero-avatar">
    <div class="hero-text">
    <h1 class="hero-name">${h.firstName}<br><span>${h.lastName}</span></h1>
    <p class="hero-title">${h.title}</p>
    <p class="hero-quote">"${h.quote}"</p>
    <nav class="hero-contact" aria-label="Contact">
      <span class="contact-item">
        <svg class="contact-icon" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><rect x="1" y="3" width="14" height="10" rx="2"/><path d="M1 5l7 5 7-5"/></svg>
        ${h.email}
      </span>
      <a href="${h.linkedin}" target="_blank" rel="noopener" class="contact-item">
        <svg class="contact-icon" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M3 2a1 1 0 110 2 1 1 0 010-2zM2 5h2v9H2V5zm4 0h2v1.2C8.6 5.5 9.5 5 10.5 5 12.4 5 13 6.2 13 8v6h-2V8.3c0-.8-.3-1.3-1-1.3-.9 0-1.5.6-1.5 1.5V14H6V5z"/></svg>
        ${h.linkedinHandle}
      </a>
      <a href="${h.github}" target="_blank" rel="noopener" class="contact-item">
        <svg class="contact-icon" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z"/></svg>
        ${h.githubHandle}
      </a>
      <span class="contact-item">
        <svg class="contact-icon" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M8 1.5a6.5 6.5 0 100 13 6.5 6.5 0 000-13z"/><path d="M8 1.5v13M1.5 8h13"/></svg>
        ${h.location}
      </span>
    </nav>
    </div>
  </div>
</header>

<div class="main-layout">
  <aside class="sidebar">
    <div class="sidebar-section">
      <h2 class="sidebar-title">Skills</h2>
      <ul class="skill-list">
        ${skillList(skills)}
      </ul>
    </div>

    <div class="sidebar-section">
      <h2 class="sidebar-title">Traits</h2>
      <div class="tag-list">
        ${traits.map(t => `<span class="tag">${t}</span>`).join('\n        ')}
      </div>
    </div>

    <div class="sidebar-section">
      <h2 class="sidebar-title">Languages</h2>
      ${langList(languages)}
    </div>

    <div class="sidebar-section">
      <h2 class="sidebar-title">Education</h2>
      ${eduList(education)}
    </div>
  </aside>

  <main>
    <section class="section" aria-labelledby="about-title">
      <h2 class="section-title" id="about-title">About</h2>
      <div class="about-text">
        ${aboutParagraphs(about)}
      </div>
    </section>

    <section class="section" aria-labelledby="exp-title">
      <h2 class="section-title" id="exp-title">Experience</h2>
      ${expItems(experience)}
    </section>

    <section class="section" aria-labelledby="projects-title">
      <h2 class="section-title" id="projects-title">Projects</h2>
      ${projectItems(projects)}
    </section>

    <section class="section" aria-labelledby="cert-title">
      <h2 class="section-title" id="cert-title">Certifications</h2>
      ${certItems(certifications)}
    </section>
  </main>
</div>

<footer class="page-footer">
  ${h.firstName} ${h.lastName} · Full Stack Developer · ${h.location}
</footer>

<script>
if (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') {
  const btn = document.createElement('button');
  btn.id = 'update-resume-btn';
  btn.textContent = '✦ Update Resume';
  btn.setAttribute('aria-label', 'Open resume update panel');
  document.body.appendChild(btn);

  const overlay = document.createElement('div');
  overlay.id = 'update-overlay';
  overlay.innerHTML = \`
    <div id="update-panel">
      <div id="update-header">
        <h2>✦ Update Resume</h2>
        <button id="update-close" aria-label="Close">✕</button>
      </div>
      <div id="update-status">Reading notes and calling Claude...</div>
      <div id="update-changes" hidden></div>
      <div id="update-actions" hidden>
        <button id="update-apply">Apply Selected</button>
        <button id="update-cancel">Cancel</button>
      </div>
    </div>
  \`;
  document.body.appendChild(overlay);

  const style = document.createElement('style');
  style.textContent = \`
    #update-resume-btn {
      position: fixed; bottom: 24px; right: 24px; z-index: 9000;
      background: var(--accent); color: #fff; border: none;
      padding: 10px 18px; border-radius: 6px; font-family: var(--font-display);
      font-size: 0.85rem; font-weight: 600; cursor: pointer;
      box-shadow: 0 4px 16px rgba(0,0,0,0.2);
      transition: opacity 0.15s;
    }
    #update-resume-btn:hover { opacity: 0.85; }
    #update-overlay {
      position: fixed; inset: 0; z-index: 9001;
      background: rgba(0,0,0,0.5); display: none;
      align-items: center; justify-content: center;
    }
    #update-overlay.open { display: flex; }
    #update-panel {
      background: var(--surface); border: 1px solid var(--border);
      border-radius: 12px; padding: 28px; width: min(640px, 90vw);
      max-height: 80vh; overflow-y: auto;
      box-shadow: 0 8px 40px rgba(0,0,0,0.3);
    }
    #update-header {
      display: flex; align-items: center; justify-content: space-between;
      margin-bottom: 20px;
    }
    #update-header h2 {
      font-family: var(--font-display); font-size: 1.1rem;
      font-weight: 600; color: var(--fg); margin: 0;
    }
    #update-close {
      background: none; border: none; font-size: 1.1rem;
      color: var(--fg-muted); cursor: pointer; padding: 4px 8px;
    }
    #update-status { color: var(--fg-muted); font-size: 0.9rem; }
    .change-item {
      border: 1px solid var(--border); border-radius: 8px;
      padding: 14px; margin-bottom: 10px;
      display: flex; gap: 12px; align-items: flex-start;
    }
    .change-item.approved { border-color: var(--accent); }
    .change-item input[type=checkbox] { margin-top: 3px; flex-shrink: 0; accent-color: var(--accent); }
    .change-label { font-size: 0.875rem; color: var(--fg-muted); line-height: 1.5; }
    .change-label strong { color: var(--fg); display: block; margin-bottom: 4px; }
    #update-actions { display: flex; gap: 10px; margin-top: 20px; }
    #update-apply {
      background: var(--accent); color: #fff; border: none;
      padding: 9px 20px; border-radius: 6px; font-family: var(--font-display);
      font-size: 0.85rem; font-weight: 600; cursor: pointer;
    }
    #update-cancel {
      background: none; border: 1px solid var(--border); color: var(--fg-muted);
      padding: 9px 20px; border-radius: 6px; font-family: var(--font-display);
      font-size: 0.85rem; cursor: pointer;
    }
  \`;
  document.head.appendChild(style);

  btn.addEventListener('click', async () => {
    overlay.classList.add('open');
    document.getElementById('update-status').textContent = 'Reading notes and calling Claude…';
    document.getElementById('update-changes').hidden = true;
    document.getElementById('update-actions').hidden = true;

    try {
      const res = await fetch('/api/suggest', { method: 'POST' });
      if (!res.ok) {
        const err = await res.text();
        document.getElementById('update-status').textContent = 'Error: ' + err;
        return;
      }
      const { changes, notesRange } = await res.json();

      if (!changes || changes.length === 0) {
        document.getElementById('update-status').textContent =
          'No resume-worthy updates found in notes' + (notesRange ? ' (' + notesRange + ')' : '') + '.';
        return;
      }

      document.getElementById('update-status').textContent =
        'Found ' + changes.length + ' suggested update' + (changes.length > 1 ? 's' : '') +
        (notesRange ? ' from ' + notesRange : '') + '. Review and approve:';

      const container = document.getElementById('update-changes');
      container.innerHTML = '';
      changes.forEach((change, i) => {
        const item = document.createElement('label');
        item.className = 'change-item';
        item.innerHTML = \`
          <input type="checkbox" checked data-index="\${i}">
          <div class="change-label">
            <strong>\${change.section}: \${change.action}</strong>
            \${change.description}
          </div>
        \`;
        item.querySelector('input').addEventListener('change', e => {
          item.classList.toggle('approved', e.target.checked);
        });
        item.classList.add('approved');
        container.appendChild(item);
      });

      container.hidden = false;
      document.getElementById('update-actions').hidden = false;

      window._pendingChanges = changes;
    } catch (e) {
      document.getElementById('update-status').textContent = 'Error: ' + e.message;
    }
  });

  document.getElementById('update-close').addEventListener('click', () => {
    overlay.classList.remove('open');
  });
  document.getElementById('update-cancel').addEventListener('click', () => {
    overlay.classList.remove('open');
  });
  overlay.addEventListener('click', e => {
    if (e.target === overlay) overlay.classList.remove('open');
  });

  document.getElementById('update-apply').addEventListener('click', async () => {
    const checkboxes = document.querySelectorAll('#update-changes input[type=checkbox]');
    const approved = Array.from(checkboxes)
      .filter(cb => cb.checked)
      .map(cb => window._pendingChanges[+cb.dataset.index]);

    if (!approved.length) return;

    document.getElementById('update-status').textContent = 'Applying changes and rebuilding…';
    document.getElementById('update-changes').hidden = true;
    document.getElementById('update-actions').hidden = true;

    try {
      const res = await fetch('/api/apply', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ changes: approved })
      });
      if (!res.ok) {
        const err = await res.text();
        document.getElementById('update-status').textContent = 'Error applying: ' + err;
        return;
      }
      overlay.classList.remove('open');
      window.location.reload();
    } catch (e) {
      document.getElementById('update-status').textContent = 'Error: ' + e.message;
    }
  });
}
</script>

</body>
</html>
`;

writeFileSync(resolve(root, 'index.html'), html, 'utf8');
console.log('Built index.html from resume.json');
