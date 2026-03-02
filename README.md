# SafeUML

SafeUML is a local PlantUML editor built with Tauri, React, and Monaco Editor. It runs a local PlantUML server in the background to render your diagrams securely without sending data to a remote server (unless configured otherwise).

## Features

- **Live Preview**: As you type PlantUML code, the diagram is rendered in real-time.
- **Local Rendering**: Uses a bundled `plantuml.jar` running on port 8080.
- **Monaco Editor**: Provides a rich editing experience with syntax highlighting for PlantUML.
- **Modern UI**: Minimalistic design for a distraction-free experience.

## How it works

1. The application starts a background Java process using the bundled `plantuml.jar`.
2. This process runs in `-picoweb` mode on port `8080`.
3. The frontend (React) communicates with this local server to get the SVG representation of the PlantUML code.
4. When the app is closed, the background process is automatically terminated.

## Prerequisites

- **Java**: You need to have Java (JRE) installed on your system as it's required to run `plantuml.jar`.
- **Node.js**: Required for building and running the development environment.
- **Rust/Tauri**: Required for building the backend.

## Development

```bash
# Install dependencies
npm install

# Run the app in development mode
npm run tauri dev
```

## Future Enhancements

- Save/Open file support.
- Custom themes and font settings.
- Export as PNG/SVG.
- More robust error handling for the local server.
