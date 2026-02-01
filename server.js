const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors());
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

// Ensure messages directory exists
const messagesDir = path.join(__dirname, 'messages');
if (!fs.existsSync(messagesDir)) {
  fs.mkdirSync(messagesDir);
}

// Store messages endpoint
app.post('/api/contact', (req, res) => {
  const { name, email, message } = req.body;
  
  // Validation
  if (!name || !email || !message) {
    return res.status(400).json({ 
      success: false, 
      error: 'All fields are required' 
    });
  }
  
  // Email validation
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) {
    return res.status(400).json({ 
      success: false, 
      error: 'Invalid email format' 
    });
  }
  
  // Create message object
  const messageData = {
    id: Date.now().toString(),
    name: name.trim(),
    email: email.trim(),
    message: message.trim(),
    timestamp: new Date().toISOString(),
    read: false
  };
  
  // Save to file
  const filename = `msg_${messageData.id}.json`;
  const filepath = path.join(messagesDir, filename);
  
  try {
    fs.writeFileSync(filepath, JSON.stringify(messageData, null, 2));
    
    console.log(`[${new Date().toLocaleString()}] New message from ${name} (${email})`);
    
    res.json({ 
      success: true, 
      message: 'Message sent successfully!',
      id: messageData.id
    });
  } catch (error) {
    console.error('Error saving message:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Failed to save message' 
    });
  }
});

// Get all messages (for admin)
app.get('/api/messages', (req, res) => {
  try {
    const files = fs.readdirSync(messagesDir);
    const messages = files
      .filter(f => f.endsWith('.json'))
      .map(f => {
        const content = fs.readFileSync(path.join(messagesDir, f), 'utf8');
        return JSON.parse(content);
      })
      .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
    
    res.json({ success: true, messages });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to read messages' });
  }
});

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', timestamp: new Date().toISOString() });
});

// Start server
app.listen(PORT, () => {
  console.log(`
╔══════════════════════════════════════════════════════════════╗
║                                                              ║
║   🚀 Nirmalya's Portfolio Server Running!                    ║
║                                                              ║
║   Port: ${PORT}                                                ║
║   URL:  http://localhost:${PORT}/                              ║
║                                                              ║
║   Endpoints:                                                 ║
║   POST /api/contact   - Send a message                       ║
║   GET  /api/messages  - View all messages                    ║
║   GET  /api/health    - Health check                         ║
║                                                              ║
║   Messages are saved to: ./messages/                         ║
║                                                              ║
╚══════════════════════════════════════════════════════════════╝
  `);
});
