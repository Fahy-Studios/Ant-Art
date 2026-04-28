const fs = require('fs');
let creatorPath = 'src/components/ContentCreator.tsx';
let code = fs.readFileSync(creatorPath, 'utf-8');

// Add queues state
const addQueueRegex = /const \[isSaving, setIsSaving\] = useState\(false\);/;
code = code.replace(addQueueRegex, `const [isSaving, setIsSaving] = useState(false);\n  const [uploadedQueues, setUploadedQueues] = useState<any>(null);`);

// Reset queues on new level
const initGridRegex = /const initGrid = \(\) => \{[\s\S]*?setShowLevel\(true\);\n  \};/;
code = code.replace(initGridRegex, `const initGrid = () => {
    const newGrid = Array(rows).fill(null).map(() => Array(cols).fill(''));
    setGrid(newGrid);
    setEditingIndex(null);
    setUploadedQueues(null);
    setShowLevel(true);
  };`);

// Append upload logic inside handleFileUpload
const uploadLogic = `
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
`;

const fileUploadRefRegex = /const handleFileUpload = \(event: React.ChangeEvent<HTMLInputElement>\) => \{[\s\S]*?if \(fileInputRef\.current\) fileInputRef\.current\.value = '';\n  \};/;
code = code.replace(fileUploadRefRegex, uploadLogic.trim());

// Pass queues to save backend
const apiBodyRegex = /level: formattedGrid,\n                index: editingIndex/;
code = code.replace(apiBodyRegex, `level: formattedGrid,
                index: editingIndex,
                queues: uploadedQueues`);

fs.writeFileSync(creatorPath, code);
