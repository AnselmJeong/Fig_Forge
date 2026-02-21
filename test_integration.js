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
    
    let base64 = genResponse.response;
    console.log("Generated length:", base64.length);
    console.log("Starts with:", base64.substring(0, 50));
    
    // clean up just in case
    base64 = base64.replace(/^data:image\/\w+;base64,/, "");
    
    console.log("sending vision request...");
    const response = await ollamaClient.generate({
      model: 'qwen3-vl:235b-cloud',
      prompt: 'describe image',
      images: [base64],
      stream: false,
    });
    console.log("SUCCESS VISION:", !!response);
  } catch(e) {
    console.error("ERROR:", e);
  }
}
run();
