const fs = require('fs');
let vitePath = 'vite.config.ts';
let code = fs.readFileSync(vitePath, 'utf-8');

// Regex replacement didn't catch because of escaping issues in the script. Let's do string replacement.
code = code.split('const regex = /export const LEVEL_GRIDS = \\[([\\s\\S]*?)\\];/;').join('const regex = /export const LEVEL_GRIDS(?:\\\\s*:\\\\s*any\\\\[\\\\])?\\\\s*=\\\\s*\\\\[([\\\\s\\\\S]*?)\\\\];/;');
code = code.split('`export const LEVEL_GRIDS = [\\n  ${updatedArrayStr}\\n];`').join('`export const LEVEL_GRIDS: any[] = [\\n  ${updatedArrayStr}\\n];`');

fs.writeFileSync(vitePath, code);
