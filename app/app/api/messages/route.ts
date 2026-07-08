import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { generateAssistantReply } from "@/lib/ai/agent";

type Payload = {
  conversationId?: string;
  content?: string;
};

function toConversationTitle(content: string) {
  return content.length > 50 ? `${content.slice(0, 50)}...` : content;
}

export async function POST(request: Request) {
  const body = (await request.json()) as Payload;
  const conversationId = body.conversationId?.trim();
  const content = body.content?.trim();

  if (!conversationId || !content) {
    return NextResponse.json({ error: "conversationId e content são obrigatórios." }, { status: 400 });
  }

  const conversation = await prisma.conversation.findUnique({
    where: { id: conversationId },
    include: {
      messages: {
        orderBy: {
          createdAt: "asc",
        },
      },
    },
  });

  if (!conversation) {
    return NextResponse.json({ error: "Conversa não encontrada." }, { status: 404 });
  }

  await prisma.message.create({
    data: {
      conversationId,
      role: "USER",
      content,
    },
  });

  if (!conversation.title || conversation.title === "Nova conversa") {
    await prisma.conversation.update({
      where: { id: conversationId },
      data: {
        title: toConversationTitle(content),
      },
    });
  }

  const historyForModel = conversation.messages.map((message) => ({
    role: message.role,
    content: message.content,
  }));

  const assistantContent = await generateAssistantReply(content, historyForModel);

  const assistantMessage = await prisma.message.create({
    data: {
      conversationId,
      role: "ASSISTANT",
      content: assistantContent || "Não consegui gerar uma resposta agora. Tente novamente.",
    },
  });

  await prisma.conversation.update({
    where: { id: conversationId },
    data: {
      updatedAt: new Date(),
    },
  });

  return NextResponse.json({
    message: assistantMessage,
  });
}
