// Local static preview, no dependencies or write endpoints.
const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");
const base = path.resolve(__dirname, "..");
const types = {html:"text/html; charset=utf-8",css:"text/css; charset=utf-8",
    js:"text/javascript; charset=utf-8",svg:"image/svg+xml",png:"image/png",
    jpg:"image/jpeg",ttf:"font/ttf",txt:"text/plain; charset=utf-8"};

function server() {
    return http.createServer((req, res) => {
        const fail = status => { res.writeHead(status); res.end(); };
        if (req.method !== "GET" && req.method !== "HEAD") return fail(405);
        const raw = req.url.split("?")[0];
        const file = raw === "/" ? "index.html" : raw.slice(1);
        if (file !== "index.html" && !/^(?:assets(?:\/work)?|css|js)\/[a-zA-Z0-9_-]+\.[a-z]+$/.test(file)) return fail(404);
        const type = types[path.extname(file).slice(1)];
        if (!type) return fail(404);
        fs.readFile(path.join(base,file), (err, data) => {
            if (err) return fail(404);
            res.writeHead(200, {
                "Content-Type":type, "Content-Length":data.length, "Cache-Control":"no-store",
                "X-Content-Type-Options":"nosniff", "Referrer-Policy":"no-referrer",
                "Content-Security-Policy":"default-src 'self'; script-src 'self'; img-src 'self' blob: data:; style-src 'self' 'unsafe-inline'; font-src 'self'; connect-src 'none'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'"
            });
            res.end(req.method === "HEAD" ? undefined : data);
        });
    });
}
if (require.main === module) {
    const port = Number(process.argv[2] || 0);
    if (!Number.isInteger(port) || port < 0 || port > 65535) throw Error("Choose a port between 0 and 65535");
    const preview = server();
    preview.on("error",error=>{
        if(error.code === "EADDRINUSE") preview.listen(0, "127.0.0.1");
        else throw error;
    });
    preview.on("listening", () => console.log("Preview at http://127.0.0.1:" + preview.address().port + "/"));
    preview.listen(port, "127.0.0.1");
}
module.exports = server;
