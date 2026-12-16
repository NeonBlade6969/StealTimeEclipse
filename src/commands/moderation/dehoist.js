const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const { successEmbed, errorEmbed, replyAuto } = require('../../utils/embeds');

async function runDehoist(guild, moderatorMember) {
    if (!moderatorMember.permissions.has(PermissionFlagsBits.ManageNicknames)) {
        return { error: 'You need the **Manage Nicknames** permission to dehoist members.' };
    }

    const members = await guild.members.fetch();
    let renamed = 0;

    for (const member of members.values()) {
        if (member.user.bot || !member.manageable) continue;
        if (/^[^a-zA-Z0-9]/.test(member.displayName)) {
            const cleaned = member.displayName.replace(/^[^a-zA-Z0-9]+/, '').trim() || 'Dehoisted Member';
            await member.setNickname(cleaned.slice(0, 32), 'Dehoisted special-character prefix').catch(() => {});
            renamed += 1;
        }
    }

    return { embed: successEmbed('Dehoist Complete', `Renamed **${renamed}** member(s) with special-character prefixes.`) };
}

module.exports = {
    name: 'dehoist',
    description: 'Rename members whose display names start with special characters',
    data: new SlashCommandBuilder()
        .setName('dehoist')
        .setDescription('Rename members whose display names start with special characters')
        .setDefaultMemberPermissions(PermissionFlagsBits.ManageNicknames),

    async executeSlash(interaction) {
        await interaction.deferReply();
        const result = await runDehoist(interaction.guild, interaction.member);
        if (result.error) return replyAuto(interaction, { embeds: [errorEmbed(result.error)] }, 5000);
        return replyAuto(interaction, { embeds: [result.embed] }, 5000);
    },

    async executePrefix(message) {
        const result = await runDehoist(message.guild, message.member);
        if (result.error) return replyAuto(message, { embeds: [errorEmbed(result.error)] }, 5000);
        return replyAuto(message, { embeds: [result.embed] }, 5000);
    }
};
