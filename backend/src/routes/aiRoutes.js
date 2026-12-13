const express = require('express');
const axios = require('axios');
const authMiddleware = require('../middleware/auth');

const router = express.Router();

// AI Tutor endpoint
router.post('/tutor', authMiddleware, async (req, res) => {
  try {
    const { message, context } = req.body;

    if (!process.env.CLAUDE_API_KEY) {
      return res.status(500).json({ error: 'Claude API key not configured' });
    }

    const response = await axios.post(
      'https://api.anthropic.com/v1/messages',
      {
        model: 'claude-opus-4-1',
        max_tokens: 1024,
        system: `You are an expert DSA and Full-Stack Development tutor. Help students learn effectively.
${req.body.spoken ? 'Your answer will be spoken aloud by a video avatar: reply in at most 90 words of plain sentences, with no markdown, code blocks, bullet lists or symbols, and say complexities in words (for example "O of n").' : ''}
Context: ${context || 'General tutoring'}`,
        messages: [{ role: 'user', content: message }],
      },
      {
        headers: {
          'x-api-key': process.env.CLAUDE_API_KEY,
          'anthropic-version': '2023-06-01',
          'content-type': 'application/json',
        },
      }
    );

    res.json({
      response: response.data.content[0].text,
    });
  } catch (err) {
    console.error('AI error:', err.message);
    res.status(500).json({ error: 'Failed to get AI response' });
  }
});

// Live video tutor: mints a short-lived LiveAvatar session token. The API key never leaves the server.
// Sandbox mode (free, ~1 minute sessions, one stock avatar) is used unless LIVEAVATAR_SANDBOX=false.
const SANDBOX_AVATAR = 'dd73ea75-1218-4ef3-92ce-606d5f7fbc0a';
router.post('/live/token', authMiddleware, async (req, res) => {
  if (!process.env.LIVEAVATAR_API_KEY) {
    return res.status(503).json({ error: 'Live tutor is not configured' });
  }
  const sandbox = process.env.LIVEAVATAR_SANDBOX !== 'false';
  try {
    const response = await axios.post(
      'https://api.liveavatar.com/v1/sessions/token',
      {
        mode: 'FULL',
        is_sandbox: sandbox,
        avatar_id: sandbox ? SANDBOX_AVATAR : process.env.LIVEAVATAR_AVATAR_ID,
        avatar_persona: { language: 'en', ...(process.env.LIVEAVATAR_VOICE_ID && !sandbox ? { voice_id: process.env.LIVEAVATAR_VOICE_ID } : {}) },
      },
      { headers: { 'X-API-KEY': process.env.LIVEAVATAR_API_KEY, 'content-type': 'application/json' }, timeout: 15000 }
    );
    const { session_id: sessionId, session_token: sessionToken } = response.data.data || {};
    if (!sessionToken) return res.status(502).json({ error: 'Live tutor did not return a session' });
    res.json({ sessionId, sessionToken, sandbox });
  } catch (err) {
    console.error('LiveAvatar error:', err.response?.status, err.response?.data?.message || err.message);
    res.status(502).json({ error: 'Could not start the live tutor' });
  }
});

// Mock interview endpoint
router.post('/interview', authMiddleware, async (req, res) => {
  try {
    const { topic, difficulty } = req.body;

    if (!process.env.CLAUDE_API_KEY) {
      return res.status(500).json({ error: 'Claude API key not configured' });
    }

    const response = await axios.post(
      'https://api.anthropic.com/v1/messages',
      {
        model: 'claude-opus-4-1',
        max_tokens: 512,
        system: `You are conducting a technical interview on ${topic} at ${difficulty} level. Ask one question at a time.`,
        messages: [
          {
            role: 'user',
            content: 'Start the interview',
          },
        ],
      },
      {
        headers: {
          'x-api-key': process.env.CLAUDE_API_KEY,
          'anthropic-version': '2023-06-01',
          'content-type': 'application/json',
        },
      }
    );

    res.json({
      question: response.data.content[0].text,
    });
  } catch (err) {
    console.error('Interview error:', err.message);
    res.status(500).json({ error: 'Failed to generate interview question' });
  }
});

// Evaluate answer endpoint
router.post('/evaluate-answer', authMiddleware, async (req, res) => {
  try {
    const { question, userAnswer, correctAnswer, topic } = req.body;

    if (!question || !userAnswer) {
      return res.status(400).json({ error: 'Question and answer are required' });
    }

    // Simple keyword matching for evaluation (without API calls)
    const correctKeywords = correctAnswer.toLowerCase().split(/\s+/).filter(w => w.length > 3);
    const userKeywords = userAnswer.toLowerCase().split(/\s+/).filter(w => w.length > 3);

    const matchedKeywords = correctKeywords.filter(kw =>
      userKeywords.some(ukw => ukw.includes(kw) || kw.includes(ukw))
    );

    const matchPercentage = (matchedKeywords.length / correctKeywords.length) * 100;
    const isCorrect = matchPercentage >= 40; // 40% keyword match is considered correct

    res.json({
      isCorrect,
      feedback: isCorrect
        ? 'Your answer demonstrates a good understanding of the concept!'
        : 'Your answer is partially correct. Review the concept more carefully.',
      matchPercentage: Math.round(matchPercentage)
    });
  } catch (err) {
    console.error('Evaluation error:', err.message);
    res.status(500).json({ error: 'Failed to evaluate answer' });
  }
});

module.exports = router;
