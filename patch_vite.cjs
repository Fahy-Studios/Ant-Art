const fs = require('fs');
let vitePath = 'vite.config.ts';
let code = fs.readFileSync(vitePath, 'utf-8');

const regex = /const levelStrArray = data.level;/;
const replacement = `const levelData = data.level; // Can be string array OR full object\n                         const rawQueues = data.queues; // Optional raw queues from imported JSON`;

code = code.replace(regex, replacement);

const stringGenRegex = /const newLevelRowsString = levelStrArray.map\(\(row: string\) => `    "\$\{row\}"`\).join\(\',\n\'\);\n                                 const newLevelString = `\\[\\n\$\{newLevelRowsString\}\\n  \\]`;/;

const newStringGen = `
                                 let newLevelString = '';
                                 if (rawQueues && Array.isArray(levelData)) {
                                     // It's an imported JSON object where they might have tweaked the grid
                                     const jsonLevel = {
                                        id: targetIndex !== undefined && targetIndex !== null ? targetIndex + 1 : 999, // ID gets fixed in generator anyway
                                        rows: levelData.length,
                                        cols: levelData[0].split(' ').length,
                                        queues: rawQueues,
                                        gridColors: levelData.map((row: string) => row.split(' ').map(c => c === '0' ? '' : c))
                                     };
                                     newLevelString = JSON.stringify(jsonLevel, null, 2).split('\\n').map(l => '  ' + l).join('\\n');
                                 } else if (Array.isArray(levelData)) {
                                     const newLevelRowsString = levelData.map((row: string) => \`    "\${row}"\`).join(',\\n');
                                     newLevelString = \`[\\n\${newLevelRowsString}\\n  ]\`;
                                 }
`;

code = code.replace(stringGenRegex, newStringGen);

fs.writeFileSync(vitePath, code);
