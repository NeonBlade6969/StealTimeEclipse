const { Events, ChannelType, PermissionFlagsBits } = require('discord.js');
const { readJson } = require('../utils/storage');
const { addTimer } = require('../utils/timers');

module.exports = {
    name: Events.VoiceStateUpdate,
    async execute(oldState, newState, client) {
        const guild = newState.guild || oldState.guild;
        if (!guild) return;

        if (oldState.channelId && client.tempVCs.has(oldState.channelId)) {
            const oldCh = guild.channels.cache.get(oldState.channelId);
            if (oldCh && oldCh.members.size === 0) {
                client.tempVCs.delete(oldState.channelId);
                await oldCh.delete('Temporary voice channel empty').catch(() => {});
            }
        }

        if (!newState.channelId) return;
        const guilds = readJson('guilds.json', {});
        const tempVcCfg = guilds[guild.id]?.tempvc;
        if (!tempVcCfg || newState.channelId !== tempVcCfg.hubChannelId) return;

        const member = newState.member;
        const vcName = (tempVcCfg.nameTemplate || '{user}\'s VC').replace(/\{user\}/gi, member.user.username);
        const created = await guild.channels.create({
            name: vcName,
            type: ChannelType.GuildVoice,
            parent: tempVcCfg.categoryId,
            userLimit: tempVcCfg.userLimit || 0,
            permissionOverwrites: [
                {
                    id: member.id,
                    allow: [PermissionFlagsBits.ManageChannels, PermissionFlagsBits.MoveMembers, PermissionFlagsBits.Connect]
                }
            ]
        }).catch(() => null);

        if (!created) return;
        client.tempVCs.set(created.id, member.id);
        await member.voice.setChannel(created).catch(() => {});

        if (tempVcCfg.durationMs > 0) {
            addTimer({
                type: 'tempvc',
                guildId: guild.id,
                channelId: created.id,
                expiresAt: Date.now() + tempVcCfg.durationMs
            });
        }
    }
};
