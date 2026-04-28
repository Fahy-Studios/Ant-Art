const fs = require('fs');

let meterContent = fs.readFileSync('src/components/FPSMeter.tsx', 'utf-8');

meterContent = meterContent.replace(/console\.warn\([\s\S]*?reactRendersThisSecond[^}]+\}\);/g, '');

fs.writeFileSync('src/components/FPSMeter.tsx', meterContent);
