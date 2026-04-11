const express = require('express');
const { askAssistant } = require('../controllers/aiAssistantController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protect);

router.post('/assistant', askAssistant);

module.exports = router;
