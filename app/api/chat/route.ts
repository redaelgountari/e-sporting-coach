import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

const GROQ_API_URL = "https://api.groq.com/openai/v1/chat/completions";
const SESSION_EXPIRY_DAYS = 7;
const MAX_RECENT_MESSAGES = 6;
const TRIM_TO_MESSAGES = 2;

interface ChatMessage {
  role: "user" | "assistant" | "system";
  content: string;
}

interface SessionRow {
  id: string;
  user_id: string;
  summary: string;
  recent_messages: ChatMessage[];
  updated_at: string;
}

async function callGroq(messages: ChatMessage[], temperature = 0.7): Promise<string> {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) throw new Error("GROQ_API_KEY is not set");

  const response = await fetch(GROQ_API_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: "llama-3.3-70b-versatile",
      messages,
      temperature,
    }),
  });

  if (!response.ok) {
    const errorBody = await response.text();
    throw new Error(`Groq API error ${response.status}: ${errorBody}`);
  }

  const data = await response.json();
  return data.choices?.[0]?.message?.content || "No response generated.";
}

function isSessionExpired(updatedAt: string): boolean {
  const updated = new Date(updatedAt);
  const now = new Date();
  const diffMs = now.getTime() - updated.getTime();
  const diffDays = diffMs / (1000 * 60 * 60 * 24);
  return diffDays > SESSION_EXPIRY_DAYS;
}

async function getOrCreateSession(
  supabase: ReturnType<typeof createAdminClient>,
  userId: string
): Promise<SessionRow> {
  // Try to fetch existing session
  const { data: existing, error: fetchError } = await supabase
    .from("chat_sessions")
    .select("*")
    .eq("user_id", userId)
    .single();

  if (fetchError && fetchError.code !== "PGRST116") {
    throw new Error(`Failed to fetch session: ${fetchError.message}`);
  }

  if (existing) {
    // Check if session is expired (older than 7 days)
    if (isSessionExpired(existing.updated_at)) {
      const { data: reset, error: resetError } = await supabase
        .from("chat_sessions")
        .update({
          summary: "",
          recent_messages: [],
          updated_at: new Date().toISOString(),
        })
        .eq("user_id", userId)
        .select()
        .single();

      if (resetError) throw new Error(`Failed to reset session: ${resetError.message}`);
      return reset as SessionRow;
    }

    return existing as SessionRow;
  }

  // Create new session
  const { data: created, error: createError } = await supabase
    .from("chat_sessions")
    .insert({
      user_id: userId,
      summary: "",
      recent_messages: [],
      updated_at: new Date().toISOString(),
    })
    .select()
    .single();

  if (createError) throw new Error(`Failed to create session: ${createError.message}`);
  return created as SessionRow;
}

async function checkNeedsData(message: string): Promise<boolean> {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) return true; // Default to including data if key missing

  try {
    const response = await fetch(GROQ_API_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: "llama-3.2-3b-preview",
        max_tokens: 5,
        temperature: 0,
        messages: [
          {
            role: "user",
            content: `Does this message require access to the player's Valorant match stats or game data to answer properly? Answer only YES or NO, nothing else.\nMessage: "${message}"`,
          },
        ],
      }),
    });

    if (!response.ok) return true;
    const data = await response.json();
    const answer = (data.choices?.[0]?.message?.content || "").trim().toUpperCase();
    return answer === "YES";
  } catch {
    return true; // Default to including data on error
  }
}

async function summarizeConversation(messages: ChatMessage[]): Promise<string> {
  const conversationText = messages
    .map((m) => `${m.role === "user" ? "Player" : "Coach"}: ${m.content}`)
    .join("\n");

  const summaryPrompt: ChatMessage[] = [
    {
      role: "system",
      content:
        "You are a summarization assistant. Summarize coaching conversations concisely.",
    },
    {
      role: "user",
      content: `Summarize this coaching conversation in 4-5 sentences. Focus on: what the player struggles with, what they do well, and what was advised. Keep it dense and useful as coach context:\n\n${conversationText}`,
    },
  ];

  return callGroq(summaryPrompt, 0.3);
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { message, userId, matchSummary, chatMode } = body;

    if (!message || !userId) {
      return NextResponse.json(
        { error: "Missing required fields: message, userId" },
        { status: 400 }
      );
    }

    const isGeneralMode = chatMode === "general";

    const supabase = createAdminClient();

    // 1. Get or create session (with expiration check)
    const session = await getOrCreateSession(supabase, userId);

    // 2. Build the prompt messages
    const systemPrompt = "You are a chill but sharp Valorant coach. Talk like a real person, not a robot. Keep answers short and conversational unless the player asks for details. No bullet points by default, just talk naturally. Only go deep on stats when the player specifically asks for it. If they ask something simple, answer simply. Be direct and honest like a teammate who actually knows the game.";

    const promptMessages: ChatMessage[] = [
      {
        role: "system",
        content: systemPrompt,
      },
    ];

    if (matchSummary) {
      promptMessages.push({
        role: "system",
        content: `Player match data:\n${matchSummary}`,
      });
    }

    if (session.summary) {
      promptMessages.push({
        role: "system",
        content: `Conversation summary so far: ${session.summary}`,
      });
    }

    // Append recent messages from session history
    const recentMessages: ChatMessage[] = Array.isArray(session.recent_messages)
      ? session.recent_messages
      : [];
    promptMessages.push(...recentMessages);

    // Append the new user message
    promptMessages.push({ role: "user", content: message });

    // 3. Call Grok
    const assistantResponse = await callGroq(promptMessages);

    // 4. Update recent messages
    const updatedMessages: ChatMessage[] = [
      ...recentMessages,
      { role: "user", content: message },
      { role: "assistant", content: assistantResponse },
    ];

    let newSummary = session.summary;
    let messagesToSave = updatedMessages;

    // 5. If messages exceed limit, summarize and trim
    if (updatedMessages.length > MAX_RECENT_MESSAGES) {
      newSummary = await summarizeConversation(updatedMessages);
      // Keep only the last 2 messages
      messagesToSave = updatedMessages.slice(-TRIM_TO_MESSAGES);
    }

    // 6. Save updated session to Supabase with updated_at = now
    const { error: updateError } = await supabase
      .from("chat_sessions")
      .update({
        summary: newSummary,
        recent_messages: messagesToSave,
        updated_at: new Date().toISOString(),
      })
      .eq("user_id", session.user_id);

    if (updateError) {
      console.error("Failed to update session:", updateError);
    }

    return NextResponse.json({
      response: assistantResponse,
      sessionExpired: false,
    });
  } catch (error) {
    console.error("Chat API error:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Internal server error" },
      { status: 500 }
    );
  }
}

// DELETE endpoint to clear/reset a session
export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get("userId");

    if (!userId) {
      return NextResponse.json({ error: "Missing userId" }, { status: 400 });
    }

    const supabase = createAdminClient();

    const { error } = await supabase
      .from("chat_sessions")
      .update({
        summary: "",
        recent_messages: [],
        updated_at: new Date().toISOString(),
      })
      .eq("user_id", userId);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Clear session error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
