const fs = require('fs');
const path = require('path');

const appPath = path.join(__dirname, 'src', 'App.tsx');
let appContent = fs.readFileSync(appPath, 'utf-8');

const targetStr = `          // Animation curves: cubic scale down, quadratic rotation
          const scaleAnim = 1 - Math.pow(p, 3); 
          const rotationAnim = Math.pow(p, 2) * (Math.PI / 2); // 90 degree twist`;

const newStr = `          // Animation curves: expand slightly then shrink, quadratic rotation
          let scaleAnim = 1;
          if (p < 0.3) {
             // Expand by 20% in the first 30% of the animation
             scaleAnim = 1 + Math.sin((p / 0.3) * (Math.PI / 2)) * 0.2;
          } else {
             // Shrink rapidly from 1.2 to 0
             const shrinkP = (p - 0.3) / 0.7;
             scaleAnim = 1.2 * (1 - Math.pow(shrinkP, 3));
          }
          const rotationAnim = Math.pow(p, 2) * (Math.PI / 2); // 90 degree twist`;

appContent = appContent.replace(targetStr, newStr);

fs.writeFileSync(appPath, appContent, 'utf-8');
console.log('Dying tile animation updated to expand before shrinking.');
