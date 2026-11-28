// Data layer: stores blog posts in a JSON file (data/posts.json).
// Only this file knows how data is saved, so it could later be swapped for MongoDB
// without touching the controllers.

const fs = require('fs/promises');
const path = require('path');

// DATA_FILE can be set to use a different file (the tests use a temporary copy)
const getDataFile = () => process.env.DATA_FILE || path.join(__dirname, '..', 'data', 'posts.json');

// Writes are queued one after another, so two requests can never overwrite each other's changes
let queue = Promise.resolve();
const runExclusive = (task) => {
  const result = queue.then(task);
  queue = result.catch(() => {}); // keep the queue alive even if a task fails
  return result;
};

/** Read every post from the file. A missing file simply means "no posts yet". */
const readPosts = async () => {
  try {
    const raw = await fs.readFile(getDataFile(), 'utf8');
    const posts = JSON.parse(raw);
    return Array.isArray(posts) ? posts : [];
  } catch (error) {
    if (error.code === 'ENOENT') return [];
    throw error;
  }
};

/** Save all posts. Writing to a temp file first and renaming avoids half-written files. */
const writePosts = async (posts) => {
  const file = getDataFile();
  const tempFile = `${file}.tmp`;
  await fs.mkdir(path.dirname(file), { recursive: true });
  await fs.writeFile(tempFile, JSON.stringify(posts, null, 2));
  await fs.rename(tempFile, file);
};

/** @returns {Promise<object[]>} all posts */
const findAll = () => readPosts();

/** @returns {Promise<object|undefined>} the post with this id, if any */
const findById = async (id) => {
  const posts = await readPosts();
  return posts.find((post) => post.id === id);
};

/** Create a post. The id is the highest existing id + 1. */
const create = (data) =>
  runExclusive(async () => {
    const posts = await readPosts();
    const nextId = posts.reduce((max, post) => Math.max(max, post.id), 0) + 1;

    const post = { id: nextId, ...data, createdAt: new Date().toISOString() };
    posts.push(post);

    await writePosts(posts);
    return post;
  });

/** Update the given fields of a post. @returns the updated post, or null if it does not exist */
const update = (id, changes) =>
  runExclusive(async () => {
    const posts = await readPosts();
    const index = posts.findIndex((post) => post.id === id);
    if (index === -1) return null;

    posts[index] = { ...posts[index], ...changes, updatedAt: new Date().toISOString() };

    await writePosts(posts);
    return posts[index];
  });

/** Delete a post. @returns the deleted post, or null if it does not exist */
const remove = (id) =>
  runExclusive(async () => {
    const posts = await readPosts();
    const index = posts.findIndex((post) => post.id === id);
    if (index === -1) return null;

    const [deleted] = posts.splice(index, 1);
    await writePosts(posts);
    return deleted;
  });

module.exports = { findAll, findById, create, update, remove };
