const express = require('express');
const { listUsers, updateUserRoleAndStatus } = require('../controllers/userController');
const { protect, authorize } = require('../middleware/authMiddleware');
const { validateObjectIdParam, validateUserUpdatePayload } = require('../middleware/validateMiddleware');
const { ROLES } = require('../utils/constants');

const router = express.Router();

router.use(protect, authorize(ROLES.ADMIN));

router.get('/', listUsers);
router.patch('/:id', validateObjectIdParam('id'), validateUserUpdatePayload, updateUserRoleAndStatus);

module.exports = router;
