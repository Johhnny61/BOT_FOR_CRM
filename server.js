import express from 'express';
import bodyParser from 'body-parser';
import sendpulseTelegramRoutes from './routes/sendpulseTelegram.js';
import dotenv from 'dotenv';

dotenv.config();

const app = express();
const PORT = process.env.PORT;

// Middlewares
app.use(bodyParser.urlencoded({ extended: true }));
app.use(express.json());

// Using hooks to get uses messages
app.use('/sendpulse', sendpulseTelegramRoutes);

// Обробка необроблених маршрутів
app.use((req, res, next) => {
    res.status(404).json({ error: 'Route not found' });
});

// Global error handler
app.use((err, req, res, next) => {
    console.error(err.stack);
    res.status(500).json({ error: 'Something went wrong!' });
});

// Critical error handling
process.on('uncaughtException', (err) => {
    console.error('Uncaught Exception:', err);
    process.exit(1); // We complete the process so that nodemon restarts the server
});

process.on('unhandledRejection', (reason, promise) => {
    console.error('Unhandled Rejection at:', promise, 'reason:', reason);
    process.exit(1); // We complete the process so that nodemon restarts the server
});

// Startin server
app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
});

// 3. Додати логування і моніторинг 
// 4. Затримка при відправленні повідомлень
// 5. Записанні промта в базі даних
// 7. Виправити скрипт щоб обробити ситуації коли користувач висилає декілька повідомлень в той самий час