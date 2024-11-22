import axios from 'axios';

const GPT_MODEL = 'gpt-4o-mini';

// Send message to GPT from Telegram
export const sendMessageToOpenAiFromTelegram = async (userHistoryFunction) => {
    try {
        const history = userHistoryFunction; // Getting history for specific user
        // Send request to GPT
        const response = await axios.post(
            'https://api.openai.com/v1/chat/completions',
            {
                model: GPT_MODEL,
                messages: history.reverse(),
            },
            {
                headers: {
                    'Authorization': `Bearer ${process.env.GPT_TOKEN}`,
                    'Content-Type': 'application/json',
                },
            }
        );
        // Return GPT message
        return response.data.choices[0].message.content;
    } catch (error) {
        console.error('Error communicating with OpenAI API:', error);
        throw error;
    }
};