const { Ollama } = require('ollama');
const ollamaClient = new Ollama({ host: 'http://127.0.0.1:11434' });

async function run() {
  try {
    console.log("sending image gen request...");
    const genResponse = await ollamaClient.generate({
      model: 'x/z-image-turbo',
      prompt: 'a small red ball',
      stream: false,
      width: 512,
      height: 512,
      steps: 20
    });
    
    console.log("Raw Response Keys:", Object.keys(genResponse));
    console.log("response text:", genResponse.response);
    console.log("images array length:", genResponse.images ? genResponse.images.length : 'none');
  } catch(e) {
    console.error("ERROR:", e);
  }
}
run();
