const fs = require('fs');
let content = fs.readFileSync('src/components/ContentCreator.tsx', 'utf8');

const importReplacement = `import { Trash2 } from 'lucide-react';
import { generateLevel } from '../generator';`;
content = content.replace(`import { generateLevel } from '../generator';`, importReplacement);

const methodStr = `
  const handleDeleteLevel = async (index: number) => {
    if (!window.confirm(\`Are you sure you want to delete Level \${index + 1}?\`)) {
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
`;

content = content.replace(`  const handleAutoColor = () => {`, methodStr + `\n  const handleAutoColor = () => {`);

const existingButtons = `                {levels.map((_, idx) => (
                    <button 
                       key={idx}
                       onClick={() => loadLevel(idx)}
                       className="text-left px-4 py-3 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-xl transition-colors font-medium"
                    >
                        Level {idx + 1}
                    </button>
                ))}`;

const newButtons = `                {levels.map((_, idx) => (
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
                ))}`;

content = content.replace(existingButtons, newButtons);

const saveButtons = `            <button 
               onClick={handleSaveLevel} 
               disabled={isSaving}
               className={\`\${isSaving ? 'bg-slate-400' : 'bg-green-500 hover:bg-green-600'} text-white font-bold py-3 px-8 rounded-xl shadow-sm flex items-center gap-2\`}
            >
                <span>{isSaving ? 'Saving...' : (editingIndex !== null ? 'Update Level' : 'Save as New Level')}</span>
            </button>`;

const newSaveButtons = `            <div className="flex gap-4">
                <button 
                   onClick={handleSaveLevel} 
                   disabled={isSaving}
                   className={\`\${isSaving ? 'bg-slate-400' : 'bg-green-500 hover:bg-green-600'} text-white font-bold py-3 px-8 rounded-xl shadow-sm flex items-center gap-2\`}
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
            </div>`;

content = content.replace(saveButtons, newSaveButtons);

fs.writeFileSync('src/components/ContentCreator.tsx', content, 'utf8');
