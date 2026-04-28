const fs = require('fs');
let vitePath = 'vite.config.ts';
let code = fs.readFileSync(vitePath, 'utf-8');

// Replace the over-escaped regexes with the correct native regex syntax
const badRegexStr = "const regex = /export const LEVEL_GRIDS(?:\\\\s*:\\\\s*any\\\\[\\\\])?\\\\s*=\\\\s*\\\\[([\\\\s\\\\S]*?)\\\\];/;";
const goodRegexStr = "const regex = /export const LEVEL_GRIDS(?:\\s*:\\s*any\\[\\])?\\s*=\\s*\\[([\\s\\S]*?)\\];/;";

code = code.split(badRegexStr).join(goodRegexStr);

fs.writeFileSync(vitePath, code);
