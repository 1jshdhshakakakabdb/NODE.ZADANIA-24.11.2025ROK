const http = require('http');
const fs = require('fs');
const url = require('url');
const path = require('path');

const PORT = 3000;
const GUESTS_FILE = 'guests.json';
const ERROR_LOG = 'errors.log';
const ACCESS_LOG = 'access.log';

let visitCount = 0;


process.on('uncaughtException', err => {
  logError('uncaughtException', err);
});

process.on('unhandledRejection', err => {
  logError('unhandledRejection', err);
});

function logError(type, err) {
  const message = `[${new Date().toISOString()}] ${type}: ${err.stack || err}\n`;
  fs.appendFile(ERROR_LOG, message, () => {});
}

function logAccess(req, statusCode) {
  const message = `[${new Date().toISOString()}] ${req.method} ${req.url} ${statusCode}\n`;
  fs.appendFile(ACCESS_LOG, message, () => {});
}

function renderHTML(title, body) {
  return `
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="UTF-8">
        <title>${title}</title>
        <style>
          body { font-family: Arial; background: #f0f0f0; padding: 20px; }
          h1 { color: #333; }
          ul { padding-left: 20px; }
          input, button { margin: 5px; padding: 5px; }
        </style>
      </head>
      <body>
        ${body}
      </body>
    </html>
  `;
}


function ensureGuestsFile() {
  try {
    const data = fs.readFileSync(GUESTS_FILE, 'utf8');
    JSON.parse(data);
  } catch {
    fs.writeFileSync(GUESTS_FILE, JSON.stringify([]));
  }
}

function readGuests() {
  ensureGuestsFile();
  try {
    const data = fs.readFileSync(GUESTS_FILE, 'utf8');
    return JSON.parse(data);
  } catch (err) {
    logError('readGuests', err);
    return [];
  }
}

function writeGuest(name) {
  const guests = readGuests();
  guests.push(name);
  fs.writeFileSync(GUESTS_FILE, JSON.stringify(guests, null, 2));
}

function removeGuest(name) {
  const guests = readGuests().filter(g => g !== name);
  fs.writeFileSync(GUESTS_FILE, JSON.stringify(guests, null, 2));
}

function handleRequest(req, res) {
  const parsedUrl = url.parse(req.url, true);
  const pathName = parsedUrl.pathname;
  const query = parsedUrl.query;

  try {
    if (pathName === '/') {
      visitCount++;
      const guests = readGuests();
      const guestList = guests.map(g => `<li>${g} <a href="/remove?name=${encodeURIComponent(g)}">Usuń</a></li>`).join('');
      const html = renderHTML('Strona główna', `
        <h1>Witaj na stronie!</h1>
        <p>Odwiedziłeś ją już ${visitCount} razy.</p>
        <h2>Lista gości:</h2>
        <ul>${guestList}</ul>
        <h2>Dodaj gościa:</h2>
        <form method="GET" action="/add">
          <input type="text" name="name" placeholder="Imię" required />
          <button type="submit">Dodaj</button>
        </form>
      `);
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end(html);
      logAccess(req, 200);

    } else if (pathName === '/add') {
      const name = query.name?.trim();
      if (!name || typeof name !== 'string' || name.length < 1) {
        const html = renderHTML('Błąd', `<h1>400 - Nieprawidłowe dane wejściowe</h1>`);
        res.writeHead(400, { 'Content-Type': 'text/html; charset=utf-8' });
        res.end(html);
        logAccess(req, 400);
        return;
      }
      writeGuest(name);
      res.writeHead(302, { Location: '/' });
      res.end();
      logAccess(req, 302);

    } else if (pathName === '/remove') {
      const name = query.name?.trim();
      if (!name || typeof name !== 'string') {
        const html = renderHTML('Błąd', `<h1>400 - Nieprawidłowe dane wejściowe</h1>`);
        res.writeHead(400, { 'Content-Type': 'text/html; charset=utf-8' });
        res.end(html);
        logAccess(req, 400);
        return;
      }
      removeGuest(name);
      res.writeHead(302, { Location: '/' });
      res.end();
      logAccess(req, 302);

    } else {
      const html = renderHTML('404', `<h1>404 - Strona nie istnieje</h1>`);
      res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end(html);
      logAccess(req, 404);
    }

  } catch (err) {
    logError('serverError', err);
    const html = renderHTML('Błąd serwera', `<h1>500 - Wewnętrzny błąd serwera</h1><p>Spróbuj ponownie później.</p>`);
    res.writeHead(500, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(html);
    logAccess(req, 500);
  }
}


http.createServer(handleRequest).listen(PORT, () => {
  console.log(`✅ Serwer działa na porcie ${PORT}`);
});
