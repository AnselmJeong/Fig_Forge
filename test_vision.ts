import { Ollama } from 'ollama';

const ollamaClient = new Ollama({ host: 'http://127.0.0.1:11434' });

async function run() {
  try {
      // 1x1 white pixel png base64
    const base64Image = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+ip1sAAAAASUVORK5CYII=";
    console.log("sending vision request...");
    const response = await ollamaClient.generate({
      model: 'qwen3-vl:235b-cloud',
      prompt: 'describe image',
      images: [base64Image],
      stream: false,
    });
    console.log("SUCCESS");
  } catch(e) {
    console.error("ERROR:", e);
  }
}
run();
