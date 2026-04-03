const fs = require('fs');
const path = require('path');

const appPath = path.join(__dirname, 'src', 'App.tsx');
let appContent = fs.readFileSync(appPath, 'utf-8');

// There's a double closing bracket:
//                     } else {
//                         // Fallback: Just phase through walls downwards if completely trapped
//                         nextR = row + 1; dir = 'down';
//                     }
//                 }
//                 }
//                 const nextKey = `${nextR},${nextC}`;

appContent = appContent.replace(
  /\n                }\n                }\n                const nextKey = `\$\{nextR\},\$\{nextC\}`;/,
  `\n                }\n                const nextKey = \`\${nextR},\${nextC}\`;`
);

fs.writeFileSync(appPath, appContent, 'utf-8');
console.log('Fixed syntax bracket');
