const jwt = require('jsonwebtoken');

const generateToken = (id, role, username, email) => {
  return jwt.sign({ id, role, username, email }, 'supersecretkey', {
    expiresIn: '30d',
  });
};

const token = generateToken('69d9f103e801ed127c571a61', 'Author', 'krish', 'krishna123@gmail.com');
const decoded = jwt.verify(token, 'supersecretkey');
console.log('Decoded Payload:', decoded);
