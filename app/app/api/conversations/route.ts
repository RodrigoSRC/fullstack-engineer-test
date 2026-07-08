import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";

export async function GET() {
  const conversations = await prisma.conversation.findMany({
    orderBy: {
      updatedAt: "desc",
    },
    include: {
      messages: {
        orderBy: { createdAt: "desc" },
        take: 1,
      },
    },
  });

  return NextResponse.json(
    conversations.map((conversation) => ({
      id: conversation.id,
      title: conversation.title ?? "Nova conversa",
      updatedAt: conversation.updatedAt,
      preview: conversation.messages[0]?.content ?? "",
    }))
  );
}

export async function POST() {
  const conversation = await prisma.conversation.create({
    data: {
      title: "Nova conversa",
    },
  });

  return NextResponse.json(conversation, { status: 201 });
}
