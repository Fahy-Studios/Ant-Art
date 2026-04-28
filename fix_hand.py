import re

with open("src/App.tsx", "r") as f:
    content = f.read()

# Add Hand icon
if "Hand" not in content:
    content = re.sub(r"(import \{.*?)( \})( from 'lucide-react';)", r"\1, Hand\2\3", content)

# Add powerup state
if "activePowerup" not in content:
    content = re.sub(r"const \[padAnims, setPadAnims\] = useState\(\{ in: 0, out: 0 \}\);", r"const [padAnims, setPadAnims] = useState({ in: 0, out: 0 });\n  const [activePowerup, setActivePowerup] = useState<'hand' | null>(null);", content)

# Modify initLevel to reset powerup
content = re.sub(r"setLossReason\(''\);", r"setLossReason('');\n    setActivePowerup(null);", content)

# Modify handleQueueClick
content = re.sub(
    r"const handleQueueClick = \(queueIdx: number\) => \{",
    r"const handleQueueClick = (queueIdx: number, bIdx: number) => {\n    if (activePowerup === 'hand') {\n      if (queues[queueIdx].length <= bIdx) return;\n      if (activeCounter >= MAX_SIMULTANEOUS_ANTS) {\n        setActivePowerup(null);\n        return;\n      }\n      const blob = queues[queueIdx][bIdx];\n      const target = findNearestTarget(blob.color);\n      startJumpAnim(blob, -1, level!.rows, 'queue', queueIdx, false, target ? target.c : -1, target ? target.r : -1);\n      setQueues(prev => { const next = [...prev]; next[queueIdx] = [...next[queueIdx].slice(0, bIdx), ...next[queueIdx].slice(bIdx + 1)]; return next; });\n      playSound(440, 'square', 0.1);\n      setActivePowerup(null);\n      return;\n    }",
    content
)

# Modify the queue rendering
content = re.sub(
    r"onClick=\{.*?\(\) => bIdx === 0 && handleQueueClick\(qIdx\)\}",
    r"onClick={() => { if (activePowerup === 'hand') { handleQueueClick(qIdx, bIdx); } else if (bIdx === 0) { handleQueueClick(qIdx, 0); } }}",
    content
)

content = re.sub(
    r"disabled=\{bIdx !== 0 \|\| \(activeCounter >= MAX_SIMULTANEOUS_ANTS\)\}",
    r"disabled={(bIdx !== 0 && activePowerup !== 'hand') || (activeCounter >= MAX_SIMULTANEOUS_ANTS)}",
    content
)

content = re.sub(
    r"bIdx === 0 \? 'cursor-pointer hover:brightness-110 drop-shadow-md z-10' : 'opacity-60 scale-95 pointer-events-none -mt-4 z-0'",
    r"bIdx === 0 ? 'cursor-pointer hover:brightness-110 drop-shadow-md z-10' : activePowerup === 'hand' ? 'opacity-100 scale-100 cursor-pointer hover:brightness-110 drop-shadow-md z-10 -mt-4' : 'opacity-60 scale-95 pointer-events-none -mt-4 z-0'",
    content
)


# Replace the Powerups Section
new_powerups = """{/* Power-ups Section */}
      <div className="w-full max-w-md bg-white/90 backdrop-blur-md p-3 sm:p-4 rounded-[1.5rem] sm:rounded-[2rem] shadow-sm border border-white flex justify-center gap-3 sm:gap-4 mt-auto mb-2 z-0 relative shrink-0">
        
        <div className="flex flex-col items-center">
            <button onClick={() => setActivePowerup(prev => prev === 'hand' ? null : 'hand')} className={`w-[52px] h-[52px] sm:w-[60px] sm:h-[60px] ${activePowerup === 'hand' ? 'bg-blue-100 ring-2 ring-blue-400' : 'bg-slate-100'} rounded-2xl shadow-inner flex flex-col items-center justify-center ${activePowerup === 'hand' ? 'text-blue-500' : 'text-slate-700'} relative overflow-hidden transition-all hover:bg-blue-50`}>
              <Hand size={24} strokeWidth={2.5} className="mb-0.5" />
              <span className="text-[9px] font-bold uppercase tracking-wider">Hand</span>
            </button>
        </div>

        {[2, 3, 4].map((i) => (
          <div key={i} className="flex flex-col items-center">
            <button disabled className="w-[52px] h-[52px] sm:w-[60px] sm:h-[60px] bg-slate-100 rounded-2xl shadow-inner flex flex-col items-center justify-center text-slate-400 relative overflow-hidden opacity-80 cursor-not-allowed">
              <Lock size={20} strokeWidth={2.5} className="text-slate-400/80 mb-0.5" />
              <span className="text-[9px] font-bold uppercase tracking-wider text-slate-400">Locked</span>
            </button>
          </div>
        ))}
      </div>"""

content = re.sub(r"\{\/\* Power-ups Section \*\/\}[\s\S]*?<\/div>(\s*<GameOverlay)", new_powerups + r"\1", content)

with open("src/App.tsx", "w") as f:
    f.write(content)

print("Done")
