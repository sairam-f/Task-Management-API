const bcrypt = require('bcryptjs');
const User = require('../models/User');
const { signAccessToken, signRefreshToken, verifyRefreshToken, hashToken } = require('../utils/jwt');

function passwordMeetsRules(password) {
  // min 8 chars, at least one lowercase, one uppercase, one number
  return /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/.test(password);
}

exports.register = async (req, res, next) => {
  try {
    const { name, email, password, role } = req.body;

    if (!passwordMeetsRules(password)) {
      return res.status(400).json({
        success: false,
        message: 'Password must be at least 8 characters and include uppercase, lowercase, and a number.',
      });
    }

    const existing = await User.findOne({ email });
    if (existing) {
      return res.status(400).json({ success: false, message: 'Email already in use.' });
    }

    const hashed = await bcrypt.hash(password, 10);

    const user = await User.create({
      name,
      email,
      password: hashed,
      role: role === 'admin' ? 'admin' : 'user', // optional; can remove if you want strict default
    });

    return res.status(201).json({ success: true, message: 'User registered', user });
  } catch (err) {
    return next(err);
  }
};

exports.login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email });
    if (!user) return res.status(401).json({ success: false, message: 'Invalid credentials' });

    const ok = await bcrypt.compare(password, user.password);
    if (!ok) return res.status(401).json({ success: false, message: 'Invalid credentials' });

    const accessToken = signAccessToken({ id: user._id.toString(), role: user.role });
    const refreshToken = signRefreshToken({ id: user._id.toString() });

    user.refreshTokens.push(hashToken(refreshToken));
    await user.save();

    return res.status(200).json({
      success: true,
      accessToken,
      refreshToken,
      user: user.toJSON(),
    });
  } catch (err) {
    return next(err);
  }
};

exports.me = async (req, res) => {
  return res.status(200).json({ success: true, user: req.user });
};

exports.logout = async (req, res, next) => {
  try {
    // Stateless JWT cannot truly be "invalidated" without a blacklist.
    // Here we clear stored refresh tokens so new access tokens can't be minted via refresh.
    const user = await User.findById(req.user.id);
    if (user) {
      user.refreshTokens = [];
      await user.save();
    }
    return res.status(200).json({ success: true, message: 'Logged out' });
  } catch (err) {
    return next(err);
  }
};

exports.refresh = async (req, res, next) => {
  try {
    const { refreshToken } = req.body;
    if (!refreshToken) {
      return res.status(400).json({ success: false, message: 'refreshToken is required' });
    }

    let decoded;
    try {
      decoded = verifyRefreshToken(refreshToken);
    } catch {
      return res.status(401).json({ success: false, message: 'Invalid or expired refresh token' });
    }

    const user = await User.findById(decoded.id);
    if (!user) return res.status(401).json({ success: false, message: 'Invalid or expired refresh token' });

    const hashed = hashToken(refreshToken);
    const idx = user.refreshTokens.indexOf(hashed);
    if (idx === -1) {
      return res.status(401).json({ success: false, message: 'Invalid or expired refresh token' });
    }

    // Rotate refresh token
    user.refreshTokens.splice(idx, 1);
    const newRefresh = signRefreshToken({ id: user._id.toString() });
    user.refreshTokens.push(hashToken(newRefresh));
    await user.save();

    const newAccess = signAccessToken({ id: user._id.toString(), role: user.role });

    return res.status(200).json({
      success: true,
      accessToken: newAccess,
      refreshToken: newRefresh,
    });
  } catch (err) {
    return next(err);
  }
};
