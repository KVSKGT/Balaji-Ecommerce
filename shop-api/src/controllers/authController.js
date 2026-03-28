const authService = require('../services/authService');

const register = async (req, res) => {
  try {
    const { name, email, password } = req.body;
    const result = await authService.registerUser(name, email, password);
    res.status(201).json({ status: 'success', data: result });
  } catch (error) {
    res.status(400).json({ status: 'error', message: error.message });
  }
};

const login = async (req, res) => {
  try {
    const { email, password } = req.body;
    const result = await authService.loginUser(email, password);
    res.status(200).json({ status: 'success', data: result });
  } catch (error) {
    res.status(401).json({ status: 'error', message: error.message });
  }
};

const getMe = async (req, res) => {
  try {
    // req.user.id comes from the auth middleware
    const user = await authService.getUserById(req.user.id);
    res.status(200).json({ status: 'success', data: { user } });
  } catch (error) {
    res.status(404).json({ status: 'error', message: error.message });
  }
};

module.exports = { register, login, getMe };