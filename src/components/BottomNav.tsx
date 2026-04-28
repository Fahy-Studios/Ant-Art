import React from 'react';
import { motion } from 'motion/react';
import { ShoppingBag, Play, PlusCircle } from 'lucide-react';

interface BottomNavProps {
  onStartClick: () => void;
  onShopClick: () => void;
  onExtraClick: () => void;
  activeTab?: 'shop' | 'start' | 'extra';
}

export const BottomNav: React.FC<BottomNavProps> = ({
  onStartClick,
  onShopClick,
  onExtraClick,
  activeTab = 'start'
}) => {
  return (
    <div className="fixed bottom-0 left-0 right-0 flex justify-center pb-6 px-4 pointer-events-none z-50">
      <div className="relative w-full max-w-md h-20 bg-white/90 backdrop-blur-xl rounded-[2.5rem] shadow-[0_-10px_40px_-15px_rgba(0,0,0,0.1)] border border-white/50 flex items-center justify-between px-8 pointer-events-auto">
        
        {/* Shop Tab */}
        <button 
          onClick={onShopClick}
          className={`flex flex-col items-center justify-center transition-all duration-300 ${activeTab === 'shop' ? 'text-blue-600 scale-110' : 'text-slate-400 hover:text-slate-600'}`}
        >
          <ShoppingBag size={24} strokeWidth={2.5} />
          <span className="text-[10px] font-bold mt-1 uppercase tracking-wider">Shop</span>
        </button>

        {/* Start Button (Center) */}
        <div className="relative -top-8">
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.9 }}
            onClick={onStartClick}
            className="w-20 h-20 bg-gradient-to-tr from-blue-500 to-indigo-600 rounded-full flex items-center justify-center shadow-[0_12px_24px_-8px_rgba(59,130,246,0.5)] border-4 border-white relative overflow-hidden group"
          >
            <div className="absolute inset-0 bg-white/20 opacity-0 group-hover:opacity-100 transition-opacity" />
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="w-full h-full bg-[radial-gradient(circle_at_center,_var(--tw-gradient-from)_0%,_transparent_70%)] from-white/30 to-transparent animate-pulse" />
            </div>
            <Play size={32} fill="white" className="text-white relative z-10 ml-1" />
          </motion.button>
          
          <div className="absolute -bottom-6 left-1/2 -translate-x-1/2 text-blue-600 font-black text-xs uppercase tracking-[0.2em]">
            Start
          </div>
        </div>

        {/* Extra Tab (Slot +) */}
        <button 
          onClick={onExtraClick}
          className={`flex flex-col items-center justify-center transition-all duration-300 ${activeTab === 'extra' ? 'text-blue-600 scale-110' : 'text-slate-400 hover:text-slate-600'}`}
        >
          <PlusCircle size={24} strokeWidth={2.5} className="text-green-500" />
          <span className="text-[10px] font-bold mt-1 uppercase tracking-wider">Slot +</span>
        </button>

        {/* Subtle highlight for active tab */}
        <div className="absolute inset-x-0 bottom-0 flex justify-around pointer-events-none">
           <div className="w-24 h-1 flex justify-center">
              {activeTab === 'shop' && <motion.div layoutId="nav-glow" className="w-8 h-1 bg-blue-500 rounded-t-full shadow-[0_-4px_12px_rgba(59,130,246,0.5)]" />}
           </div>
           <div className="w-24 h-1" />
           <div className="w-24 h-1 flex justify-center">
              {activeTab === 'extra' && <motion.div layoutId="nav-glow" className="w-8 h-1 bg-blue-500 rounded-t-full shadow-[0_-4px_12px_rgba(59,130,246,0.5)]" />}
           </div>
        </div>
      </div>
    </div>
  );
};
