const fs = require('fs');
const content = fs.readFileSync('src/components/AntSVG.tsx', 'utf8');
console.log(content.match(/<span[^>]*>[\s\S]*?<\/span>/)[0]);
