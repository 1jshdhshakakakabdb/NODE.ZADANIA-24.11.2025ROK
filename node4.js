const http = require('http');
const fs = require('fs');
const url = require('url');

const PORT = 3000;
let visitCount = 0;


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


const filePath = 'guests.txt';

function readGuests() {
  try {
    const data = fs.readFileSync(filePath, 'utf8');
    return data.split('\n').filter(name => name.trim() !== '');
  } catch {
    return [];
  }
}

function writeGuest(name) {
  fs.appendFileSync(filePath, name + '\n');
}

function removeGuest(name) {
  const guests = readGuests().filter(g => g !== name);
  fs.writeFileSync(filePath, guests.join('\n'));
}

function handleRequest(req, res) {
  const parsedUrl = url.parse(req.url, true);
  const path = parsedUrl.pathname;
  const query = parsedUrl.query;

  if (path === '/') {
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

  } else if (path === '/add' && query.name) {
    writeGuest(query.name.trim());
    res.writeHead(302, { Location: '/' });
    res.end();

  } else if (path === '/remove' && query.name) {
    removeGuest(query.name.trim());
    res.writeHead(302, { Location: '/' });
    res.end();

  } else {
    const html = renderHTML('404', `<h1>404 - Strona nie istnieje</h1>`);
    res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(html);
  }
}


  console.log(`✅ Serwer działa na porcie ${PORT}`);
;