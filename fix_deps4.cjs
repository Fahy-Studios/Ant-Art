const fs = require('fs');

let meterContent = fs.readFileSync('src/components/FPSMeter.tsx', 'utf-8');

meterContent = meterContent.replace(/console\.warn/g, '// console.warn');

fs.writeFileSync('src/components/FPSMeter.tsx', meterContent);
