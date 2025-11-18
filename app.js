import dotenv from 'dotenv';
import express from 'express';
import cors from 'cors';
import { getOrCreateSessionMemory } from './memory/sessionMemory.js';
import { centralAgentHandler } from './agents/centralAgent.js';

// Load environment variables
dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Health check endpoint
app.get('/', (req, res) => {
  res.json({ status: 'ok', message: 'Langchain Agent API is running' });
});

// Chat endpoint
app.post('/api/chat', async (req, res) => {
  try {
    const { userId, message, bearerToken } = req.body;

    // Validate inputs
    if (!userId || typeof userId !== 'string') {
      return res.status(400).json({ 
        error: 'Invalid userId. userId must be a non-empty string.' 
      });
    }

    if (!message || typeof message !== 'string') {
      return res.status(400).json({ 
        error: 'Invalid message. message must be a non-empty string.' 
      });
    }

    if (!bearerToken || typeof bearerToken !== 'string') {
      return res.status(400).json({ 
        error: 'Invalid bearerToken. bearerToken must be a non-empty string.' 
      });
    }

    // Get or create session memory
    const memory = await getOrCreateSessionMemory(userId);

    // Call central agent handler
    const response = await centralAgentHandler({ 
      userId, 
      message, 
      memory, 
      bearerToken 
    });

    // Return the JSON response
    res.json(response);
  } catch (error) {
    console.error('Error in /api/chat:', error);
    res.status(500).json({ 
      error: 'Internal server error', 
      message: error.message 
    });
  }
});

// Start server
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});

