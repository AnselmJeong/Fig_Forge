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
    
    let base64 = genResponse.image || genResponse.response;
    // Clean data uri prefix if any
    base64 = base64.replace(/^data:image\/\w+;base64,/, "");

    console.log("sending vision request...");
    const response = await ollamaClient.generate({
      model: 'qwen3-vl:235b-cloud',
      prompt: 'describe image',
      images: [base64],
      stream: false,
    });
    console.log("SUCCESS VISION:", response.response.substring(0, 100));
  } catch(e) {
    console.error("ERROR:", e);
  }
}
run();
