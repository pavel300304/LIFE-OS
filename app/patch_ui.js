const fs = require('fs');
const path = require('path');

const appDir = __dirname;
const dirs = ['profile', 'settings', 'nutrition', 'finance', 'journal', 'notes', 'week', 'month'];

for (const dir of dirs) {
  const file = path.join(appDir, dir, 'page.tsx');
  if (fs.existsSync(file)) {
    let content = fs.readFileSync(file, 'utf8');

    // 1. Add isMobileMenuOpen state
    if (!content.includes('isMobileMenuOpen')) {
      content = content.replace(/(const \[isSidebarOpen, setIsSidebarOpen\] = useState\(false\);)/, "$1\n  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);");
    }

    // 2. Add hamburger and class to aside
    if (!content.includes('className="mobile-hamburger"')) {
      content = content.replace(/(<aside)/, <button className="mobile-hamburger" onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}>?</button>\n      <aside className={\sidebar \\});
      content = content.replace(/<button className="mobile-hamburger" onClick=\{\(\) => setIsMobileMenuOpen\(!isMobileMenuOpen\)\}>?<\/button>\n      <aside className=\{sidebar \$\{isMobileMenuOpen \? 'sidebar-visible' : 'sidebar-hidden'\}\}\s+onMouseEnter=\{/, '<button className="mobile-hamburger" onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}>?</button>\n      <aside className={sidebar } onMouseEnter={');
    }

    // 3. Add main-content class
    if (!content.includes('className="main-content"')) {
      content = content.replace(/(<main )/, $1 className="main-content" );
    }

    // 4. Transform sidebar internal checks
    content = content.replace(/opacity: isSidebarOpen \? 1 : 0/g, 'opacity: (isSidebarOpen || isMobileMenuOpen) ? 1 : 0');
    content = content.replace(/fontSize: isSidebarOpen \? '24px' : '14px'/g, "fontSize: (isSidebarOpen || isMobileMenuOpen) ? '24px' : '14px'");

    fs.writeFileSync(file, content);
    console.log('Patched ' + dir);
  }
}

// Special patch for main page.tsx
const mainPageFile = path.join(appDir, 'page.tsx');
if (fs.existsSync(mainPageFile)) {
  let content = fs.readFileSync(mainPageFile, 'utf8');
  if (!content.includes('className="mobile-hamburger"')) {
      content = content.replace(/(<aside)/, <button className="mobile-hamburger" onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}>?</button>\n      <aside className={\sidebar \\});
  }
  if (!content.includes('className="main-content"')) {
      content = content.replace(/(<main )/, $1 className="main-content" );
  }
  fs.writeFileSync(mainPageFile, content);
  console.log('Patched main page');
}
