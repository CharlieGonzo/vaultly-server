const express = require('express');
const { GoogleGenerativeAI } = require('@google/generative-ai');
const auth = require('../middleware/auth');
const Transaction = require('../models/Transaction');

const router = express.Router();

router.post('/', auth, async (req, res) => {
  const { message, history } = req.body;
  if (!message) return res.status(400).json({ message: 'Message required' });

  try {
    const transactions = await Transaction.find({ userId: req.user.id }).sort({ date: -1 }).limit(100);

    const totalIncome  = transactions.filter(t => t.type === 'income').reduce((s, t) => s + t.amount, 0);
    const totalExpense = transactions.filter(t => t.type === 'expense').reduce((s, t) => s + t.amount, 0);
    const balance = totalIncome - totalExpense;

    const txnSummary = transactions.length
      ? transactions.slice(0, 20).map(t =>
          `- [${t.type.toUpperCase()}] $${t.amount.toFixed(2)} | ${t.category} | ${t.description || 'no description'} | ${new Date(t.date).toLocaleDateString()}`
        ).join('\n')
      : 'No transactions recorded yet.';

    const systemPrompt = `You are a smart, friendly personal finance advisor AI.
The user's name is ${req.user.username}.

Here is a summary of their current finances:
- Total Income:  $${totalIncome.toFixed(2)}
- Total Expenses: $${totalExpense.toFixed(2)}
- Current Balance: $${balance.toFixed(2)}

Recent transactions (up to 20):
${txnSummary}

Use this data to give personalized, actionable financial advice.
Be concise, supportive, and practical. Never make up transaction data.
If they ask general finance questions, answer helpfully.`;

    const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
    const model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash' });

    const chat = model.startChat({
      history: [
        { role: 'user',  parts: [{ text: systemPrompt }] },
        { role: 'model', parts: [{ text: `Hi ${req.user.username}! I'm your personal finance advisor. I can see your transaction history and help you make smart money decisions. What would you like to know?` }] },
        ...(history || []).map(m => ({ role: m.role === 'ai' ? 'model' : 'user', parts: [{ text: m.text }] })),
      ],
    });

    const result = await chat.sendMessage(message);
    res.json({ reply: result.response.text() });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'AI error: ' + err.message });
  }
});

module.exports = router;
