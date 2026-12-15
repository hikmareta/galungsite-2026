import { createServer } from "node:http";

const port = Number(process.env.STORAGE_MOCK_PORT ?? 4000);
const apiKey = process.env.SUPABASE_SECRET_KEY ?? "phase5-test-storage-key";
const objects = new Map();

const server = createServer(async (request, response) => {
  const chunks = [];
  for await (const chunk of request) chunks.push(chunk);
  const body = Buffer.concat(chunks);
  const url = new URL(request.url ?? "/", `http://127.0.0.1:${port}`);

  const publicObject = url.pathname.match(/^\/storage\/v1\/object\/public\/([^/]+)\/(.+)$/);
  const signedObject = url.pathname.match(/^\/storage\/v1\/object\/sign\/([^/]+)\/(.+)$/);
  if (request.method === "GET" && (publicObject || signedObject)) {
    if (signedObject && url.searchParams.get("token") !== "test") {
      response.writeHead(403);
      response.end();
      return;
    }
    const [, bucket, key] = publicObject ?? signedObject;
    const object = objects.get(`${bucket}/${key}`);
    if (!object) {
      response.writeHead(404);
      response.end();
      return;
    }
    response.writeHead(200, { "content-type": "application/octet-stream" });
    response.end(object);
    return;
  }

  if (request.headers.apikey !== apiKey) {
    response.writeHead(403, { "content-type": "application/json" });
    response.end(JSON.stringify({ message: "Invalid API key" }));
    return;
  }

  const upload = url.pathname.match(/^\/storage\/v1\/object\/(?!sign\/)([^/]+)\/(.+)$/);
  if (request.method === "POST" && upload) {
    const [, bucket, key] = upload;
    objects.set(`${bucket}/${key}`, body);
    response.writeHead(200, { "content-type": "application/json" });
    response.end(JSON.stringify({ Key: `${bucket}/${key}` }));
    return;
  }

  const signed = url.pathname.match(/^\/storage\/v1\/object\/sign\/([^/]+)\/(.+)$/);
  if (request.method === "POST" && signed) {
    const [, bucket, key] = signed;
    if (!objects.has(`${bucket}/${key}`)) {
      response.writeHead(404, { "content-type": "application/json" });
      response.end(JSON.stringify({ message: "Object not found" }));
      return;
    }
    response.writeHead(200, { "content-type": "application/json" });
    response.end(JSON.stringify({ signedURL: `/object/sign/${bucket}/${key}?token=test` }));
    return;
  }

  const remove = url.pathname.match(/^\/storage\/v1\/object\/([^/]+)$/);
  if (request.method === "DELETE" && remove) {
    const { prefixes = [] } = JSON.parse(body.toString("utf8") || "{}");
    for (const key of prefixes) objects.delete(`${remove[1]}/${key}`);
    response.writeHead(200, { "content-type": "application/json" });
    response.end(JSON.stringify(prefixes.map((name) => ({ name }))));
    return;
  }

  response.writeHead(404, { "content-type": "application/json" });
  response.end(JSON.stringify({ message: "Route not found" }));
});

server.listen(port, "127.0.0.1", () => {
  console.log(`Storage API test double listening on ${port}`);
});
