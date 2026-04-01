const fs = require('fs');
const path = require('path');

const appDir = __dirname;
const dirs = ['profile', 'settings', 'nutrition', 'finance', 'journal', 'notes', 'week', 'month'];

for (const dir of dirs) {
  const file = path.join(appDir, dir, 'page.tsx');
  if (fs.existsSync(file)) {
    let content = fs.readFileSync(file, 'utf8');

    // Convert specific grids to single column on mobile
    content = content.replace(/<div style=\{\{\s*display:\s*'grid'/g, '<div className="mobile-grid-1" style={{ display: \'grid\'');
    
    fs.writeFileSync(file, content);
    console.log('Patched grid in ' + dir);
  }
}

// Main page
const mainPageFile = path.join(appDir, 'page.tsx');
if (fs.existsSync(mainPageFile)) {
  let content = fs.readFileSync(mainPageFile, 'utf8');
  content = content.replace(/<div style=\{\{\s*display:\s*'grid'/g, '<div className="mobile-grid-1" style={{ display: \'grid\'');
  
  // Also force some main blocks in dashboard to wrap
  // like the left and right columns wrapper
  content = content.replace(/<div style=\{\{\s*display:\s*'flex',\s*gap:\s*'40px'/g, '<div className="mobile-col" style={{ display: \'flex\', gap: \'40px\'');
  content = content.replace(/<div style=\{\{\s*display:\s*'flex',\s*gap:\s*'24px'/g, '<div className="mobile-col" style={{ display: \'flex\', gap: \'24px\'');
  
  fs.writeFileSync(mainPageFile, content);
  console.log('Patched grid in main page');
}
