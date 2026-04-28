import React, { useState, useEffect, useRef } from 'react';
import { Level } from '../types';
import { Trash2 } from 'lucide-react';
import { generateLevel } from '../generator';
import { LEVEL_GRIDS, COLOR_MAP } from '../levels';

interface ContentCreatorProps {
  onBack: () => void;
}

export const ContentCreator = ({ onBack }: ContentCreatorProps) => {
  const [rows, setRows] = useState(10);
  const [cols, setCols] = useState(10);
  const [levelDifficulty, setLevelDifficulty] = useState(1);
  const [grid, setGrid] = useState<string[][]>([]);
  const [selectedColor, setSelectedColor] = useState('#4ade80');
  const [showLevel, setShowLevel] = useState(false);
  const [levels, setLevels] = useState<string[][][]>([]);
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [uploadedQueues, setUploadedQueues] = useState<any>(null);
  
  const colors = ['#4ade80', '#f472b6', '#fbbf24', '#60a5fa', '#a855f7', ''];
  // We exclude the empty color (index 5) for random drawing
  const randomColors = colors.slice(0, 5);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    // Parse LEVEL_GRIDS to raw color arrays
    const parsedLevels = LEVEL_GRIDS.map(levelItem => {
      if (Array.isArray(levelItem)) {
        return levelItem.map(rowStr => {
          return rowStr.split(' ').map(char => COLOR_MAP[char] || '');
        });
      } else if (levelItem && levelItem.gridColors) {
        const reverseColorMap: Record<string, string> = {
            "R": "#ef4444", "red": "#ef4444",
            "B": "#3b82f6", "blue": "#3b82f6",
            "G": "#10b981", "green": "#10b981",
            "Y": "#fbbf24", "yellow": "#fbbf24",
            "P": "#a855f7", "purple": "#a855f7",
            "apricot": "#f472b6" 
        };
        return levelItem.gridColors.map((row: string[]) => {
          return row.map((char: string) => {
            if (!char || char === '0' || char === 'BLANK' || char === '') return '';
            return reverseColorMap[char] || COLOR_MAP[char] || '#4ade80';
          });
        });
      }
      return [];
    }).filter(level => level.length > 0);
    setLevels(parsedLevels);
  }, []);

  
  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const json = JSON.parse(e.target?.result as string) as import('../types').Level;
        
        if (!json.rows || !json.cols || !json.gridColors) {
          alert('Invalid level JSON: missing rows, cols, or gridColors');
          return;
        }

        setRows(json.rows);
        setCols(json.cols);
        if (json.queues) {
            setUploadedQueues(json.queues);
        } else {
            setUploadedQueues(null);
        }

        // Map imported colors to the creator's hex format
        const newGrid = Array(json.rows).fill(null).map(() => Array(json.cols).fill(''));
        
        const reverseColorMap: Record<string, string> = {
            "R": "#ef4444", "red": "#ef4444",
            "B": "#3b82f6", "blue": "#3b82f6",
            "G": "#10b981", "green": "#10b981",
            "Y": "#fbbf24", "yellow": "#fbbf24",
            "P": "#a855f7", "purple": "#a855f7",
            "apricot": "#f472b6" 
        };

        for(let r=0; r<json.rows; r++) {
            for(let c=0; c<json.cols; c++) {
                let cell = json.gridColors[r][c];
                if (!cell || cell === '0' || cell === 'BLANK' || cell === '') {
                    newGrid[r][c] = '';
                } else {
                    newGrid[r][c] = reverseColorMap[cell] || '#4ade80';
                }
            }
        }

        setGrid(newGrid);
        setEditingIndex(null);
        setShowLevel(true);
      } catch (err) {
        console.error('Error parsing JSON:', err);
        alert('Failed to parse JSON file');
      }
    };
    reader.readAsText(file);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const initGrid = () => {
    const newGrid = Array(rows).fill(null).map(() => Array(cols).fill(''));
    setGrid(newGrid);
    setEditingIndex(null);
    setUploadedQueues(null);
    setShowLevel(true);
  };

  const loadLevel = (index: number) => {
    const levelToLoad = levels[index];
    setRows(levelToLoad.length);
    setCols(levelToLoad[0].length);
    setGrid(levelToLoad);
    setEditingIndex(index);
    setShowLevel(true);
  };

  const handleTileClick = (r: number, c: number) => {
    const newGrid = [...grid];
    newGrid[r] = [...newGrid[r]];
    newGrid[r][c] = selectedColor;
    setGrid(newGrid);
  };
  
  // Helper to get a random subset of colors between min and max size
  const getRandomSubset = (min: number, max: number) => {
      const numColors = Math.floor(Math.random() * (max - min + 1)) + min;
      const shuffled = [...randomColors].sort(() => 0.5 - Math.random());
      return shuffled.slice(0, numColors);
  };


  const handleDeleteLevel = async (index: number) => {
    if (!window.confirm(`Are you sure you want to delete Level ${index + 1}?`)) {
      return;
    }
    
    try {
        const response = await fetch('/api/delete-level', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ index })
        });

        const data = await response.json();
        
        if (data.success) {
            alert('Level deleted successfully!');
            setLevels(levels.filter((_, i) => i !== index));
            if (editingIndex === index) {
                setShowLevel(false);
                setEditingIndex(null);
            }
        } else {
            console.error('Delete failed:', data.error);
            alert('Failed to delete level. Check console for details.');
        }
    } catch(err) {
        console.error('Network error while deleting:', err);
        alert('Network error while deleting level.');
    }
  };

  const handleAutoColor = () => {
    const patterns = ['checkerboard', 'stripes', 'random', 'diamond', 'smile'];
    const pattern = patterns[Math.floor(Math.random() * patterns.length)];
    const newGrid = Array(rows).fill(null).map(() => Array(cols).fill(''));

    // We use a subset of 3 to 5 colors (since we only have 5 valid colors total)
    const subsetColors = getRandomSubset(3, 5);

    if (pattern === 'checkerboard') {
        for(let r=0; r<rows; r++) {
            for(let c=0; c<cols; c++) {
                // Modulo by subset length to cycle through the colors
                newGrid[r][c] = subsetColors[(r+c) % subsetColors.length];
            }
        }
    } else if (pattern === 'stripes') {
        for(let r=0; r<rows; r++) {
            for(let c=0; c<cols; c++) {
                newGrid[r][c] = subsetColors[r % subsetColors.length];
            }
        }
    } else if (pattern === 'diamond') {
        const cx = Math.floor(cols/2);
        const cy = Math.floor(rows/2);
        const maxDist = Math.min(cx, cy);
        for(let r=0; r<rows; r++) {
            for(let c=0; c<cols; c++) {
                const dist = Math.abs(r-cy) + Math.abs(c-cx);
                if (dist <= maxDist) {
                    newGrid[r][c] = subsetColors[dist % subsetColors.length];
                }
            }
        }
    } else if (pattern === 'smile' && rows >= 8 && cols >= 8) {
        // Eyes and mouth with first color, background with other colors
        const fg = subsetColors[0];
        
        // Background noise
        for(let r=0; r<rows; r++) {
            for(let c=0; c<cols; c++) {
                if (Math.random() > 0.5) {
                    const bgIdx = Math.floor(Math.random() * (subsetColors.length - 1)) + 1;
                    newGrid[r][c] = subsetColors[bgIdx];
                }
            }
        }

        // Eyes
        newGrid[2][2] = fg; newGrid[2][3] = fg;
        newGrid[3][2] = fg; newGrid[3][3] = fg;

        newGrid[2][cols-3] = fg; newGrid[2][cols-4] = fg;
        newGrid[3][cols-3] = fg; newGrid[3][cols-4] = fg;
        
        // Mouth
        for(let c=2; c<=cols-3; c++) {
            newGrid[rows-3][c] = fg;
        }
        newGrid[rows-4][1] = fg;
        newGrid[rows-4][cols-2] = fg;
    } else {
        // Random
        for(let r=0; r<rows; r++) {
            for(let c=0; c<cols; c++) {
                if (Math.random() > 0.3) {
                     newGrid[r][c] = subsetColors[Math.floor(Math.random() * subsetColors.length)];
                }
            }
        }
    }

    setGrid(newGrid);
  };

  const handleSaveLevel = async () => {
    setIsSaving(true);
    // Reverse lookup map to convert hex back to char for levels.ts
    const usedColors = new Set<string>();
    grid.forEach(row => row.forEach(c => {
        if(c !== '') usedColors.add(c);
    }));
    
    const charMap = new Map<string, string>();
    const chars = ['R', 'B', 'G', 'Y', 'P'];
    let idx = 0;
    usedColors.forEach(color => {
        charMap.set(color, chars[idx % chars.length]);
        idx++;
    });
    
    const formattedGrid = grid.map(row => {
        return row.map(color => color === '' ? '0' : charMap.get(color)).join(' ');
    });
    
    try {
        const response = await fetch('/api/save-level', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                level: formattedGrid,
                index: editingIndex,
                queues: uploadedQueues
            })
        });

        const data = await response.json();
        
        if (data.success) {
            alert('Level saved successfully to src/levels.ts! You may need to refresh the page to see changes.');
        } else {
            console.error('Save failed:', data.error);
            alert('Failed to save level. Check console for details.');
        }
    } catch(err) {
        console.error('Network error while saving:', err);
        alert('Network error while saving level. Check console for details.');
    } finally {
        setIsSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#eff6ff] text-slate-800 font-sans p-4 flex flex-col items-center">
      <header className="w-full max-w-2xl flex justify-between items-center mb-6 mt-2">
         <button onClick={() => showLevel ? setShowLevel(false) : onBack()} className="w-20 h-10 bg-white rounded-full flex items-center justify-center shadow-sm text-slate-600 hover:bg-slate-50 transition-colors">
            {showLevel ? 'Cancel' : 'Back'}
         </button>
         <h1 className="text-xl font-black text-slate-800 tracking-tight">Content Creator</h1>
         <div className="w-20 h-10" />
      </header>

      {!showLevel ? (
        <div className="w-full max-w-md flex flex-col gap-6">
          <div className="bg-white p-6 rounded-2xl shadow-sm flex flex-col gap-4">
            <h2 className="text-lg font-bold">New Level</h2>
            
            <div className="flex gap-4">
              <div className="flex-1">
                <label className="block text-sm font-medium mb-1">Rows</label>
                <input type="number" value={rows} onChange={e => setRows(Number(e.target.value))} className="w-full border rounded p-2" min={1} max={20} />
              </div>
              
              <div className="flex-1">
                <label className="block text-sm font-medium mb-1">Cols</label>
                <input type="number" value={cols} onChange={e => setCols(Number(e.target.value))} className="w-full border rounded p-2" min={1} max={20} />
              </div>
            </div>

            <div>
               <label className="block text-sm font-medium mb-1">Difficulty (Queue complexity)</label>
               <input type="number" value={levelDifficulty} onChange={e => setLevelDifficulty(Number(e.target.value))} className="w-full border rounded p-2" min={1} max={100} />
            </div>

            <div className="flex gap-4 mt-2">
              <button onClick={initGrid} className="flex-1 bg-blue-500 hover:bg-blue-600 text-white font-bold py-3 px-4 rounded-xl transition-colors">
                Create Empty Grid
              </button>
              
              <button onClick={() => fileInputRef.current?.click()} className="flex-1 bg-indigo-500 hover:bg-indigo-600 text-white font-bold py-3 px-4 rounded-xl transition-colors">
                Upload JSON
              </button>
              <input 
                 type="file" 
                 accept=".json" 
                 ref={fileInputRef} 
                 onChange={handleFileUpload} 
                 className="hidden" 
              />
            </div>
          </div>
          
          <div className="bg-white p-6 rounded-2xl shadow-sm flex flex-col gap-4">
             <h2 className="text-lg font-bold">Edit Existing Level</h2>
             <div className="flex flex-col gap-2">
                {levels.map((_, idx) => (
                    <div key={idx} className="flex gap-2">
                        <button 
                           onClick={() => loadLevel(idx)}
                           className="flex-1 text-left px-4 py-3 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-xl transition-colors font-medium"
                        >
                            Level {idx + 1}
                        </button>
                        <button 
                            onClick={(e) => { e.stopPropagation(); handleDeleteLevel(idx); }}
                            className="px-4 py-3 bg-red-50 hover:bg-red-100 text-red-500 border border-red-200 rounded-xl transition-colors flex items-center justify-center"
                            title="Delete Level"
                        >
                            <Trash2 size={20} />
                        </button>
                    </div>
                ))}
             </div>
          </div>
        </div>
      ) : (
        <div className="flex flex-col items-center gap-6">
            <div className="flex gap-2 p-2 bg-white rounded-xl shadow-sm items-center flex-wrap justify-center max-w-md">
                {colors.map((c, i) => (
                    <button 
                        key={i} 
                        onClick={() => setSelectedColor(c)}
                        className={`w-8 h-8 rounded-full border-2 ${selectedColor === c ? 'border-black' : 'border-transparent'}`}
                        style={{ backgroundColor: c || '#e2e8f0' }}
                        title={c === '' ? 'Eraser' : 'Color'}
                    />
                ))}
                <div className="w-px h-8 bg-slate-200 mx-2 hidden sm:block" />
                <button 
                    onClick={handleAutoColor}
                    className="bg-indigo-100 hover:bg-indigo-200 text-indigo-700 text-sm font-bold py-2 px-4 rounded-lg border border-indigo-200 transition-colors"
                >
                    Auto Color
                </button>
            </div>

            <div 
               className="bg-white p-4 rounded-xl shadow-sm overflow-auto max-w-full"
               style={{ 
                   display: 'grid', 
                   gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`,
                   gap: '4px' 
               }}
            >
                {grid.map((row, r) => (
                    row.map((color, c) => (
                        <div 
                           key={`${r}-${c}`}
                           onClick={() => handleTileClick(r, c)}
                           className="w-8 h-8 sm:w-10 sm:h-10 rounded-md cursor-pointer border border-gray-100 hover:opacity-80 transition-opacity"
                           style={{ backgroundColor: color || '#dbeafe' }}
                        />
                    ))
                ))}
            </div>
            
            <div className="flex gap-4">
                <button 
                   onClick={handleSaveLevel} 
                   disabled={isSaving}
                   className={`${isSaving ? 'bg-slate-400' : 'bg-green-500 hover:bg-green-600'} text-white font-bold py-3 px-8 rounded-xl shadow-sm flex items-center gap-2`}
                >
                    <span>{isSaving ? 'Saving...' : (editingIndex !== null ? 'Update Level' : 'Save as New Level')}</span>
                </button>
                {editingIndex !== null && (
                    <button 
                       onClick={() => handleDeleteLevel(editingIndex)}
                       className="bg-red-500 hover:bg-red-600 text-white font-bold py-3 px-8 rounded-xl shadow-sm flex items-center gap-2"
                    >
                        <span>Delete Level</span>
                    </button>
                )}
            </div>
            <p className="text-sm text-slate-500 text-center max-w-xs">
                {editingIndex !== null ? `This will update Level ${editingIndex + 1} in src/levels.ts.` : 'This will append a new level to src/levels.ts.'}
            </p>
        </div>
      )}
    </div>
  );
};
