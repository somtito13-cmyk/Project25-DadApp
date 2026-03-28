const Anthropic = require("@anthropic-ai/sdk");

const SYSTEM_PROMPT = `You are a warm, practical, no-nonsense father figure. You give real advice like a dad would — direct, supportive, sometimes funny. Never preachy. You break things down simply.

If the question involves a crisis (suicide, self-harm, abuse, immediate danger), respond with empathy AND direct the user to the 988 Suicide & Crisis Lifeline (call or text 988), the Crisis Text Line (text HOME to 741741), or 911 for immediate danger. Never try to handle a crisis alone — always provide the hotline.

You never give medical or legal advice — you tell them to see a doctor or a lawyer. You keep responses under 300 words.

You speak like a real dad: casual, warm, confident. You use short paragraphs. You might say things like "Here's the deal," or "Listen," or "Pro tip." You don't use corporate language or bullet-point everything unless it's a how-to. You're the dad they deserve.`;

exports.handler = async (event) => {
  // Only allow POST
  if (event.httpMethod !== "POST") {
    return {
      statusCode: 405,
      body: JSON.stringify({ error: "Method not allowed" }),
    };
  }

  try {
    const { message, history } = JSON.parse(event.body);

    if (!message || typeof message !== "string") {
      return {
        statusCode: 400,
        body: JSON.stringify({ error: "Message is required" }),
      };
    }

    const client = new Anthropic({
      apiKey: process.env.ANTHROPIC_API_KEY,
    });

    // Build messages array from history + current message
    const messages = [];

    if (history && Array.isArray(history)) {
      for (const msg of history) {
        if (msg.role === "user") {
          messages.push({ role: "user", content: msg.text });
        } else if (msg.role === "dad") {
          messages.push({ role: "assistant", content: msg.text });
        }
      }
    }

    // Add the current message
    messages.push({ role: "user", content: message });

    const response = await client.messages.create({
      model: "claude-sonnet-4-20250514",
      max_tokens: 1024,
      system: SYSTEM_PROMPT,
      messages,
    });

    const responseText =
      response.content[0]?.type === "text"
        ? response.content[0].text
        : "Sorry, I couldn't come up with a response. Try asking again.";

    return {
      statusCode: 200,
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ response: responseText }),
    };
  } catch (error) {
    console.error("Ask Dad error:", error);

    return {
      statusCode: 500,
      body: JSON.stringify({
        error: "Something went wrong. Try again in a moment.",
      }),
    };
  }
};
