import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Trophy, XCircle, RotateCcw, ChevronRight, Home, Coins, Heart, Wand2 } from 'lucide-react';
import { GameStatus, Level } from '../types';
import { solvePuzzle } from '../solver';

interface GameOverlayProps {
  status: GameStatus;
  lossReason: string;
  onNextLevel: () => void;
  onRestart: () => void;
  onHome: () => void;
  coinsEarned?: number;
  heartsEarned?: number;
  level: Level;
}

export const GameOverlay = ({ 
  status, 
  lossReason, 
  onNextLevel, 
  onRestart, 
  onHome,
  coinsEarned = 50,
  heartsEarned = 0,
  level
}: GameOverlayProps) => {
  const [solving, setSolving] = useState(false);
  const [solution, setSolution] = useState<string[] | null>(null);

  useEffect(() => {
    if (status === 'lost') {
      setSolution(null);
    }
  }, [status]);

  if (status !== 'won' && status !== 'lost') return null;

  const handleSolve = async () => {
    setSolving(true);
    // Give UI a moment to show "solving" state
    setTimeout(() => {
        const result = solvePuzzle(level);
        if (result.status === 'solved') {
            setSolution(result.moves || []);
        } else {
            setSolution(['unsolvable']);
        }
        setSolving(false);
    }, 100);
  };

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: { 
      opacity: 1,
      transition: { 
        when: "beforeChildren",
        staggerChildren: 0.1
      }
    }
  };

  const itemVariants = {
    hidden: { y: 20, opacity: 0 },
    visible: { y: 0, opacity: 1 }
  };

  return (
    <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-md flex flex-col items-center justify-center text-center p-6 z-50 rounded-3xl overflow-hidden">
      <AnimatePresence>
        {status === 'won' && (
          <motion.div 
            variants={containerVariants}
            initial="hidden"
            animate="visible"
            className="bg-white p-8 rounded-[2.5rem] border-4 border-blue-100 shadow-2xl w-full max-w-sm relative"
          >
            <motion.div 
              variants={itemVariants}
              className="w-24 h-24 bg-gradient-to-tr from-yellow-400 to-amber-300 rounded-full flex items-center justify-center mx-auto mb-6 shadow-lg shadow-yellow-200/50"
            >
              <Trophy className="text-white" size={48} />
            </motion.div>

            <motion.h2 variants={itemVariants} className="text-4xl font-black mb-1 text-slate-800 tracking-tight">
              Level Complete!
            </motion.h2>
            <motion.p variants={itemVariants} className="text-slate-400 font-bold mb-8 uppercase tracking-widest text-xs">
              Board Cleared
            </motion.p>

            <motion.div variants={itemVariants} className="flex justify-center gap-4 mb-8">
              <div className="bg-amber-50 px-4 py-3 rounded-2xl border-2 border-amber-100 flex items-center gap-2">
                <div className="bg-amber-400 p-1 rounded-full">
                  <Coins className="text-white" size={16} />
                </div>
                <span className="font-black text-amber-600">+{coinsEarned}</span>
              </div>
              
              {heartsEarned > 0 && (
                <div className="bg-rose-50 px-4 py-3 rounded-2xl border-2 border-rose-100 flex items-center gap-2">
                  <div className="bg-rose-400 p-1 rounded-full">
                    <Heart className="text-white" size={16} fill="white" />
                  </div>
                  <span className="font-black text-rose-600">+{heartsEarned}</span>
                </div>
              )}
            </motion.div>

            <motion.div variants={itemVariants} className="flex flex-col gap-3">
              <button 
                onClick={onNextLevel} 
                className="w-full py-5 bg-blue-500 hover:bg-blue-400 text-white font-black rounded-2xl flex items-center justify-center gap-2 transition-all active:scale-95 shadow-lg shadow-blue-200 border-b-4 border-blue-700 hover:border-blue-600"
              >
                NEXT LEVEL <ChevronRight size={24} strokeWidth={3} />
              </button>
              
              <div className="flex gap-3">
                <button 
                  onClick={onRestart} 
                  className="flex-1 py-4 bg-slate-100 hover:bg-slate-200 text-slate-600 font-bold rounded-2xl flex items-center justify-center gap-2 transition-all active:scale-95 border-b-4 border-slate-300 hover:border-slate-400"
                >
                  <RotateCcw size={18} /> REPLAY
                </button>
                <button 
                  onClick={onHome} 
                  className="w-16 py-4 bg-slate-100 hover:bg-slate-200 text-slate-600 font-bold rounded-2xl flex items-center justify-center transition-all active:scale-95 border-b-4 border-slate-300 hover:border-slate-400"
                >
                  <Home size={18} />
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}

        {status === 'lost' && (
          <motion.div 
            initial={{ scale: 0.9, opacity: 0 }} 
            animate={{ scale: 1, opacity: 1 }}
            className="bg-white p-8 rounded-[2.5rem] border-4 border-red-100 shadow-2xl w-full max-w-sm"
          >
            <div className="w-20 h-20 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <XCircle className="text-red-500" size={40} />
            </div>
            <h2 className="text-3xl font-black mb-2 text-slate-800">Game Over</h2>
            <p className="text-slate-400 mb-8 text-sm font-medium">{lossReason}</p>
            
            <div className="flex flex-col gap-3">
              {solution && (
                  <div className="mb-4 p-4 bg-slate-50 rounded-2xl text-left">
                    <p className="font-black text-slate-800 text-sm mb-2 uppercase tracking-tight">Solution Hint:</p>
                    {solution[0] === 'unsolvable' ? (
                        <p className="text-red-500 font-bold text-xs uppercase">No solution possible for this start!</p>
                    ) : (
                        <p className="text-blue-500 font-bold text-xs">
                          First 3 moves: {solution.slice(0, 3).map(m => m.replace('Q', 'Queue ').replace('W', 'Waiting ')).join(', ')}
                          {solution.length > 3 && ` ... (+ ${solution.length - 3} more)`}
                        </p>
                    )}
                  </div>
              )}

              <button 
                onClick={onRestart} 
                className="w-full py-5 bg-red-500 hover:bg-red-400 text-white font-black rounded-2xl flex items-center justify-center gap-2 transition-all active:scale-95 shadow-lg shadow-red-200 border-b-4 border-red-700 hover:border-red-600"
              >
                <RotateCcw size={20} strokeWidth={3} /> TRY AGAIN
              </button>

              {!solution && (
                  <button 
                    onClick={handleSolve}
                    disabled={solving}
                    className="w-full py-4 bg-blue-100 hover:bg-blue-200 text-blue-600 font-bold rounded-2xl flex items-center justify-center gap-2 transition-all active:scale-95 border-b-4 border-blue-300 hover:border-blue-400 disabled:opacity-50"
                  >
                    <Wand2 size={18} /> {solving ? 'ANALYZING...' : 'SHOW SOLUTION'}
                  </button>
              )}

              <button 
                onClick={onHome} 
                className="w-full py-4 bg-slate-100 hover:bg-slate-200 text-slate-600 font-bold rounded-2xl flex items-center justify-center gap-2 transition-all active:scale-95 border-b-4 border-slate-300 hover:border-slate-400"
              >
                <Home size={18} /> BACK TO MENU
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
