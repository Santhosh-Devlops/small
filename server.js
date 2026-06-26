const express = require('express');
const cors    = require('cors');
const twilio  = require('twilio');

const app = express();
app.use(cors());
app.use(express.json());

const ACCOUNT_SID = "ACa7b8e90accb83063938280fb2562ba10"; 
const AUTH_TOKEN  = "4a75efd2f2957bb402b8a00f00843c99";  
const TWILIO_NUMBER = "+1 350 209 5837";                     

const client = twilio(ACCOUNT_SID, AUTH_TOKEN);

// Store OTPs temporarily in memory
const otpStore = {};

// Send OTP
app.post('/send-otp', async (req, res) => {
  const { phone } = req.body;
  if (!phone || !/^\d{10}$/.test(phone)) {
    return res.status(400).json({ success: false, error: 'Invalid phone number.' });
  }

  const otp = Math.floor(100000 + Math.random() * 900000).toString();
  otpStore[phone] = { otp, expiresAt: Date.now() + 5 * 60 * 1000 };

  try {
    await client.messages.create({
      to:   '+91' + phone,
      from: TWILIO_NUMBER,
      body: `Your Ripples Solutions OTP is: ${otp}. Valid for 5 minutes. Do not share this with anyone.`
    });
    res.json({ success: true });
  } catch (e) {
    console.error(e);
    res.status(500).json({ success: false, error: e.message });
  }
});

// Verify OTP
app.post('/verify-otp', (req, res) => {
  const { phone, code } = req.body;
  const record = otpStore[phone];

  if (!record)                        return res.status(400).json({ success: false, error: 'OTP not found. Request a new one.' });
  if (Date.now() > record.expiresAt)  return res.status(400).json({ success: false, error: 'OTP expired. Request a new one.' });
  if (record.otp !== code)            return res.status(400).json({ success: false, error: 'Incorrect OTP.' });

  delete otpStore[phone]; // clear after successful verify
  res.json({ success: true });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`OTP server running on port ${PORT}`));