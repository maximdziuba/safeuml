import { useState, useEffect, useCallback } from 'react';
import Editor from '@monaco-editor/react';
import * as plantumlEncoder from 'plantuml-encoder';
import debounce from 'lodash.debounce';
import { Loader2, Image as ImageIcon } from 'lucide-react';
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
    if (value) setCode(value);
  };

  return (
    <div style={{ display: 'flex', height: '100vh', width: '100vw', overflow: 'hidden' }}>
      {/* Left: Editor */}
      <div style={{ flex: 1, borderRight: '1px solid #333' }}>
        <Editor
          height="100%"
          defaultLanguage="plantuml"
          theme="vs-dark"
          value={code}
          onChange={handleEditorChange}
          beforeMount={registerPlantUML}
          options={{
            minimap: { enabled: false },
            fontSize: 14,
            automaticLayout: true,
          }}
        />
      </div>

      {/* Right: Preview */}
      <div style={{ 
        flex: 1, 
        backgroundColor: '#f5f5f5', 
        display: 'flex', 
        flexDirection: 'column',
        alignItems: 'center', 
        justifyContent: 'center',
        padding: '20px',
        position: 'relative',
        overflow: 'auto'
      }}>
        {loading && (
          <div style={{ position: 'absolute', top: 10, right: 10 }}>
            <Loader2 className="animate-spin" size={20} color="#333" />
          </div>
        )}
        
        {imgUrl ? (
          <img 
            src={imgUrl} 
            alt="UML Diagram" 
            onLoad={() => setLoading(false)}
            onError={() => setLoading(false)}
            style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain' }}
          />
        ) : (
          <div style={{ color: '#888', textAlign: 'center' }}>
            <ImageIcon size={48} />
            <p>Enter PlantUML code to see preview</p>
          </div>
        )}
      </div>
    </div>
  );
}

export default App;
