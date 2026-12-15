import { createServer } from "node:net";
import { describe, expect, it } from "vitest";
import { scanWithClamAV } from "../lib/clamav";

const command = Buffer.from("zINSTREAM\0");
const eicar = Buffer.from("EICAR-STANDARD-ANTIVIRUS-TEST-FILE");

async function startScanner() {
  const server = createServer((socket) => {
    let buffer = Buffer.alloc(0);
    const scanned: Buffer[] = [];
    let commandRead = false;
    socket.on("data", (chunk) => {
      buffer = Buffer.concat([buffer, chunk]);
      if (!commandRead) {
        if (buffer.length < command.length) return;
        if (!buffer.subarray(0, command.length).equals(command)) {
          socket.end("UNKNOWN COMMAND\0");
          return;
        }
        buffer = buffer.subarray(command.length);
        commandRead = true;
      }
      while (buffer.length >= 4) {
        const length = buffer.readUInt32BE(0);
        if (buffer.length < length + 4) return;
        buffer = buffer.subarray(4);
        if (!length) {
          const payload = Buffer.concat(scanned);
          socket.end(
            payload.includes(eicar)
              ? "stream: Eicar-Test-Signature FOUND\0"
              : "stream: OK\0",
          );
          return;
        }
        scanned.push(buffer.subarray(0, length));
        buffer = buffer.subarray(length);
      }
    });
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const address = server.address();
  if (!address || typeof address === "string") throw new Error("Expected scanner TCP address");
  return { server, port: address.port };
}

describe("ClamAV upload gate", () => {
  it("fails closed when the scanner endpoint is not configured", async () => {
    await expect(scanWithClamAV(Buffer.from("clean file"), { host: "" })).resolves.toEqual({
      status: "unavailable",
    });
  });

  it("accepts a clean response and rejects a malware signature", async () => {
    const { server, port } = await startScanner();
    try {
      await expect(
        scanWithClamAV(Buffer.from("clean PNG content"), { host: "127.0.0.1", port }),
      ).resolves.toEqual({ status: "clean" });
      await expect(
        scanWithClamAV(Buffer.concat([Buffer.from("image"), eicar]), {
          host: "127.0.0.1",
          port,
        }),
      ).resolves.toEqual({ status: "infected", signature: "Eicar-Test-Signature" });
    } finally {
      await new Promise<void>((resolve, reject) =>
        server.close((error) => (error ? reject(error) : resolve())),
      );
    }
  });
});
