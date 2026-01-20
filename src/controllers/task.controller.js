const mongoose = require('mongoose');
const Task = require('../models/Task');

function buildTaskQuery({ status, priority, search }, user) {
  const q = {};

  if (user.role !== 'admin') {
    q.createdBy = user.id;
  }

  if (status) q.status = status;
  if (priority) q.priority = priority;

  if (search) {
    q.$or = [
      { title: { $regex: search, $options: 'i' } },
      { description: { $regex: search, $options: 'i' } },
    ];
  }

  return q;
}

exports.createTask = async (req, res, next) => {
  try {
    const { title, description, status, priority, dueDate, assignee } = req.body;

    const doc = await Task.create({
      title,
      description,
      status,
      priority,
      dueDate,
      assignee: assignee || undefined,
      createdBy: req.user.id,
    });

    return res.status(201).json({ success: true, task: doc });
  } catch (err) {
    return next(err);
  }
};

exports.getTasks = async (req, res, next) => {
  try {
    const { status, priority, search } = req.query;
    const q = buildTaskQuery({ status, priority, search }, req.user);

    const tasks = await Task.find(q)
      .sort({ createdAt: -1 })
      .populate('createdBy', 'name email role')
      .populate('assignee', 'name email role');

    return res.status(200).json({ success: true, count: tasks.length, tasks });
  } catch (err) {
    return next(err);
  }
};

exports.getTaskById = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(404).json({ success: false, message: 'Task not found' });
    }

    const task = await Task.findById(id)
      .populate('createdBy', 'name email role')
      .populate('assignee', 'name email role');

    if (!task) return res.status(404).json({ success: false, message: 'Task not found' });

    const isCreator = task.createdBy && task.createdBy._id.toString() === req.user.id;
    const isAssignee = task.assignee && task.assignee._id.toString() === req.user.id;

    if (!(req.user.role === 'admin' || isCreator || isAssignee)) {
      return res.status(403).json({ success: false, message: 'Forbidden' });
    }

    return res.status(200).json({ success: true, task });
  } catch (err) {
    return next(err);
  }
};

exports.updateTask = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(404).json({ success: false, message: 'Task not found' });
    }

    const task = await Task.findById(id);
    if (!task) return res.status(404).json({ success: false, message: 'Task not found' });

    const isCreator = task.createdBy.toString() === req.user.id;
    const isAssignee = task.assignee && task.assignee.toString() === req.user.id;
    const isAdmin = req.user.role === 'admin';

    if (!(isAdmin || isCreator || isAssignee)) {
      return res.status(403).json({ success: false, message: 'Forbidden' });
    }

    const allowedForAssignee = ['status'];
    const allowedForCreatorAdmin = ['title', 'description', 'status', 'priority', 'dueDate', 'assignee'];

    const updates = req.body || {};

    if (isAssignee && !(isAdmin || isCreator)) {
      // assignee can update status only
      const badKeys = Object.keys(updates).filter((k) => !allowedForAssignee.includes(k));
      if (badKeys.length) {
        return res.status(403).json({
          success: false,
          message: 'Assignee can update status only',
          errors: badKeys.map((k) => ({ field: k, message: 'Not allowed' })),
        });
      }
    }

    const allowed = (isAdmin || isCreator) ? allowedForCreatorAdmin : allowedForAssignee;
    for (const key of allowed) {
      if (typeof updates[key] !== 'undefined') {
        task[key] = updates[key];
      }
    }

    await task.save();

    const populated = await Task.findById(task._id)
      .populate('createdBy', 'name email role')
      .populate('assignee', 'name email role');

    return res.status(200).json({ success: true, task: populated });
  } catch (err) {
    return next(err);
  }
};

exports.deleteTask = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(404).json({ success: false, message: 'Task not found' });
    }

    const task = await Task.findById(id);
    if (!task) return res.status(404).json({ success: false, message: 'Task not found' });

    const isCreator = task.createdBy.toString() === req.user.id;
    const isAdmin = req.user.role === 'admin';

    if (!(isAdmin || isCreator)) {
      return res.status(403).json({ success: false, message: 'Forbidden' });
    }

    await task.deleteOne();
    return res.status(200).json({ success: true, message: 'Task deleted' });
  } catch (err) {
    return next(err);
  }
};

exports.stats = async (req, res, next) => {
  try {
    const baseMatch = req.user.role === 'admin' ? {} : { createdBy: new mongoose.Types.ObjectId(req.user.id) };

    const [totals] = await Task.aggregate([
      { $match: baseMatch },
      {
        $group: {
          _id: null,
          total: { $sum: 1 },
          completed: { $sum: { $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] } },
          pending: { $sum: { $cond: [{ $eq: ['$status', 'pending'] }, 1, 0] } },
        },
      },
    ]);

    const byPriority = await Task.aggregate([
      { $match: baseMatch },
      { $group: { _id: '$priority', count: { $sum: 1 } } },
      { $sort: { _id: 1 } },
    ]);

    return res.status(200).json({
      success: true,
      stats: {
        total: totals?.total || 0,
        completed: totals?.completed || 0,
        pending: totals?.pending || 0,
        byPriority: byPriority.reduce((acc, x) => {
          acc[x._id] = x.count;
          return acc;
        }, {}),
      },
    });
  } catch (err) {
    return next(err);
  }
};
