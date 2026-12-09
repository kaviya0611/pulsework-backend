import 'dotenv/config';
import { createAppServer } from './server.mjs';

const PORT = Number(process.env.PORT || 5000);
const server = createAppServer();

server.listen(PORT, '127.0.0.1', () => {
  console.log(`PulseWorks AI running at http://127.0.0.1:${PORT}`);
});
