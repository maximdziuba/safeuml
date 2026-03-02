import { useState, useEffect, useCallback } from 'react';
import Editor from '@monaco-editor/react';
import * as plantumlEncoder from 'plantuml-encoder';
import debounce from 'lodash.debounce';
import { 
  Loader2, 
  Image as ImageIcon, 
  Save, 
  FolderOpen, 
  Sun, 
  Moon, 
  Plus, 
  Minus,
  Download
} from 'lucide-react';
import { open, save } from '@tauri-apps/plugin-dialog';
import { readTextFile, writeTextFile } from '@tauri-apps/plugin-fs';
import "./App.css";

// Define basic PlantUML syntax highlighting
const registerPlantUML = (monaco: any) => {
  monaco.languages.register({ id: 'plantuml' });
  monaco.languages.setMonarchTokensProvider('plantuml', {
    tokenizer: {
      root: [
        [/^@?startuml|^@?enduml/, 'keyword'],
        [/^!include|^!define/, 'keyword'],
        [/\b(actor|participant|database|collections|queue|component|node|interface|cloud|storage|agent|stack|rectangle|card|boundary|control|entity)\b/, 'type'],
        [/\b(as|autonumber|title|footer|header|caption|legend)\b/, 'keyword'],
        [/'/, { token: 'comment', next: '@comment' }],
        [/"[^"]*"/, 'string'],
        [/[{}()\[\]]/, '@brackets'],
        [/[-><|.]+/, 'operator'],
      ],
      comment: [
        [/[^']+/, 'comment'],
        [/'/, 'comment', '@pop'],
      ],
    },
  });
};

const DEFAULT_CODE = `@startuml
title SafeUML Sample Architecture
actor User
node "Tauri App" {
  component [Monaco Editor] as Editor
  component [Rust Backend] as Backend
}
database "PlantUML Server" as Server

User -> Editor : Type Code
Editor -> Backend : Process
Backend -> Server : Request SVG
Server -> Editor : Render SVG
@enduml`;

function App() {
  const [code, setCode] = useState(DEFAULT_CODE);
  const [imgUrl, setImgUrl] = useState('');
  const [loading, setLoading] = useState(false);
  const [theme, setTheme] = useState<'light' | 'dark'>('dark');
  const [fontSize, setFontSize] = useState(14);
  const [filePath, setFilePath] = useState<string | null>(null);

  // Apply theme to document body
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  // Debounced update for the preview
  const updatePreview = useCallback(
    debounce((value: string) => {
      setLoading(true);
      const encoded = plantumlEncoder.encode(value);
      // PlantUML picoweb endpoint
      setImgUrl(`http://localhost:8080/svg/${encoded}`);
    }, 500),
    []
  );

  useEffect(() => {
    updatePreview(code);
  }, [code, updatePreview]);

  const handleEditorChange = (value: string | undefined) => {
    if (value !== undefined) setCode(value);
  };

  const handleOpenFile = async () => {
    try {
      const selected = await open({
        multiple: false,
        filters: [{
          name: 'PlantUML',
          extensions: ['puml', 'plantuml', 'txt']
        }]
      });
      if (selected && typeof selected === 'string') {
        const content = await readTextFile(selected);
        setCode(content);
        setFilePath(selected);
      }
    } catch (err) {
      console.error('Failed to open file:', err);
    }
  };

  const handleSaveFile = async () => {
    try {
      let targetPath = filePath;
      if (!targetPath) {
        targetPath = await save({
          filters: [{
            name: 'PlantUML',
            extensions: ['puml', 'plantuml', 'txt']
          }],
          defaultPath: 'diagram.puml'
        });
      }
      
      if (targetPath) {
        await writeTextFile(targetPath, code);
        setFilePath(targetPath);
      }
    } catch (err) {
      console.error('Failed to save file:', err);
    }
  };

  const handleExportSvg = () => {
    if (imgUrl) {
      const link = document.createElement('a');
      link.href = imgUrl;
      link.download = filePath ? filePath.replace(/\.[^/.]+$/, "") + ".svg" : "diagram.svg";
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
  };

  return (
    <div className="app-container">
      {/* Toolbar */}
      <header className="toolbar">
        <div className="toolbar-group">
          <span className="app-title">SafeUML</span>
          <button className="icon-button" onClick={handleOpenFile} title="Open File">
            <FolderOpen size={18} />
          </button>
          <button className="icon-button" onClick={handleSaveFile} title="Save File">
            <Save size={18} />
          </button>
          {filePath && (
            <span style={{ fontSize: '0.75rem', opacity: 0.6, marginLeft: '8px' }}>
              {filePath.split('/').pop()}
            </span>
          )}
        </div>

        <div className="toolbar-group">
          <button className="icon-button" onClick={() => setFontSize(s => Math.max(8, s - 1))} title="Decrease Font">
            <Minus size={18} />
          </button>
          <span className="font-size-display">{fontSize}</span>
          <button className="icon-button" onClick={() => setFontSize(s => Math.min(32, s + 1))} title="Increase Font">
            <Plus size={18} />
          </button>
          <div style={{ width: '12px' }} />
          <button className="icon-button" onClick={handleExportSvg} title="Download SVG">
            <Download size={18} />
          </button>
          <button className="icon-button" onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')} title="Toggle Theme">
            {theme === 'light' ? <Moon size={18} /> : <Sun size={18} />}
          </button>
        </div>
      </header>

      <main className="main-content">
        {/* Left: Editor */}
        <section className="editor-section">
          <Editor
            height="100%"
            defaultLanguage="plantuml"
            theme={theme === 'dark' ? 'vs-dark' : 'light'}
            value={code}
            onChange={handleEditorChange}
            beforeMount={registerPlantUML}
            options={{
              minimap: { enabled: false },
              fontSize: fontSize,
              automaticLayout: true,
              scrollBeyondLastLine: false,
              padding: { top: 16, bottom: 16 },
              lineNumbers: 'on',
              fontFamily: 'JetBrains Mono, Menlo, Monaco, Consolas, monospace',
              cursorBlinking: 'smooth',
              cursorSmoothCaretAnimation: 'on',
              smoothScrolling: true,
            }}
          />
        </section>

        {/* Right: Preview */}
        <section className="preview-section">
          {loading && (
            <div className="loading-indicator">
              <Loader2 className="animate-spin" size={24} />
            </div>
          )}
          
          {imgUrl ? (
            <img 
              src={imgUrl} 
              alt="UML Diagram" 
              onLoad={() => setLoading(false)}
              onError={() => setLoading(false)}
            />
          ) : (
            <div className="empty-state">
              <ImageIcon size={48} />
              <p>Type PlantUML code to render</p>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}

export default App;
