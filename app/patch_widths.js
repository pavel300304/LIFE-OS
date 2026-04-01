const fs = require('fs');
const path = require('path');

const appDir = __dirname;
const dirs = ['profile', 'settings', 'nutrition', 'finance', 'journal', 'notes', 'week', 'month'];

for (const dir of dirs) {
  const file = path.join(appDir, dir, 'page.tsx');
  if (fs.existsSync(file)) {
    let content = fs.readFileSync(file, 'utf8');

    // Add mobile-w-full to specific hardcoded widths avoiding overflow
    content = content.replace(/width:\s*'400px'/g, "width: '100%', maxWidth: '400px'");
    content = content.replace(/width:\s*'800px'/g, "width: '100%', maxWidth: '800px'");
    content = content.replace(/width:\s*'900px'/g, "width: '100%', maxWidth: '900px'");
    content = content.replace(/width:\s*'600px'/g, "width: '100%', maxWidth: '600px'");

    fs.writeFileSync(file, content);
    console.log('Fixed widths in ' + dir);
  }
}

const mainPageFile = path.join(appDir, 'page.tsx');
if (fs.existsSync(mainPageFile)) {
  let content = fs.readFileSync(mainPageFile, 'utf8');
  content = content.replace(/width:\s*'400px'/g, "width: '100%', maxWidth: '400px'");
  content = content.replace(/width:\s*'800px'/g, "width: '100%', maxWidth: '800px'");
  content = content.replace(/width:\s*'900px'/g, "width: '100%', maxWidth: '900px'");
  content = content.replace(/width:\s*'1200px'/g, "width: '100%', maxWidth: '1200px'");
  
  // Convert horizontal flex layouts causing issues
  content = content.replace(/<div style=\{\{\s*display:\s*'flex',\s*gap:\s*'40px'/g, '<div className="mobile-col" style={{ display: \'flex\', gap: \'40px\'');
  content = content.replace(/<div style=\{\{\s*display:\s*'flex',\s*justifyContent:\s*'space-between',\s*alignItems:\s*'center',\s*marginBottom:\s*'30px'\s*\}\}>/g, '<div className="mobile-header" style={{ display: \'flex\', justifyContent: \'space-between\', alignItems: \'center\', marginBottom: \'30px\' }}>');
  content = content.replace(/<div style=\{\{\s*display:\s*'flex',\s*justifyContent:\s*'space-between',\s*alignItems:\s*'flex-end',\s*marginBottom:\s*'40px'\s*\}\}>/g, '<div className="mobile-header" style={{ display: \'flex\', justifyContent: \'space-between\', alignItems: \'flex-end\', marginBottom: \'40px\' }}>');

  // Fix header flex row wrapping
  content = content.replace(/<div style=\{\{\s*display:\s*'flex',\s*justifyContent:\s*'space-between',\s*alignItems:\s*'flex-start',\s*marginBottom:\s*'40px'\s*\}\}>/g, '<div className="mobile-header" style={{ display: \'flex\', justifyContent: \'space-between\', alignItems: \'flex-start\', marginBottom: \'40px\' }}>');

  // Left column / right column
  content = content.replace(/<div style=\{\{\s*flex:\s*1,\s*display:\s*'flex',\s*flexDirection:\s*'column',\s*gap:\s*'40px',\s*minWidth:\s*'350px'\s*\}\}>/g, '<div className="mobile-w-full" style={{ flex: 1, display: \'flex\', flexDirection: \'column\', gap: \'40px\', minWidth: \'0px\', flexBasis:\'350px\' }}>');
  content = content.replace(/<div style=\{\{\s*flex:\s*1,\s*minWidth:\s*'400px',\s*display:\s*'flex',\s*flexDirection:\s*'column',\s*gap:\s*'40px'\s*\}\}>/g, '<div className="mobile-w-full" style={{ flex: 1, display: \'flex\', flexDirection: \'column\', gap: \'40px\', minWidth: \'0px\', flexBasis: \'400px\' }}>');

  // Any other inline minWidth >= 300px
  content = content.replace(/minWidth:\s*'(3[0-9]{2}|[4-9][0-9]{2})px'/g, "minWidth: '0px', flexBasis: '$1px'");

  fs.writeFileSync(mainPageFile, content);
  console.log('Fixed widths in main page');
}
