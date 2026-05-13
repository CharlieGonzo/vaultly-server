const express = require('express');
const Transaction = require('../models/Transaction');
const auth = require('../middleware/auth');

const router = express.Router();

router.get('/', auth, async (req, res) => {
  try {
    const txns = await Transaction.find({ userId: req.user.id }).sort({ date: -1 });
    res.json(txns);
  } catch {
    res.status(500).json({ message: 'Server error' });
  }
});

router.post('/', auth, async (req, res) => {
  const { type, category, description, amount, date } = req.body;
  if (!type || !category || !amount)
    return res.status(400).json({ message: 'type, category, and amount are required' });

  try {
    const txn = await Transaction.create({ userId: req.user.id, type, category, description, amount, date });
    res.status(201).json(txn);
  } catch {
    res.status(500).json({ message: 'Server error' });
  }
});

router.post('/bulk', auth, async (req, res) => {
  const { transactions } = req.body;
  if (!Array.isArray(transactions) || transactions.length === 0)
    return res.status(400).json({ message: 'No transactions provided' });

  try {
    const docs = transactions.map(t => ({
      userId:      req.user.id,
      type:        t.type,
      category:    t.category,
      description: t.description || '',
      amount:      Number(t.amount),
      date:        t.date ? new Date(t.date) : new Date(),
    }));
    const result = await Transaction.insertMany(docs);
    res.status(201).json({ imported: result.length });
  } catch (err) {
    res.status(500).json({ message: 'Bulk import failed: ' + err.message });
  }
});

router.delete('/:id', auth, async (req, res) => {
  try {
    const txn = await Transaction.findOneAndDelete({ _id: req.params.id, userId: req.user.id });
    if (!txn) return res.status(404).json({ message: 'Not found' });
    res.json({ message: 'Deleted' });
  } catch {
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
