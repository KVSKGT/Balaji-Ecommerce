const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { User } = require('../models');

const generateToken = (user) => {
  return jwt.sign(
    { id: user.id, email: user.email, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: '7d' } // Token expires in 7 days
  );
};

const registerUser = async (name, email, password) => {
  // Check if user already exists
  const existingUser = await User.findOne({ where: { email } });
  if (existingUser) {
    throw new Error('Email is already in use');
  }

  // Hash the password
  const salt = await bcrypt.genSalt(10);
  const hashedPassword = await bcrypt.hash(password, salt);

  // Create the new user
  const user = await User.create({
    name,
    email,
    password: hashedPassword,
    role: 'user' // Default role
  });

  // Generate a token
  const token = generateToken(user);

  return { user: { id: user.id, name: user.name, email: user.email, role: user.role }, token };
};

const loginUser = async (email, password) => {
  // Find the user
  const user = await User.findOne({ where: { email } });
  if (!user) {
    throw new Error('Invalid email or password');
  }

  // Compare passwords
  const isMatch = await bcrypt.compare(password, user.password);
  if (!isMatch) {
    throw new Error('Invalid email or password');
  }

  // Generate a token
  const token = generateToken(user);

  return { user: { id: user.id, name: user.name, email: user.email, role: user.role }, token };
};

const getUserById = async (id) => {
  const user = await User.findByPk(id, {
    attributes: ['id', 'name', 'email', 'role', 'createdAt'] // Exclude password
  });
  if (!user) throw new Error('User not found');
  return user;
};

module.exports = { registerUser, loginUser, getUserById };