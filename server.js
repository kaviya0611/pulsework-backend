import 'dotenv/config';
import { createAppServer } from './server.mjs';

const PORT = Number(process.env.PORT || 5000);
const HOST = process.env.HOST || '0.0.0.0';
const server = createAppServer();

server.listen(PORT, HOST, () => {
  console.log(`PulseWorks AI running at http://${HOST}:${PORT}`);
});
