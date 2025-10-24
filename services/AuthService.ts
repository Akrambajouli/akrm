// This is a mock authentication service using browser storage.
// In a real-world application, this would be a secure backend service.

export interface MessageFile {
  name: string;
  type: string;
  dataUrl: string;
}

export interface Message {
  role: 'user' | 'model';
  text: string;
  files?: MessageFile[];
}

export interface Conversation {
  id: string;
  title: string;
  messages: Message[];
}

export interface User {
  email: string;
  conversations: Conversation[];
}

// "Database" types
type UserRecord = {
  password: string;
  messages?: Message[]; // For migration from old format
  conversations?: Conversation[];
}
type UserStore = Record<string, UserRecord>;


const getUsers = (): UserStore => {
    return JSON.parse(localStorage.getItem('users') || '{}');
}

const saveUsers = (users: UserStore) => {
  localStorage.setItem('users', JSON.stringify(users));
};

// Helper to migrate old user data (single message array) to the new multi-conversation format
const migrateUserRecord = (record: UserRecord): Conversation[] => {
    if (record.conversations) {
        return record.conversations;
    }
    if (record.messages && record.messages.length > 0) {
        return [{
            id: 'migrated-' + Date.now(),
            title: 'Previous Chat',
            messages: record.messages,
        }];
    }
    return [];
};


export const signup = (email: string, password: string): Promise<User> => {
  return new Promise((resolve, reject) => {
    setTimeout(() => { // Simulate network delay
        const users = getUsers();
        if (users[email]) {
          reject(new Error('User already exists. Please login.'));
        } else {
          users[email] = { password, conversations: [] };
          saveUsers(users);
          sessionStorage.setItem('currentUser', email);
          resolve({ email, conversations: [] });
        }
    }, 500);
  });
};

export const login = (email: string, password: string): Promise<User> => {
  return new Promise((resolve, reject) => {
     setTimeout(() => { // Simulate network delay
        const users = getUsers();
        const userRecord = users[email];
        if (userRecord && userRecord.password === password) {
          sessionStorage.setItem('currentUser', email);
          const conversations = migrateUserRecord(userRecord);

          // If migration occurred, update the stored record to the new format
          if (!userRecord.conversations && userRecord.messages) {
              delete userRecord.messages;
              userRecord.conversations = conversations;
              saveUsers(users);
          }

          resolve({ email, conversations });
        } else {
          reject(new Error('Invalid email or password.'));
        }
     }, 500);
  });
};

export const logout = (): Promise<void> => {
  return new Promise((resolve) => {
    sessionStorage.removeItem('currentUser');
    resolve();
  });
};

export const getCurrentUser = (): Promise<User | null> => {
  return new Promise((resolve) => {
    const email = sessionStorage.getItem('currentUser');
    const users = getUsers();
    if (email && users[email]) {
        const userRecord = users[email];
        const conversations = migrateUserRecord(userRecord);

        // If migration occurred, update the stored record
        if (!userRecord.conversations && userRecord.messages) {
            delete userRecord.messages;
            userRecord.conversations = conversations;
            saveUsers(users);
        }

      resolve({ email, conversations });
    } else {
      resolve(null);
    }
  });
};

export const saveConversations = (email: string, conversations: Conversation[]): Promise<void> => {
    return new Promise((resolve, reject) => {
        const users = getUsers();
        if(users[email]) {
            users[email].conversations = conversations;
            // Clean up old format if it somehow persists
            if (users[email].messages) {
                delete users[email].messages;
            }
            saveUsers(users);
            resolve();
        } else {
            reject(new Error('User not found while trying to save conversations.'));
        }
    });
}