// Server uji lokal: file statis + broker MQTT (WebSocket) di /mqtt. node test/serve.js [port]
const http = require('http'), fs = require('fs'), path = require('path');
const { WebSocketServer, createWebSocketStream } = require('ws');
const aedes = require('aedes')();
const root = path.join(__dirname, '..'), port = +process.argv[2] || 8080;
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png' };
const srv = http.createServer((q, r) => {
  let f = path.join(root, decodeURIComponent(q.url.split('?')[0]));
  if (f.endsWith('/')) f += 'index.html';
  if (!f.startsWith(root) || !fs.existsSync(f)) { r.writeHead(404); return r.end('404'); }
  r.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
});
const wss = new WebSocketServer({ server: srv, path: '/mqtt', handleProtocols: () => 'mqtt' });
wss.on('connection', ws => aedes.handle(createWebSocketStream(ws)));
srv.listen(port, () => console.log('http://localhost:' + port + '  broker ws://localhost:' + port + '/mqtt'));
