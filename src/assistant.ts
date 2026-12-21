import Anthropic from "@anthropic-ai/sdk";
import { toolsList, runTool } from "./tools/index.js";

const MODEL = 'claude-haiku-5-5';
const client = new Anthropic();
const MAX_TURNS = 5;
const buildSystemPrompt = () => {
  const today = new Date().toISOString().slice(0, 10); // 'AAAA-MM-JJ'
  return (
    "You are an SEO assistant for a website owner. " +
    "Answer only from the Search Console and GA4 data returned by your tools; " +
    "never invent numbers. If a tool returns no data, say so. " +
    `Today's date is ${today}. Use it to turn relative periods ` +
    "(last month, last 7 days...) into exact dates without asking the user. " +
    "Search Console data has a 2-3 day delay. " +
    "Always answer in the user's language, clearly and concisely."
  );
};

export const askAssistant = async (messages: Anthropic.MessageParam[], websiteId : number) => {

  const messageHistory = [...messages];

  let count = 0;

  const system = buildSystemPrompt();

  while (count < MAX_TURNS) {
    const message = await client.messages.create({
      model: MODEL,
      max_tokens: 1024,
      system,
      tools: toolsList,
      messages: messageHistory,
    });

    if (message.stop_reason !== 'tool_use') {
      const answerBlock = message.content.find((block) => block.type === 'text');
      return answerBlock?.text;
    }

    const toolRequests = message.content.filter((block) => block.type === 'tool_use');
    if (toolRequests.length === 0) {
      console.log("Claude didn't ask for any tool")
      return;
    }

    const toolResults: Anthropic.ToolResultBlockParam[] = [];

    for (const toolRequest of toolRequests) {
      const toolResult = await runTool(toolRequest.name, toolRequest.input, websiteId);
      toolResults.push({ type: 'tool_result', tool_use_id: toolRequest.id, content: JSON.stringify(toolResult) })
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
};