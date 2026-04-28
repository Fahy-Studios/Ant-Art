const fs = require('fs');
let vitePath = 'vite.config.ts';
let code = fs.readFileSync(vitePath, 'utf-8');

// I also need to update the delete logic to properly count blocks that are JSON objects {} instead of just []
const deleteLogicStr = `if (!inString) {
                                        if (char === '[' || char === '{') depth++;
                                        if (char === ']' || char === '}') {
                                           depth--;
                                           if (depth === 0) {
                                               blocks.push(currentBlock.trim());
                                               currentBlock = '';
                                               while(i+1 < innerArrayStr.length && (innerArrayStr[i+1] === ',' || innerArrayStr[i+1] === ' ' || innerArrayStr[i+1] === '\\n')) {
                                                   i++;
                                               }
                                           }
                                        }
                                    }`;

const oldDeleteLogicStr = `if (char === '[') depth++;
                                if (char === ']') {
                                   depth--;
                                   if (depth === 0) {
                                       blocks.push(currentBlock.trim());
                                       currentBlock = '';
                                       while(i+1 < innerArrayStr.length && (innerArrayStr[i+1] === ',' || innerArrayStr[i+1] === ' ' || innerArrayStr[i+1] === '\\n')) {
                                           i++;
                                       }
                                   }
                                }`;

code = code.replace(oldDeleteLogicStr, deleteLogicStr);
fs.writeFileSync(vitePath, code);
