import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import {defineConfig, loadEnv} from 'vite';
import fs from 'fs';

export default defineConfig(({mode}) => {
  const env = loadEnv(mode, '.', '');
  return {
    plugins: [
      react(), 
      tailwindcss(),
      {
        name: 'level-saver-plugin',
        configureServer(server) {
          server.middlewares.use((req, res, next) => {
             if (req.url === '/api/save-level' && req.method === 'POST') {
                 let body = '';
                 req.on('data', chunk => {
                     body += chunk.toString();
                 });
                 req.on('end', () => {
                     try {
                         const data = JSON.parse(body);
                         const levelData = data.level; // Can be string array OR full object
                         const rawQueues = data.queues; // Optional raw queues from imported JSON
                         const targetIndex = data.index; // Optional index to replace
                         
                         const levelsFilePath = path.resolve(__dirname, 'src', 'levels.ts');
                         let fileContent = fs.readFileSync(levelsFilePath, 'utf-8');
                         
                         const regex = /export const LEVEL_GRIDS(?:\s*:\s*any\[\])?\s*=\s*\[([\s\S]*?)\];/;
                         const match = fileContent.match(regex);
                         
                         if (match) {
                             let newLevelString = '';
                             if (rawQueues && Array.isArray(levelData)) {
                                 // It's an imported JSON object where they might have tweaked the grid
                                 const jsonLevel = {
                                    id: targetIndex !== undefined && targetIndex !== null ? targetIndex + 1 : 999,
                                    rows: levelData.length,
                                    cols: levelData[0].split(' ').length,
                                    queues: rawQueues,
                                    gridColors: levelData.map((row) => row.split(' ').map((c) => c === '0' ? '' : c))
                                 };
                                 newLevelString = JSON.stringify(jsonLevel, null, 2).split('\n').map(l => '  ' + l).join('\n');
                             } else if (Array.isArray(levelData)) {
                                 const newLevelRowsString = levelData.map((row) => `    "${row}"`).join(',\n');
                                 newLevelString = `[\n${newLevelRowsString}\n  ]`;
                             }
                             
                             let innerArrayStr = match[1].trim();
                             let updatedArrayStr = innerArrayStr;

                             if (targetIndex !== undefined && targetIndex !== null) {
                                 // Split blocks
                                 const blocks = [];
                                 let currentBlock = '';
                                 let depth = 0;
                                 let inString = false;
                                 
                                 for(let i=0; i<innerArrayStr.length; i++) {
                                    const char = innerArrayStr[i];
                                    currentBlock += char;
                                    if (char === '"') inString = !inString;
                                    if (!inString) {
                                        if (char === '[' || char === '{') depth++;
                                        if (char === ']' || char === '}') {
                                           depth--;
                                           if (depth === 0) {
                                               blocks.push(currentBlock.trim());
                                               currentBlock = '';
                                               // skip trailing commas
                                               while(i+1 < innerArrayStr.length && (innerArrayStr[i+1] === ',' || innerArrayStr[i+1] === ' ' || innerArrayStr[i+1] === '\n')) {
                                                   i++;
                                               }
                                           }
                                        }
                                    }
                                 }

                                 if (targetIndex >= 0 && targetIndex < blocks.length) {
                                     blocks[targetIndex] = newLevelString;
                                     updatedArrayStr = blocks.join(',\n\n  ');
                                 } else {
                                     if(updatedArrayStr) updatedArrayStr += ',\n\n  ' + newLevelString;
                                     else updatedArrayStr = newLevelString;
                                 }

                             } else {
                                 if(updatedArrayStr) updatedArrayStr += ',\n\n  ' + newLevelString;
                                 else updatedArrayStr = newLevelString;
                             }

                             const updatedFileContent = fileContent.replace(
                                 regex,
                                 `export const LEVEL_GRIDS: any[] = [\n  ${updatedArrayStr}\n];`
                             );
                             
                             fs.writeFileSync(levelsFilePath, updatedFileContent, 'utf-8');
                             
                             res.setHeader('Content-Type', 'application/json');
                             res.end(JSON.stringify({ success: true }));
                         } else {
                             res.statusCode = 500;
                             res.end(JSON.stringify({ success: false, error: 'Could not find LEVEL_GRIDS in file' }));
                         }
                     } catch(e) {
                         console.error(e);
                         res.statusCode = 500;
                         res.end(JSON.stringify({ success: false, error: 'Failed to process request: ' + e.message }));
                     }
                 });
             } else if (req.url === '/api/delete-level' && req.method === 'POST') {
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
                         
                         const regex = /export const LEVEL_GRIDS(?:\s*:\s*any\[\])?\s*=\s*\[([\s\S]*?)\];/;
                         const match = fileContent.match(regex);
                         
                         if (match) {
                             let innerArrayStr = match[1].trim();
                             const blocks = [];
                             let currentBlock = '';
                             let depth = 0;
                             
                             for(let i=0; i<innerArrayStr.length; i++) {
                                const char = innerArrayStr[i];
                                currentBlock += char;
                                if (!inString) {
                                        if (char === '[' || char === '{') depth++;
                                        if (char === ']' || char === '}') {
                                           depth--;
                                           if (depth === 0) {
                                               blocks.push(currentBlock.trim());
                                               currentBlock = '';
                                               while(i+1 < innerArrayStr.length && (innerArrayStr[i+1] === ',' || innerArrayStr[i+1] === ' ' || innerArrayStr[i+1] === '\n')) {
                                                   i++;
                                               }
                                           }
                                        }
                                    }
                             }
                             
                             if (targetIndex >= 0 && targetIndex < blocks.length) {
                                 blocks.splice(targetIndex, 1);
                                 const updatedArrayStr = blocks.join(',\n  ');
                                 const updatedFileContent = fileContent.replace(
                                     regex,
                                     `export const LEVEL_GRIDS: any[] = [\n  ${updatedArrayStr}\n];`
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
             } else {
                 next();
             }
          });
        }
      }
    ],
    define: {
      'process.env.GEMINI_API_KEY': JSON.stringify(env.GEMINI_API_KEY),
    },
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
    },
  };
});
