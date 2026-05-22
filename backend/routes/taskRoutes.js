const express = require('express');
const router = express.Router();

const { createTask, getTasks, getTask, updateTask, deleteTask, getMyTasks } = require('../controllers/taskController');
const { protect } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { createTaskValidators, updateTaskValidators } = require('../validators/taskValidators');

router.use(protect);

router.get('/my-tasks', getMyTasks);

router.route('/')
  .get(getTasks)
  .post(createTaskValidators, validate, createTask);

router.route('/:id')
  .get(getTask)
  .patch(updateTaskValidators, validate, updateTask)
  .delete(deleteTask);

module.exports = router;
