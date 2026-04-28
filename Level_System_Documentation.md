# Level Import/Export System Documentation

## Overview
This system allows for the importing and exporting of game levels using JSON format. The system focuses on standardizing level structures containing properties such as grid size, tile configurations, properties of queued entities (e.g., ants/blobs), and their respective states.

## Data Structure
The core structure representing a level is defined as the `LevelData` schema.

```typescript
export interface Blob {
  id?: string;
  color: string;
  digit: number;
  isHidden?: boolean;
}

export interface LevelData {
  id: number;
  rows: number;
  cols: number;
  queues: Blob[][];
  gridColors?: string[][]; // "0" represents a neutral/empty tile
}
```

### JSON Example
An example representing a 5x5 grid with some tiles set and some queued blobs:

```json
{
  "id": 1,
  "rows": 5,
  "cols": 5,
  "queues": [
    [
      { "id": "b1", "color": "red", "digit": 3, "isHidden": false },
      { "id": "b2", "color": "blue", "digit": 2, "isHidden": false }
    ],
    [
      { "id": "b3", "color": "green", "digit": 1, "isHidden": true }
    ]
  ],
  "gridColors": [
    ["0", "0", "0", "0", "0"],
    ["0", "red", "red", "0", "0"],
    ["0", "red", "blue", "0", "0"],
    ["0", "0", "0", "green", "0"],
    ["0", "0", "0", "0", "0"]
  ]
}
```

## Functions and Implementation (C# / Unity)

Here is a typical implementation suitable for Unity (C#) using standard `UnityEngine` and `System.IO` namespaces. It handles serialization cleanly and includes validation to deal with broken or missing JSON structures safely.

```csharp
using UnityEngine;
using System.IO;
using System.Collections.Generic;
using System;

[Serializable]
public class BlobData
{
    public string id;
    public string color;
    public int digit;
    public bool isHidden;
}

[Serializable]
public class LevelData
{
    public int id;
    public int rows;
    public int cols;
    // Unity's built-in JsonUtility doesn't natively serialize 2D arrays or nested lists perfectly 
    // without custom wrapper classes. For a robust solution you'd usually use JSON.NET (Newtonsoft).
    // The structure below assumes Newtonsoft.Json is used for serialization.
    public List<List<BlobData>> queues;
    public List<List<string>> gridColors;
}

public static class LevelImportExportManager
{
    /// <summary>
    /// Exports a LevelData object to a JSON file at the specified path.
    /// </summary>
    public static void ExportLevel(LevelData level, string filePath)
    {
        try
        {
            // Assuming Newtonsoft.Json is present in the project (usually standard in modern Unity).
            string jsonString = Newtonsoft.Json.JsonConvert.SerializeObject(level, Newtonsoft.Json.Formatting.Indented);
            File.WriteAllText(filePath, jsonString);
            Debug.Log($"Level exported successfully to {filePath}");
        }
        catch (Exception ex)
        {
            Debug.LogError($"Failed to export level: {ex.Message}");
        }
    }

    /// <summary>
    /// Imports a LevelData object from a specified JSON file path.
    /// </summary>
    public static LevelData ImportLevel(string filePath)
    {
        if (!File.Exists(filePath))
        {
            Debug.LogError($"Level file not found at: {filePath}");
            return null;
        }

        try
        {
            string jsonString = File.ReadAllText(filePath);
            LevelData level = Newtonsoft.Json.JsonConvert.DeserializeObject<LevelData>(jsonString);
            
            // Validation
            if (level == null || level.rows <= 0 || level.cols <= 0)
            {
                Debug.LogError("Invalid level data imported.");
                return null;
            }

            Debug.Log($"Level imported successfully from {filePath}");
            return level;
        }
        catch (Exception ex)
        {
            Debug.LogError($"Failed to import level: {ex.Message}");
            return null;
        }
    }
}
```

## How to Use the Functions
You can use the functions directly in any manager script in your Unity game:

**Exporting a Level:**
```csharp
LevelData myLevel = new LevelData 
{ 
    id = 1, 
    rows = 5, 
    cols = 5,
    queues = new List<List<BlobData>>(), // initialize with data
    gridColors = new List<List<string>>() // initialize with data
};

string path = Path.Combine(Application.persistentDataPath, "level_1.json");
LevelImportExportManager.ExportLevel(myLevel, path);
```

**Importing a Level:**
```csharp
string path = Path.Combine(Application.persistentDataPath, "level_1.json");
LevelData loadedLevel = LevelImportExportManager.ImportLevel(path);

if (loadedLevel != null)
{
    // Use the loadedLevel data to generate the grid
    Debug.Log($"Loaded Level ID: {loadedLevel.id}");
}
```

## Limitations and Notes
- **Serialization Library**: The C# code example relies on `Newtonsoft.Json` because Unity's built-in `JsonUtility` does not natively support serializing multi-dimensional arrays or nested lists (like `List<List<BlobData>>` or `List<List<string>>`). Ensure you have Newtonsoft's JSON.NET installed via the Unity Package Manager.
- **Data Validation**: Ensure to write comprehensive validation in the import function depending on your game's rules (e.g., matching the `gridColors` dimensions to the specified `rows` and `cols` properties).
- **Security**: Be careful when loading JSON files from untrusted sources, as the data directly influences game instantiation. Sanitize or validate indices carefully.
