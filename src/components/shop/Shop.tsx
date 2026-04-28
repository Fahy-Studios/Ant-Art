import React from 'react';
import shopData from './shopData.json';
import { ArrowLeft, Settings, Plus, Coins } from 'lucide-react';
import { motion } from 'framer-motion';

interface ShopProps {
  onBack: () => void;
  coins: number;
  setCoins: (coins: number | ((prev: number) => number)) => void;
}

export const Shop: React.FC<ShopProps> = ({ onBack, coins, setCoins }) => {

  const handlePurchase = (amount: number, type: 'pack' | 'bundle', id: string) => {
    // In a real app, this would trigger an IAP flow
    // For now, we mock it by adding coins directly
    setCoins(prev => prev + amount);
    
    // Create a little visual feedback
    const btn = document.getElementById(`btn-${id}`);
    if (btn) {
      btn.classList.add('scale-95', 'brightness-90');
      setTimeout(() => {
        btn.classList.remove('scale-95', 'brightness-90');
      }, 150);
    }
  };

  return (
    <div className="fixed inset-0 bg-[#eff6ff] text-slate-800 font-sans flex flex-col items-center select-none overflow-hidden touch-manipulation z-50">
      {/* Top Bar */}
      <header className="w-full max-w-md flex justify-between items-center p-4 bg-white/80 backdrop-blur-md shadow-sm z-10 shrink-0">
        <div className="flex items-center gap-3">
            <button 
                onClick={onBack} 
                className="w-10 h-10 bg-slate-100 rounded-full flex items-center justify-center text-slate-600 hover:bg-slate-200 transition-colors"
            >
                <ArrowLeft size={20} />
            </button>
            <div className="w-10 h-10 bg-blue-100 rounded-full border-2 border-white shadow-sm overflow-hidden flex items-center justify-center">
                <span className="text-xl">🧑‍🚀</span>
            </div>
        </div>

        <div className="flex gap-2 h-9">
            {/* Lives */}
            <div className="bg-red-50 rounded-full flex items-center px-2 pr-3 border border-red-100 shadow-sm">
                <span className="text-red-500 mr-1 text-lg">❤️</span>
                <span className="font-black text-red-600 text-sm">MAX</span>
            </div>
            {/* Coins */}
            <div className="bg-amber-50 rounded-full flex items-center px-2 pr-3 border border-amber-100 shadow-sm relative">
                <span className="text-amber-500 mr-1 text-lg">🪙</span>
                <span className="font-black text-amber-600 text-sm">{coins.toLocaleString()}</span>
                <button className="absolute -right-2 top-1/2 -translate-y-1/2 w-6 h-6 bg-green-500 rounded-full flex items-center justify-center border-2 border-white text-white shadow-sm">
                    <Plus size={14} strokeWidth={3} />
                </button>
            </div>
        </div>

        <button className="w-10 h-10 bg-slate-100 rounded-full flex items-center justify-center text-slate-600 hover:bg-slate-200 transition-colors">
            <Settings size={20} />
        </button>
      </header>

      {/* Main Content (Scrollable) */}
      <div className="w-full max-w-md flex-1 overflow-y-auto no-scrollbar p-4 pb-24">
        
        {/* Bundles Section */}
        <section className="mb-8">
            <div className="flex items-center gap-2 mb-4">
                <h2 className="text-xl font-black text-slate-800">Special Offers</h2>
                <div className="h-px flex-1 bg-slate-200"></div>
            </div>

            <div className="flex flex-col gap-4">
                {shopData.bundles.map((bundle) => {
                    const themeColors = {
                        blue: 'bg-gradient-to-br from-blue-400 to-blue-600',
                        purple: 'bg-gradient-to-br from-purple-400 to-purple-600',
                        gold: 'bg-gradient-to-br from-amber-400 to-amber-600',
                    }[bundle.theme] || 'bg-gradient-to-br from-slate-400 to-slate-600';

                    return (
                        <motion.div 
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            key={bundle.id} 
                            className={`relative rounded-3xl p-1 shadow-lg ${bundle.isBestOffer ? 'ring-4 ring-amber-300 ring-offset-2 ring-offset-[#eff6ff]' : ''}`}
                        >
                            {bundle.isBestOffer && (
                                <div className="absolute -top-3 -right-3 bg-red-500 text-white text-[10px] font-black px-3 py-1 rounded-full shadow-md z-10 transform rotate-12 border-2 border-white">
                                    BEST VALUE
                                </div>
                            )}
                            <div className={`${themeColors} rounded-[1.35rem] p-4 text-white`}>
                                <div className="flex justify-between items-start mb-4">
                                    <div>
                                        <h3 className="font-black text-2xl drop-shadow-sm">{bundle.name}</h3>
                                        <div className="flex items-center gap-1 mt-1 bg-black/20 rounded-full px-3 py-1 w-max">
                                            <span className="text-xl">🪙</span>
                                            <span className="font-black text-lg">{bundle.coins.toLocaleString()}</span>
                                        </div>
                                    </div>
                                    <div className="bg-white/20 rounded-xl p-2 flex flex-col items-center">
                                        <span className="text-2xl drop-shadow-md">❤️</span>
                                        <span className="text-xs font-black bg-white text-red-500 rounded-full px-2 py-0.5 mt-1">
                                            {bundle.unlimitedLivesHours}h ∞
                                        </span>
                                    </div>
                                </div>

                                <div className="bg-white/10 rounded-xl p-3 mb-4 flex justify-around">
                                    {bundle.boosters.add > 0 && (
                                        <div className="flex flex-col items-center">
                                            <div className="w-10 h-10 bg-white rounded-lg flex items-center justify-center text-green-500 shadow-sm relative">
                                                <Plus size={24} strokeWidth={3} />
                                                <span className="absolute -bottom-2 -right-2 bg-slate-800 text-white text-[10px] font-black w-5 h-5 flex items-center justify-center rounded-full border border-white">
                                                    x{bundle.boosters.add}
                                                </span>
                                            </div>
                                        </div>
                                    )}
                                    {bundle.boosters.hand > 0 && (
                                        <div className="flex flex-col items-center">
                                            <div className="w-10 h-10 bg-white rounded-lg flex items-center justify-center text-yellow-500 shadow-sm relative">
                                                <span className="text-xl">🤚</span>
                                                <span className="absolute -bottom-2 -right-2 bg-slate-800 text-white text-[10px] font-black w-5 h-5 flex items-center justify-center rounded-full border border-white">
                                                    x{bundle.boosters.hand}
                                                </span>
                                            </div>
                                        </div>
                                    )}
                                    {bundle.boosters.shuffle > 0 && (
                                        <div className="flex flex-col items-center">
                                            <div className="w-10 h-10 bg-white rounded-lg flex items-center justify-center text-blue-500 shadow-sm relative">
                                                <span className="text-xl">🔀</span>
                                                <span className="absolute -bottom-2 -right-2 bg-slate-800 text-white text-[10px] font-black w-5 h-5 flex items-center justify-center rounded-full border border-white">
                                                    x{bundle.boosters.shuffle}
                                                </span>
                                            </div>
                                        </div>
                                    )}
                                     {bundle.boosters.special > 0 && (
                                        <div className="flex flex-col items-center">
                                            <div className="w-10 h-10 bg-white rounded-lg flex items-center justify-center text-purple-500 shadow-sm relative">
                                                <span className="text-xl">⭐</span>
                                                <span className="absolute -bottom-2 -right-2 bg-slate-800 text-white text-[10px] font-black w-5 h-5 flex items-center justify-center rounded-full border border-white">
                                                    x{bundle.boosters.special}
                                                </span>
                                            </div>
                                        </div>
                                    )}
                                </div>

                                <button 
                                    id={`btn-${bundle.id}`}
                                    onClick={() => handlePurchase(bundle.coins, 'bundle', bundle.id)}
                                    className="w-full bg-green-400 hover:bg-green-500 text-white font-black py-3 rounded-xl shadow-[0_4px_0_0_rgba(21,128,61,1)] active:shadow-[0_0px_0_0_rgba(21,128,61,1)] active:translate-y-1 transition-all text-lg border-2 border-green-300"
                                >
                                    {bundle.price.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 3 })} JOD
                                </button>
                            </div>
                        </motion.div>
                    );
                })}
            </div>
        </section>

        {/* Coins Section */}
        <section>
            <div className="flex items-center gap-2 mb-4">
                <h2 className="text-xl font-black text-slate-800">Coins</h2>
                <div className="h-px flex-1 bg-slate-200"></div>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:gap-4">
                {shopData.coinPacks.map((pack) => (
                    <motion.div 
                        initial={{ opacity: 0, scale: 0.9 }}
                        animate={{ opacity: 1, scale: 1 }}
                        key={pack.id} 
                        className="bg-white rounded-2xl p-4 shadow-sm border border-slate-100 flex flex-col items-center text-center"
                    >
                        <div className="text-4xl mb-2 drop-shadow-md transform hover:scale-110 transition-transform">
                            {pack.icon}
                        </div>
                        <h4 className="font-black text-amber-500 text-lg mb-3">
                            {pack.amount.toLocaleString()}
                        </h4>
                        <button 
                            id={`btn-${pack.id}`}
                            onClick={() => handlePurchase(pack.amount, 'pack', pack.id)}
                            className="w-full bg-blue-500 hover:bg-blue-600 text-white font-black py-2 rounded-xl shadow-[0_4px_0_0_rgba(30,58,138,0.5)] active:shadow-[0_0px_0_0_rgba(30,58,138,0.5)] active:translate-y-1 transition-all border border-blue-400"
                        >
                            {pack.price.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 3 })} JOD
                        </button>
                    </motion.div>
                ))}
            </div>
        </section>

      </div>
    </div>
  );
};
