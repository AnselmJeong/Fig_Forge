import ollama from 'ollama';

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
