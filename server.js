const http = require('http');
const app = require('./app');
const { initSocket } = require('./utils/socket');
// restarted: 2026-05-19T19:22

const PORT = process.env.PORT || 5000;

const server = http.createServer(app);
initSocket(server);

server.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});

