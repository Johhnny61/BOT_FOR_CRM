import db from '../config/db.js';

class UserMessages {
  static async connect() { //Sprawdzanie czy serwer jest połączony z DB, jeśli nie to połącz
    if (!db._connected) {
      await db.connect();
    }
  }

  static async addUserMessage(userId, messageFrom, messageText){
    await UserMessages.connect();

    const result = await db.query(
        `INSERT INTO telegrammessages 
            (userid, messagefrom, messagetext)
            VALUES ($1, $2, $3) 
        RETURNING *    
        `, [
            userId,
            messageFrom,
            messageText
        ]
    );
    return result.rows[0]; 
  }

  static async getUserMessageById(userId){
    await UserMessages.connect();

    const result = await db.query(
        `SELECT *
            FROM telegrammessages 
            WHERE userid = $1
        `, [userId]
    );
    return result.rows; 
  }

  static async deleteUserConversation(userId){
    await UserMessages.connect();
    const result = await db.query(
      `DELETE
        FROM telegrammessages
        WHERE userid = $1
      `, [userId]
    );
  }
  
}

export default UserMessages;