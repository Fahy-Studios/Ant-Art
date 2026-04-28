const fs = require('fs');
let vitePath = 'vite.config.ts';
let code = fs.readFileSync(vitePath, 'utf-8');

// Fix the indexOf check
code = code.replace(
    "const startIndex = fileContent.indexOf('export const LEVEL_GRIDS = [');", 
    "const startIndex = fileContent.indexOf('export const LEVEL_GRIDS');"
);

// Fix the regex matches
code = code.replace(
    /const regex = \/export const LEVEL_GRIDS = \\\[\(\[\\s\\S\]\*\?\)\];\/;/g, 
    "const regex = /export const LEVEL_GRIDS(?:\\s*:\\s*any\\[\\])?\\s*=\\s*\\[([\\s\\S]*?)\\];/;"
);

// Fix the replacements string
code = code.replace(
    /`export const LEVEL_GRIDS = \\\[\\n  \$\{updatedArrayStr\}\\n\\\];`/g,
    "`export const LEVEL_GRIDS: any[] = [\\n  ${updatedArrayStr}\\n];`"
);

fs.writeFileSync(vitePath, code);
