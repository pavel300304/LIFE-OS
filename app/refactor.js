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
  'week/page.tsx'
];

for (let file of files) {
  if (!fs.existsSync(file)) {
    console.log(`Skipping ${file}, does not exist`);
    continue;
  }
  let content = fs.readFileSync(file, 'utf8');
  let originalContent = content;

  // 1. Remove Sidebar Block
  const sidebarRegex = /<button className=\"mobile-hamburger\"[\s\S]*?<\/aside>/;
  if(sidebarRegex.test(content)) {
    content = content.replace(sidebarRegex, '<Sidebar />');
  }

  // 2. Add Sidebar Import if replaced
  if(content !== originalContent && !content.includes('import Sidebar')) {
    const importPath = file === 'page.tsx' ? './components/Sidebar' : '../components/Sidebar';
    let lines = content.split('\n');
    let useClientIndex = lines.findIndex(l => l.includes('use client'));
    if(useClientIndex !== -1) {
      lines.splice(useClientIndex + 1, 0, `import Sidebar from "${importPath}";\nimport { useRouter } from "next/navigation";`);
    } else {
      lines.unshift(`"use client";\nimport Sidebar from "${importPath}";\nimport { useRouter } from "next/navigation";`);
    }
    content = lines.join('\n');
  }

  // 3. Inject useRouter
  if(content !== originalContent && !content.includes('const router = useRouter()')) {
    const funcRegex = /export default function [a-zA-Z0-9_]+\(\)\s*\{/;
    content = content.replace(funcRegex, (match) => {
      return match + '\n  const router = useRouter();';
    });
  }

  // 4. Update internal routers
  if(content.includes('window.location.href =')) {
    content = content.replace(/window\.location\.href\s*=\s*(['"`][^'"`]+['"`])/g, 'router.push($1)');
  }
  if (content.includes('window.location.href=')) {
    content = content.replace(/window\.location\.href=(['"`][^'"`]+['"`])/g, 'router.push($1)');
  }

  // 5. Colors Update
  content = content.replace(/'#0f0f13'/g, "'var(--bg-main)'");
  content = content.replace(/"#0f0f13"/g, '"var(--bg-main)"');
  content = content.replace(/'rgba\(30, 41, 59, 0\.4\)'/g, "'var(--bg-card)'");
  content = content.replace(/'#e2e8f0'/g, "'var(--text-secondary)'");
  content = content.replace(/"#e2e8f0"/g, '"var(--text-secondary)"');
  content = content.replace(/'#64748b'/g, "'var(--text-muted)'");
  content = content.replace(/'rgba\(255,255,255,0\.05\)'/g, "'var(--border-subtle)'");
  content = content.replace(/rgba\(255,255,255,0\.05\)/g, "var(--border-subtle)");
  content = content.replace(/backgroundColor: '#0f0f13'/g, "backgroundColor: 'var(--bg-main)'");

  if (content !== originalContent) {
    fs.writeFileSync(file, content);
    console.log(`Updated ${file}`);
  }
}
console.log('Script finished');
