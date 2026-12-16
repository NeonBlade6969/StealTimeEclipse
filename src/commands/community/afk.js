const { SlashCommandBuilder } = require('discord.js');
const { readJson, writeJson } = require('../../utils/storage');
const { successEmbed, replyAuto } = require('../../utils/embeds');

function setAfk(guildId, userId, reason) {
    const data = readJson('afk.json', {});
    if (!data[guildId]) data[guildId] = {};
    data[guildId][userId] = { reason: reason || 'AFK', since: Date.now() };
    writeJson('afk.json', data);
}

module.exports = {
    name: 'afk',
    description: 'Set your AFK status with an optional reason',
    data: new SlashCommandBuilder()
        .setName('afk')
        .setDescription('Set your AFK status with an optional reason')
        .addStringOption((opt) => opt.setName('reason').setDescription('AFK reason')),

    async executeSlash(interaction) {
        const reason = interaction.options.getString('reason') || 'AFK';
        setAfk(interaction.guild.id, interaction.user.id, reason);
        return replyAuto(interaction, { embeds: [successEmbed('AFK Set', `You are now AFK: **${reason}**`)], ephemeral: true });
    },

    async executePrefix(message, args) {
        const reason = args.join(' ').trim() || 'AFK';
        setAfk(message.guild.id, message.author.id, reason);
        return replyAuto(message, { embeds: [successEmbed('AFK Set', `${message.author} is now AFK: **${reason}**`)] }, 15000);
    }
};
