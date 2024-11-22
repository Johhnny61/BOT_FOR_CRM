import express from 'express';
import { handleUpWithUserMessages } from '../services/telegramWithSendPulse.js'; // Імпортуємо вашу функцію обробки
import bodyParser from 'body-parser';

const router = express.Router();

// Middlewares for parsing data
router.use(bodyParser.urlencoded({ extended: true }));
router.use(bodyParser.json());

// Process webhook request
router.post('/webhook', async (req, res) => {
    // Get messages and user id from webhook
    const userLastMessage = req.body.map(element => {
        return {
            userId: element.contact.id,
            userMessage: element.contact.last_message
        }
    });
    // Check if userId and userMessage exist and if userMessage is not empty
    if (!userLastMessage.some(element => element.userId && element.userMessage.trim() !== '')) {
        return res.status(400).json({ error: 'Invalid webhook data' });
    }
    // Processing webhook request
    try {
        await Promise.all(userLastMessage.map(async (element) => {
            await handleUpWithUserMessages(element.userId, element.userMessage);
            // console.log(userLastMessage) // Show last user message
        }));
        res.status(200).json({ success: true });
    } catch (error) {
        console.error('Error handling webhook:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

export default router;