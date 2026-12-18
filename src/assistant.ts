import Anthropic from "@anthropic-ai/sdk";
import { toolsList, runTool } from "./tools/index.js";

const MODEL = 'claude-haiku-5-5';
const client = new Anthropic();
const MAX_TURNS = 5;

export const askAssistant = async (question: string) => {

  const messageHistory: Anthropic.MessageParam[] = [
    { role: 'user', content: question }
  ];

  let count = 0;

  try {

    while (count < MAX_TURNS) {
      const message = await client.messages.create({
        model: MODEL,
        max_tokens: 1024,
        tools: toolsList,
        messages: messageHistory,
      });

      if (message.stop_reason !== 'tool_use') {
        const answerBlock = message.content.find((block) => block.type === 'text');
        return answerBlock?.text;
      }

      const toolRequests = message.content.filter((block) => block.type === 'tool_use');
      if (toolRequests.length===0) {
        console.log("Claude didn't ask for any tool")
        return;
      }

      const toolResults : Anthropic.ToolResultBlockParam[] = [];

      for(const toolRequest of toolRequests){
        const toolResult = await runTool(toolRequest.name, toolRequest.input);
        toolResults.push({ type: 'tool_result', tool_use_id: toolRequest.id, content: JSON.stringify(toolResult)})
      }

      messageHistory.push(
          { role: 'assistant', content: message.content },
          {
            role: 'user',
            content: toolResults,
          },
        )

      count++;
    }

    throw new Error(`Claude wasn't able to answer the request in ${MAX_TURNS} turns`)
  } catch (error) {
    console.error('askAssistant failed:', error);
  }
};