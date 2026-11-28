const express = require('express');
const logger = require('./middleware/logger');
const notFound = require('./middleware/notFound');
const errorHandler = require('./middleware/errorHandler');
const postRoutes = require('./routes/postRoutes');

const app = express();

app.disable('x-powered-by');

// ----- Global middleware -----
app.use(logger); // logs every request
app.use(express.json({ limit: '100kb' })); // parses JSON request bodies into req.body

// ----- Routes -----
app.get('/', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Blog REST API is running',
    endpoints: {
      createPost: 'POST /posts',
      getAllPosts: 'GET /posts',
      getPost: 'GET /posts/:id',
      updatePost: 'PUT /posts/:id',
      deletePost: 'DELETE /posts/:id',
    },
  });
});

app.use('/posts', postRoutes);

// ----- Error handling (must be registered last) -----
app.use(notFound); // unknown URLs -> 404
app.use(errorHandler); // every error -> consistent JSON response

module.exports = app;
