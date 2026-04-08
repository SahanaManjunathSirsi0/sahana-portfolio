require('dotenv').config();
const express = require('express');
const nodemailer = require('nodemailer');
const cors = require('cors');
const bodyParser = require('body-parser');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(bodyParser.json());
app.use(express.static(path.join(__dirname, './')));

// Database (simple JSON file)
const MESSAGES_FILE = path.join(__dirname, 'messages.json');

// Initialize messages file if it doesn't exist
if (!fs.existsSync(MESSAGES_FILE)) {
    fs.writeFileSync(MESSAGES_FILE, JSON.stringify([], null, 2));
}

// Routes
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'sahana-portfolio (2).html'));
});

app.post('/api/contact', async (req, res) => {
    const { name, email, type, message } = req.body;

    if (!name || !email || !message) {
        return res.status(400).json({ error: 'Please provide name, email, and message.' });
    }

    // 1. Save to "Database"
    try {
        const data = JSON.parse(fs.readFileSync(MESSAGES_FILE, 'utf8'));
        const newMessage = {
            id: Date.now(),
            name,
            email,
            type,
            message,
            timestamp: new Date().toISOString()
        };
        data.push(newMessage);
        fs.writeFileSync(MESSAGES_FILE, JSON.stringify(data, null, 2));
        console.log(`New message saved from ${name}`);
    } catch (err) {
        console.error('Failed to save message to file:', err);
    }

    // 2. Send Email
    // Note: User must configure SMTP_EMAIL and SMTP_PASS in .env
    if (process.env.SMTP_EMAIL && process.env.SMTP_PASS) {
        try {
            const transporter = nodemailer.createTransport({
                service: 'gmail',
                auth: {
                    user: process.env.SMTP_EMAIL,
                    pass: process.env.SMTP_PASS // Use Gmail App Password
                }
            });

            const mailOptions = {
                from: process.env.SMTP_EMAIL,
                to: process.env.SMTP_EMAIL, // Send to self
                subject: `${type} — Portfolio Contact from ${name}`,
                text: `Name: ${name}\nEmail: ${email}\nReason: ${type}\n\nMessage:\n${message}`
            };

            await transporter.sendMail(mailOptions);
            console.log('Email sent successfully');
        } catch (err) {
            console.error('Failed to send email:', err);
            // We don't necessarily want to fail the whole request if email fails but DB saved
        }
    } else {
        console.log('SMTP not configured. Skipping email send.');
    }

    res.status(200).json({ success: 'Message received! Thank you for reaching out.' });
});

// Admin Route to view messages (just for demonstration)
app.get('/api/messages', (req, res) => {
    try {
        const data = JSON.parse(fs.readFileSync(MESSAGES_FILE, 'utf8'));
        res.json(data);
    } catch (err) {
        res.status(500).json({ error: 'Failed to read messages.' });
    }
});

if (process.env.NODE_ENV !== 'production') {
    app.listen(PORT, () => {
        console.log(`Server is running on http://localhost:${PORT}`);
        console.log(`Contact API endpoint: http://localhost:${PORT}/api/contact`);
    });
}

module.exports = app;
