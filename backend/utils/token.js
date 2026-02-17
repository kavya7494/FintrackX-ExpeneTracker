const jwt = require('jsonwebtoken');
const { jwt: jwtConfig } = require('../config/constants');

const generateAccessToken = (userId, role) => {
  return jwt.sign({ id: userId, role }, jwtConfig.accessSecret, {
    expiresIn: jwtConfig.accessExpiry,
  });
};

const generateRefreshToken = (userId) => {
  return jwt.sign({ id: userId }, jwtConfig.refreshSecret, {
    expiresIn: jwtConfig.refreshExpiry,
  });
};

const verifyAccessToken = (token) => {
  return jwt.verify(token, jwtConfig.accessSecret);
};

const verifyRefreshToken = (token) => {
  return jwt.verify(token, jwtConfig.refreshSecret);
};

module.exports = {
  generateAccessToken,
  generateRefreshToken,
  verifyAccessToken,
  verifyRefreshToken,
};
