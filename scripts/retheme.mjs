import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

const dirsToProcess = ['app', 'components'];

const replacements = [
  // Backgrounds - light shades to dark shades
  { regex: /bg-\[#(?:ffffff|fcfaf6|f7f2e8|faf8f3|fbf9fc|f8f4fa|faf9fa|fdfcfb)\]/gi, to: 'bg-[#080808]' },
  { regex: /bg-\[rgba\(253,252,251,0\.58\)\]/gi, to: 'bg-[rgba(8,8,8,0.88)]' },
  { regex: /bg-white/g, to: 'bg-[#101010]' },
  { regex: /bg-\[#f1eaf4\]/gi, to: 'bg-[#151515]' },
  { regex: /bg-\[#e5e7eb\]/gi, to: 'bg-[#181818]' },
  { regex: /bg-\[#111111\]/gi, to: 'bg-[#080808]' },

  // Backgrounds - purple to dark gold / primary
  { regex: /bg-\[#(?:2B123C|2B0A45|1E0632|47205D|211329)\]/gi, to: 'bg-[#C9A45C]' },
  { regex: /bg-\[#(?:D6A34A|C9A24D)\]/gi, to: 'bg-[#C9A45C]' }, // old gold to new gold

  // Texts - dark to light
  { regex: /text-\[#(?:1E1920|2A252C|2D2830|0D0B0E|111111)\]/gi, to: 'text-[#F5F1E8]' },
  { regex: /text-\[#(?:514A53|777179|656a61|65606b|757575)\]/gi, to: 'text-[#B7B2A8]' },
  { regex: /text-\[#(?:8C858D|8D878E|AAA4AB|A19BA2|9ca3af)\]/gi, to: 'text-[#77736C]' },
  { regex: /text-white/g, to: 'text-[#F5F1E8]' },

  // Texts - purple to gold
  { regex: /text-\[#(?:2B123C|2B0A45|47205D)\]/gi, to: 'text-[#C9A45C]' },
  
  // Texts - gold to new gold
  { regex: /text-\[#(?:D6A34A|C9A24D|D4A34A)\]/gi, to: 'text-[#C9A45C]' },
  
  // Borders
  { regex: /border-white(\/\d+)?/g, to: 'border-[#C9A45C]$1' },
  { regex: /border-\[#ECE6DD\]/gi, to: 'border-[rgba(201,164,92,0.15)]' },
  { regex: /border-\[#D8D3D9\]/gi, to: 'border-[rgba(201,164,92,0.15)]' },
  { regex: /border-\[#E5E7EB\]/gi, to: 'border-[rgba(201,164,92,0.15)]' },
  { regex: /border-\[#C7C1C8\]/gi, to: 'border-[#C9A45C]' },
  { regex: /border-\[#2B123C\]/gi, to: 'border-[rgba(201,164,92,0.15)]' },
  { regex: /border-\[#2B0A45\]/gi, to: 'border-[#C9A45C]' },
  
  // Rings
  { regex: /ring-\[#2B123C\]/gi, to: 'ring-[#C9A45C]' },
  { regex: /ring-\[#2B0A45\]/gi, to: 'ring-[#C9A45C]' },
  
  // Custom box shadows (glow)
  { regex: /shadow-\[0_18px_50px_rgba\(25,17,28,0\.08\)\]/g, to: 'shadow-[0_0_40px_rgba(201,164,92,0.08)]' },
  { regex: /shadow-\[0_2px_5px_rgba\(43,10,69,0\.16\)\]/g, to: 'shadow-[0_0_20px_rgba(201,164,92,0.12),0_0_60px_rgba(201,164,92,0.06)]' },
  { regex: /shadow-\[0_5px_12px_rgba\(43,10,69,0\.2\)\]/g, to: 'shadow-[0_0_25px_rgba(201,164,92,0.18),0_0_70px_rgba(201,164,92,0.10)]' },
  { regex: /shadow-sm/g, to: 'shadow-none border border-[rgba(201,164,92,0.15)]' },
  { regex: /shadow-lg/g, to: 'shadow-[0_0_40px_rgba(201,164,92,0.08)]' },

  // Gradients
  { regex: /from-\[#130817\]/gi, to: 'from-[#080808]' },
  { regex: /bg-\[linear-gradient\(180deg,rgba\(32,13,42,0\.12\)_0%,rgba\(25,12,31,0\.35\)_48%,rgba\(14,7,18,0\.68\)_100%\)\]/g, to: 'bg-[#080808]' },
  { regex: /bg-\[radial-gradient\(circle_at_50%_40%,rgba\(255,247,232,0\.28\),transparent_42%\)\]/g, to: 'bg-[radial-gradient(circle_at_50%_40%,rgba(201,164,92,0.15),transparent_42%)]' }
];

function processFile(filePath) {
  let content = fs.readFileSync(filePath, 'utf8');
  let originalContent = content;
  
  for (const { regex, to } of replacements) {
    content = content.replace(regex, to);
  }
  
  if (content !== originalContent) {
    fs.writeFileSync(filePath, content, 'utf8');
    console.log(`Updated: ${filePath}`);
  }
}

function walkDir(dir) {
  const files = fs.readdirSync(dir);
  for (const file of files) {
    const fullPath = path.join(dir, file);
    const stat = fs.statSync(fullPath);
    if (stat.isDirectory()) {
      walkDir(fullPath);
    } else if (/\.(tsx|ts|css)$/.test(fullPath)) {
      processFile(fullPath);
    }
  }
}

dirsToProcess.forEach(dir => {
  const fullDirPath = path.join(rootDir, dir);
  if (fs.existsSync(fullDirPath)) {
    walkDir(fullDirPath);
  }
});

console.log('Retheme replacement completed.');
