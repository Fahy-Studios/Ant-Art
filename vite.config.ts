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
                         const levelStrArray = data.level; // String array like ["R R R", "B B B"]
                         const targetIndex = data.index; // Optional index to replace
                         
                         const levelsFilePath = path.resolve(__dirname, 'src', 'levels.ts');
                         let fileContent = fs.readFileSync(levelsFilePath, 'utf-8');
                         
                         // Locate the start of the array and the end of the array to parse it
                         const startIndex = fileContent.indexOf('export const LEVEL_GRIDS = [');
                         
                         if (startIndex !== -1) {
                             // Match the entire array structure using regex
                             const regex = /export const LEVEL_GRIDS = \[([\s\S]*?)\];/;
                             const match = fileContent.match(regex);
                             
                             if (match) {
                                 const newLevelRowsString = levelStrArray.map((row: string) => `    "${row}"`).join(',\n');
                                 const newLevelString = `[\n${newLevelRowsString}\n  ]`;
                                 
                                 let innerArrayStr = match[1].trim();
                                 let updatedArrayStr = innerArrayStr;

                                 if (targetIndex !== undefined && targetIndex !== null) {
                                     // Splitting string level definitions by their wrapping brackets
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
                                               // skip following commas and spaces
                                               while(i+1 < innerArrayStr.length && (innerArrayStr[i+1] === ',' || innerArrayStr[i+1] === ' ' || innerArrayStr[i+1] === '\n')) {
                                                   i++;
                                               }
                                           }
                                        }
                                     }

                                     if (targetIndex >= 0 && targetIndex < blocks.length) {
                                         blocks[targetIndex] = newLevelString;
                                         updatedArrayStr = blocks.join(',\n  ');
                                     } else {
                                        // append if out of bounds somehow
                                        if(updatedArrayStr) updatedArrayStr += ',\n  ' + newLevelString;
                                        else updatedArrayStr = newLevelString;
                                     }

                                 } else {
                                     // Always Append if no index provided
                                     if(updatedArrayStr) updatedArrayStr += ',\n  ' + newLevelString;
                                     else updatedArrayStr = newLevelString;
                                 }

                                 const updatedFileContent = fileContent.replace(
                                     regex,
                                     `export const LEVEL_GRIDS = [\n  ${updatedArrayStr}\n];`
                                 );
                                 
                                 fs.writeFileSync(levelsFilePath, updatedFileContent, 'utf-8');
                                 
                                 res.setHeader('Content-Type', 'application/json');
                                 res.end(JSON.stringify({ success: true }));
                             } else {
                                 res.statusCode = 500;
                                 res.end(JSON.stringify({ success: false, error: 'Could not parse levels.ts regex' }));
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
                         
                         const regex = /export const LEVEL_GRIDS = \[([\s\S]*?)\];/;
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
                                       while(i+1 < innerArrayStr.length && (innerArrayStr[i+1] === ',' || innerArrayStr[i+1] === ' ' || innerArrayStr[i+1] === '\n')) {
                                           i++;
                                       }
                                   }
                                }
                             }
                             
                             if (targetIndex >= 0 && targetIndex < blocks.length) {
                                 blocks.splice(targetIndex, 1);
                                 const updatedArrayStr = blocks.join(',\n  ');
                                 const updatedFileContent = fileContent.replace(
                                     regex,
                                     `export const LEVEL_GRIDS = [\n  ${updatedArrayStr}\n];`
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
