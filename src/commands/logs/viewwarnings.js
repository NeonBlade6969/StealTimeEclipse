const { SlashCommandBuilder } = require('discord.js');
const { getUserWarnings, resolveMember } = require('../../utils/moderation');
const { createEmbed, errorEmbed } = require('../../utils/embeds');
const config = require('../../config');

function buildUserWarningsEmbed(targetUser, warnings) {
    if (warnings.length === 0) {
        return createEmbed({
            title: `Warnings for ${targetUser.tag}`,
            description: 'This user has no warnings.',
            color: config.colors.success,
            thumbnail: targetUser.displayAvatarURL({ dynamic: true })
        });
    }

    const recent = warnings.slice(0, 10);
    const lines = recent.map((warn, index) => {
        const unix = Math.floor(warn.timestamp / 1000);
        return [
            `**${index + 1}.** ${warn.reason}`,
            `By: <@${warn.moderatorId}> (\`${warn.moderatorTag || warn.moderatorId}\`) • <t:${unix}:f> (<t:${unix}:R>)`
        ].join('\n');
    });

    return createEmbed({
        title: `Warnings for ${targetUser.tag}`,
        description: lines.join('\n\n'),
        color: config.colors.warning,
        thumbnail: targetUser.displayAvatarURL({ dynamic: true }),
        footer: `Total Warnings: ${warnings.length}`
    });
}

module.exports = {
    name: 'viewwarnings',
    aliases: ['viewwarning', 'warnings'],
    description: 'View your own warnings or another player\'s warnings',
    data: new SlashCommandBuilder()
        .setName('viewwarnings')
        .setDescription('View your own warnings or another player\'s warnings')
        .addUserOption((opt) => opt.setName('user').setDescription('Player to check warnings for')),

    async executeSlash(interaction) {
        const targetUser = interaction.options.getUser('user') || interaction.user;
        const warnings = getUserWarnings(interaction.guild.id, targetUser.id);
        return interaction.reply({ embeds: [buildUserWarningsEmbed(targetUser, warnings)] });
    },

    async executePrefix(message, args) {
        let targetUser = message.author;
        if (args[0]) {
            const member = await resolveMember(message.guild, args[0]);
            if (!member) {
                return message.reply({ embeds: [errorEmbed('Could not find that player in this server.')] });
            }
            targetUser = member.user;
        }
        const warnings = getUserWarnings(message.guild.id, targetUser.id);
        return message.reply({ embeds: [buildUserWarningsEmbed(targetUser, warnings)] });
    }
};
