const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const { getActiveTicket, getTicketsData, saveTicketsData } = require('../../utils/tickets');
const { successEmbed, errorEmbed, replyAuto } = require('../../utils/embeds');

const PRIORITY_PREFIX = {
    low: '🟢',
    medium: '🟡',
    high: '🔴'
};

async function setPriority(channel, member, level) {
    const ticket = getActiveTicket(channel.id);
    if (!ticket) return { error: 'This command can only be used inside an active ticket channel.' };
    if (!member.permissions.has(PermissionFlagsBits.ManageChannels)) {
        return { error: 'Only staff members can change ticket priority.' };
    }
    const clean = level?.toLowerCase();
    if (!PRIORITY_PREFIX[clean]) return { error: 'Priority must be `low`, `medium`, or `high`.' };

    const data = getTicketsData();
    data.active[channel.id].priority = clean;
    saveTicketsData(data);

    const baseName = channel.name.replace(/^[🟢🟡🔴]-/, '');
    await channel.setName(`${PRIORITY_PREFIX[clean]}-${baseName}`.slice(0, 95)).catch(() => {});
    return { embed: successEmbed('Ticket Priority Updated', `Priority set to **${clean.toUpperCase()}** ${PRIORITY_PREFIX[clean]}.`) };
}

module.exports = {
    name: 'priority',
    description: 'Set the priority level of the current ticket',
    data: new SlashCommandBuilder()
        .setName('priority')
        .setDescription('Set the priority level of the current ticket')
        .addStringOption((opt) =>
            opt.setName('level').setDescription('Priority level').setRequired(true).addChoices(
                { name: 'Low', value: 'low' },
                { name: 'Medium', value: 'medium' },
                { name: 'High', value: 'high' }
            )
        ),

    async executeSlash(interaction) {
        const level = interaction.options.getString('level', true);
        const result = await setPriority(interaction.channel, interaction.member, level);
        if (result.error) return replyAuto(interaction, { embeds: [errorEmbed(result.error)], ephemeral: true });
        return replyAuto(interaction, { embeds: [result.embed] }, 15000);
    },

    async executePrefix(message, args) {
        if (!args[0]) return replyAuto(message, { embeds: [errorEmbed('Usage: `!priority <low|medium|high>`')] }, 15000);
        const result = await setPriority(message.channel, message.member, args[0]);
        if (result.error) return replyAuto(message, { embeds: [errorEmbed(result.error)] }, 15000);
        return replyAuto(message, { embeds: [result.embed] }, 15000);
    }
};
