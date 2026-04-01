const fs = require('fs');

let content = fs.readFileSync('vite.config.ts', 'utf8');

const replacement = `             } else if (req.url === '/api/delete-level' && req.method === 'POST') {
                 let body = '';
                 req.on('data', chunk => {
                     body += chunk.toString();
                 });
                 req.on('end', () => {
                     try {
                         const data = JSON.parse(body);
                         const targetIndex = data.index;
                         
                         if (targetIndex === undefined || targetIndex === null) {
                             res.statusCode = 400;
                             res.end(JSON.stringify({ success: false, error: 'Index is required' }));
                             return;
                         }
                         
                         const levelsFilePath = path.resolve(__dirname, 'src', 'levels.ts');
                         let fileContent = fs.readFileSync(levelsFilePath, 'utf-8');
                         
                         const regex = /export const LEVEL_GRIDS = \\[([\\s\\S]*?)\\];/;
                         const match = fileContent.match(regex);
                         
                         if (match) {
                             let innerArrayStr = match[1].trim();
                             const blocks = [];
                             let currentBlock = '';
                             let depth = 0;
                             
                             for(let i=0; i<innerArrayStr.length; i++) {
                                const char = innerArrayStr[i];
                                currentBlock += char;
                                if (char === '[') depth++;
                                if (char === ']') {
                                   depth--;
                                   if (depth === 0) {
                                       blocks.push(currentBlock.trim());
                                       currentBlock = '';
                                       while(i+1 < innerArrayStr.length && (innerArrayStr[i+1] === ',' || innerArrayStr[i+1] === ' ' || innerArrayStr[i+1] === '\\n')) {
                                           i++;
                                       }
                                   }
                                }
                             }
                             
                             if (targetIndex >= 0 && targetIndex < blocks.length) {
                                 blocks.splice(targetIndex, 1);
                                 const updatedArrayStr = blocks.join(',\\n  ');
                                 const updatedFileContent = fileContent.replace(
                                     regex,
                                     \`export const LEVEL_GRIDS = [\\n  \${updatedArrayStr}\\n];\`
                                 );
                                 fs.writeFileSync(levelsFilePath, updatedFileContent, 'utf-8');
                                 res.setHeader('Content-Type', 'application/json');
                                 res.end(JSON.stringify({ success: true }));
                             } else {
                                 res.statusCode = 404;
                                 res.end(JSON.stringify({ success: false, error: 'Level not found' }));
                             }
                         } else {
                             res.statusCode = 500;
                             res.end(JSON.stringify({ success: false, error: 'Could not find LEVEL_GRIDS in file' }));
                         }
                     } catch(e) {
                         console.error(e);
                         res.statusCode = 500;
                         res.end(JSON.stringify({ success: false, error: 'Failed to process request' }));
                     }
                 });
             } else {`;

content = content.replace('             } else {', replacement);

fs.writeFileSync('vite.config.ts', content, 'utf8');
