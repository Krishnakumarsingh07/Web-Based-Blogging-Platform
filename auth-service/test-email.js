const dns = require('dns');
dns.setDefaultResultOrder('ipv4first');

const nodemailer = require('nodemailer');
nodemailer.createTransport({
  host: 'smtp.gmail.com', port: 465, secure: true, auth: { user: 'bloggspvt.ltd@gmail.com', pass: 'znwehjrlssynvtpz' }
}).verify().then(() => { console.log('OK IPv4'); process.exit(0); }).catch(e => { console.log('ERR IPv4', e.message); process.exit(1); });
