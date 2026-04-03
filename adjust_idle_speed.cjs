const fs = require('fs');
const path = require('path');

const appPath = path.join(__dirname, 'src', 'components', 'AntSVG.tsx');
let appContent = fs.readFileSync(appPath, 'utf-8');

// The current idleDuration is:
// const idleDuration = useMemo(() => 1.5 + Math.random() * 1.5, []);

appContent = appContent.replace(
  /1\.5 \+ Math\.random\(\) \* 1\.5/g,
  '0.7 + Math.random() * 0.6'
);

fs.writeFileSync(appPath, appContent, 'utf-8');
console.log('Idle animation speed updated.');
