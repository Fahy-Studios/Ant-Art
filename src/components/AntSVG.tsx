import React, { useMemo } from 'react';
import { adjustColor } from '../utils';

interface AntSVGProps {
  isIdle?: boolean;
  color: string;
  digit: number;
  className?: string;
  scale?: number;
  rotation?: number;
  isHidden?: boolean;
}

export const AntSVG = ({ color, digit, className = "", scale = 1, rotation = 0, isIdle = false, isHidden = false }: AntSVGProps) => {
    const idleDuration = useMemo(() => 0.7 + Math.random() * 0.6, []);
    
    // Use neutral colors if hidden
    const displayColor = isHidden ? '#cbd5e1' : color;
    const darkColor = adjustColor(displayColor, -30); 
    const outlineColor = "#111827"; 
    const lightColor = adjustColor(displayColor, 50);

    return (
        <div className={`relative flex items-center justify-center ${className}`} style={{ transform: `scale(${scale}) rotate(${rotation}deg)`, transformOrigin: 'center' }}>
            <svg width="46" height="60" viewBox="0 0 100 120" xmlns="http://www.w3.org/2000/svg" style={{filter: 'drop-shadow(0px 3px 2px rgba(0,0,0,0.2))', animation: isIdle ? `idle ${idleDuration}s ease-in-out infinite alternate` : 'none'}}>
                <ellipse cx="50" cy="82" rx="35" ry="32" fill={displayColor} stroke={outlineColor} strokeWidth="4"/>
                <path d="M 20 80 Q 50 95 80 80" stroke={darkColor} strokeWidth="3" fill="none" strokeLinecap="round"/>
                <path d="M 25 96 Q 50 108 75 96" stroke={darkColor} strokeWidth="3" fill="none" strokeLinecap="round"/>
                <ellipse cx="50" cy="65" rx="22" ry="12" fill={lightColor} opacity="0.6"/>
                <ellipse cx="50" cy="35" rx="30" ry="26" fill={displayColor} stroke={outlineColor} strokeWidth="4"/>
                <ellipse cx="50" cy="22" rx="16" ry="8" fill={lightColor} opacity="0.6"/>
            </svg>
            <div className="absolute inset-0 flex items-center justify-center z-10" style={{ transform: `rotate(${-rotation}deg)`, top: '4px' }}>
                <span className="text-white font-black text-[26px] drop-shadow-[0_2px_1px_rgba(0,0,0,0.4)]" style={{ WebkitTextStroke: '2px black', letterSpacing: '-1px' }}>
                    {isHidden ? '?' : digit}
                </span>
            </div>
        </div>
    );
};
