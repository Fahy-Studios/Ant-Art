import React, { useState } from 'react';
import { Settings, Volume2, VolumeX, User, X, Heart, Coins, Plus, Play } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface StartScreenProps {
  onStart: () => void;
  onContentCreator: () => void;
  currentLevel: number;
  coins: number;
  hearts: number;
  onOpenShop: () => void;
}

export const StartScreen = ({ onStart, onContentCreator, currentLevel, coins, hearts, onOpenShop }: StartScreenProps) => {
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isSoundOn, setIsSoundOn] = useState(true);

  return (
    <div className="fixed inset-0 bg-[#eff6ff] text-slate-800 font-sans flex flex-col p-6 pb-24 select-none relative overflow-hidden">
      {/* Top Section */}
      <div className="w-full flex justify-between items-center z-10 gap-3">
        {/* Profile */}
        <div className="flex items-center gap-3 bg-white/80 backdrop-blur-md p-1.5 pr-5 rounded-full border border-white shadow-sm shrink-0">
          <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center text-blue-600 border-2 border-white shadow-sm overflow-hidden">
            <User size={24} />
          </div>
          <div className="flex flex-col">
            <span className="text-[10px] font-black text-blue-500/60 uppercase tracking-widest leading-none mb-0.5">Player</span>
            <span className="text-sm font-bold text-slate-800 leading-none">Ant Explorer</span>
          </div>
        </div>

        {/* Currencies */}
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-1">
          {/* Hearts */}
          <div className="flex items-center gap-2 bg-white/80 backdrop-blur-md p-1 pr-1.5 rounded-full border border-white shadow-sm">
            <div className="w-8 h-8 rounded-full bg-pink-100 flex items-center justify-center text-pink-500 border border-pink-200 shadow-sm">
              <Heart size={16} fill="currentColor" />
            </div>
            <span className="text-sm font-bold text-slate-700">{hearts}</span>
            <button className="w-6 h-6 bg-pink-500 rounded-full flex items-center justify-center text-white shadow-sm active:scale-90 transition-transform">
              <Plus size={14} strokeWidth={3} />
            </button>
          </div>

          {/* Coins */}
          <div className="flex items-center gap-2 bg-white/80 backdrop-blur-md p-1 pr-1.5 rounded-full border border-white shadow-sm">
            <div className="w-8 h-8 rounded-full bg-amber-100 flex items-center justify-center text-amber-500 border border-amber-200 shadow-sm">
              <Coins size={16} fill="currentColor" />
            </div>
            <span className="text-sm font-bold text-slate-700">{coins.toLocaleString()}</span>
            <button 
              onClick={onOpenShop}
              className="w-6 h-6 bg-amber-500 rounded-full flex items-center justify-center text-white shadow-sm active:scale-90 transition-transform"
            >
              <Plus size={14} strokeWidth={3} />
            </button>
          </div>
        </div>

        {/* Settings */}
        <button 
          onClick={() => setIsSettingsOpen(true)}
          className="w-12 h-12 bg-white rounded-2xl flex items-center justify-center shadow-sm border border-slate-100 text-slate-600 active:scale-95 transition-all shrink-0"
        >
          <Settings size={24} />
        </button>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col items-center justify-center">
        <motion.div 
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="text-center mb-12 relative"
        >
          <div className="absolute -top-12 left-1/2 -translate-x-1/2 w-24 h-24 bg-blue-400/10 rounded-full blur-2xl"></div>
          <h1 className="text-7xl font-black text-blue-900 drop-shadow-sm tracking-tighter mb-2 relative z-10">
            ANT<br/>
            <span className="text-pink-500">DROP</span>
          </h1>
          <div className="flex justify-center gap-1.5 mt-2">
            <div className="h-2 w-2 bg-pink-400 rounded-full"></div>
            <div className="h-2 w-12 bg-blue-400 rounded-full"></div>
            <div className="h-2 w-2 bg-pink-400 rounded-full"></div>
          </div>
        </motion.div>

        {/* Play Button Section - Centered and Dominant */}
        <div className="relative mb-12">
          <motion.div
            animate={{ 
              scale: [1, 1.05, 1],
              opacity: [0.5, 0.8, 0.5]
            }}
            transition={{ 
              duration: 3, 
              repeat: Infinity,
              ease: "easeInOut"
            }}
            className="absolute inset-0 bg-blue-500 blur-[30px] rounded-full"
          />
          
          <motion.button 
             onClick={onStart}
             whileHover={{ scale: 1.05 }}
             whileTap={{ scale: 0.95 }}
             className="relative w-48 h-48 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-full shadow-[0_15px_35px_-5px_rgba(59,130,246,0.5)] border-8 border-white flex flex-col items-center justify-center group overflow-hidden"
          >
            <div className="absolute inset-0 bg-white/20 opacity-0 group-hover:opacity-100 transition-opacity" />
            <Play size={64} fill="white" className="text-white ml-2 drop-shadow-md" />
            <span className="text-white font-black text-2xl tracking-widest mt-1 drop-shadow-md">PLAY</span>
          </motion.button>
          
          <div className="absolute -bottom-6 left-1/2 -translate-x-1/2 whitespace-nowrap">
             <span className="text-blue-600 font-black text-sm uppercase tracking-[0.3em] bg-blue-50 px-4 py-1 rounded-full border border-blue-100 shadow-sm">
                Level {currentLevel}
             </span>
          </div>
        </div>

        <div className="flex flex-col gap-4 w-full max-w-[200px]">
          <button 
             onClick={onContentCreator}
             className="group relative bg-white hover:bg-slate-50 py-3 rounded-2xl font-black text-sm shadow-[0_4px_0_0_#e2e8f0] border border-slate-100 transition-all active:shadow-none active:translate-y-[4px] text-slate-600 flex items-center justify-center gap-2 overflow-hidden"
          >
            <span className="relative z-10 uppercase tracking-[0.1em]">Level Creator</span>
          </button>
        </div>
      </div>

      {/* Settings Panel Overlay */}
      <AnimatePresence>
        {isSettingsOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-6">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsSettingsOpen(false)}
              className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
            />
            
            <motion.div 
              initial={{ scale: 0.9, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 20 }}
              className="relative w-full max-w-xs bg-white rounded-[3rem] shadow-2xl p-8 overflow-hidden"
            >
              <div className="flex justify-between items-center mb-10">
                <h2 className="text-3xl font-black text-slate-900 tracking-tight">Settings</h2>
                <button 
                  onClick={() => setIsSettingsOpen(false)}
                  className="w-12 h-12 bg-slate-100 rounded-full flex items-center justify-center text-slate-500 hover:bg-slate-200 transition-colors"
                >
                  <X size={24} />
                </button>
              </div>

              <div className="space-y-6">
                <div className="flex items-center justify-between bg-slate-50 p-5 rounded-[2rem] border border-slate-100">
                  <div className="flex items-center gap-4">
                    <div className={`w-12 h-12 rounded-2xl flex items-center justify-center transition-colors ${isSoundOn ? 'bg-blue-500 text-white shadow-lg shadow-blue-200' : 'bg-slate-200 text-slate-500'}`}>
                      {isSoundOn ? <Volume2 size={24} /> : <VolumeX size={24} />}
                    </div>
                    <div>
                      <p className="font-black text-slate-900 leading-none mb-1">Sound</p>
                      <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">{isSoundOn ? 'Enabled' : 'Disabled'}</p>
                    </div>
                  </div>
                  
                  <button 
                    onClick={() => setIsSoundOn(!isSoundOn)}
                    className={`w-16 h-9 rounded-full transition-colors relative p-1 ${isSoundOn ? 'bg-blue-500' : 'bg-slate-300'}`}
                  >
                    <motion.div 
                      animate={{ x: isSoundOn ? 28 : 0 }}
                      className="w-7 h-7 bg-white rounded-full shadow-md"
                    />
                  </button>
                </div>
              </div>

              <button 
                onClick={() => setIsSettingsOpen(false)}
                className="w-full mt-12 bg-slate-900 text-white py-5 rounded-[1.5rem] font-black text-lg shadow-lg hover:bg-slate-800 active:scale-95 transition-all"
              >
                GOT IT!
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Decorative background elements */}
      <div className="absolute -bottom-32 -left-32 w-80 h-80 bg-pink-200/30 rounded-full blur-3xl pointer-events-none"></div>
      <div className="absolute top-1/2 -right-32 w-80 h-80 bg-blue-200/30 rounded-full blur-3xl pointer-events-none -translate-y-1/2"></div>
    </div>
  );
};
