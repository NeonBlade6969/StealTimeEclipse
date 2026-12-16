const { SlashCommandBuilder, PermissionFlagsBits, parseEmoji } = require('discord.js');
const { successEmbed, errorEmbed, replyAuto } = require('../../utils/embeds');

async function runStealEmoji(guild, member, emojiInput, customName) {
    if (!member.permissions.has(PermissionFlagsBits.ManageGuildExpressions)) {
        return { error: 'You need the **Manage Expressions** permission to steal emojis.' };
    }
    const parsed = parseEmoji(emojiInput);
    if (!parsed || !parsed.id) {
        return { error: 'Please provide a valid custom Discord emoji (not a standard Unicode emoji).' };
    }
    const ext = parsed.animated ? 'gif' : 'png';
    const url = `https://cdn.discordapp.com/emojis/${parsed.id}.${ext}`;
    const name = (customName || parsed.name).replace(/[^a-zA-Z0-9_]/g, '').slice(0, 32) || 'stolen_emoji';
    const created = await guild.emojis.create({ attachment: url, name });
    return { embed: successEmbed('Emoji Added', `Added ${created} as \`:${created.name}:\``) };
}

module.exports = {
    name: 'stealemoji',
    description: 'Copy a custom emoji from another server into this server',
    data: new SlashCommandBuilder()
        .setName('stealemoji')
        .setDescription('Copy a custom emoji from another server into this server')
        .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuildExpressions)
        .addStringOption((opt) => opt.setName('emoji').setDescription('Custom emoji to copy').setRequired(true))
        .addStringOption((opt) => opt.setName('name').setDescription('Optional name for the emoji')),

    async executeSlash(interaction) {
        const emoji = interaction.options.getString('emoji', true);
        const name = interaction.options.getString('name');
        const result = await runStealEmoji(interaction.guild, interaction.member, emoji, name);
        if (result.error) return replyAuto(interaction, { embeds: [errorEmbed(result.error)], ephemeral: true });
        return replyAuto(interaction, { embeds: [result.embed] }, 15000);
    },

    async executePrefix(message, args) {
        if (!args[0]) return replyAuto(message, { embeds: [errorEmbed('Usage: `!stealemoji <emoji> [name]`')] }, 15000);
        const result = await runStealEmoji(message.guild, message.member, args[0], args[1]);
        if (result.error) return replyAuto(message, { embeds: [errorEmbed(result.error)] }, 15000);
        return replyAuto(message, { embeds: [result.embed] }, 15000);
    }
};
