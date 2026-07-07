# Desafio Técnico — Full Stack Engineer

Bem-vindo(a). Este repositório é o ponto de partida do teste técnico para a vaga de Full Stack Engineer. Faça um fork, resolva o desafio e envie o link do seu repositório.

## O desafio

Construir uma aplicação de chat com um agente de IA capaz de pesquisar na internet, rodando **100% local via Docker**, sem depender de nenhuma API paga de LLM.

## Stack obrigatória

- **Next.js** (App Router) + **TypeScript**
- **Prisma ORM** + **MySQL**
- **LangChain** (ou LangChain.js) para orquestração do agente e tool-calling
- **Ollama** servindo um modelo open-source leve — **não são aceitos modelos chineses** (Qwen, DeepSeek, Yi e variantes estão fora)
  - Sugestões que rodam bem em 8GB de RAM: Llama 3.2 (1B/3B), Phi-3-mini, Gemma 2 (2B), Mistral 7B-Instruct quantizado
- **Docker** + **docker-compose** orquestrando app, MySQL e Ollama

## Requisitos funcionais

**UI**
- Sidebar com lista de conversas
- Botão "novo chat"
- Janela de chat principal com histórico de mensagens
- Conversas e mensagens persistidas no MySQL via Prisma

**Agente**
- Responde usando o LLM local via Ollama
- Tem acesso a uma tool de busca na internet (Tavily free-tier, SerpAPI free-tier ou DuckDuckGo API não-oficial) via tool-calling do LangChain — o agente decide quando buscar vs. responder direto
- Sem RAG, sem leitura de documentos, sem upload de arquivo — apenas texto

## Restrições

- Tudo precisa subir com um único `docker-compose up`
- O container do Ollama + modelo precisa rodar em máquina com 8GB de RAM — isso restringe a escolha do modelo, e essa escolha deve ser justificada no seu README final
- Nenhuma API paga de LLM. A tool de busca pode usar free-tier

## Fora de escopo

Não é necessário (e não pesa negativamente): autenticação, multi-usuário, testes automatizados extensos, deploy em nuvem.

## Como rodar este repositório

```bash
git clone <seu-fork>
cd <repo>
cp .env.example .env
docker-compose up --build
```

A aplicação deve subir em `http://localhost:3000`. Ajuste o `.env.example` com as variáveis que seu projeto precisar (chave da API de busca, `DATABASE_URL`, etc.).

## O que entregar

1. Repositório com o fork resolvido
2. `docker-compose.yml` funcional
3. `README.md` atualizado no seu fork, cobrindo:
   - Como rodar
   - Modelo escolhido no Ollama e por quê
   - Memória observada (`docker stats`) rodando o stack completo
   - Decisões de arquitetura e trade-offs que você fez

## Prazo e entrega

Escopo dimensionado para 4–8h de trabalho focado. Envie o link do repositório por e-mail para **[e-mail de contato]** até **[data-limite]**.

## Dúvidas

Qualquer dúvida sobre o escopo, envie por e-mail — não é necessário abrir issue neste repositório.
