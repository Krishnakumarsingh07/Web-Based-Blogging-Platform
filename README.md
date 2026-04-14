# Bloggs - Medium-like Blogging Platform

A scalable, microservices-based blogging platform built with Node.js, Express, MongoDB, React, and modern development practices.

## Table of Contents
- [Features](#features)
- [Technology Stack](#technology-stack)
- [Architecture](#architecture)
- [Setup and Installation](#setup-and-installation)
- [Running the Application](#running-the-application)
- [API Documentation](#api-documentation)
- [Database Schemas](#database-schemas)
- [Project Structure](#project-structure)
- [Future Enhancements](#future-enhancements)

## Features

### Core Features
- 📝 **User Authentication** - OTP-based signup/login with JWT tokens
- 👤 **User Profiles** - Profile management with DiceBear avatars, bio, followers/following
- ✍️ **Blog Publishing** - Create, edit, delete, and publish blog posts with cover images
- 🔍 **Discover** - Explore trending posts, recent stories, and recommended authors
- 🔄 **Follow System** - Follow/unfollow authors, personalized feed from followed users
- 📚 **Library** - Bookmark posts and highlight text for future reference
- 💬 **Comments & Likes** - Interact with posts through comments and likes
- 🔔 **Real-time Notifications** - Live notifications via Socket.io
- 🔎 **Search & Tags** - Search posts and filter by tags

### Advanced Features
- Redis caching for trending posts and feeds
- RabbitMQ for async event messaging
- Multi-database isolation per service
- Centralized API Gateway with request routing
- Socket.io for real-time updates
- Role-based access control (Author/Reader)
- Email OTP verification via Nodemailer

## Technology Stack

### Frontend
- **React 19** with Vite for fast development
- **Redux Toolkit** for state management
- **Tailwind CSS** for styling
- **React Router v7** for navigation
- **Socket.io Client** for real-time communication
- **Axios** for HTTP requests

### Backend
- **Node.js** with Express.js
- **MongoDB** for data persistence
- **JWT** for authentication
- **Redis** for caching
- **RabbitMQ** for message queuing
- **Multer** for file uploads
- **Nodemailer** for email services
- **bcryptjs** for password hashing

### DevOps & Tools
- **Docker & Docker Compose** for containerization
- **Nodemon** for development auto-reload
- **Concurrently** for running multiple processes

## Architecture

### Microservices
1. **API Gateway** (Port 3000) - Central entry point, routes requests, manages Socket.io
2. **Auth Service** (Port 3001) - User authentication, JWT generation, OTP verification
3. **User Service** (Port 3002) - User profiles, relationships, follow/unfollow
4. **Post Service** (Port 3003) - Blog CRUD operations, trending posts, image uploads
5. **Comment Service** (Port 3004) - Comment management
6. **Like Service** (Port 3005) - Like/unlike posts
7. **Notification Service** (Port 3006) - Notification storage and retrieval
8. **Bookmark Service** (Port 3007) - Save/unsave posts
9. **Highlight Service** (Port 3008) - Text highlights in posts

### Communication Patterns
- **REST API** - For CRUD operations
- **RabbitMQ** - For async event publishing (e.g., post created → send notifications)
- **Socket.io** - For real-time notifications and updates
- **Redis** - For caching frequently accessed data

### Database Strategy
- Each microservice has its own MongoDB database to ensure loose coupling
- Databases: `authDB`, `userDB`, `postDB`, `commentDB`, `likeDB`, `notificationDB`, `bookmarkDB`, `highlightDB`

```
┌─────────────────────────────────────────────────────────────┐
│                        Frontend (React)                      │
│                      (Port: 3000 via Vite)                   │
└────────────┬────────────────────────────────────────────────┘
             │
             ▼
┌─────────────────────────────────────────────────────────────┐
│                     API Gateway (3000)                       │
│  Routes → Auth(3001) | Users(3002) | Posts(3003) |...       │
├─────────────────────────────────────────────────────────────┤
│                     Socket.io (Real-time)                    │
│                   RabbitMQ Event Bus                         │
├─────────────────────────────────────────────────────────────┤
│  Auth  │ Users │ Posts │ Comments │ Likes │ Notifications   │
│ (3001) │(3002) │(3003) │  (3004)  │(3005) │    (3006)       │
│        │       │       │          │       │ Bookmarks(3007) │
│        │       │       │          │       │Highlights(3008) │
└─────────────────────────────────────────────────────────────┘
             │                │                  │
    ┌────────▼─────────────────▼──────────────────▼──────┐
    │     MongoDB (Multiple Databases)                    │
    │  authDB | userDB | postDB | commentDB | ...         │
    └──────────────────────────────────────────────────────┘
             │
    ┌────────▼────────────────┐
    │   Redis Cache          │
    │ (Trending, Recent)     │
    └────────────────────────┘
```

## Setup and Installation

### Prerequisites
- Node.js 16+ and npm
- MongoDB (local or cloud instance)
- Redis (for caching)
- RabbitMQ (for messaging)
- Git

### Installation Steps

1. **Clone the repository**
```bash
git clone https://github.com/yourusername/bloggs.git
cd bloggs
```

2. **Install dependencies**
```bash
# Backend dependencies (root level)
npm install

# Frontend dependencies
cd frontend
npm install
cd ..
```

3. **Configure environment variables**
```bash
# Copy the template
cp .env.example .env

# Edit .env with your configuration
nano .env
```

4. **Start MongoDB and Redis**
```bash
# Using Docker (recommended)
docker run -d -p 27017:27017 --name mongodb mongo
docker run -d -p 6379:6379 --name redis redis
docker run -d -p 5672:5672 -p 15672:15672 --name rabbitmq rabbitmq:3-management
```

5. **Verify services are running**
```bash
# Test MongoDB
mongo --eval "db.version()"

# Test Redis
redis-cli ping

# Test RabbitMQ
curl http://localhost:15672/api/overview -u guest:guest
```

## Running the Application

### Development Mode (All Services)
```bash
# Run all services concurrently
npm run start:all
```

### Development Mode (Individual Services)
```bash
# Terminal 1: API Gateway
npm run dev:gateway

# Terminal 2: Auth Service
npm run dev:auth

# Terminal 3: User Service
npm run dev:user

# Terminal 4: Post Service
npm run dev:post

# Terminal 5: Comment Service
npm run dev:comment

# Terminal 6: Like Service
npm run dev:like

# Terminal 7: Notification Service
npm run dev:notification

# Terminal 8: Frontend
npm run dev:frontend
```

### Production Mode
```bash
# Build frontend
cd frontend
npm run build
cd ..

# Start all services (adjust for your deployment platform)
npm start
```

### Access Points
- **Frontend** - `http://localhost:5173`
- **API Gateway** - `http://localhost:3000`
- **RabbitMQ Admin** - `http://localhost:15672` (guest:guest)

## API Documentation

### Authentication Endpoints

#### POST `/api/auth/send-otp`
Request OTP for signup
```json
{
  "email": "user@example.com",
  "username": "johndoe"
}
```

#### POST `/api/auth/register`
Register new user
```json
{
  "username": "johndoe",
  "email": "user@example.com",
  "password": "securepassword",
  "otp": "123456",
  "role": "Author"
}
```

#### POST `/api/auth/login`
Login user
```json
{
  "email": "user@example.com",
  "password": "securepassword"
}
```

**Response:**
```json
{
  "_id": "userId",
  "username": "johndoe",
  "email": "user@example.com",
  "role": "Author",
  "token": "jwt_token_here"
}
```

### User Endpoints

#### GET `/api/users/me`
Get current user's profile (requires auth)

#### POST `/api/users/create-profile`
Create profile for authenticated user
```json
{
  "username": "johndoe",
  "email": "user@example.com",
  "bio": "I write about tech"
}
```

#### GET `/api/users/:userId`
Get user profile by ID

#### POST `/api/users/:userId/follow`
Follow/unfollow user (requires auth)

#### POST `/api/users/setup`
Update user profile (requires auth)
```json
{
  "username": "johndoe",
  "bio": "Updated bio",
  "email": "user@example.com"
}
```

### Post Endpoints

#### POST `/api/posts`
Create new post (requires auth, Author role)
```json
{
  "title": "My First Blog",
  "content": "<p>Blog content...</p>",
  "coverImage": "url_to_image",
  "tags": ["tech", "programming"],
  "status": "published"
}
```

#### GET `/api/posts`
Get recent posts
**Query params:**
- `type=trending` - Get trending posts
- `following=userId1,userId2` - Get posts from specific users
- `tag=technology` - Filter by tag
- `q=search_term` - Search posts

#### GET `/api/posts/:id`
Get post by ID

#### PUT `/api/posts/:id`
Update post (requires auth, post author)
```json
{
  "title": "Updated Title",
  "content": "<p>Updated content...</p>"
}
```

#### DELETE `/api/posts/:id`
Delete post (requires auth, post author)

### Bookmark Endpoints

#### POST `/api/bookmarks`
Add bookmark (requires auth)
```json
{
  "postId": "postId",
  "postTitle": "Post Title",
  "postAuthorName": "Author Name",
  "postCoverImage": "image_url"
}
```

#### GET `/api/bookmarks`
Get user's bookmarks (requires auth)

#### DELETE `/api/bookmarks/:postId`
Remove bookmark (requires auth)

#### GET `/api/bookmarks/:postId/check`
Check if post is bookmarked (requires auth)

### Highlight Endpoints

#### POST `/api/highlights`
Add highlight (requires auth)
```json
{
  "postId": "postId",
  "selectedText": "highlighted text",
  "color": "yellow",
  "notes": "my notes",
  "postTitle": "Post Title",
  "postAuthorName": "Author Name"
}
```

#### GET `/api/highlights`
Get user's highlights (requires auth)
**Query params:**
- `postId=postId` - Get highlights for specific post

#### PUT `/api/highlights/:highlightId`
Update highlight (requires auth)
```json
{
  "notes": "updated notes",
  "color": "green"
}
```

#### DELETE `/api/highlights/:highlightId`
Delete highlight (requires auth)

## Database Schemas

### User (Auth Service)
```javascript
{
  _id: ObjectId,
  username: String (unique, required),
  email: String (unique, required),
  password: String (hashed, required),
  role: String (enum: ['Reader', 'Author'], default: 'Reader'),
  emailVerified: Boolean (default: false),
  createdAt: Date,
  updatedAt: Date
}
```

### Profile (User Service)
```javascript
{
  _id: ObjectId,
  userId: String (unique, references Auth User),
  email: String,
  username: String (required),
  bio: String,
  avatar: String (DiceBear URL),
  followers: [String] (array of user IDs),
  following: [String] (array of user IDs),
  postsCount: Number (default: 0),
  bookmarksCount: Number (default: 0),
  createdAt: Date,
  updatedAt: Date
}
```

### Post (Post Service)
```javascript
{
  _id: ObjectId,
  title: String (required),
  content: String (required, HTML),
  authorId: String (required),
  authorName: String,
  coverImage: String (optional),
  tags: [String],
  status: String (enum: ['draft', 'published'], default: 'draft'),
  likesCount: Number (default: 0),
  commentsCount: Number (default: 0),
  createdAt: Date,
  updatedAt: Date
}
```

### Bookmark (Bookmark Service)
```javascript
{
  _id: ObjectId,
  userId: String (required),
  postId: String (required),
  postTitle: String,
  postAuthorName: String,
  postCoverImage: String,
  savedAt: Date (default: now),
  createdAt: Date,
  updatedAt: Date,
  index: {userId: 1, postId: 1} (unique)
}
```

### Highlight (Highlight Service)
```javascript
{
  _id: ObjectId,
  userId: String (required),
  postId: String (required),
  postTitle: String,
  postAuthorName: String,
  selectedText: String (required),
  color: String (default: 'yellow'),
  notes: String,
  highlightedAt: Date (default: now),
  createdAt: Date,
  updatedAt: Date
}
```

## Project Structure

```
bloggs/
├── api-gateway/                 # Central API Gateway
│   └── index.js
├── auth-service/               # Authentication Service
│   ├── controllers/
│   │   └── authController.js
│   ├── models/
│   │   └── User.js
│   └── index.js
├── user-service/              # User Profile Service
│   ├── controllers/
│   │   └── userController.js
│   ├── models/
│   │   ├── User.js
│   │   └── Profile.js
│   └── index.js
├── post-service/              # Blog Post Service
│   ├── controllers/
│   │   └── postController.js
│   ├── models/
│   │   └── Post.js
│   ├── routes/
│   │   └── uploadRoutes.js
│   ├── public/uploads/
│   └── index.js
├── bookmark-service/          # Bookmark Service
│   ├── controllers/
│   │   └── bookmarkController.js
│   ├── models/
│   │   └── Bookmark.js
│   └── index.js
├── highlight-service/         # Highlight Service
│   ├── controllers/
│   │   └── highlightController.js
│   ├── models/
│   │   └── Highlight.js
│   └── index.js
├── comment-service/           # Comment Service
│   ├── controllers/
│   ├── models/
│   └── index.js
├── like-service/              # Like Service
│   ├── controllers/
│   ├── models/
│   └── index.js
├── notification-service/      # Notification Service
│   ├── controllers/
│   ├── models/
│   └── index.js
├── shared/                    # Shared configuration & utilities
│   ├── config/
│   │   └── db.js
│   ├── middleware/
│   │   └── auth.js
│   └── utils/
│       ├── rabbitmq.js
│       └── redis.js
├── frontend/                  # React Frontend
│   ├── src/
│   │   ├── components/
│   │   │   ├── Navbar.jsx
│   │   │   ├── PostCard.jsx
│   │   │   ├── Sidebar.jsx
│   │   │   └── TrendingSidebar.jsx
│   │   ├── pages/
│   │   │   ├── Feed.jsx
│   │   │   ├── Profile.jsx
│   │   │   ├── Write.jsx
│   │   │   ├── Library.jsx
│   │   │   ├── Explore.jsx
│   │   │   ├── Login.jsx
│   │   │   └── PostDetail.jsx
│   │   ├── redux/
│   │   │   ├── authSlice.js
│   │   │   └── store.js
│   │   ├── services/
│   │   │   └── socket.js
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── package.json
│   └── vite.config.js
├── .env.example               # Environment variables template
├── .gitignore
├── package.json               # Root package.json
└── README.md
```

## Future Enhancements

### Planned Features
- [ ] Advanced search with Elasticsearch
- [ ] Full-text search improvements
- [ ] Reading time estimation
- [ ] Social sharing (Twitter, LinkedIn, Facebook)
- [ ] Draft auto-save
- [ ] Collaboration & comments on posts
- [ ] User recommendations algorithm
- [ ] Analytics dashboard
- [ ] Email digest/newsletters
- [ ] Mobile app (React Native)
- [ ] PWA capabilities

### Performance Improvements
- [ ] GraphQL API option
- [ ] Database query optimization
- [ ] CDN integration for images
- [ ] Service mesh (Istio)
- [ ] Kubernetes deployment
- [ ] Horizontal scaling strategy
- [ ] Rate limiting

### Infrastructure
- [ ] CI/CD pipeline (GitHub Actions)
- [ ] Automated testing (Jest, Cypress)
- [ ] Monitoring & logging (ELK Stack)
- [ ] Error tracking (Sentry)
- [ ] APM (Application Performance Monitoring)

## Troubleshooting

### Services won't start
1. Check if MongoDB/Redis/RabbitMQ are running
2. Verify port availability (lsof -i :3000, etc.)
3. Check logs for specific error messages
4. Ensure all environment variables are set

### Connection errors
1. Verify MongoDB connection string in .env
2. Check Redis connectivity: `redis-cli ping`
3. Check RabbitMQ status: `rabbitmqctl status`

### Image upload not working
1. Ensure `post-service/public/uploads/` directory exists
2. Check write permissions on uploads directory
3. Verify multer configuration

## License
MIT License - feel free to use this project for personal and commercial purposes.

## Contributing
Contributions are welcome! Please fork the repository and submit a pull request.

## Support
For issues, questions, or suggestions, please open an issue on GitHub.
