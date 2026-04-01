/**
 * comprehensive-color-fix.js
 * Replaces ALL hardcoded dark colors in page files with CSS variables.
 * Run: node comprehensive-color-fix.js (from /app directory)
 */

const fs = require('fs');

const files = [
  'page.tsx',
  'finance/page.tsx',
  'journal/page.tsx',
  'month/page.tsx',
  'notes/page.tsx',
  'nutrition/page.tsx',
  'profile/page.tsx',
  'settings/page.tsx',
  'week/page.tsx',
  'components/Sidebar.tsx',
];

// Order matters: more specific patterns first
const replacements = [
  // =============================================
  // TEXT COLORS — WHITE / LIGHT on dark → primary
  // =============================================
  [/color: '#f8fafc'/g,                     "color: 'var(--text-primary)'"],
  [/color: "#f8fafc"/g,                     "color: 'var(--text-primary)'"],
  [/color: 'white'/g,                       "color: 'var(--text-primary)'"],
  [/color: "white"/g,                       "color: 'var(--text-primary)'"],
  [/color: '#ffffff'/g,                     "color: 'var(--text-primary)'"],
  [/color: "#ffffff"/g,                     "color: 'var(--text-primary)'"],
  [/color: '#e2e8f0'/g,                     "color: 'var(--text-secondary)'"],
  [/color: '#cbd5e1'/g,                     "color: 'var(--text-secondary)'"],
  [/color: '#94a3b8'/g,                     "color: 'var(--text-muted)'"],
  [/color: '#8e8e93'/g,                     "color: 'var(--text-muted)'"],
  [/color: '#636366'/g,                     "color: 'var(--text-muted)'"],

  // =============================================
  // BACKGROUND COLORS — dark hex → variables  
  // =============================================
  // Main dark bg
  [/backgroundColor: '#0f0f13'/g,           "backgroundColor: 'var(--bg-main)'"],
  [/backgroundColor: '#0f172a'/g,           "backgroundColor: 'var(--bg-card)'"],
  [/backgroundColor: '#1e293b'/g,           "backgroundColor: 'var(--bg-card)'"],
  // iOS-style dark backgrounds
  [/backgroundColor: '#1c1c1e'/g,           "backgroundColor: 'var(--bg-main)'"],
  [/backgroundColor: '#2c2c2e'/g,           "backgroundColor: 'var(--bg-input)'"],
  [/backgroundColor: '#3a3a3c'/g,           "backgroundColor: 'var(--bg-card)'"],
  // Semi-transparent dark overlays used as cards
  [/backgroundColor: 'rgba\(15, 23, 42, 0\.8\)'/g,   "backgroundColor: 'var(--bg-card)'"],
  [/backgroundColor: 'rgba\(15, 23, 42, 0\.9\)'/g,   "backgroundColor: 'var(--bg-card)'"],
  [/backgroundColor: 'rgba\(15, 15, 19, 0\.8\)'/g,   "backgroundColor: 'var(--bg-card)'"],
  [/backgroundColor: 'rgba\(15, 15, 19, 0\.6\)'/g,   "backgroundColor: 'var(--bg-input)'"],
  [/backgroundColor: 'rgba\(15, 15, 19, 0\.9\)'/g,   "backgroundColor: 'var(--bg-card)'"],
  [/backgroundColor: 'rgba\(30, 41, 59, 0\.4\)'/g,   "backgroundColor: 'var(--bg-card)'"],
  [/backgroundColor: 'rgba\(30, 41, 59, 0\.5\)'/g,   "backgroundColor: 'var(--bg-card)'"],
  [/backgroundColor: 'rgba\(30, 41, 59, 0\.6\)'/g,   "backgroundColor: 'var(--bg-card)'"],
  [/backgroundColor: 'rgba\(30, 41, 59, 0\.8\)'/g,   "backgroundColor: 'var(--bg-card)'"],
  [/backgroundColor: 'rgba\(0, 0, 0, 0\.2\)'/g,      "backgroundColor: 'var(--bg-card-hover)'"],
  [/backgroundColor: 'rgba\(0,0,0,0\.2\)'/g,         "backgroundColor: 'var(--bg-card-hover)'"],
  [/backgroundColor: 'rgba\(0, 0, 0, 0\.3\)'/g,      "backgroundColor: 'var(--bg-card)'"],
  [/backgroundColor: 'rgba\(0,0,0,0\.3\)'/g,         "backgroundColor: 'var(--bg-card)'"],
  [/backgroundColor: 'rgba\(0, 0, 0, 0\.4\)'/g,      "backgroundColor: 'var(--bg-card)'"],
  [/backgroundColor: 'rgba\(0,0,0,0\.4\)'/g,         "backgroundColor: 'var(--bg-card)'"],

  // Date pill — specific dark bg → card
  [/backgroundColor: 'rgba\(30, 41, 59, 0\.5\)', padding: '12px/g, "backgroundColor: 'var(--bg-card)', padding: '12px"],

  // =============================================
  // BORDER COLORS
  // =============================================
  [/borderColor: 'rgba\(255,255,255,0\.1\)'/g,        "borderColor: 'var(--border-subtle)'"],
  [/borderColor: 'rgba\(255, 255, 255, 0\.1\)'/g,     "borderColor: 'var(--border-subtle)'"],
  [/border: '1px solid rgba\(255,255,255,0\.1\)'/g,   "border: '1px solid var(--border-medium)'"],
  [/border: '1px solid rgba\(255, 255, 255, 0\.1\)'/g,"border: '1px solid var(--border-medium)'"],
  [/border: '1px solid rgba\(255,255,255,0\.05\)'/g,  "border: '1px solid var(--border-subtle)'"],
  [/border: '1px solid #2c2c2e'/g,                    "border: '1px solid var(--border-subtle)'"],
  [/borderBottom: '1px solid rgba\(255,255,255,0\.05\)'/g, "borderBottom: '1px solid var(--border-subtle)'"],
  [/borderBottom: '1px solid rgba\(255,255,255,0\.1\)'/g,  "borderBottom: '1px solid var(--border-subtle)'"],
  [/borderTop: '1px solid rgba\(255,255,255,0\.05\)'/g, "borderTop: '1px solid var(--border-subtle)'"],
  [/borderTop: '1px solid rgba\(255,255,255,0\.1\)'/g,  "borderTop: '1px solid var(--border-subtle)'"],
  [/borderRight: '1px solid rgba\(255,255,255,0\.1\)'/g, "borderRight: '1px solid var(--border-subtle)'"],

  // =============================================
  // PAGE GRADIENT BACKGROUNDS → CSS variable
  // =============================================
  [/backgroundImage: 'radial-gradient\(circle at top right,[^']+'\)/g, "backgroundImage: 'var(--bg-page-gradient)'"],
  [/backgroundImage: "radial-gradient\(circle at top right,[^"]+"\)/g, "backgroundImage: 'var(--bg-page-gradient)'"],
];

let totalChanges = 0;

for (const file of files) {
  if (!fs.existsSync(file)) {
    console.log(`⚠️  Skipping (not found): ${file}`);
    continue;
  }
  
  let content = fs.readFileSync(file, 'utf8');
  const original = content;
  let fileChanges = 0;

  for (const [pattern, replacement] of replacements) {
    const before = content;
    content = content.replace(pattern, replacement);
    if (content !== before) {
      const count = (before.match(pattern) || []).length;
      fileChanges += count;
    }
  }

  if (content !== original) {
    fs.writeFileSync(file, content);
    console.log(`✅ ${file}: ${fileChanges} replacements`);
    totalChanges += fileChanges;
  } else {
    console.log(`⬜ ${file}: no changes needed`);
  }
}

console.log(`\n🎉 Done! Total replacements: ${totalChanges}`);
