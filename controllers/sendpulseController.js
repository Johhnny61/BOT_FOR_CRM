import axios from "axios";
import dotenv from "dotenv"
dotenv.config();

const CLIENT_ID = process.env.SENDPULSE_USER_ID;
const CLIENT_SECRET = process.env.SENDPULSE_USER_SECRET;
const BOT_ID = process.env.BOT_ID;

// Variable for generating access token
let accessToken = null;
let tokenExpiryTime = null;

// Generating access token
async function generateAccessToken() {
    const currentTime = new Date().getTime(); 

    // Check if token is available 
    if (accessToken && tokenExpiryTime && currentTime < tokenExpiryTime) {
        return accessToken;
    }

    try {
        const response = await axios.post('https://api.sendpulse.com/oauth/access_token', {
            grant_type: 'client_credentials',
            client_id: CLIENT_ID,
            client_secret: CLIENT_SECRET
        });
        
        // Save token and calculate when token exires 
        accessToken = response.data.access_token;
        tokenExpiryTime = currentTime + (response.data.expires_in * 1000);

        console.log("Новий токен отримано");
        return accessToken;
    } catch (error) {
        console.log('Error while generating bearer token: ', error);
    }
}

// Getting all messages by user and telegram bot
export async function GetListOfMessages(contactId){
    try {
        const token = await generateAccessToken();
        const response = await axios.get('https://api.sendpulse.com/telegram/chats/messages', {
            headers: {
                'Authorization': `Bearer ${token}}`,
                'Content-Type': 'application/json'
            },
            params: {
                bot_id: BOT_ID,
                contact_id: contactId
            }
        });
        return response;
        
    } catch (error) {
        console.log('Error while getting list of messages: ', error);
    }
}

// Sending messages to user
export async function SendMessageToContact(userId, message){
    try {
        const token = await generateAccessToken();
        const response = await axios.post('https://api.sendpulse.com/telegram/contacts/send', {
            'contact_id': userId,
            'message': {
                'type': 'text',
                'text': message
            }
        },
        {
            headers:{
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            }
        })
    } catch (error) {
        console.log('Error while sending messages to contact: ', error);
    }
}