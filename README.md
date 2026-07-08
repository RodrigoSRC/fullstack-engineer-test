# Chat IA local (Next + Prisma + MySQL + LangChain + Ollama)

Aplicação de chat com persistência de conversas/mensagens em MySQL e agente de IA local via Ollama, com tool-calling para busca na internet.

## Stack utilizada

- `Next.js` (App Router) + `TypeScript`
- `Prisma ORM` + `MySQL`
- `LangChain.js` para tool-calling
- `Ollama` para modelo local
- `Docker` + `docker compose` para subir tudo com um comando

## Modelo Ollama escolhido e justificativa

- Modelo padrão: `llama3.2:3b`
- Motivo: bom equilíbrio entre qualidade de resposta e consumo de memória para ambientes com 8GB RAM.
- Fallback sugerido: `phi3:mini` em caso de pressão de memória/latência.

## Arquitetura

- Frontend (`Next`) renderiza sidebar de conversas e janela principal de chat.
- API (`Next Route Handlers`) gerencia CRUD de conversas/mensagens e chama o agente.
- Agente (`LangChain + ChatOllama`) responde localmente e decide quando usar a tool `search_web`.
- Persistência (`Prisma + MySQL`) guarda histórico completo.

Fluxo:
1. Usuário envia mensagem.
2. API persiste mensagem `USER`.
3. Agente recebe histórico + input, chama tool de busca quando necessário.
4. API persiste mensagem `ASSISTANT`.
5. UI atualiza histórico.

## Estrutura do projeto

- `app/app/page.tsx`: UI de chat (sidebar, novo chat, histórico e envio)
- `app/app/api/conversations/route.ts`: lista/cria conversas
- `app/app/api/conversations/[id]/messages/route.ts`: histórico por conversa
- `app/app/api/messages/route.ts`: envio de mensagem + resposta do agente
- `app/lib/ai/agent.ts`: integração LangChain + Ollama com tool-calling
- `app/lib/ai/tools/search.ts`: busca web (Tavily e fallback DuckDuckGo)
- `app/lib/db.ts`: singleton PrismaClient
- `app/prisma/schema.prisma`: modelos de dados
- `docker-compose.yml`: orquestra app + mysql + ollama + pull do modelo

## Como rodar

Pré-requisitos:
- Docker + Docker Compose instalados

Passos:

```bash
git clone <seu-fork>
cd fullstack-engineer-test
cp .env.example .env
docker compose up --build
```

Aplicação:
- `http://localhost:3000`

Serviços:
- App: `localhost:3000`
- MySQL: `localhost:3306`
- Ollama: `localhost:11434`

## Variáveis de ambiente

Arquivo `.env.example`:

- `MYSQL_ROOT_PASSWORD`
- `MYSQL_DATABASE`
- `DATABASE_URL`
- `OLLAMA_BASE_URL`
- `OLLAMA_MODEL`
- `TAVILY_API_KEY` (opcional; sem chave, usa fallback DuckDuckGo)

## Memória observada (docker stats)

Medição coletada com `docker stats --no-stream` com a stack completa rodando (modelo `llama3.2:3b` carregado, aplicação em standby):

| Container | Memória usada | Limite disponível | % de uso |
|---|---|---|---|
| `chat-app` | 643.5 MiB | 7.71 GiB | 8.15% |
| `chat-mysql` | 463.4 MiB | 7.71 GiB | 5.87% |
| `chat-ollama` | 108.5 MiB | 7.71 GiB | 1.37% |
| **Total** | **~1.2 GiB** | 7.71 GiB | **~15%** |

Nota: o uso do `chat-ollama` sobe para ~2.0–2.5 GiB durante inferência (carregamento do modelo `llama3.2:3b` na memória). O total em uso ativo fica em torno de **~3.2 GiB**, bem dentro do limite de 8 GiB exigido.

## Trade-offs e decisões

- App Next em subdiretório (`app/`) para manter raiz focada na orquestração Docker.
- Sem autenticação/multiusuário por estar fora de escopo.
- Sem streaming de tokens para reduzir complexidade inicial e priorizar robustez do fluxo fim a fim.
- Tool de busca com fallback para reduzir dependência de chave externa e facilitar avaliação.

