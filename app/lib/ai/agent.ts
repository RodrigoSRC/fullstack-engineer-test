import { AIMessage, BaseMessage, HumanMessage, SystemMessage, ToolMessage } from "@langchain/core/messages";
import { DynamicStructuredTool } from "@langchain/core/tools";
import { ChatOllama } from "@langchain/ollama";
import { z } from "zod";
import { searchWeb } from "./tools/search";

export type ConversationMessage = {
  role: "USER" | "ASSISTANT";
  content: string;
};

const FRESH_INFO_HINTS =
  /\b(hoje|atual|atualizado|agora|últim[oa]s?|recentes?|202[4-9]|notícia|noticias)\b/i;

function messageToText(content: unknown) {
  if (typeof content === "string") {
    return content;
  }
  if (Array.isArray(content)) {
    return content
      .map((item) => (typeof item === "string" ? item : JSON.stringify(item)))
      .join("\n");
  }
  return String(content ?? "");
}

const searchTool = new DynamicStructuredTool({
  name: "search_web",
  description:
    "Busque informações atuais na internet quando a pergunta exigir fatos recentes ou validação externa.",
  schema: z.object({
    query: z.string().min(2).describe("Termo de busca"),
  }),
  func: async ({ query }) => searchWeb(query),
});

function getModel() {
  return new ChatOllama({
    baseUrl: process.env.OLLAMA_BASE_URL ?? "http://ollama:11434",
    model: process.env.OLLAMA_MODEL ?? "llama3.2:3b",
    temperature: 0.2,
  });
}

function toLangChainMessages(messages: ConversationMessage[]) {
  return messages.map((message) =>
    message.role === "USER" ? new HumanMessage(message.content) : new AIMessage(message.content)
  );
}

function needsFreshInfo(input: string) {
  return FRESH_INFO_HINTS.test(input);
}

function hasUsefulSearchData(result: string) {
  const normalized = result.toLowerCase();
  return (
    !normalized.includes("não foi possível consultar a busca na internet") &&
    !normalized.includes("nenhum resultado relevante foi encontrado")
  );
}

export async function generateAssistantReply(input: string, history: ConversationMessage[]) {
  const llm = getModel().bindTools([searchTool]);
  const mustValidateOnWeb = needsFreshInfo(input);
  let forcedSearchContext: string | null = null;

  if (mustValidateOnWeb) {
    const searchResult = await searchWeb(input);
    if (!hasUsefulSearchData(searchResult)) {
      return "Não consegui validar informação atualizada na web agora. Tente novamente em instantes ou reformule a pergunta.";
    }
    forcedSearchContext = searchResult;
  }

  const messages: BaseMessage[] = [
    new SystemMessage(
      "Você é um assistente útil em português do Brasil. Use a ferramenta de busca quando precisar de informações externas ou recentes. Para temas atuais, valide na web e cite fontes com URL. Se não conseguir validar, diga explicitamente."
    ),
    ...toLangChainMessages(history),
    ...(forcedSearchContext
      ? [
          new SystemMessage(
            `Dados de busca recentes para a pergunta do usuário (use como base e cite as URLs):\n${forcedSearchContext}`
          ),
        ]
      : []),
    new HumanMessage(input),
  ];

  for (let i = 0; i < 3; i += 1) {
    const response = await llm.invoke(messages);
    messages.push(response);

    const toolCalls = response.tool_calls ?? [];
    if (toolCalls.length === 0) {
      return messageToText(response.content).trim();
    }

    for (const toolCall of toolCalls) {
      if (toolCall.name !== "search_web") {
        continue;
      }

      const query = String(toolCall.args?.query ?? "").trim();
      const toolResult = query ? await searchWeb(query) : "Consulta de busca inválida.";

      messages.push(
        new ToolMessage({
          tool_call_id: toolCall.id ?? "",
          content: toolResult,
        })
      );
    }
  }

  return "Não consegui concluir a busca agora. Tente reformular sua pergunta.";
}
