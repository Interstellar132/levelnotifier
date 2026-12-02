const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');

module.exports = {
    data: new SlashCommandBuilder()
    .setName('contactinfo')
    .setDescription('Interstellar\'s contact information'),

    async execute(interaction, client) {
        const devID = process.env.devID;
        const devInf = await client.users.fetch(devID);
        const devPFP = devInf.displayAvatarURL({ size: 1024 });

        const contactCard = new EmbedBuilder()
        .setTitle('Interstellar\'s contact information.')
        .setDescription('If you have any issues with Level Notifier, you can contact Interstellar via listed socials.')
        .setColor('Blurple')
        .setThumbnail(devPFP)
        .setImage('https://cdn.discordapp.com/attachments/772954084919607340/1577767296380837989/Screenshot_2026-12-02_112337.png?ex=6b11c1cc&is=6b10704c&hm=f1044b85d1d475af451cdfcb7aa7dceebd5629a9dea2d61d75b591a98ab4e1d5&')
        .addFields(
            { name: ':envelope: Acceptible forms of contact.', value: '--------------------------', inline: false },
            { name: ``, value: '<:discord:1577751524640030830> [Support Server](https://discord.gg/96d9rkbVCq)', inline: false },
            { name: ``, value: '<:twitter:1577751522421248091> [Twitter](https://x.com/interstellar315)', inline: false },
            { name: ``, value: '<:twitch:1577751532764405901> [Twitch](https://www.twitch.tv/interstellar_ca)', inline: false },
            { name: ``, value: '<:tiktok:1577751526909411359> [TikTok](https://www.tiktok.com/@interstellar315)', inline: false },
            { name: ``, value: '<:instagram:1577751530394755122> [Instagram](https://www.instagram.com/interstellar_ca1)', inline: false },
            { name: '', value: '--------------------------', inline: false },
            { name: '', value: 'If you\'re contacting about an issue with Level Notifier, please provide your server ID as well as the response you\'re getting.'}
        )
        .setTimestamp();

        return interaction.reply({
            embeds: [contactCard],
            ephemeral: true
        });

    }
}