const express = require("express");
const router = express.Router();
const { User } = require('../models/mysql');

router.get("/code", async (req, res) => {
    const { locationId } = req.query;
    const user = await User.findOne({ where: { locationId } });
    if (user) {
        res.send({ connectionCode: user.connectionCode });
    } else {
        res.status(404).send('User not found');
    }
});

module.exports = router;    