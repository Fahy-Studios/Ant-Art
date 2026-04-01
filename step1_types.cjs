const fs = require('fs');
const typesPath = 'src/types.ts';
let typesContent = fs.readFileSync(typesPath, 'utf8');

if (!typesContent.includes('isExiting?: boolean;')) {
    typesContent = typesContent.replace('isDisappearing?: boolean;', 'isDisappearing?: boolean;\n  isExiting?: boolean;');
    fs.writeFileSync(typesPath, typesContent);
    console.log('Updated types.ts');
}
