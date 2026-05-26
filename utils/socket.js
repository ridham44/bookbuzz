const { Server } = require('socket.io');
const jwt = require('jsonwebtoken');

let ioInstance = null;
const userSockets = new Map(); // userId -> Set of socketIds

const initSocket = (server) => {
    ioInstance = new Server(server, {
        cors: {
            origin: '*',
            methods: ['GET', 'POST']
        }
    });

    ioInstance.on('connection', (socket) => {
        const token = socket.handshake.auth?.token;
        let userId = null;
        let role = null;

        if (token) {
            try {
                const decoded = jwt.verify(token, process.env.JWT_SECRET || 'supersecretkey');
                userId = decoded.id;
                role = decoded.role;
                socket.userId = userId;
                socket.role = role;

                // Track the connection
                if (!userSockets.has(userId)) {
                    userSockets.set(userId, new Set());
                }
                userSockets.get(userId).add(socket.id);
                console.log(`User connected via socket: ${userId} (${role})`);
            } catch (err) {
                console.log('Socket authentication failed:', err.message);
            }
        }

        socket.on('disconnect', () => {
            if (userId && userSockets.has(userId)) {
                userSockets.get(userId).delete(socket.id);
                if (userSockets.get(userId).size === 0) {
                    userSockets.delete(userId);
                }
            }
            console.log(`Socket disconnected: ${socket.id}`);
        });
    });

    return ioInstance;
};

const getIO = () => {
    if (!ioInstance) {
        throw new Error('Socket.io not initialized!');
    }
    return ioInstance;
};

/**
 * Send notification to specific target
 * @param {string} target - 'admin' or 'student'
 * @param {string} event - event name, e.g. 'new_notification'
 * @param {object} data - notification payload
 */
const sendNotification = (target, event, data) => {
    if (!ioInstance) return;

    if (target === 'admin') {
        // Send to all connected sockets that belong to an admin
        ioInstance.sockets.sockets.forEach((socket) => {
            if (socket.role === 'admin') {
                socket.emit(event, data);
            }
        });
    } else {
        // Target is student or a specific studentId.
        // Let's resolve the studentId!
        let studentId = target;
        if (target === 'student' && data) {
            studentId = data.studentId || data.userId;
        }

        if (studentId) {
            const studentIdStr = studentId.toString();
            if (userSockets.has(studentIdStr)) {
                userSockets.get(studentIdStr).forEach((socketId) => {
                    ioInstance.to(socketId).emit(event, data);
                });
            }
        }
    }
};

module.exports = {
    initSocket,
    getIO,
    sendNotification
};
