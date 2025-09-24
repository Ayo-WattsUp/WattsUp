const express = require("express");
const router = express.Router();
const { User } = require('../models/mysql');

router.get("/auth/code", async (req, res) => {
    const { locationId } = req.query;
    const user = await User.findOne({ where: { locationId } });
    if (user) {
        res.send({ code: user.connectionCode });
    } else {
        res.status(404).send('User not found');
    }
});

module.exports = router;    