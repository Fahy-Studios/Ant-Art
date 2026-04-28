const fs = require('fs');
const content = fs.readFileSync('src/App.tsx', 'utf8');
const newContent = content.replace(
  /{!isJumping && isVisible && bIdx > 0 && !handPowerupActive && \([\s\S]*?\)}/,
  '{!isJumping && isVisible && bIdx > 0 && !handPowerupActive && <AntSVG color={blob.color} digit={blob.digit} scale={0.75} isIdle={true} />}'
);
fs.writeFileSync('src/App.tsx', newContent);
