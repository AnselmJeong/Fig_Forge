import { Ollama } from 'ollama';

const ollamaClient = new Ollama({ host: 'http://127.0.0.1:11434' });

export async function generatePrompt(paragraph: string, settings?: any): Promise<string> {
  try {
    const response = await ollamaClient.generate({
      model: settings?.promptModel || 'qwen3.5:cloud',
      prompt: `Based on the academic paragraph below, produce ONE image-generation prompt for a paper-style schematic figure (NOT a photo, NOT cinematic).

Hard style constraints:
	•	2D flat vector infographic / journal figure style (BioRender-like).
	•	Plain white background, lots of whitespace, grid alignment.
	•	Simple shapes and icons only (circles, rounded rectangles, arrows, minimal pictograms).
	•	No photorealism, no 3D render, no volumetric lighting, no glow/neon, no textures, no film grain, no depth-of-field, no complex shading. (At most: very subtle single drop shadow.)

Layout constraints:
	•	Use a clean multi-panel or multi-column figure with thin dividers (like a textbook/journal figure).
	•	Build a left-to-right or top-to-bottom causal flow with 3–6 labeled modules connected by arrows.
	•	Add short arrow labels (1–2 words) for relationships (e.g., “increases”, “decreases”, “mediates”, “moderates”).
	•	Include a small legend/key and a short title + subtitle.

Color and typography:
	•	Minimal color palette: grayscale + 1–2 accent colors (e.g., blue and orange), high contrast, colorblind-safe.
	•	Sans-serif font, concise labels (max 3–4 words per module), no long sentences.

Content extraction rules:
	•	Convert the paragraph into: Inputs/Context → Mechanism/Process → Intermediate factors → Outcomes/Implications → (optional) Feedback/Evaluation.
	•	If the paragraph mentions specific entities (brain regions, molecules, symptoms, behaviors, datasets, models, interventions), represent them as labeled nodes/icons rather than detailed realistic drawings.
	•	Prefer conceptual clarity over biological/anatomical detail.

Negative constraints (strict):
	•	Do not generate a realistic scene, people, lab photos, or detailed anatomy.
	•	Do not use “cinematic”, “hyper-realistic”, “medical 3D illustration”, “Octane/Unreal render”, “dramatic lighting”.
	•	Avoid clutter; keep it readable at a glance.

Output:
Return ONLY the final image prompt as a single paragraph. No headings, no bullet points, no explanation.

[USER INPUT]
${paragraph}`,
      stream: false,
    });
    return response.response.trim();
  } catch (error) {
    console.error('Error in generatePrompt:', error);
    throw error;
  }
}

export async function generateImage(prompt: string, config: { width: number; height: number; steps?: number }, settings?: any): Promise<string> {
  try {
    if (settings?.imageProvider === 'nano-banana') {
      // Nano-Banana API Integration (Gemini)
      console.log('Sending request to Nano-Banana API...');
      const { GoogleGenAI } = require('@google/genai');
      const ai = new GoogleGenAI({ apiKey: settings.nanoBananaApiKey });

      const res = await ai.models.generateContent({
        model: "gemini-2.5-flash-image",
        contents: prompt,
      });

      for (const part of res.candidates?.[0]?.content?.parts || []) {
        if (part.inlineData) {
          // This returns the base64 string
          return part.inlineData.data;
        }
      }

      throw new Error(`Nano-Banana API Error: No image data returned`);
    }

    // Default Ollama local generation
    const response = (await ollamaClient.generate({
      model: settings?.imageModel || 'x/z-image-turbo',
      prompt: prompt,
      stream: false,
      width: config.width,
      height: config.height,
      steps: config.steps // If the custom backend supports step count natively as a top level param
    } as any)) as any; // Cast as any to bypass native ollama TS types which don't natively expect width/height at root level yet

    return response.image || response.response;
  } catch (error) {
    console.error('Error in generateImage:', error);
    throw error;
  }
}

export async function editImage(imageBase64: string, editPrompt: string, settings: any): Promise<string> {
  try {
    if (settings?.imageProvider === 'nano-banana') {
      console.log('Sending edit request to Nano-Banana API...');
      const { GoogleGenAI } = require('@google/genai');
      const ai = new GoogleGenAI({ apiKey: settings.nanoBananaApiKey });
      const cleanBase64 = imageBase64.replace(/^data:image\/\w+;base64,/, "");

      const res = await ai.models.generateContent({
        model: "gemini-2.5-flash-image",
        contents: [
          editPrompt,
          {
            inlineData: {
              mimeType: "image/png",
              data: cleanBase64
            }
          }
        ],
      });

      for (const part of res.candidates?.[0]?.content?.parts || []) {
        if (part.inlineData) {
          return part.inlineData.data;
        }
      }
      throw new Error(`Nano-Banana API Error: No edited image data returned`);
    }

    throw new Error('Image editing is currently only supported via Nano-Banana (Gemini).');
  } catch (error) {
    console.error('Error in editImage:', error);
    throw error;
  }
}

export async function reviewImage(imageBase64: string, paragraph: string, settings?: any): Promise<{score: number, critique: string}> {
  try {
    const cleanBase64 = imageBase64.replace(/^data:image\/\w+;base64,/, "");
    const response = await ollamaClient.generate({
      model: settings?.visionModel || 'qwen3-vl:235b-cloud',
      prompt: `You are an expert reviewer evaluating an AI-generated scientific diagram against the original paragraph it was based on.

ORIGINAL PARAGRAPH:
${paragraph}

Carefully evaluate the provided image on these criteria:
1. Scientific Accuracy: Correct representation of concepts based on the text.
2. Clarity and Readability: Easy to understand at a glance, clear visual hierarchy.
3. Professional Appearance: publication-ready quality.

RESPOND IN THIS EXACT FORMAT:
SCORE: [total score 0-100]

CRITIQUE:
[Provide a brief analysis of strengths and specific issues that need improvement]`,
      images: [cleanBase64],
      stream: false,
    });
    
    const text = response.response;
    
    // Parse score
    let score = 50; // default
    const scoreMatch = text.match(/SCORE:\s*(\d+(\.\d+)?)/i);
    if (scoreMatch && scoreMatch[1]) {
        score = parseFloat(scoreMatch[1]);
    }
    
    // Parse critique
    let critique = text;
    const critiqueMatch = text.match(/CRITIQUE:([\s\S]*)/i);
    if (critiqueMatch && critiqueMatch[1]) {
        critique = critiqueMatch[1].trim();
    }

    return { score, critique };
  } catch (error) {
    console.error('Error in reviewImage:', error);
    return { score: 0, critique: "Error evaluating image." };
  }
}

export async function improvePrompt(currentPrompt: string, critique: string, paragraph: string, settings?: any): Promise<string> {
  try {
    const response = await ollamaClient.generate({
      model: settings?.promptModel || 'qwen3.5:cloud',
      prompt: `You are an expert at writing prompts for image generators.
You generated an initial schematic prompt based on this academic paragraph:
${paragraph}

INITIAL PROMPT:
${currentPrompt}

However, the generated image received the following critique from a vision AI:
${critique}

Please rewrite the Image Generator Prompt to address these issues. MAINTAIN the strict constraints of a 2D flat vector infographic / journal figure style. 
Do not include introductory text, just the improved prompt itself.`,
      stream: false,
    });
    return response.response.trim();
  } catch (error) {
    console.error('Error in improvePrompt:', error);
    return currentPrompt; // Fallback to original if synthesis fails
  }
}

export async function generateIterativeImage(
  paragraph: string, 
  userPrompt: string,
  config: { width: number; height: number; steps?: number }, 
  options: { maxIterations: number, threshold: number },
  settings: any,
  onProgress: (msg: string) => void
): Promise<string> {
  
  let prompt = userPrompt.trim();
  
  if (!prompt && paragraph) {
    onProgress("1/Initial: Generating prompt from paragraph...");
    prompt = await generatePrompt(paragraph, settings);
  }
  
  let finalImage = "";

  if (options.maxIterations === 0) {
    onProgress(`Synthesizing image...`);
    finalImage = await generateImage(prompt, config, settings);
    return finalImage;
  }

  for (let i = 0; i < options.maxIterations; i++) {
    const iterLabel = `Iter ${i+1}/${options.maxIterations}`;
    
    // 1. Generate Image
    onProgress(`${iterLabel}: Synthesizing image...`);
    const base64Image = await generateImage(prompt, config, settings);
    finalImage = base64Image;

    // 2. Review Image
    onProgress(`${iterLabel}: Critiquing image quality...`);
    const review = await reviewImage(base64Image, paragraph, settings);
    onProgress(`${iterLabel}: Score ${review.score}/${options.threshold}`);

    // 3. Check Threshold
    if (review.score >= options.threshold) {
        onProgress(`Success: Met quality threshold (${review.score})`);
        break;
    }

    // 4. Improve Prompt (if not last iteration)
    if (i < options.maxIterations - 1) {
        onProgress(`${iterLabel}: Refining prompt based on critique...`);
        prompt = await improvePrompt(prompt, review.critique, paragraph, settings);
    } else {
        onProgress(`Warning: Reached max iterations without meeting threshold.`);
    }
  }

  return finalImage;
}
