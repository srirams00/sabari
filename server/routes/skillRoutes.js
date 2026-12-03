const express = require('express');
const skillController = require('../controllers/skillController');

const router = express.Router();

router.get('/', skillController.listAllSkills);

module.exports = router;
