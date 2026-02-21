import { contextBridge } from 'electron'
import { electronAPI } from '@electron-toolkit/preload'

import { ipcRenderer } from 'electron'

// Custom APIs for renderer
const api = {
  generatePrompt: (text: string, settings: any) => ipcRenderer.invoke('generate-prompt', text, settings),
  generateImage: (prompt: string, config: {width: number, height: number, steps: number}, settings: any) => ipcRenderer.invoke('generate-image', prompt, config, settings),
  generateIterativeImage: (
    paragraph: string,
    prompt: string,
    config: {width: number, height: number, steps: number}, 
    options: {maxIterations: number, threshold: number},
    settings: any
  ) => ipcRenderer.invoke('generate-iterative-image', paragraph, prompt, config, options, settings),
  onGenerationProgress: (callback: (msg: string) => void) => {
    // Remove existing listener to prevent duplicate subscriptions
    ipcRenderer.removeAllListeners('generation-progress')
    ipcRenderer.on('generation-progress', (_event, msg) => callback(msg))
  },
  saveImage: (base64Data: string) => ipcRenderer.invoke('save-image', base64Data),
  editImage: (imageBase64: string, editPrompt: string, settings: any) => ipcRenderer.invoke('edit-image', imageBase64, editPrompt, settings)
}

// Use `contextBridge` APIs to expose Electron APIs to
// renderer only if context isolation is enabled, otherwise
// just add to the DOM global.
if (process.contextIsolated) {
  try {
    contextBridge.exposeInMainWorld('electron', electronAPI)
    contextBridge.exposeInMainWorld('api', api)
  } catch (error) {
    console.error(error)
  }
} else {
  // @ts-ignore (define in dts)
  window.electron = electronAPI
  // @ts-ignore (define in dts)
  window.api = api
}
