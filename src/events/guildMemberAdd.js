const { Events } = require('discord.js');
const { readJson } = require('../utils/storage');
const { createEmbed } = require('../utils/embeds');
const config = require('../config');

module.exports = {
    name: Events.GuildMemberAdd,
    async execute(member) {
        const guilds = readJson('guilds.json', {});
        const settings = guilds[member.guild.id]?.greeting;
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
