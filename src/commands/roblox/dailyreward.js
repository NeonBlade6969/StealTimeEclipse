const { SlashCommandBuilder } = require('discord.js');
const { generateDailyCode } = require('../../utils/roblox');
const { createEmbed, errorEmbed, replyAuto } = require('../../utils/embeds');
const config = require('../../config');

function buildDailyEmbed(result) {
    if (result.cooldown) {
        return errorEmbed(`You already claimed your daily reward code! You can claim again <t:${result.nextClaimUnix}:R>.`);
    }
    return createEmbed({
        title: '🎁 Daily Roblox Reward Code',
        description: [
            `Here is your personal daily code (only you can see this):`,
            `\`\`\`${result.code}\`\`\``,
            `Redeem it in **Steal Time: Eclipse** on Roblox for **300–5,000 Time**!`,
            `*Your first redemption also links your Roblox account and grants the **Community Member** chat tag.*`
        ].join('\n'),
        color: config.colors.success
    });
}

module.exports = {
    name: 'dailyreward',
    description: 'Get your daily Roblox reward code (STE-DAILY-CODEID)',
    data: new SlashCommandBuilder()
        .setName('dailyreward')
        .setDescription('Get your daily Roblox reward code (STE-DAILY-CODEID)'),

    async executeSlash(interaction) {
        const result = generateDailyCode(interaction.user.id, interaction.user.tag);
        return interaction.reply({ embeds: [buildDailyEmbed(result)], ephemeral: true });
    },

    async executePrefix(message) {
        const result = generateDailyCode(message.author.id, message.author.tag);
        const embed = buildDailyEmbed(result);
        try {
            await message.author.send({ embeds: [embed] });
            return replyAuto(message, {
                embeds: [createEmbed({ description: `${message.author}, check your DMs for your daily reward code!`, color: config.colors.success })]
            }, 15000);
        } catch {
            return replyAuto(message, {
                embeds: [errorEmbed(`${message.author}, I couldn't DM you! Please enable DMs or use \`/dailyreward\` so only you can see your code.`)]
            }, 15000);
        }
    }
};
