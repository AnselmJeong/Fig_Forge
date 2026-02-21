import { useState } from 'react'

function App(): React.JSX.Element {
  const [paragraph, setParagraph] = useState('')
  const [prompt, setPrompt] = useState('')
  const [isGeneratingPrompt, setIsGeneratingPrompt] = useState(false)

  const [images, setImages] = useState<string[]>([])
  const [activeTab, setActiveTab] = useState(0)
  const [isGeneratingImages, setIsGeneratingImages] = useState(false)
  const [generationProgress, setGenerationProgress] = useState('')

  const [editPrompt, setEditPrompt] = useState('')
  const [isEditingImage, setIsEditingImage] = useState(false)

  const [config, setConfig] = useState({
    width: 1280,
    height: 768,
    steps: 50,
    count: 3,
    maxIterations: 0,
    threshold: 80
  })

  // Settings
  const [showSettings, setShowSettings] = useState(false)
  const [settings, setSettings] = useState({
    promptModel: 'qwen3.5:cloud',
    visionModel: 'qwen3-vl:235b-cloud',
    imageProvider: 'ollama', // 'ollama' | 'nano-banana'
    imageModel: 'x/z-image-turbo',
    nanoBananaApiKey: '',
  })

  // Handlers
  const handleGeneratePrompt = async () => {
    if (!paragraph.trim()) return
    setIsGeneratingPrompt(true)
    try {
      const generated = await window.api.generatePrompt(paragraph, settings)
      setPrompt(generated)
    } catch (err) {
      console.error(err)
      alert("Failed to generate prompt. Ensure Ollama is running.")
    } finally {
      setIsGeneratingPrompt(false)
    }
  }

  const handleGenerateImages = async () => {
    // If we have a prompt directly, use that. If not, we still need a paragraph to generate one.
    if (!prompt.trim() && !paragraph.trim()) {
      alert("Please generate a prompt first or enter an academic paragraph.");
      return;
    }
    
    // Warn if trying to evaluate without a paragraph
    if (config.maxIterations > 0 && !paragraph.trim()) {
      alert("Evaluation (Max QA Iterations > 0) requires an original Academic Paragraph to compare against. Please provide a paragraph or set Max Iterations to 0.");
      return;
    }

    setIsGeneratingImages(true)
    setImages([])
    setActiveTab(0)
    
    // Subscribe to progress updates
    window.api.onGenerationProgress((msg) => {
      setGenerationProgress(msg)
    });

    try {
      const newImages: string[] = []
      for (let i = 0; i < config.count; i++) {
        setGenerationProgress(`Starting Image ${i + 1} of ${config.count}...`)
        
        const base64 = await window.api.generateIterativeImage(
          paragraph,
          prompt, // Pass the current prompt from the UI text area
          { width: config.width, height: config.height, steps: config.steps },
          { maxIterations: config.maxIterations, threshold: config.threshold },
          settings
        )
        
        newImages.push(`data:image/png;base64,${base64}`)
        setImages([...newImages])
        setActiveTab(i)
      }
    } catch (err) {
      console.error(err)
      alert("Failed to generate image. Check local models.")
    } finally {
      setIsGeneratingImages(false)
      setGenerationProgress('')
    }
  }

  const handleEditImage = async () => {
    if (!editPrompt.trim() || images.length === 0) return
    if (settings.imageProvider !== 'nano-banana') {
      alert("Image editing is currently only supported with Nano-Banana.")
      return
    }
    
    setIsEditingImage(true)
    setGenerationProgress("Editing image...")
    
    try {
      const currentImage = images[activeTab]
      const base64 = await window.api.editImage(currentImage, editPrompt, settings)
      
      const newImage = `data:image/png;base64,${base64}`
      setImages([...images, newImage])
      setActiveTab(images.length) // Focus the newly added image tab
      setEditPrompt('') // Clear the prompt after success
    } catch (err: any) {
      console.error(err)
      alert(`Failed to edit image: ${err.message || 'Unknown error'}`)
    } finally {
      setIsEditingImage(false)
      setGenerationProgress('')
    }
  }

  const handleSaveImage = async () => {
    if (images.length === 0) return
    const success = await window.api.saveImage(images[activeTab])
    if (success) {
      console.log("Saved!")
    }
  }

  return (
    <div className="bg-background-light dark:bg-background-dark text-slate-900 dark:text-slate-100 h-screen overflow-hidden flex flex-col">
      {/* Top Navigation Bar / Electron Title Bar */}
      <header className="flex items-center justify-between bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 px-4 py-2 select-none app-region-drag">
        <div className="flex items-center gap-3 pl-16">
          <div className="text-primary">
            <span className="material-symbols-outlined text-2xl">auto_awesome</span>
          </div>
          <h1 className="text-sm font-bold tracking-tight">Academic Image Gen</h1>
        </div>
        <div className="flex items-center gap-6 app-region-no-drag pr-2">
          <nav className="flex items-center gap-4">
            <button onClick={() => setShowSettings(true)} className="text-xs font-medium hover:text-primary transition-colors flex items-center gap-1">
              <span className="material-symbols-outlined text-[14px]">settings</span> Settings
            </button>
          </nav>
        </div>
      </header>

      {/* Settings Modal */}
      {showSettings && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm app-region-no-drag">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-2xl w-full max-w-md p-6 flex flex-col gap-5">
            <div className="flex justify-between items-center">
              <h2 className="text-lg font-bold flex items-center gap-2">
                <span className="material-symbols-outlined text-primary">settings</span> Settings
              </h2>
              <button onClick={() => setShowSettings(false)} className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200">
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            
            <div className="flex flex-col gap-4 text-sm font-medium">
              <div className="flex flex-col gap-1.5">
                <label className="text-slate-500 uppercase text-[10px] tracking-widest font-bold">Prompt Generate Model (Ollama)</label>
                <input 
                  type="text" 
                  value={settings.promptModel} 
                  onChange={e => setSettings({...settings, promptModel: e.target.value})}
                  className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 outline-none focus:border-primary" 
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-slate-500 uppercase text-[10px] tracking-widest font-bold">Vision Model (Ollama)</label>
                <input 
                  type="text" 
                  value={settings.visionModel} 
                  onChange={e => setSettings({...settings, visionModel: e.target.value})}
                  className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 outline-none focus:border-primary" 
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-slate-500 uppercase text-[10px] tracking-widest font-bold">Image Generation Provider</label>
                <select 
                  value={settings.imageProvider} 
                  onChange={e => setSettings({...settings, imageProvider: e.target.value})}
                  className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 outline-none focus:border-primary"
                >
                  <option value="ollama">Ollama (Local)</option>
                  <option value="nano-banana">Nano-Banana API</option>
                </select>
              </div>

              {settings.imageProvider === 'ollama' && (
                <div className="flex flex-col gap-1.5">
                  <label className="text-slate-500 uppercase text-[10px] tracking-widest font-bold">Image Model</label>
                  <input 
                    type="text" 
                    value={settings.imageModel} 
                    onChange={e => setSettings({...settings, imageModel: e.target.value})}
                    placeholder="e.g. x/z-image-turbo"
                    className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 outline-none focus:border-primary" 
                  />
                </div>
              )}

              {settings.imageProvider === 'nano-banana' && (
                <div className="flex flex-col gap-1.5">
                  <label className="text-slate-500 uppercase text-[10px] tracking-widest font-bold">Nano-Banana API Key</label>
                  <input 
                    type="password" 
                    value={settings.nanoBananaApiKey} 
                    onChange={e => setSettings({...settings, nanoBananaApiKey: e.target.value})}
                    placeholder="Enter API Key"
                    className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 outline-none focus:border-primary" 
                  />
                </div>
              )}
            </div>

            <div className="mt-2 flex justify-end">
              <button onClick={() => setShowSettings(false)} className="px-5 py-2 bg-primary text-white rounded-lg font-bold hover:bg-primary/90 transition-colors">
                Done
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Workspace */}
      <main className="flex-1 flex overflow-hidden">
        {/* Left Pane: Input & Refinement */}
        <section className="w-2/5 flex flex-col border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          {/* Top Section: Academic Paragraph Input */}
          <div className="flex-1 flex flex-col p-6 min-h-0">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-primary">description</span>
                <h2 className="text-lg font-semibold">Academic Paragraph Input</h2>
              </div>
              <button onClick={() => setParagraph('')} className="text-xs flex items-center gap-1 text-slate-500 hover:text-primary">
                <span className="material-symbols-outlined text-sm">delete</span> Clear
              </button>
            </div>
            <div className="flex-1 relative group">
              <textarea 
                value={paragraph}
                onChange={(e) => setParagraph(e.target.value)}
                className="w-full h-full p-4 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/50 focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none resize-none text-sm leading-relaxed transition-all" 
                placeholder="Paste your research snippet, abstract, or complex academic paragraph here. The AI will analyze the core concepts to generate a visual representation..."
              />
            </div>
            <div className="mt-4 flex justify-end">
              <button 
                onClick={handleGeneratePrompt}
                disabled={isGeneratingPrompt || !paragraph.trim()}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-700 disabled:opacity-50 text-white rounded-lg font-medium text-sm flex items-center gap-2 transition-colors">
                {isGeneratingPrompt ? <span className="material-symbols-outlined text-sm animate-spin">sync</span> : <span className="material-symbols-outlined text-sm">psychology</span>}
                {isGeneratingPrompt ? "Analyzing..." : "Generate Prompt"}
              </button>
            </div>
          </div>
          
          {/* Divider */}
          <div className="h-px bg-slate-200 dark:border-slate-800 mx-6"></div>
          
          {/* Bottom Section: Generated Image Prompt */}
          <div className="h-1/3 flex flex-col p-6 min-h-0">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-primary">auto_fix_high</span>
                <h2 className="text-lg font-semibold">Generated Image Prompt</h2>
              </div>
              <div className="flex gap-2">
                <button 
                  onClick={() => navigator.clipboard.writeText(prompt)}
                  className="p-1.5 bg-slate-100 dark:bg-slate-800 rounded hover:text-primary transition-colors">
                  <span className="material-symbols-outlined text-sm">content_copy</span>
                </button>
                <button 
                  onClick={handleGeneratePrompt}
                  className="p-1.5 bg-slate-100 dark:bg-slate-800 rounded hover:text-primary transition-colors">
                  <span className="material-symbols-outlined text-sm">refresh</span>
                </button>
              </div>
            </div>
            <div className="flex-1">
              <textarea 
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                className="w-full h-full p-4 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-800 dark:text-slate-300 text-sm font-mono italic resize-none outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary" 
                placeholder="Your generated visual prompt will appear here. You can manually edit it before generating images."
              />
            </div>
          </div>
        </section>

        {/* Right Pane: Output & Controls */}
        <section className="w-3/5 flex flex-col bg-background-light dark:bg-background-dark">
          {/* Top Section: Image Display & Tabs */}
          <div className="flex-1 flex flex-col p-6 min-h-0 overflow-hidden">
            <div className="flex items-center justify-between mb-4">
              <div className="flex bg-slate-100 dark:bg-slate-800/50 p-1 rounded-full border border-slate-200 dark:border-slate-700 min-h-[36px]">
                {images.map((_img, i) => (
                  <button 
                    key={i}
                    onClick={() => setActiveTab(i)}
                    className={`px-5 py-1.5 text-xs font-bold rounded-full transition-all ${activeTab === i ? 'bg-primary text-white shadow-md' : 'font-semibold text-slate-500 hover:text-primary'}`}>
                    Image {i + 1}
                  </button>
                ))}
              </div>
              <div className="flex gap-2">
                <button 
                  onClick={handleSaveImage}
                  disabled={images.length === 0}
                  className="flex items-center gap-2 px-3 py-1.5 bg-white disabled:opacity-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors">
                  <span className="material-symbols-outlined text-sm">download</span> Save ZIP
                </button>
              </div>
            </div>
            
            <div className="flex-1 flex items-center justify-center bg-white dark:bg-slate-900 rounded-xl border-2 border-dashed border-slate-200 dark:border-slate-800 overflow-hidden relative group">
              {/* Image Placeholder */}
              {images.length > 0 && activeTab < images.length ? (
                <img alt="Generated visual" className="w-full h-full object-contain opacity-100 transition-opacity duration-300" src={images[activeTab]}/>
              ) : (
                <div className="text-slate-400 flex flex-col items-center gap-2">
                  <span className="material-symbols-outlined text-4xl opacity-50">image</span>
                  <span className="text-sm">No images generated</span>
                </div>
              )}
              
              {/* Loading Overlay */}
              {(isGeneratingImages || isEditingImage) && (
                <div className="absolute inset-0 bg-white/60 dark:bg-slate-900/80 backdrop-blur-sm flex flex-col items-center justify-center">
                  <div className="w-12 h-12 border-4 border-primary/20 border-t-primary rounded-full animate-spin"></div>
                  <p className="mt-4 text-sm font-medium">{generationProgress || 'Processing...'}</p>
                </div>
              )}
            </div>

            {/* Edit Image Container */}
            <div className="mt-4 flex gap-2">
              <input 
                type="text" 
                value={editPrompt}
                onChange={e => setEditPrompt(e.target.value)}
                disabled={images.length === 0 || settings.imageProvider !== 'nano-banana' || isEditingImage}
                placeholder={settings.imageProvider === 'nano-banana' ? "Refine this image (e.g., 'Change the background to blue')" : "Editing only supported with Nano-Banana"}
                className="flex-1 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm outline-none focus:border-primary disabled:opacity-50"
              />
              <button 
                onClick={handleEditImage}
                disabled={!editPrompt.trim() || images.length === 0 || settings.imageProvider !== 'nano-banana' || isEditingImage}
                className="flex items-center gap-2 px-4 py-2 bg-slate-800 text-white rounded-lg text-sm font-bold hover:bg-slate-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed">
                <span className="material-symbols-outlined text-sm">edit</span> Edit Image
              </button>
            </div>
          </div>

          {/* Bottom Section: Generation Controls */}
          <div className="h-auto bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 p-4">
            <div className="flex items-center gap-2 mb-3">
              <span className="material-symbols-outlined text-primary text-xl">tune</span>
              <h2 className="text-md font-bold text-slate-800 dark:text-slate-100 uppercase tracking-tight">Generation Controls</h2>
            </div>
            
            <div className="grid grid-cols-3 gap-x-6 gap-y-4">
              {/* Image Size Width */}
              <div className="space-y-2">
                <div className="flex justify-between items-center">
                  <label className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Width</label>
                  <span className="text-[11px] font-mono font-bold text-primary bg-primary/5 px-2 py-0.5 rounded">{config.width}px</span>
                </div>
                <input 
                  value={config.width}
                  onChange={(e) => setConfig({...config, width: parseInt(e.target.value)})}
                  className="w-full h-1.5 bg-slate-100 dark:bg-slate-700 rounded-full appearance-none cursor-pointer accent-primary" 
                  max="2048" min="512" step="64" type="range" 
                />
                <div className="flex justify-between text-[9px] font-medium text-slate-400 uppercase">
                  <span>512px</span>
                  <span>2048px</span>
                </div>
              </div>
              
              {/* Image Size Height */}
              <div className="space-y-2">
                <div className="flex justify-between items-center">
                  <label className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Height</label>
                  <span className="text-[11px] font-mono font-bold text-primary bg-primary/5 px-2 py-0.5 rounded">{config.height}px</span>
                </div>
                <input 
                  value={config.height}
                  onChange={(e) => setConfig({...config, height: parseInt(e.target.value)})}
                  className="w-full h-1.5 bg-slate-100 dark:bg-slate-700 rounded-full appearance-none cursor-pointer accent-primary" 
                  max="2048" min="512" step="64" type="range" 
                />
                <div className="flex justify-between text-[9px] font-medium text-slate-400 uppercase">
                  <span>512px</span>
                  <span>2048px</span>
                </div>
              </div>

              {/* Inference Steps */}
              <div className="space-y-2">
                <div className="flex justify-between items-center">
                  <label className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Inference Steps</label>
                  <span className="text-[11px] font-mono font-bold text-primary bg-primary/5 px-2 py-0.5 rounded">{config.steps}</span>
                </div>
                <input 
                  value={config.steps}
                  onChange={(e) => setConfig({...config, steps: parseInt(e.target.value)})}
                  className="w-full h-1.5 bg-slate-100 dark:bg-slate-700 rounded-full appearance-none cursor-pointer accent-primary" 
                  max="150" min="20" type="range" 
                />
                <div className="flex justify-between text-[9px] font-medium text-slate-400 uppercase">
                  <span>20 steps</span>
                  <span>150 steps</span>
                </div>
              </div>

              {/* Batch Count */}
              <div className="space-y-2">
                <label className="text-[10px] font-bold uppercase tracking-widest text-slate-400 block">Number of Images</label>
                <div className="flex items-center gap-3">
                  <input 
                    value={config.count}
                    onChange={(e) => setConfig({...config, count: parseInt(e.target.value)})}
                    className="w-20 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm font-bold focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all shadow-sm" 
                    type="number" 
                    min="1" max="10"
                  />
                  <p className="text-[10px] text-slate-400 leading-tight italic">Variations parameter.</p>
                </div>
              </div>

              {/* Quality Threshold */}
              <div className="space-y-2">
                <div className="flex justify-between items-center">
                  <label className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Quality Threshold</label>
                  <span className="text-[11px] font-mono font-bold text-primary bg-primary/5 px-2 py-0.5 rounded">{config.threshold} / 100</span>
                </div>
                <input 
                  value={config.threshold}
                  onChange={(e) => setConfig({...config, threshold: parseInt(e.target.value)})}
                  className="w-full h-1.5 bg-slate-100 dark:bg-slate-700 rounded-full appearance-none cursor-pointer accent-primary" 
                  max="100" min="50" step="5" type="range" 
                />
                <div className="flex justify-between text-[9px] font-medium text-slate-400 uppercase">
                  <span>50</span>
                  <span>100</span>
                </div>
              </div>

              {/* Max Iterations */}
              <div className="space-y-2">
                <div className="flex justify-between items-center">
                  <label className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Max QA Iterations</label>
                  <span className="text-[11px] font-mono font-bold text-primary bg-primary/5 px-2 py-0.5 rounded">{config.maxIterations}x</span>
                </div>
                <input 
                  value={config.maxIterations}
                  onChange={(e) => setConfig({...config, maxIterations: parseInt(e.target.value)})}
                  className="w-full h-1.5 bg-slate-100 dark:bg-slate-700 rounded-full appearance-none cursor-pointer accent-primary" 
                  max="3" min="0" step="1" type="range" 
                />
                <div className="flex justify-between text-[9px] font-medium text-slate-400 uppercase">
                  <span>0</span>
                  <span>3</span>
                </div>
              </div>
              
              {/* Generate Button */}
              <div className="flex items-end col-span-3 mt-2">
                <button 
                  onClick={handleGenerateImages}
                  disabled={isGeneratingImages || (!paragraph.trim() && !prompt.trim())}
                  className="w-full py-3 bg-primary hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-xl font-bold flex items-center justify-center gap-3 shadow-xl shadow-primary/30 transition-all hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.98]">
                  <span className="material-symbols-outlined text-xl">rocket_launch</span>
                  <span className="uppercase tracking-wider text-sm">{config.maxIterations > 0 ? "Generate Evaluated Assets" : "Generate Images"}</span>
                </button>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Status Bar */}
      <footer className="bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 px-4 py-1.5 flex justify-between items-center text-[10px] font-medium text-slate-500">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-1.5">
             <span className="material-symbols-outlined text-[12px]">psychology</span>
            <span>Prompt: {settings.promptModel}</span>
          </div>
          <div className="flex items-center gap-1.5">
             <span className="material-symbols-outlined text-[12px]">visibility</span>
            <span>Vision: {settings.visionModel}</span>
          </div>
          <div className="flex items-center gap-1.5 pl-2 border-l border-slate-200 dark:border-slate-700">
            <span className="material-symbols-outlined text-[12px]">image</span>
            <span>Image: {settings.imageModel} ({settings.imageProvider === 'ollama' ? 'Local' : 'NanoBanana'})</span>
          </div>
        </div>
        <div className="flex items-center gap-4">
          <span className="flex items-center gap-1 uppercase tracking-tighter">
            <span className="material-symbols-outlined text-[12px]">speed</span> Ready
          </span>
        </div>
      </footer>
    </div>
  )
}

export default App
