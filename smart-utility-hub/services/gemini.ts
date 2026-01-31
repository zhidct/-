
import { GoogleGenAI } from "@google/genai";

const getAIClient = () => {
  const apiKey = process.env.API_KEY;
  if (!apiKey) {
    console.warn("Gemini API Key is not set. AI features will be unavailable.");
    return null;
  }
  return new GoogleGenAI({ apiKey });
};

export const convertTextToMindmap = async (text: string): Promise<string> => {
  const ai = getAIClient();
  if (!ai) throw new Error("API Key 缺失");
  
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: `请将以下文本转换为 Mermaid mindmap 语法。只返回代码，不包含 \`\`\` 标记。\n\n内容：${text}`,
      config: { temperature: 0.1 },
    });
    return response.text?.trim() || 'mindmap\n  root((内容为空))';
  } catch (err) {
    console.error("AI Error:", err);
    throw err;
  }
};

export const editImageBackground = async (base64Image: string, color: string): Promise<string | undefined> => {
  const ai = getAIClient();
  if (!ai) throw new Error("API Key 缺失");
  
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash-image',
      contents: {
        parts: [
          { inlineData: { data: base64Image.split(',')[1], mimeType: 'image/png' } },
          { text: `抠出图中人物，将背景改为纯 ${color} 色。` }
        ]
      }
    });

    for (const part of response.candidates?.[0]?.content?.parts || []) {
      if (part.inlineData) return `data:image/png;base64,${part.inlineData.data}`;
    }
    return undefined;
  } catch (err) {
    console.error("Image AI Error:", err);
    return undefined;
  }
};

/**
 * 根据歌曲元数据识别或生成歌词
 */
export const getLyricsByAI = async (title: string, artist: string, filename: string): Promise<string> => {
  const ai = getAIClient();
  if (!ai) throw new Error("API Key 缺失");

  try {
    const prompt = `你是一位专业的音乐编辑。请根据以下信息提供歌曲的完整歌词：
    歌名：${title || '未知'}
    艺术家：${artist || '未知'}
    文件名：${filename || '未知'}
    
    规则：
    1. 只返回歌词文本，每句一行。
    2. 不要包含“歌名：”、“演唱：”等引导词。
    3. 不要包含任何注释、[LRC] 标签或 Markdown 标记。
    4. 如果你无法确定该歌曲，请基于歌名创作一段符合风格的歌词。`;

    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
      config: { temperature: 0.7 },
    });

    return response.text?.trim() || "";
  } catch (err) {
    console.error("Lyrics AI Error:", err);
    throw err;
  }
};
