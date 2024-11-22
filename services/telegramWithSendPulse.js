import { GetListOfMessages, SendMessageToContact } from '../controllers/sendpulseController.js';
import { sendMessageToOpenAiFromTelegram } from './openaiService.js';
import UserMessages from '../models/userMessages.js'
import fs from 'fs';

const userTimers = {} // Timers for deleting timer if user wasn't active by some time
const activeUserMessagesInDB = 1; // Set how much time user have before deleting all messages in minutes
const botTypingSpeed = 15 // ms/m

// Main functiong to handling messages from many users
export async function handleUpWithUserMessages(userId, userLastMessage) {
    const messages = await processUserHistory(userId); // Get user messages
    // Reset timer if user send some message
    resetUserTimer(userId);
    // If last message from messages is not the same as userLastMessage add userLastMessage to DB and to messages (it happens when program takes messages from DB instead of API)
    if(messages[0].userHistory[0].content != userLastMessage){
        UserMessages.addUserMessage(userId, 'user', userLastMessage);
        messages[0].userHistory.unshift({
            role: 'user',
            content: userLastMessage
        })
    }
    // Using Promice.all for processing all user messages at the same time
    const promises = messages.map(async (user) => {
        const lastMessage = user.userHistory[0]; // Take the last user message to send it to GPT

        // Check if last message is user message
        if (lastMessage.role === 'user') {
            try {
                // Send message to GPT
                const responseMessage = await sendMessageToOpenAiFromTelegram(user.userHistory);
                UserMessages.addUserMessage(userId, 'assistant', responseMessage);
                // Send response from GPT to sendpulse with delay
                await delayWithTimer(responseMessage.length * botTypingSpeed);
                await SendMessageToContact(user.contact_id, responseMessage);
            } catch (error) {
                console.error(`Error processing message for user ${user.contact_id}:`, error);
            }
        }
    });

    // Wait untill all messages will not be processed
    await Promise.all(promises);
}

// Get user history for every userId
export const processUserHistory = async (userId) => {
    const userMessages = {}; // Object for saving user messages
    const userMessagesFromDB = (await UserMessages.getUserMessageById(userId)).reverse(); // Gettign messages from DB
    // If user messages from DB is longer that 0, lastMessage exist and contain some message
    if(userMessagesFromDB.length > 0){
        console.log('Getting messages from DB')
        // Add user messages from DB to userMessages in correct form
        userMessages[userId] = {
            contact_id: userId,
            userHistory: userMessagesFromDB.map(message => ({ 
                role: message.messagefrom,
                content: message.messagetext
            }))
        };
        console.log('History from DB');
    } else{
        console.log('Getting messages from API')
        try {
            // Get all messages for user from API
            const response = await GetListOfMessages(userId);
            const messages = response.data.data;
    
            // Add user messages from API to userMessages in correct form
            userMessages[userId] = {
                contact_id: userId,
                userHistory: messages.map((message) => ({
                    role: message.direction === 1 ? 'user' : 'assistant',
                    content: message.data.text
                }))
            };
            //Delete messages before saving new messages
            UserMessages.deleteUserConversation(userId);
            // Adding messages to DB
            for (let i = userMessages[userId].userHistory.length - 1; i >= 0; i--) {
                const messageEntry = userMessages[userId].userHistory[i];
                // Check if it's user or assistant message
                if (messageEntry.role === 'user') {
                    await UserMessages.addUserMessage(userId, 'user' ,messageEntry.content);
                } else if(messageEntry.role === 'assistant'){
                    await UserMessages.addUserMessage(userId, 'assistant', messageEntry.content);
                }
            }
            console.log('History from API');
        } catch (error) {
            console.error(`Error fetching messages for user ${userId}:`, error);
        }
    }
    addPrompt(userMessages[userId].userHistory, fs.readFileSync('./prompts/InnaJarova.txt', 'utf-8'));
    // Return object of messages
    return Object.values(userMessages);
}

// Check if user is active, if not delete messages
function resetUserTimer(userId){
    if (userTimers[userId]) {
        console.log(`Timer for user ${userId} was reseted`);
        clearTimeout(userTimers[userId])
    }
    console.log(`Timer was set for user ${userId}`);
    userTimers[userId] = setTimeout(async () =>{
        console.log(`Deleting messages from db for user ${userId} due to inactivity`)
        try {
            await UserMessages.deleteUserConversation(userId) // Delete all messages from DB
            delete userTimers[userId] // Delete timer from object
        } catch(error){
            console.error(`Failed to delete messages for user ${userId}:`, error)
        }
    }, activeUserMessagesInDB * 60 * 1000);
}

// Add prompt if it wasn't added
function addPrompt(messages, prompt){
    if (!messages.some(message => message.role === 'system')) {
        messages.push({
            role: 'system',
            content: prompt
        });
    } else console.log("Prompt have been added before");
}

// Utility function for delay using setTimeout
const delayWithTimer = (ms) => new Promise(resolve => setTimeout(resolve, ms));