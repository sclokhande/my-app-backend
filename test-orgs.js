const jwt = require('jsonwebtoken');
const token = jwt.sign({ userId: 2, username: 'superadmin', role: 'superadmin', org_id: 1 }, 'supersecretkey123', { expiresIn: '1h' });
const fetch = require('node-fetch'); // wait node 18 has fetch natively
fetch('http://localhost:8000/api/orgs', {
  headers: { 'Authorization': `Bearer ${token}` }
}).then(res => res.text()).then(console.log).catch(console.error);
