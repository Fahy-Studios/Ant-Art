const fs = require('fs');
let code = fs.readFileSync('src/App.tsx', 'utf8');

// add shufflePowerupActive state
code = code.replace(
  "const [handPowerupActive, setHandPowerupActive] = useState(false);",
  "const [handPowerupActive, setHandPowerupActive] = useState(false);\n  const [shufflePowerupActive, setShufflePowerupActive] = useState(false);"
);

// add import Shuffle
code = code.replace(
  "import { RotateCcw, ArrowLeft, Star, List, Lock, Hand } from 'lucide-react';",
  "import { RotateCcw, ArrowLeft, Star, List, Lock, Hand, Shuffle } from 'lucide-react';"
);

// add shuffle function
const shuffleFunc = `
  const handleShuffleQueues = () => {
      setQueues(prev => {
          const allBlobs = [];
          prev.forEach(q => q.forEach(b => allBlobs.push(b)));
          
          // shuffle array
          for (let i = allBlobs.length - 1; i > 0; i--) {
              const j = Math.floor(Math.random() * (i + 1));
              [allBlobs[i], allBlobs[j]] = [allBlobs[j], allBlobs[i]];
          }
          
          const newQueues = prev.map(q => []);
          let idx = 0;
          prev.forEach((q, i) => {
             for(let j=0; j<q.length; j++) {
                 newQueues[i].push(allBlobs[idx++]);
             }
          });
          return newQueues;
      });
      playSound(300, 'sine', 0.1);
  };
`;
code = code.replace(
  "const handleQueueClick = (queueIdx: number, blobIdx: number, event: React.MouseEvent) => {",
  shuffleFunc + "\n  const handleQueueClick = (queueIdx: number, blobIdx: number, event: React.MouseEvent) => {"
);

// clear shufflePowerupActive on level init
code = code.replace(
  "setHandPowerupActive(false);",
  "setHandPowerupActive(false);\n    setShufflePowerupActive(false);"
);

// replace locked with shuffle
code = code.replace(
  "{[2, 3, 4].map((i) => (",
  `<div className="flex flex-col items-center">
            <button onClick={() => { handleShuffleQueues(); setShufflePowerupActive(true); setTimeout(() => setShufflePowerupActive(false), 200); }} className={\`w-[52px] h-[52px] sm:w-[60px] sm:h-[60px] bg-slate-100 rounded-2xl shadow-inner flex flex-col items-center justify-center text-slate-600 relative overflow-hidden transition-all \${shufflePowerupActive ? 'bg-blue-100 ring-2 ring-blue-400 text-blue-600 scale-95' : 'hover:bg-slate-200'}\`}>
              <Shuffle size={24} strokeWidth={2.5} className={\`mb-0.5 \${shufflePowerupActive ? 'text-blue-500' : 'text-slate-500'}\`} />
              <span className="text-[9px] font-bold uppercase tracking-wider">Shuffle</span>
            </button>
          </div>
        {[3, 4].map((i) => (`
);

fs.writeFileSync('src/App.tsx', code);
