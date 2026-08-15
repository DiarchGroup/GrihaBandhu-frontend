import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const cssPath = path.resolve(__dirname, '../app/globals.cleaned.css');

let content = fs.readFileSync(cssPath, 'utf8');

// Replace light/white rgb colors with dark rgb colors
content = content.replace(/rgb\(\s*25[0-5]\s+24[0-9]\s+24[0-9]\s*\/\s*\d+%\s*\)/g, 'rgba(8,8,8,0.88)'); // navbar bg
content = content.replace(/rgb\(\s*255\s+255\s+255\s*\/\s*18%\s*\)/g, 'rgba(255,255,255,0.05)'); // subtle white
content = content.replace(/rgb\(\s*24\s+15\s+30\s*\/\s*97%\s*\)/g, 'rgba(15,15,15,0.97)'); // dark purple to dark charcoal

// Replace purple rgb/rgba colors with gold glow
content = content.replace(/rgb\(\s*121\s+82\s+138\s*\/\s*\d+%\s*\)/g, 'rgba(201,164,92,0.14)');
content = content.replace(/rgb\(\s*189\s+154\s+200\s*\/\s*\d+%\s*\)/g, 'rgba(201,164,92,0.14)');
content = content.replace(/rgb\(\s*214\s+186\s+225\s*\/\s*\d+%\s*\)/g, 'rgba(201,164,92,0.15)');
content = content.replace(/rgb\(\s*43\s+18\s+60\s*\/\s*\d+%\s*\)/g, 'rgba(201,164,92,0.15)');
content = content.replace(/rgb\(\s*86\s+31\s+119\s*\/\s*\d+%\s*\)/g, 'rgba(201,164,92,0.15)');
content = content.replace(/rgb\(\s*113\s+48\s+142\s*\/\s*\d+%\s*\)/g, 'rgba(201,164,92,0.2)');

// Replace light linear gradients
content = content.replace(/linear-gradient\(180deg,\s*rgb\(255 255 255 \/ 20%\)\s*0%,\s*rgb\(250 247 251 \/ 50%\)\s*45%,\s*rgb\(255 255 255 \/ 90%\)\s*100%\)/g, 'linear-gradient(180deg, rgba(20,20,20,0.2) 0%, rgba(15,15,15,0.5) 45%, rgba(8,8,8,0.9) 100%)');
content = content.replace(/linear-gradient\(180deg,\s*rgb\(255 255 255 \/ 12%\)\s*0%,\s*rgb\(250 247 251 \/ 42%\)\s*45%,\s*rgb\(255 255 255 \/ 82%\)\s*100%\)/g, 'linear-gradient(180deg, rgba(20,20,20,0.1) 0%, rgba(15,15,15,0.4) 45%, rgba(8,8,8,0.8) 100%)');
content = content.replace(/linear-gradient\(135deg,\s*rgb\(228 211 235 \/ 12%\),\s*rgb\(239 213 151 \/ 8%\)\)/g, 'linear-gradient(135deg, rgba(201,164,92,0.05), rgba(201,164,92,0.02))');
content = content.replace(/linear-gradient\(135deg,\s*rgb\(228 211 235 \/ 9%\),\s*rgb\(239 213 151 \/ 6%\)\)/g, 'linear-gradient(135deg, rgba(201,164,92,0.03), rgba(201,164,92,0.01))');
content = content.replace(/linear-gradient\(135deg,\s*rgb\(255 255 255 \/ 96%\),\s*rgb\(249 245 250 \/ 96%\)\)/g, 'linear-gradient(135deg, rgba(15,15,15,0.96), rgba(8,8,8,0.96))');

// Update .royal-stat-purple -> .royal-stat-gold (conceptually)
content = content.replace(/\.royal-stat-purple/g, '.royal-stat-dark');
content = content.replace(/background:\s*#f1eaf4/gi, 'background: #151515');
content = content.replace(/background:\s*#faf8f3/gi, 'background: #080808');
content = content.replace(/background:\s*#f2eee6/gi, 'background: #101010');
content = content.replace(/background:\s*#111812/gi, 'background: #050505'); // footer

// Fix lux nav background explicitly
content = content.replace(/background:\s*rgb\(250 248 243 \/ 91%\)/g, 'background: rgba(8, 8, 8, 0.88)');

// Turn off white backgrounds for cards
content = content.replace(/background:\s*white/gi, 'background: #151515');

fs.writeFileSync(cssPath, content, 'utf8');
console.log('Cleaned CSS.');
