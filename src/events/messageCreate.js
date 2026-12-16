const { Events, PermissionFlagsBits } = require('discord.js');
const config = require('../config');
const { readJson, writeJson } = require('../utils/storage');
const { createEmbed, errorEmbed, replyAuto } = require('../utils/embeds');

const EXEMPT_BOT_CHANNEL_COMMANDS = new Set([
    'suggest',
    'report',
    'verify',
    'close',
    'closeticket',
    'add',
    'adduser',
    'remove',
    'removeuser',
    'claim',
    'rename',
    'priority'
]);

const stickyCooldowns = new Map();

module.exports = {
    name: Events.MessageCreate,
    async execute(message, client) {
        if (message.author.bot || !message.guild) return;

        const guilds = readJson('guilds.json', {});
        const guildSettings = guilds[message.guild.id] || {};

        if (guildSettings.suggestChannelId === message.channel.id) {
            const isSuggestCmd = message.content.toLowerCase().startsWith(`${config.prefix}suggest`);
            if (!isSuggestCmd && !message.member.permissions.has(PermissionFlagsBits.ManageMessages)) {
                await message.delete().catch(() => {});
                return;
            }
        }

        const afkData = readJson('afk.json', {});
        const guildAfk = afkData[message.guild.id] || {};
        if (guildAfk[message.author.id] && !message.content.toLowerCase().startsWith(`${config.prefix}afk`)) {
            delete guildAfk[message.author.id];
            afkData[message.guild.id] = guildAfk;
            writeJson('afk.json', afkData);
            await replyAuto(message, {
                embeds: [createEmbed({ description: `Welcome back ${message.author}, your AFK status has been removed.`, color: config.colors.success })]
            }, 5000);
        }

        if (message.mentions.users.size > 0) {
            for (const user of message.mentions.users.values()) {
                if (guildAfk[user.id]) {
                    const unix = Math.floor(guildAfk[user.id].since / 1000);
                    const notice = await message.reply({
                        embeds: [
                            createEmbed({
                                description: `**${user.tag}** is currently AFK: ${guildAfk[user.id].reason} (<t:${unix}:R>)`,
                                color: config.colors.info
                            })
                        ]
                    }).catch(() => null);
                    if (notice) setTimeout(() => notice.delete().catch(() => {}), 10000);
                    break;
                }
            }
        }

        if (!message.content.startsWith(config.prefix)) {
            if (Array.isArray(guildSettings.tags) && guildSettings.tags.length > 0) {
                const lower = message.content.toLowerCase();
                const matched = guildSettings.tags.find((t) => lower.includes(t.keyword.toLowerCase()));
                if (matched) {
                    const replyMsg = await message.reply({ content: matched.response }).catch(() => null);
                    if (replyMsg) {
                        setTimeout(() => replyMsg.delete().catch(() => {}), 10000);
                    }
                }
            }

            const sticky = guildSettings.sticky?.[message.channel.id];
            if (sticky) {
                const lastRun = stickyCooldowns.get(message.channel.id) || 0;
                if (Date.now() - lastRun > 2000) {
                    stickyCooldowns.set(message.channel.id, Date.now());
                    if (sticky.messageId) {
                        const oldMsg = await message.channel.messages.fetch(sticky.messageId).catch(() => null);
                        if (oldMsg) await oldMsg.delete().catch(() => {});
                    }
                    const newMsg = await message.channel.send({
                        embeds: [createEmbed({ title: 'Sticky Message', description: sticky.content, color: config.colors.warning })]
                    }).catch(() => null);
                    if (newMsg) {
                        guildSettings.sticky[message.channel.id].messageId = newMsg.id;
                        guilds[message.guild.id] = guildSettings;
                        writeJson('guilds.json', guilds);
                    }
                }
            }
            return;
        }

        const args = message.content.slice(config.prefix.length).trim().split(/\s+/);
        const commandName = args.shift()?.toLowerCase();
        if (!commandName) return;

        const resolvedName = client.aliases.get(commandName) || commandName;
        const command = client.commands.get(resolvedName);
        if (!command || !command.executePrefix) return;

        if (message.guild.id !== '1580511449178968106') {
            await message.reply("This server isn't authorised to use this bot, ask <@752225209481691268> to authorise your server").catch(() => {});
            return;
        }

        const isMod =
            message.member.permissions.has(PermissionFlagsBits.ModerateMembers) ||
            message.member.permissions.has(PermissionFlagsBits.ManageMessages);

        if (
            guildSettings.botChannelId &&
            message.channel.id !== guildSettings.botChannelId &&
            !isMod &&
            !EXEMPT_BOT_CHANNEL_COMMANDS.has(resolvedName)
        ) {
            await replyAuto(message, {
                embeds: [errorEmbed(`Please use bot commands in <#${guildSettings.botChannelId}>.`)]
            }, 5000);
            return;
        }

        try {
            await command.executePrefix(message, args, client);
        } catch (error) {
            console.error(`Error in prefix command ${resolvedName}:`, error);
            await message.reply({ embeds: [errorEmbed('An unexpected error occurred while running that command.')] }).catch(() => {});
        }
    }
};
