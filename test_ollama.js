const { Ollama } = require('ollama');
const ollama = new Ollama({ host: 'http://127.0.0.1:11434' });

async function run() {
  try {
    const res = await ollama.generate({
      model: 'qwen3.5:cloud',
      prompt: 'hello',
      stream: false
    });
    console.log("SUCCESS:", res);
  } catch(e) {
    console.error("ERROR:", e);
  }
}
run();
