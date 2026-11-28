// Entry point: starts the HTTP server.
// The Express app itself lives in app.js so it can also be imported by the tests.
const app = require('./app');

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`Blog API running at http://localhost:${PORT}`);
});
