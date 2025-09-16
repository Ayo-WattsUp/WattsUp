// storage/db-context-store.js
const { encrypt, decrypt } = require('../lib/crypto');

class DbContextStore {
    constructor(stConnectionModel) {
        this.StConnection = stConnectionModel;
    }

    async get(installedAppId) {
        try {
            const record = await this.StConnection.findOne({ where: { installed_app_id: installedAppId } });
            if (record && record.context) {
                const decryptedContext = decrypt(record.context);
                return JSON.parse(decryptedContext);
            }
        } catch (e) {
            console.error(`Error getting context for ${installedAppId}`, e);
        }
        return undefined;
    }

    async put(context) {
        try {
            const installedAppId = context.installedAppId;
            const encryptedContext = encrypt(JSON.stringify(context));

            const [record, created] = await this.StConnection.findOrCreate({
                where: { installed_app_id: installedAppId },
                defaults: {
                    installed_app_id: installedAppId,
                    context: encryptedContext,
                    user_id: context.user_id // OAuth 시작 시 세션에서 user_id를 주입해야 함
                }
            });

            if (!created) {
                record.context = encryptedContext;
                await record.save();
            }
        } catch (e) {
            console.error(`Error putting context for ${context.installedAppId}`, e);
        }
    }
}

module.exports = DbContextStore;