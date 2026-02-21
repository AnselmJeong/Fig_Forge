# Project Setup
- [x] Initialize Electron + Vite + React + TypeScript project
- [x] Install dependencies (`ollama`, `lucide-react`, etc.)
- [ ] Configure IPC channels (Preload UI -> Main Process)

# Main Process (Backend)
- [ ] Implement Ollama Integration Service (`http://localhost:11434`)
  - [ ] `generatePrompt(paragraph)` using `qwen3.5:cloud`
  - [ ] `generateImage(prompt, {width, height, steps})` using `x/z-image-turbo`
  - [ ] Handle sequential looped generation for multiple images
- [ ] Implement File System functions
  - [ ] Expose native Save Dialog for downloading PNGs
- [ ] Expose services via IPC (`ipcMain.handle`)

# Renderer Process (UI Frontend)
- [ ] Setup CSS layout (Split Pane: Left / Right)
- [ ] Left Pane Component
  - [ ] Paragraph Input textarea
  - [ ] Generated Prompt textarea (editable)
  - [ ] "Generate Prompt" Action Button
  - [ ] "Update Images" Action Button (triggers generation from the text box)
- [ ] Right Pane Component
  - [ ] Image Result viewer with Tab control for multiple images
  - [ ] Image "Download/Save" Button overlay
  - [ ] Control Panel (Image Size, Steps, Image Count per batch)
- [ ] Integrate UI with IPC definitions

# State Management & Polish
- [ ] Manage application state (inputs, generated prompt, image history array)
- [ ] Configure sequential image loading states per tab
- [ ] Add loading indicators and error handling
- [ ] Apply UI aesthetics strictly following [design/code.html](file:///Volumes/Aquatope/_DEV_/FigForge/design/code.html) (Tailwind CSS, Inter font, specific layout)
