import { app, shell, BrowserWindow, ipcMain, dialog } from 'electron'
import { join } from 'path'
import * as fs from 'fs'
import { electronApp, optimizer, is } from '@electron-toolkit/utils'
import icon from '../../resources/icon.png?asset'

function createWindow(): void {
  // Create the browser window.
  const mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    show: false,
    title: '',
    autoHideMenuBar: true,
    titleBarStyle: 'hiddenInset',
    ...(process.platform === 'linux' ? { icon } : {}),
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      sandbox: false
    }
  })

  mainWindow.on('ready-to-show', () => {
    mainWindow.show()
  })

  mainWindow.webContents.setWindowOpenHandler((details) => {
    shell.openExternal(details.url)
    return { action: 'deny' }
  })

  // HMR for renderer base on electron-vite cli.
  // Load the remote URL for development or the local html file for production.
  if (is.dev && process.env['ELECTRON_RENDERER_URL']) {
    mainWindow.loadURL(process.env['ELECTRON_RENDERER_URL'])
  } else {
    mainWindow.loadFile(join(__dirname, '../renderer/index.html'))
  }
}

// This method will be called when Electron has finished
// initialization and is ready to create browser windows.
// Some APIs can only be used after this event occurs.
app.whenReady().then(() => {
  // Set app user model id for windows
  electronApp.setAppUserModelId('com.electron')

  // Default open or close DevTools by F12 in development
  // and ignore CommandOrControl + R in production.
  // see https://github.com/alex8088/electron-toolkit/tree/master/packages/utils
  app.on('browser-window-created', (_, window) => {
    optimizer.watchWindowShortcuts(window)
  })

  // IPC handlers
  ipcMain.on('ping', () => console.log('pong'))
  
  // Ollama capabilities
  ipcMain.handle('generate-prompt', async (_, paragraph: string, settings: any) => {
    const { generatePrompt } = await import('./services/ollamaService')
    return await generatePrompt(paragraph, settings)
  })

  ipcMain.handle('generate-image', async (_, prompt: string, config: {width: number, height: number, steps: number}, settings: any) => {
    const { generateImage } = await import('./services/ollamaService')
    return await generateImage(prompt, config, settings)
  })

  ipcMain.handle('generate-iterative-image', async (event, paragraph: string, prompt: string, config: {width: number, height: number, steps: number}, options: {maxIterations: number, threshold: number}, settings: any) => {
    const { generateIterativeImage } = await import('./services/ollamaService')
    return await generateIterativeImage(
      paragraph,
      prompt,
      config,
      options,
      settings,
      (msg: string) => {
        // Send progress updates back to the renderer
        event.sender.send('generation-progress', msg)
      }
    )
  })

  ipcMain.handle('save-image', async (event, base64Data: string) => {
    const win = BrowserWindow.fromWebContents(event.sender)
    if (!win) return false

    const { canceled, filePath } = await dialog.showSaveDialog(win, {
      title: 'Save Generated Image Archive',
      defaultPath: app.getPath('desktop') + '/generated-image.zip',
      filters: [{ name: 'ZIP Archive', extensions: ['zip'] }]
    })

    if (canceled || !filePath) return false

    try {
      const { vectorize } = await import('@neplex/vectorizer')
      const JSZip = (await import('jszip')).default

      // Decode base64 to build the PNG Buffer
      const base64Image = base64Data.replace(/^data:image\/\w+;base64,/, "")
      const imageBuffer = Buffer.from(base64Image, 'base64')

      // Generate the SVG string from the PNG Buffer
      const svgString = await vectorize(imageBuffer, {
        colorMode: 0, // ColorMode.Color
        hierarchical: 0, // Hierarchical.Stacked
        mode: 2, // PathSimplifyMode.Spline
        filterSpeckle: 4,
        colorPrecision: 6,
        layerDifference: 16,
        cornerThreshold: 60,
        lengthThreshold: 4.0,
        maxIterations: 10,
        spliceThreshold: 45,
        pathPrecision: 8
      })

      // Bundle both files into a ZIP archive
      const zip = new JSZip()
      zip.file("image.png", imageBuffer)
      zip.file("image.svg", svgString)
      
      const zipBuffer = await zip.generateAsync({ type: "nodebuffer" })

      // Write ZIP file to disk
      fs.writeFileSync(filePath, zipBuffer)
      return true
    } catch (err) {
      console.error('Error saving or vectorizing image:', err)
      return false
    }
  })

  ipcMain.handle('edit-image', async (_, imageBase64: string, editPrompt: string, settings: any) => {
    const { editImage } = await import('./services/ollamaService')
    return await editImage(imageBase64, editPrompt, settings)
  })

  createWindow()

  app.on('activate', function () {
    // On macOS it's common to re-create a window in the app when the
    // dock icon is clicked and there are no other windows open.
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

// Quit when all windows are closed, except on macOS. There, it's common
// for applications and their menu bar to stay active until the user quits
// explicitly with Cmd + Q.
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
  }
})

// In this file you can include the rest of your app's specific main process
// code. You can also put them in separate files and require them here.
