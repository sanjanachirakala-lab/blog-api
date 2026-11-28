// Controllers hold the logic for each endpoint: they call the model and build the HTTP response.
const Post = require('../models/postModel');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');

/** Find a post or fail with 404. */
const getPostOr404 = async (id) => {
  const post = await Post.findById(id);
  if (!post) throw new AppError(404, `Blog post with id ${id} was not found.`);
  return post;
};

/** POST /posts: create a new blog post */
const createPost = asyncHandler(async (req, res) => {
  const post = await Post.create(req.validatedBody);

  res
    .status(201)
    .location(`/posts/${post.id}`)
    .json({ success: true, message: 'Blog post created successfully.', data: post });
});

/** GET /posts: list posts, with optional filters, search, sorting and pagination */
const getPosts = asyncHandler(async (req, res) => {
  const { page, limit, category, author, search, sort } = req.listQuery;

  let posts = await Post.findAll();

  // Filtering (all comparisons ignore upper/lower case)
  if (category) posts = posts.filter((post) => post.category.toLowerCase() === category);
  if (author) posts = posts.filter((post) => post.author.toLowerCase() === author);
  if (search) {
    posts = posts.filter(
      (post) => post.title.toLowerCase().includes(search) || post.content.toLowerCase().includes(search)
    );
  }

  // Sorting by creation date (the id breaks ties between posts created at the same moment)
  const direction = sort === 'oldest' ? 1 : -1;
  posts.sort((a, b) => direction * (a.createdAt.localeCompare(b.createdAt) || a.id - b.id));

  // Pagination
  const totalItems = posts.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / limit));
  const start = (page - 1) * limit;
  const data = posts.slice(start, start + limit);

  res.status(200).json({
    success: true,
    pagination: { page, limit, totalItems, totalPages },
    data,
  });
});

/** GET /posts/:id: get one post */
const getPost = asyncHandler(async (req, res) => {
  const post = await getPostOr404(req.postId);
  res.status(200).json({ success: true, data: post });
});

/** PUT /posts/:id (or PATCH): update the fields that were sent */
const updatePost = asyncHandler(async (req, res) => {
  const post = await Post.update(req.postId, req.validatedBody);
  if (!post) throw new AppError(404, `Blog post with id ${req.postId} was not found.`);

  res.status(200).json({ success: true, message: 'Blog post updated successfully.', data: post });
});

/** DELETE /posts/:id: delete a post */
const deletePost = asyncHandler(async (req, res) => {
  const post = await Post.remove(req.postId);
  if (!post) throw new AppError(404, `Blog post with id ${req.postId} was not found.`);

  res.status(200).json({ success: true, message: 'Blog post deleted successfully.', data: post });
});

module.exports = { createPost, getPosts, getPost, updatePost, deletePost };
