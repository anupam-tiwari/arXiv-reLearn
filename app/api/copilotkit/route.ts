import {
  CopilotRuntime,
  LangChainAdapter,
  copilotRuntimeNextJSAppRouterEndpoint,
} from "@copilotkit/runtime";
import { ChatOpenAI } from "@langchain/openai";
import { tavily } from "@tavily/core";
import { NextRequest } from "next/server";

const openAIApiKey = process.env.OPENAI_API_KEY;
const tavilyApiKey = process.env.TAVILY_API_KEY;

const model = new ChatOpenAI({
  model: "gpt-4o",
  apiKey: openAIApiKey,
});

const tavilyClient = tavilyApiKey ? tavily({ apiKey: tavilyApiKey }) : null;

const serviceAdapter = new LangChainAdapter({
  chainFn: async ({ messages, tools }) => {
    return model.bindTools(tools).stream(messages);
  },
});

const runtime = new CopilotRuntime({
  actions: [
    {
      name: "web_search",
      description:
        "Search the public web for up-to-date information. Use this when the answer may require recent data.",
      parameters: [
        {
          name: "query",
          description: "The exact search query to send to Tavily.",
          type: "string",
          required: true,
        },
        {
          name: "maxResults",
          description: "Optional cap on the number of results to return (1-10). Defaults to 5.",
          type: "number",
          required: false,
        },
      ],
      handler: async ({ query, maxResults }) => {
        console.log("Searching the web for:", query);
        if (!tavilyClient) {
          throw new Error(
            "TAVILY_API_KEY is not configured on the server. Please add it to use web search.",
          );
        }

        const max_results =
          typeof maxResults === "number" && Number.isFinite(maxResults)
            ? Math.min(10, Math.max(1, Math.trunc(maxResults)))
            : 5;

        const response = await tavilyClient.search(query, {
          max_results,
        });

        return {
          answer: response?.answer ?? "",
          results:
            response?.results?.map((result) => ({
              title: result.title,
              url: result.url,
              content: result.content,
              score: result.score,
            })) ?? [],
        };
      },
    },
  ],
});

export const POST = async (req: NextRequest) => {
  const { handleRequest } = copilotRuntimeNextJSAppRouterEndpoint({
    runtime,
    serviceAdapter,
    endpoint: "/api/copilotkit",
  });

  return handleRequest(req);
};