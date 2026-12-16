const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const { successEmbed, errorEmbed, replyAuto } = require('../../utils/embeds');

async function runPurge(channel, member, amount, targetUser = null) {
    if (!member.permissions.has(PermissionFlagsBits.ManageMessages)) {
        return { error: 'You need the **Manage Messages** permission to purge messages.' };
    }

    if (!Number.isInteger(amount) || amount < 1 || amount > 100) {
        return { error: 'Please specify an amount between `1` and `100`.' };
    }

    const fetched = await channel.messages.fetch({ limit: Math.min(amount + 1, 100) });
    let toDelete = fetched.filter((m) => Date.now() - m.createdTimestamp < 14 * 24 * 60 * 60 * 1000);
    if (targetUser) {
        toDelete = toDelete.filter((m) => m.author.id === targetUser.id);
    }

    const deleted = await channel.bulkDelete(toDelete.first(amount), true);
    const suffix = targetUser ? ` from ${targetUser}` : '';
    return { embed: successEmbed('Messages Purged', `Deleted **${deleted.size}** message(s)${suffix}.`) };
}

module.exports = {
    name: 'purge',
    aliases: ['clear'],
    description: 'Bulk delete recent messages in a channel',
    data: new SlashCommandBuilder()
        .setName('purge')
        .setDescription('Bulk delete recent messages in a channel')
        .setDefaultMemberPermissions(PermissionFlagsBits.ManageMessages)
        .addIntegerOption((opt) => opt.setName('amount').setDescription('Number of messages (1-100)').setRequired(true).setMinValue(1).setMaxValue(100))
        .addUserOption((opt) => opt.setName('user').setDescription('Only delete messages from this user')),

    async executeSlash(interaction) {
        const amount = interaction.options.getInteger('amount', true);
        const user = interaction.options.getUser('user');
        const result = await runPurge(interaction.channel, interaction.member, amount, user);
        if (result.error) return replyAuto(interaction, { embeds: [errorEmbed(result.error)], ephemeral: true });
        return replyAuto(interaction, { embeds: [result.embed] }, 5000);
    },

    async executePrefix(message, args) {
        const amount = parseInt(args[0], 10);
        if (isNaN(amount)) {
            return replyAuto(message, { embeds: [errorEmbed('Usage: `!purge <1-100> [@user]`')] }, 5000);
        }
        const user = message.mentions.users.first() || null;
        await message.delete().catch(() => {});
        const result = await runPurge(message.channel, message.member, amount, user);
        if (result.error) return replyAuto(message, { embeds: [errorEmbed(result.error)] }, 5000);
        const sent = await message.channel.send({ embeds: [result.embed] });
        setTimeout(() => sent.delete().catch(() => {}), 5000);
    }
};
