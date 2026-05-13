require('dotenv').config();
const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');

const authRoutes        = require('./routes/auth');
const chatRoutes        = require('./routes/chat');
const transactionRoutes = require('./routes/transactions');
const userRoutes        = require('./routes/users');

const app = express();

app.use(cors());
app.use(express.json());

app.use('/api/auth',         authRoutes);
app.use('/api/chat',         chatRoutes);
app.use('/api/transactions', transactionRoutes);
app.use('/api/users',        userRoutes);

app.get('/api/health', (req, res) => res.json({ status: 'ok' }));

async function start() {
  await mongoose.connect(process.env.MONGODB_URI);
  console.log('Connected to MongoDB Atlas');

  const port = process.env.PORT || 5000;
  app.listen(port, () => console.log(`Server running on http://localhost:${port}`));
}

start().catch(console.error);
