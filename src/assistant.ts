import Anthropic from "@anthropic-ai/sdk";
import { toolsList, runTool } from "./tools/index.js";

const MODEL = 'claude-haiku-5-5';
const client = new Anthropic();

export const askAssistant = async (question: string) => {

  try {
    const toolRequestResponse = await client.messages.create({
      model: MODEL,
      max_tokens: 1024,
      tools: toolsList,
      messages: [{ role: 'user', content: question }],
    });

    const toolRequest = toolRequestResponse.content.find((block) => block.type === 'tool_use');
    if (!toolRequest) {
      console.log("Claude didn't ask for any tool")
      return;
    }

    const toolResult = await runTool(toolRequest.name, toolRequest.input);

    const finalResponse = await client.messages.create({
      model: MODEL,
      max_tokens: 1024,
      tools: toolsList,
      messages: [
        { role: 'user', content: question },
        { role: 'assistant', content: toolRequestResponse.content },
        {
          role: 'user',
          content: [{ type: 'tool_result', tool_use_id: toolRequest.id, content: JSON.stringify(toolResult) }],
        },
      ],
    });

    const answerBlock = finalResponse.content.find((block) => block.type === 'text');
    return answerBlock?.text;

  } catch (error) {
    console.error('Anthropic request failed:', error);
  }
};