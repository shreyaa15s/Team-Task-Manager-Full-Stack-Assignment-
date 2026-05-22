const express = require('express');
const router = express.Router();

const {
  createProject, getProjects, getProject, updateProject,
  deleteProject, addMember, removeMember, getProjectStats,
} = require('../controllers/projectController');
const { protect } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { createProjectValidators, updateProjectValidators } = require('../validators/projectValidators');
const { body } = require('express-validator');

router.use(protect);

router.route('/')
  .get(getProjects)
  .post(createProjectValidators, validate, createProject);

router.route('/:id')
  .get(getProject)
  .patch(updateProjectValidators, validate, updateProject)
  .delete(deleteProject);

router.get('/:id/stats', getProjectStats);

router.post('/:id/members', [
  body('userId').notEmpty().isMongoId().withMessage('Valid user ID required'),
  body('role').optional().isIn(['admin', 'member']).withMessage('Role must be admin or member'),
], validate, addMember);

router.delete('/:id/members/:userId', removeMember);

module.exports = router;
