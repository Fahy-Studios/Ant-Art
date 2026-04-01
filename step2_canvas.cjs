const fs = require('fs');
const appPath = 'src/App.tsx';
let appContent = fs.readFileSync(appPath, 'utf8');

// 1. Update Dynamic Scaling Effect to account for the +1 cell padding on all sides
const oldScaleCalc = `        const gridNaturalWidth = level.cols * (CELL_SIZE + GRID_GAP) - GRID_GAP;
        const gridNaturalHeight = level.rows * (CELL_SIZE + GRID_GAP) - GRID_GAP;`;

const newScaleCalc = `        // Add 2 extra cells of padding (1 on each side) to the natural grid size so ants can walk around it
        const padding = 2 * (CELL_SIZE + GRID_GAP);
        const gridNaturalWidth = level.cols * (CELL_SIZE + GRID_GAP) - GRID_GAP + padding;
        const gridNaturalHeight = level.rows * (CELL_SIZE + GRID_GAP) - GRID_GAP + padding;`;

appContent = appContent.replace(oldScaleCalc, newScaleCalc);

// 2. Update getAbsoluteCellCenter to account for the new canvas padding
const oldGetAbsolute = `      // Calculate logical position on the unscaled grid
      const logicalX = c * (CELL_SIZE + GRID_GAP) + CELL_SIZE / 2;
      const logicalY = r * (CELL_SIZE + GRID_GAP) + CELL_SIZE / 2;`;

const newGetAbsolute = `      // Calculate logical position on the unscaled grid
      // Add the padding offset (1 cell) to the coordinates
      const logicalX = (c + 1) * (CELL_SIZE + GRID_GAP) + CELL_SIZE / 2;
      const logicalY = (r + 1) * (CELL_SIZE + GRID_GAP) + CELL_SIZE / 2;`;

appContent = appContent.replace(oldGetAbsolute, newGetAbsolute);

// 3. Update the Canvas element's width/height attributes
const oldCanvasParams = `             width={(level.cols * (CELL_SIZE + GRID_GAP) - GRID_GAP) * scale} 
             height={(level.rows * (CELL_SIZE + GRID_GAP) - GRID_GAP) * scale}`;

const newCanvasParams = `             width={(level.cols * (CELL_SIZE + GRID_GAP) - GRID_GAP + 2 * (CELL_SIZE + GRID_GAP)) * scale} 
             height={(level.rows * (CELL_SIZE + GRID_GAP) - GRID_GAP + 2 * (CELL_SIZE + GRID_GAP)) * scale}`;

appContent = appContent.replace(oldCanvasParams, newCanvasParams);

// 4. Update the Canvas render loop to translate the origin by 1 cell width/height so the grid draws in the center
const oldRenderContext = `      // Save context and apply scale for drawing
      ctx.save();
      ctx.scale(scale, scale);`;

const newRenderContext = `      // Save context and apply scale for drawing
      ctx.save();
      ctx.scale(scale, scale);
      
      // Translate the origin so the grid is centered, leaving a 1-cell border for exiting ants
      ctx.translate(CELL_SIZE + GRID_GAP, CELL_SIZE + GRID_GAP);`;

appContent = appContent.replace(oldRenderContext, newRenderContext);

fs.writeFileSync(appPath, appContent);
console.log('Updated Canvas Padding.');
