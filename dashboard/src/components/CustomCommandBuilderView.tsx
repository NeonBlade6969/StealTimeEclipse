'use client';

import { useState } from 'react';

interface ArgOption {
  name: string;
  description: string;
  type: number;
}

const JS_TEMPLATE = `const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('welcome-info')
    .setDescription('Shows welcome info for Steal Time: Eclipse'),

  async executeSlash(interaction) {
    const embed = new EmbedBuilder()
      .setTitle('Steal Time: Eclipse')
      .setDescription(\`Welcome \${interaction.user} to **\${interaction.guild.name}**!\`)
      .setColor(0x7B2CBF);

    await interaction.reply({ embeds: [embed] });
  }
};`;

const GO_TEMPLATE = `package commands

import (
	"fmt"
	"github.com/bwmarrin/discordgo"
)

func HandleWelcomeInfo(s *discordgo.Session, i *discordgo.InteractionCreate) {
	embed := &discordgo.MessageEmbed{
		Title:       "Steal Time: Eclipse",
		Description: fmt.Sprintf("Welcome <@%s> to Steal Time: Eclipse!", i.Member.User.ID),
		Color:       0x7B2CBF,
	}

	_ = s.InteractionRespond(i.Interaction, &discordgo.InteractionResponse{
		Type: discordgo.InteractionResponseChannelMessageWithSource,
		Data: &discordgo.InteractionResponseData{
			Embeds: []*discordgo.MessageEmbed{embed},
		},
	})
}`;

export default function CustomCommandBuilderView({
  onToast
}: {
  onToast: (type: 'ok' | 'err', msg: string) => void;
}) {
  const [builderMode, setBuilderMode] = useState<'visual' | 'code'>('visual');
  const [codeLang, setCodeLang] = useState<'js' | 'go'>('js');
  const [jsCode, setJsCode] = useState(JS_TEMPLATE);
  const [goCode, setGoCode] = useState(GO_TEMPLATE);

  const [name, setName] = useState('welcome-info');
  const [trigger, setTrigger] = useState<'slash' | 'prefix'>('slash');
  const [description, setDescription] = useState('Shows welcome info for Steal Time: Eclipse');
  const [action, setAction] = useState('Send Embed');
  const [response, setResponse] = useState('Welcome {user.mention} to **{server.name}**! We now have {member.count} members.');
  const [options, setOptions] = useState<ArgOption[]>([]);
  const [publishing, setPublishing] = useState(false);

  const previewText = response
    .replace(/\{user\}/g, 'Alex')
    .replace(/\{user\.mention\}/g, '@Alex')
    .replace(/\{server\.name\}/g, 'Steal Time: Eclipse')
    .replace(/\{member\.count\}/g, '1,240')
    .replace(/\{arg1\}/g, 'example');

  async function handlePublish() {
    setPublishing(true);
    try {
      const res = await fetch('/api/discord/custom-commands', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, description, options })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to publish');
      onToast('ok', `Published /${name} to Discord!`);
    } catch (err) {
      onToast('err', err instanceof Error ? err.message : 'Failed to publish command');
    } finally {
      setPublishing(false);
    }
  }

  function downloadCode() {
    const content = codeLang === 'js' ? jsCode : goCode;
    const ext = codeLang === 'js' ? 'js' : 'go';
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${name || 'command'}.${ext}`;
    a.click();
    URL.revokeObjectURL(url);
    onToast('ok', `Downloaded ${name || 'command'}.${ext}`);
  }

  return (
    <div className="animate-panel space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-2">
          <button
            onClick={() => setBuilderMode('visual')}
            className={`rounded-lg px-4 py-2 text-sm font-medium transition ${
              builderMode === 'visual' ? 'bg-[#5865F2] text-white' : 'bg-[#2b2d31] text-zinc-300 hover:bg-[#35373c]'
            }`}
          >
            🎨 Visual Builder
          </button>
          <button
            onClick={() => setBuilderMode('code')}
            className={`rounded-lg px-4 py-2 text-sm font-medium transition ${
              builderMode === 'code' ? 'bg-[#5865F2] text-white' : 'bg-[#2b2d31] text-zinc-300 hover:bg-[#35373c]'
            }`}
          >
            💻 Code Editor (JS / Go)
          </button>
        </div>

        <button
          type="button"
          disabled={publishing}
          onClick={handlePublish}
          className="rounded-lg bg-[#5865F2] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#4752C4] disabled:opacity-50"
        >
          {publishing ? 'Publishing...' : '🚀 Publish Slash Command to Discord'}
        </button>
      </div>

      {builderMode === 'visual' ? (
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="space-y-4 rounded-xl border border-[#1e1f22] bg-[#2b2d31] p-5">
            <h2 className="text-lg font-semibold text-white">No-Code Command Builder</h2>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs text-zinc-400">Command Name</label>
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full rounded-lg bg-[#1e1f22] px-3 py-2 text-sm text-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-zinc-400">Trigger Type</label>
                <select
                  value={trigger}
                  onChange={(e) => setTrigger(e.target.value as 'slash' | 'prefix')}
                  className="w-full rounded-lg bg-[#1e1f22] px-3 py-2 text-sm text-white"
                >
                  <option value="slash">Slash (/)</option>
                  <option value="prefix">Prefix (!)</option>
                </select>
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs text-zinc-400">Description</label>
              <input
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full rounded-lg bg-[#1e1f22] px-3 py-2 text-sm text-white"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs text-zinc-400">Action</label>
              <select
                value={action}
                onChange={(e) => setAction(e.target.value)}
                className="w-full rounded-lg bg-[#1e1f22] px-3 py-2 text-sm text-white"
              >
                <option>Send Text</option>
                <option>Send Embed</option>
                <option>Add/Remove Role</option>
                <option>Kick/Ban/Timeout</option>
                <option>Random Response Picker</option>
                <option>DM User</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs text-zinc-400">Response Template</label>
              <textarea
                rows={4}
                value={response}
                onChange={(e) => setResponse(e.target.value)}
                className="w-full rounded-lg bg-[#1e1f22] px-3 py-2 text-sm text-white"
              />
              <p className="mt-1 text-[11px] text-zinc-400">
                Variables: {'{user}'}, {'{user.mention}'}, {'{server.name}'}, {'{member.count}'}, {'{arg1}'}
              </p>
            </div>

            <div>
              <div className="mb-2 flex items-center justify-between">
                <label className="text-xs text-zinc-400">Arguments ({options.length})</label>
                <button
                  type="button"
                  onClick={() => setOptions([...options, { name: 'arg', description: 'Argument', type: 3 }])}
                  className="rounded bg-[#313338] px-2.5 py-1 text-xs text-zinc-200 hover:bg-[#3b3d44]"
                >
                  + Add Argument
                </button>
              </div>
              {options.map((opt, idx) => (
                <div key={idx} className="mb-2 grid grid-cols-3 gap-2">
                  <input
                    value={opt.name}
                    onChange={(e) => {
                      const next = [...options];
                      next[idx].name = e.target.value;
                      setOptions(next);
                    }}
                    placeholder="name"
                    className="rounded bg-[#1e1f22] px-2 py-1 text-xs text-white"
                  />
                  <select
                    value={opt.type}
                    onChange={(e) => {
                      const next = [...options];
                      next[idx].type = Number(e.target.value);
                      setOptions(next);
                    }}
                    className="rounded bg-[#1e1f22] px-2 py-1 text-xs text-white"
                  >
                    <option value={3}>String</option>
                    <option value={4}>Number</option>
                    <option value={6}>User</option>
                    <option value={7}>Channel</option>
                  </select>
                  <button
                    type="button"
                    onClick={() => setOptions(options.filter((_, i) => i !== idx))}
                    className="rounded bg-red-950/60 text-xs text-red-300"
                  >
                    Remove
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-[#1e1f22] bg-[#2b2d31] p-5">
            <p className="mb-3 text-xs font-medium uppercase tracking-wider text-zinc-400">Live Discord Preview</p>
            <div className="rounded-lg bg-[#313338] p-4">
              <div className="mb-2 text-xs text-zinc-400">
                Used <span className="rounded bg-[#5865F2]/20 px-1.5 py-0.5 text-[#99aab5]">{trigger === 'slash' ? `/${name}` : `!${name}`}</span>
              </div>
              {action === 'Send Embed' ? (
                <div className="rounded bg-[#2b2d31] p-3" style={{ borderLeft: '4px solid #5865F2' }}>
                  <div className="text-sm font-semibold text-white">{name}</div>
                  <div className="mt-1 whitespace-pre-wrap text-sm text-zinc-300">{previewText}</div>
                </div>
              ) : (
                <p className="whitespace-pre-wrap text-sm text-zinc-200">{previewText}</p>
              )}
            </div>
          </div>
        </div>
      ) : (
        <div className="rounded-xl border border-[#1e1f22] bg-[#2b2d31] p-5">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setCodeLang('js')}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  codeLang === 'js' ? 'bg-amber-500/20 text-amber-300 ring-1 ring-amber-500/50' : 'bg-[#1e1f22] text-zinc-400'
                }`}
              >
                JavaScript (discord.js)
              </button>
              <button
                type="button"
                onClick={() => setCodeLang('go')}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  codeLang === 'go' ? 'bg-cyan-500/20 text-cyan-300 ring-1 ring-cyan-500/50' : 'bg-[#1e1f22] text-zinc-400'
                }`}
              >
                Go (discordgo)
              </button>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard.writeText(codeLang === 'js' ? jsCode : goCode);
                  onToast('ok', 'Copied code to clipboard');
                }}
                className="rounded-lg bg-[#313338] px-3 py-1.5 text-xs font-medium text-zinc-200 hover:bg-[#3b3d44]"
              >
                📋 Copy Code
              </button>
              <button
                type="button"
                onClick={downloadCode}
                className="rounded-lg bg-[#313338] px-3 py-1.5 text-xs font-medium text-zinc-200 hover:bg-[#3b3d44]"
              >
                ⬇️ Download .{codeLang}
              </button>
            </div>
          </div>

          <div className="mb-3 grid grid-cols-2 gap-3">
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Slash command name (e.g. welcome-info)"
              className="rounded-lg bg-[#1e1f22] px-3 py-2 text-sm text-white"
            />
            <input
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Slash command description"
              className="rounded-lg bg-[#1e1f22] px-3 py-2 text-sm text-white"
            />
          </div>

          <textarea
            rows={16}
            spellCheck={false}
            value={codeLang === 'js' ? jsCode : goCode}
            onChange={(e) => (codeLang === 'js' ? setJsCode(e.target.value) : setGoCode(e.target.value))}
            className="w-full rounded-xl border border-[#111214] bg-[#141518] p-4 font-mono text-xs leading-relaxed text-zinc-100 focus:outline-none focus:ring-1 focus:ring-[#5865F2]"
          />
        </div>
      )}
    </div>
  );
}
