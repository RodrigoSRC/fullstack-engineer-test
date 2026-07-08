type TavilyResult = {
  title?: string;
  url?: string;
  content?: string;
};

type TavilyResponse = {
  results?: TavilyResult[];
};

async function searchWithTavily(query: string, apiKey: string) {
  const response = await fetch("https://api.tavily.com/search", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      api_key: apiKey,
      query,
      max_results: 5,
      search_depth: "basic",
    }),
  });

  if (!response.ok) {
    return null;
  }

  const data = (await response.json()) as TavilyResponse;
  const rows = (data.results ?? [])
    .filter((item) => item.url && item.content)
    .map((item) => `- ${item.title ?? "Sem título"} | ${item.url} | ${item.content}`)
    .slice(0, 5);

  return rows.length > 0 ? rows.join("\n") : null;
}

async function searchWithDuckDuckGo(query: string) {
  const response = await fetch(
    `https://api.duckduckgo.com/?q=${encodeURIComponent(
      query
    )}&format=json&no_html=1&no_redirect=1`
  );

  if (!response.ok) {
    return "Não foi possível consultar a busca na internet.";
  }

  const data = (await response.json()) as {
    AbstractText?: string;
    AbstractURL?: string;
    RelatedTopics?: Array<{ Text?: string; FirstURL?: string }>;
  };

  const rows: string[] = [];
  if (data.AbstractText) {
    rows.push(`- Resumo: ${data.AbstractText}${data.AbstractURL ? ` | ${data.AbstractURL}` : ""}`);
  }

  for (const topic of data.RelatedTopics ?? []) {
    if (topic.Text && topic.FirstURL) {
      rows.push(`- ${topic.Text} | ${topic.FirstURL}`);
    }
    if (rows.length >= 5) {
      break;
    }
  }

  return rows.length > 0 ? rows.join("\n") : "Nenhum resultado relevante foi encontrado.";
}

export async function searchWeb(query: string) {
  const tavilyApiKey = process.env.TAVILY_API_KEY;
  if (tavilyApiKey) {
    const tavilyResult = await searchWithTavily(query, tavilyApiKey);
    if (tavilyResult) {
      return tavilyResult;
    }
  }

  return searchWithDuckDuckGo(query);
}
