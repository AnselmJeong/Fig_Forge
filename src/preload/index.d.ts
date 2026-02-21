import { ElectronAPI } from '@electron-toolkit/preload'

declare global {
  interface Window {
    electron: ElectronAPI
    api: {
      generatePrompt: (text: string, settings: any) => Promise<string>,
      generateImage: (prompt: string, config: {width: number, height: number, steps: number}, settings: any) => Promise<string>,
      generateIterativeImage: (
        paragraph: string, 
        prompt: string,
        config: {width: number, height: number, steps: number}, 
        options: {maxIterations: number, threshold: number},
        settings: any
      ) => Promise<string>,
      onGenerationProgress: (callback: (msg: string) => void) => void,
      saveImage: (base64: string) => Promise<boolean>,
      editImage: (imageBase64: string, editPrompt: string, settings: any) => Promise<string>,
    }
  }
}
