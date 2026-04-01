const fs = require('fs');
const typesPath = 'src/types.ts';
let typesContent = fs.readFileSync(typesPath, 'utf8');

typesContent = typesContent.replace(
    'isExiting?: boolean;',
    'isExiting?: boolean;\n  targetWaitingSlot?: number;'
);

fs.writeFileSync(typesPath, typesContent);
console.log('Fixed types.ts');
