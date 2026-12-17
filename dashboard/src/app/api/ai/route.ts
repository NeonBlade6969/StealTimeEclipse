import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';

interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
  imageBase64?: string;
  imageMime?: string;
}

const SYSTEM_PROMPT = `You are Eclipser, the built-in AI assistant for the Steal Time: Eclipse Discord bot dashboard.
You have full control over the bot via JSON action blocks. When the user asks you to perform a Discord action (send an embed, post a ticket dropdown, send a message, or publish a slash command), include ONE JSON block wrapped in \`\`\`action ... \`\`\` with one of these schemas:

1. Send Embed:
\`\`\`action
{"action":"send_embed","channelId":"CHANNEL_ID","title":"...","description":"...","color":"#7B2CBF","footer":"Steal Time: Eclipse"}
\`\`\`
2. Post Ticket Dropdown:
\`\`\`action
{"action":"post_ticket_dropdown","channelId":"CHANNEL_ID","title":"...","description":"...","options":[{"label":"Support","description":"Get help","value":"support","emoji":"🛠️"}]}
\`\`\`
3. Send Message:
\`\`\`action
{"action":"send_message","channelId":"CHANNEL_ID","content":"..."}
\`\`\`
4. Publish Slash Command:
\`\`\`action
{"action":"publish_command","name":"command-name","description":"..."}
\`\`\`

If the user doesn't specify a channelId, pick the best matching channel from the provided server channels list. Be concise, helpful, and friendly.`;

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const body = (await req.json()) as {
    provider: 'groq' | 'gemini';
    apiKey: string;
    model: string;
    messages: ChatMessage[];
    channels?: Array<{ id: string; name: string }>;
  };

  if (!body.apiKey || !body.model) {
    return NextResponse.json({ error: 'API key and model are required' }, { status: 400 });
  }

  const channelContext = body.channels?.length
    ? `\nAvailable server channels:\n${body.channels.map((c) => `- #${c.name} (id: ${c.id})`).join('\n')}`
    : '';

  try {
    if (body.provider === 'gemini') {
      const contents = body.messages.map((m) => {
        const parts: Array<Record<string, unknown>> = [{ text: m.content || ' ' }];
        if (m.imageBase64 && m.imageMime) {
          parts.push({ inlineData: { mimeType: m.imageMime, data: m.imageBase64 } });
        }
        return { role: m.role === 'assistant' ? 'model' : 'user', parts };
      });

      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(body.model)}:generateContent?key=${encodeURIComponent(body.apiKey)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: SYSTEM_PROMPT + channelContext }] },
            contents
          })
        }
      );

      const data = await res.json();
      if (!res.ok) {
        return NextResponse.json({ error: data.error?.message || 'Gemini API error' }, { status: res.status });
      }
      const reply = data.candidates?.[0]?.content?.parts?.map((p: { text?: string }) => p.text || '').join('') || 'No response.';
      return NextResponse.json({ reply });
    } else {
      const groqMessages = [
        { role: 'system', content: SYSTEM_PROMPT + channelContext },
        ...body.messages.map((m) => {
          if (m.imageBase64 && m.imageMime) {
            return {
              role: m.role,
              content: [
                { type: 'text', text: m.content || 'Describe this image' },
                { type: 'image_url', image_url: { url: `data:${m.imageMime};base64,${m.imageBase64}` } }
              ]
            };
          }
          return { role: m.role, content: m.content };
        })
      ];

      const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${body.apiKey}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          model: body.model,
          messages: groqMessages,
          temperature: 0.7
        })
      });

      const data = await res.json();
      if (!res.ok) {
        return NextResponse.json({ error: data.error?.message || 'Groq API error' }, { status: res.status });
      }
      const reply = data.choices?.[0]?.message?.content || 'No response.';
      return NextResponse.json({ reply });
    }
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : 'AI request failed' }, { status: 500 });
  }
}
