# Local Desktop FigForge implementation

A desktop application that mimics FigForge's two-step architecture, utilizing a local `ollama` backend for both prompt analysis and image generation.

## Proposed Architecture

- **Framework**: `electron-vite` (React + TypeScript) to scaffold the boilerplate for Electron applications quickly.
- **Styling**: Tailwind CSS, faithfully reproducing the layout, colors, and fonts provided in the user's [design/code.html](file:///Volumes/Aquatope/_DEV_/FigForge/design/code.html) file.

1. **Main Process (`src/main/`)**:
  - Handles window lifecycle and IPC handlers.
  - Implements the Ollama integration logic (invoking the `ollama` native npm module) connecting exclusively to `http://localhost:11434`.
  - Implements sequential calls `x/z-image-turbo` since batching is not natively handled by the model in a single request.
  - Implements logic to save generated base64 images directly to the user's filesystem as PNGs.

2. **Preload Script (`src/preload/`)**:
  - Safely exposes the Ollama generation endpoints (`window.electronAPI.generatePrompt`, `window.electronAPI.generateImage`) to the frontend renderer.
  - Exposes file save functionality (`window.electronAPI.saveImage`).

3. **Renderer Process (`src/renderer/`, React UI)**:
  - **Layout Model**: A split pane consisting of a Left and Right section.

  ### Left Pane Component
  - **Paragraph Input**: A large textarea where the user inputs the "academic paragraph".
  - **Prompt Output**: A textarea containing the generated prompt. It is editable.
  - **Generate Prompt Button**: Generates/Regenerates the image prompt from the paragraph.
  - **Update Images Button**: Triggers image generation _using the current content of the Prompt Output_. This allows the user to manually refine the text and repeatedly generate sets of images until satisfied.
  
  ### Right Pane Component
  - **Image Viewer**: Displays the generated image(s). Implements a Tab control interface (e.g., "Image 1", "Image 2", "Image 3") to easily view and compare multiple generated shots.
  - **Image Actions**: A "Download Image" button overlaid or placed near the currently viewed image to save it to disk.
  - **Control Dashboard**: Fixed at the bottom of the right pane. Contains:
    - **Image Size**: Dropdown (width/height dimensions).
    - **Steps**: Numeric input.
    - **Image Count**: Number of variations to create sequentially.

## Proposed Changes

### Configuration
#### [NEW] `package.json`
- Install dependencies: `ollama`, `react`, `react-dom`, `lucide-react`, `tailwindcss`, `postcss`, `autoprefixer`.

### Main Process (Backend)
#### [NEW] `src/main/services/ollamaService.ts`
- Functions to handle `generate` calls with `qwen3.5:cloud` for prompt elaboration to localhost.
- Functions to call `x/z-image-turbo` for image generation, passing `options: { width, height, steps }`. Iterates for `Image Count` times to generate multiple results sequentially.

#### [NEW] `src/main/index.ts`
- Setup IPC listeners:
  - `ipcMain.handle('generate-prompt', ...)`
  - `ipcMain.handle('generate-image', ...)` 
  - `ipcMain.handle('save-image', ...)` (triggers Electron Native Save Dialog)

### Frontend Layout Layer
#### [NEW] `src/renderer/src/App.tsx`
- The root layout component creating the Left/Right split structure, implementing the exact DOM structure and classes from [design/code.html](file:///Volumes/Aquatope/_DEV_/FigForge/design/code.html).
#### [NEW] `tailwind.config.js` & `src/renderer/src/index.css`
- Tailwind configuration loaded with colors `primary: "#1132d4"`, `background-light: "#f6f6f8"`, `background-dark: "#101322"`.

### UI Components
#### [NEW] `src/renderer/src/components/LeftPane.tsx`
- Manages inputs (`paragraphText`, `generatedPrompt`). 
- Contains the "Update Images" trigger.
#### [NEW] `src/renderer/src/components/RightPane.tsx`
- Manages generated images and configuration (`width/height`, `steps`, `batchCount`).
- Contains the Tab UI and "Download (Save)" button.

## Verification Plan

### Manual Verification
1. Run `npm run dev` to launch the Electron dashboard.
2. Provide a sample academic paragraph in the left pane.
3. Verify that pressing "Generate Prompt" fills the bottom-left prompt textarea with the output from `qwen3.5:cloud`.
4. Modify the prompt manually, then press "Update Images".
5. Verify it triggers sequential image generations based on the 'Image Count'.
6. Evaluate the tab interface to view all generated images.
7. Click the 'Download' button and verify the image saves as a PNG to the local desktop.
