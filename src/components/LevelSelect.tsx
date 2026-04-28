import React from 'react';
import { LEVEL_GRIDS } from '../levels';
import { ArrowLeft } from 'lucide-react';

interface LevelSelectProps {
  onSelect: (levelNum: number) => void;
  onBack: () => void;
}

export const LevelSelect = ({ onSelect, onBack }: LevelSelectProps) => {
  // We want to show at least 10 levels, even if LEVEL_GRIDS is shorter
  const totalLevels = Math.max(LEVEL_GRIDS.length, 10);
  const levels = Array.from({ length: totalLevels }, (_, i) => i + 1);

  return (
    <div className="fixed inset-0 bg-[#eff6ff] text-slate-800 font-sans p-4 pb-24 flex flex-col items-center overflow-y-auto no-scrollbar">
      <header className="w-full max-w-2xl flex justify-between items-center mb-6 mt-2">
         <button onClick={onBack} className="w-10 h-10 bg-white rounded-full flex items-center justify-center shadow-sm text-slate-600 hover:bg-slate-50 transition-colors">
            <ArrowLeft size={20} />
         </button>
         <h1 className="text-xl font-black text-slate-800 tracking-tight">Select Level</h1>
         <div className="w-10 h-10" />
      </header>

      <div className="w-full max-w-md bg-white p-6 rounded-3xl shadow-sm flex flex-col gap-4">
        <div className="grid grid-cols-4 gap-4">
            {levels.map((num) => (
                <button 
                    key={num}
                    onClick={() => onSelect(num)}
                    className="aspect-square bg-blue-100 hover:bg-blue-200 text-blue-800 font-bold text-xl rounded-2xl flex items-center justify-center shadow-sm transition-all hover:scale-105 active:scale-95"
                >
                    {num}
                </button>
            ))}
        </div>
      </div>
    </div>
  );
};
