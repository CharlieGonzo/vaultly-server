const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const auth = require('../middleware/auth');

const router = express.Router();

// GET current user profile
router.get('/me', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select('-password');
    if (!user) return res.status(404).json({ message: 'User not found' });
    res.json(user);
  } catch {
    res.status(500).json({ message: 'Server error' });
  }
});

// PUT update profile (username, email, profilePic, password)
router.put('/me', auth, async (req, res) => {
  const { username, email, profilePic, currentPassword, newPassword } = req.body;

  try {
    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ message: 'User not found' });

    // Check username uniqueness if changing
    if (username && username !== user.username) {
      const taken = await User.findOne({ username });
      if (taken) return res.status(409).json({ message: 'Username already taken' });
      user.username = username;
    }

    // Check email uniqueness if changing
    if (email && email !== user.email) {
      const taken = await User.findOne({ email: email.toLowerCase() });
      if (taken) return res.status(409).json({ message: 'Email already in use' });
      user.email = email.toLowerCase();
    }

    if (profilePic !== undefined) user.profilePic = profilePic;
    if (Array.isArray(req.body.widgets)) user.widgets = req.body.widgets;

    // Password change requires current password verification
    if (newPassword) {
      if (!currentPassword) return res.status(400).json({ message: 'Current password required' });
      const match = await bcrypt.compare(currentPassword, user.password);
      if (!match) return res.status(401).json({ message: 'Current password is incorrect' });
      user.password = await bcrypt.hash(newPassword, 10);
    }

    await user.save();

    // Issue fresh token with updated username
    const token = jwt.sign({ id: user._id, username: user.username }, process.env.JWT_SECRET, { expiresIn: '7d' });
    res.json({ token, username: user.username, email: user.email, profilePic: user.profilePic, widgets: user.widgets });
  } catch {
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
