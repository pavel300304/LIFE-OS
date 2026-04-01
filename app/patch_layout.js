const fs = require('fs');
const path = require('path');
const file = path.join(__dirname, 'layout.tsx');

if (fs.existsSync(file)) {
  let content = fs.readFileSync(file, 'utf8');
  if (!content.includes('export const viewport')) {
    content = content.replace(/export const metadata/, "export const viewport = {\n  width: 'device-width',\n  initialScale: 1,\n  maximumScale: 1,\n  userScalable: false,\n};\n\nexport const metadata");
    fs.writeFileSync(file, content);
    console.log('Added viewport meta to layout.tsx');
  }
}
