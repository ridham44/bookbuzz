module.exports = {
    jwt: {
        accessTokenSecret: process.env.JWT_SECRET,

        accessTokenExpiry: process.env.JWT_EXPIRY,
    },
};
