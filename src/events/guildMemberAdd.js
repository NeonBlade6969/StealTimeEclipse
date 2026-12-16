const { Events } = require('discord.js');
const { readJson, writeJson } = require('../utils/storage');
const { createEmbed } = require('../utils/embeds');
const config = require('../config');

module.exports = {
    name: Events.GuildMemberAdd,
    async execute(member, client) {
        const guilds = readJson('guilds.json', {});
        const guildCfg = guilds[member.guild.id] || {};

        if (guildCfg.autoroleId) {
            const role = member.guild.roles.cache.get(guildCfg.autoroleId);
            if (role) await member.roles.add(role).catch(() => {});
        }

        if (guildCfg.antiraid?.enabled && guildCfg.antiraid.channelId) {
            if (guildCfg.antiraid.verifiedRoleId && member.roles.cache.has(guildCfg.antiraid.verifiedRoleId)) {
                await member.roles.remove(guildCfg.antiraid.verifiedRoleId).catch(() => {});
            }
            const raidChannel = member.guild.channels.cache.get(guildCfg.antiraid.channelId);
            if (raidChannel) {
                await raidChannel.send({
                    content: `${member}`,
                    embeds: [
                        createEmbed({
                            title: '🛡️ Anti-Raid Verification Required',
                            description: `${member} joined while **Anti-Raid Mode** is active.\nA staff member must run \`!verifyuser ${member} <reason>\` to verify them.`,
                            color: config.colors.warning
                        })
                    ]
                }).catch(() => {});
            }
        }

        const cachedInvites = client.inviteCache.get(member.guild.id);
        const newInvites = await member.guild.invites.fetch().catch(() => null);
        if (cachedInvites && newInvites) {
            const used = newInvites.find((inv) => (inv.uses || 0) > (cachedInvites.get(inv.code) || 0));
            client.inviteCache.set(member.guild.id, new Map(newInvites.map((inv) => [inv.code, inv.uses || 0])));
            if (used && used.inviter) {
                const invData = readJson('invites.json', {});
                if (!invData[member.guild.id]) invData[member.guild.id] = {};
                if (!invData[member.guild.id][used.inviter.id]) {
                    invData[member.guild.id][used.inviter.id] = { count: 0, invited: [] };
                }
                invData[member.guild.id][used.inviter.id].count += 1;
                invData[member.guild.id][used.inviter.id].invited.push(member.id);
                writeJson('invites.json', invData);
            }
        }

        const settings = guildCfg.greeting;
        if (!settings || !settings.enabled || !settings.channelId || !settings.message) return;

        const channel = member.guild.channels.cache.get(settings.channelId);
        if (!channel) return;

        const formatted = settings.message
            .replace(/\{user\}/gi, `${member}`)
            .replace(/\{username\}/gi, member.user.username)
            .replace(/\{server\}/gi, member.guild.name)
            .replace(/\{membercount\}/gi, String(member.guild.memberCount));

        const embed = createEmbed({
            title: `Welcome to ${member.guild.name}!`,
            description: formatted,
            color: config.colors.primary,
            thumbnail: member.user.displayAvatarURL({ dynamic: true }),
            footer: `Member #${member.guild.memberCount}`
        });

        await channel.send({ content: `${member}`, embeds: [embed] }).catch(() => {});
    }
};
