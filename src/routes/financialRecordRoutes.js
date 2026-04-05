const express = require('express');
const {
  createRecord,
  listRecords,
  getRecordById,
  updateRecord,
  deleteRecord,
} = require('../controllers/financialRecordController');
const { protect, authorize } = require('../middleware/authMiddleware');
const {
  validateRecordListQuery,
  validateFinancialRecordPayload,
  validateFinancialRecordUpdatePayload,
  validateObjectIdParam,
} = require('../middleware/validateMiddleware');
const { ROLES } = require('../utils/constants');

const router = express.Router();

router.use(protect);

router.get('/', authorize(ROLES.VIEWER, ROLES.ANALYST, ROLES.ADMIN), validateRecordListQuery, listRecords);
router.get('/:id', authorize(ROLES.VIEWER, ROLES.ANALYST, ROLES.ADMIN), validateObjectIdParam('id'), getRecordById);
router.post('/', authorize(ROLES.ADMIN), validateFinancialRecordPayload, createRecord);
router.patch('/:id', authorize(ROLES.ADMIN), validateObjectIdParam('id'), validateFinancialRecordUpdatePayload, updateRecord);
router.delete('/:id', authorize(ROLES.ADMIN), validateObjectIdParam('id'), deleteRecord);

module.exports = router;
