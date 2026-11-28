# Blog REST API

A REST API for a blog, built with **Node.js** and **Express**. It supports full CRUD (Create, Read, Update, Delete) on blog posts, validates every request, returns proper HTTP status codes with JSON responses, and saves posts in a JSON file.

**Author:** Chirakala Sanjana | Unlox Academy, Web Development, Minor Project 06

---

## Project Overview

Each blog post has these fields:

| Field | Type | Notes |
|---|---|---|
| `id` | number | Generated automatically |
| `title` | string | Required, max 150 characters |
| `content` | string | Required, max 10000 characters |
| `author` | string | Author Name, required, max 80 characters |
| `category` | string | Required, max 50 characters |
| `createdAt` | string (ISO date) | Created Date, set automatically |
| `updatedAt` | string (ISO date) | Added automatically when a post is edited |

**Features**
- Five CRUD endpoints with correct status codes (200, 201, 400, 404, 415, 413, 500)
- Validation with clear error messages listing every problem
- 404 for missing posts and unknown routes
- Middleware: logger, JSON body parser, id validation, body validation, query validation, 404 handler, central error handler
- Code split into routes, controllers, middleware, model and utils, with comments
- Data saved to `data/posts.json` (safe file writes, so data is not corrupted)
- **Bonus:** pagination, search, filter by category/author, sorting
- Automated tests (`npm test`) and a Postman collection

## Technologies Used

- Node.js (v18 or newer)
- Express 4
- JSON file storage (`fs` module)
- Node built-in test runner (no extra libraries)
- Postman / Thunder Client for manual testing

## Project Structure

```
blog-api/
├── app.js                  # Express app: middleware + routes
├── server.js               # Starts the server
├── routes/postRoutes.js    # URL -> controller mapping
├── controllers/postController.js   # Logic for each endpoint
├── models/postModel.js     # Reads/writes data/posts.json
├── middleware/             # logger, validateId, validatePost, validateQuery, notFound, errorHandler
├── utils/                  # AppError, asyncHandler
├── data/posts.json         # Stored posts (3 sample posts included)
├── tests/posts.test.js     # Automated tests
├── postman/                # Postman collection
└── package.json
```

## Installation Steps

1. Install [Node.js](https://nodejs.org) (v18 or newer).
2. Download or clone this repository and open a terminal in the folder.
3. Install dependencies:
   ```bash
   npm install
   ```
4. Start the server:
   ```bash
   npm start
   ```
   The API runs at **http://localhost:3000** (set another port with the `PORT` environment variable).
   For auto-restart while editing, use `npm run dev`.

## API Endpoints

Base URL: `http://localhost:3000`

| Method | Endpoint | Description | Success |
|---|---|---|---|
| POST | `/posts` | Create a post | 201 |
| GET | `/posts` | Get all posts | 200 |
| GET | `/posts/:id` | Get one post | 200 |
| PUT | `/posts/:id` | Update a post (send the fields to change) | 200 |
| PATCH | `/posts/:id` | Same as PUT | 200 |
| DELETE | `/posts/:id` | Delete a post | 200 |

### Create a post: `POST /posts`
```json
{
  "title": "My First Post",
  "content": "Hello world!",
  "author": "Sanjana",
  "category": "General"
}
```
Response `201 Created` (with a `Location: /posts/4` header):
```json
{
  "success": true,
  "message": "Blog post created successfully.",
  "data": {
    "id": 4,
    "title": "My First Post",
    "content": "Hello world!",
    "author": "Sanjana",
    "category": "General",
    "createdAt": "2026-11-28T10:00:00.000Z"
  }
}
```

### Get all posts: `GET /posts`
Optional query parameters:

| Parameter | Example | Meaning |
|---|---|---|
| `page` | `?page=2` | Page number (default 1) |
| `limit` | `?limit=5` | Posts per page, 1 to 100 (default 10) |
| `category` | `?category=backend` | Filter by category (ignores case) |
| `author` | `?author=meera iyer` | Filter by author (ignores case) |
| `search` | `?search=express` | Search in title and content |
| `sort` | `?sort=oldest` | `newest` (default) or `oldest` |

Response `200 OK`:
```json
{
  "success": true,
  "pagination": { "page": 1, "limit": 10, "totalItems": 3, "totalPages": 1 },
  "data": [ { "id": 3, "title": "...", "...": "..." } ]
}
```

### Get one post: `GET /posts/1`
Returns `200` with `{ "success": true, "data": { ... } }`, or `404` if the post does not exist.

### Update a post: `PUT /posts/1`
Send at least one of `title`, `content`, `author`, `category`. `id` and `createdAt` cannot be changed.
```json
{ "title": "Updated title" }
```
Returns `200` with the updated post (and an `updatedAt` date).

### Delete a post: `DELETE /posts/1`
Returns `200` with the deleted post, or `404` if it does not exist.

### Status codes

| Code | When |
|---|---|
| 200 | Read, update or delete succeeded |
| 201 | Post created |
| 400 | Validation failed, invalid id, invalid query, malformed JSON |
| 404 | Post or route not found |
| 413 | Request body too large (over 100 kb) |
| 415 | Content-Type is not `application/json` |
| 500 | Unexpected server error |

### Error format
Every error uses the same shape:
```json
{
  "success": false,
  "error": {
    "message": "Validation failed",
    "details": [
      { "field": "title", "message": "title is required." }
    ]
  }
}
```

## Testing Instructions

### 1. Automated tests
```bash
npm test
```
This starts the app on a random port with a temporary copy of the data, so `data/posts.json` is not changed. It covers all endpoints, validation, 404s, pagination and filters (49 tests).

### 2. Postman
1. Start the server (`npm start`).
2. In Postman choose **Import** and select `postman/blog-api.postman_collection.json`.
3. Run requests one by one, or use **Run collection** (each request has checks for the expected status code).

### 3. Thunder Client / Insomnia
Create requests using the table in "API Endpoints". Set the header `Content-Type: application/json` for POST and PUT.

### 4. curl
```bash
# create
curl -X POST http://localhost:3000/posts -H "Content-Type: application/json" \
  -d '{"title":"Hello","content":"My post","author":"Sanjana","category":"General"}'

# read all / one
curl http://localhost:3000/posts
curl http://localhost:3000/posts/1

# update
curl -X PUT http://localhost:3000/posts/1 -H "Content-Type: application/json" -d '{"title":"New title"}'

# delete
curl -X DELETE http://localhost:3000/posts/1

# 404 example
curl -i http://localhost:3000/posts/999
```
(On Windows PowerShell use `curl.exe` and escape the quotes, or use Postman.)

## Notes

- Data is saved in `data/posts.json`. To reset, restore the 3 sample posts or replace the file contents with `[]`.
- If you deploy to Render or Railway, the JSON file may reset when the service restarts. For permanent storage use a database such as MongoDB.
- Set `LOG=off` to turn off request logging.

## License
MIT
