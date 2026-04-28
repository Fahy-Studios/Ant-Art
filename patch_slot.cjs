const fs = require('fs');

let app = fs.readFileSync('src/App.tsx', 'utf8');

// Replace MAX_WAITING_SLOTS with state maxWaitingSlots
app = app.replace(
  /const \[waitingSlots, setWaitingSlots\] = useState<Blob\[\]>\(\[\]\);/,
  "const [waitingSlots, setWaitingSlots] = useState<Blob[]>([]);\n  const [maxWaitingSlots, setMaxWaitingSlots] = useState<number>(5);"
);

app = app.replace(
  /import \{ CELL_SIZE, GRID_GAP, playSound, drawAntOnCanvas, MAX_WAITING_SLOTS \} from '\.\/utils';/,
  "import { CELL_SIZE, GRID_GAP, playSound, drawAntOnCanvas } from './utils';"
);

app = app.replace(/MAX_WAITING_SLOTS/g, "maxWaitingSlots");

// Add handleExtraClick implementation in navHandlers
app = app.replace(
  /onExtraClick: \(\) => setStatus\('extra'\),/,
  `onExtraClick: () => {
      setMaxWaitingSlots(prev => prev + 1);
      setWaitingSlots(prev => [...prev, undefined as any]);
    },`
);


fs.writeFileSync('src/App.tsx', app);

let utils = fs.readFileSync('src/utils.ts', 'utf8');
utils = utils.replace(/export const MAX_WAITING_SLOTS = 5;\n/, '');
fs.writeFileSync('src/utils.ts', utils);
