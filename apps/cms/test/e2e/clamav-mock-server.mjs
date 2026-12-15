import { createServer } from "node:net";
import { createServer as createHttpServer } from "node:http";

const port = Number(process.env.CLAMAV_PORT ?? 3310);
const COMMAND_BYTES = Buffer.byteLength("zINSTREAM\0");
const EICAR_MARKER = Buffer.from("EICAR-STANDARD-ANTIVIRUS-TEST-FILE");

const server = createServer((socket) => {
  let buffer = Buffer.alloc(0);
  const scannedChunks = [];
  let commandRead = false;

  socket.on("data", (chunk) => {
    buffer = Buffer.concat([buffer, chunk]);
    if (!commandRead) {
      if (buffer.length < COMMAND_BYTES) return;
      if (buffer.toString("ascii", 0, COMMAND_BYTES) !== "zINSTREAM\0") {
        socket.end("UNKNOWN COMMAND\0");
        return;
      }
      buffer = buffer.subarray(COMMAND_BYTES);
      commandRead = true;
    }
    while (buffer.length >= 4) {
      const length = buffer.readUInt32BE(0);
      if (buffer.length < 4 + length) return;
      buffer = buffer.subarray(4);
      if (length === 0) {
        const payload = Buffer.concat(scannedChunks);
        socket.end(
          payload.includes(EICAR_MARKER)
            ? "stream: Eicar-Test-Signature FOUND\0"
            : "stream: OK\0",
        );
        return;
      }
      scannedChunks.push(buffer.subarray(0, length));
      buffer = buffer.subarray(length);
    }
  });
});

server.listen(port, "127.0.0.1", () => {
  console.log(`ClamAV protocol test double listening on ${port}`);
});

createHttpServer((request, response) => {
  if (request.url === "/health") {
    response.writeHead(200, { "content-type": "text/plain" });
    response.end("ok");
    return;
  }
  response.writeHead(404);
  response.end();
}).listen(port + 1, "127.0.0.1");
