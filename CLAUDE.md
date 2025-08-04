# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

智慧教师发展平台 (Smart Teacher Development Platform) - A modern web-based teacher professional development management system for higher education institutions. The system supports activity registration, credit tracking, achievement management, and more.

## Development Commands

### Backend Development

```bash
# Navigate to backend directory
cd backend

# Install dependencies
npm install

# Initialize database
npm run init-db

# Start development server
npm run dev

# Start production server
npm start
```

Backend runs on `http://localhost:4000`

### Frontend Development

```bash
# Navigate to frontend directory
cd frontend

# Install dependencies
npm install

# Start development server
npm run dev

# Build for production
npm run build
```

Frontend runs on `http://localhost:5173` (or next available port)

### Testing the Application

Demo accounts for testing:
- **Teacher account**: `teacher` / `123456`
- **Admin account**: `admin` / `123456`

## Architecture and Code Structure

### Modern Full-Stack Architecture

The application follows a modern full-stack architecture with clear separation of concerns:

1. **Backend**: Node.js + Express REST API with SQLite database
2. **Frontend**: Vue 3 SPA with Element Plus UI components
3. **Authentication**: JWT-based authentication system
4. **Data Flow**: RESTful API communication between frontend and backend

### Backend Architecture (Node.js + Express)

#### Key Components
- **server.js**: Main server entry point with middleware setup
- **config/database.js**: SQLite database connection and query wrapper
- **middleware/auth.js**: JWT authentication and authorization middleware
- **routes/**: RESTful API routes for different resources
- **scripts/init-db.js**: Database initialization with sample data

#### Database Schema
- **users**: User accounts (teachers and admins)
- **activities**: Teacher development activities
- **registrations**: Activity registrations by users
- **achievements**: Academic achievements by teachers
- **files**: File upload records

### Frontend Architecture (Vue 3 + Element Plus)

#### Key Components
- **main.js**: App initialization with Pinia and Element Plus
- **router/index.js**: Vue Router with role-based access control
- **stores/user.js**: Pinia store for user state management
- **utils/api.js**: Axios HTTP client with interceptors
- **layouts/**: Layout components for different user roles
- **views/**: Page components organized by user role

#### State Management
- **Pinia stores** for centralized state management
- **JWT tokens** stored in localStorage
- **Route guards** for authentication and authorization

### API Design

RESTful API following standard conventions:

```
Authentication:
POST   /api/auth/login
POST   /api/auth/logout
GET    /api/auth/verify

Activities:
GET    /api/activities
GET    /api/activities/:id
POST   /api/activities (admin only)
PUT    /api/activities/:id (admin only)
DELETE /api/activities/:id (admin only)

Registrations:
GET    /api/registrations/my
POST   /api/registrations
DELETE /api/registrations/:id
PUT    /api/registrations/:id/feedback

Achievements:
GET    /api/achievements
POST   /api/achievements
PUT    /api/achievements/:id
DELETE /api/achievements/:id
GET    /api/achievements/credits/summary

Users:
GET    /api/users/profile
PUT    /api/users/profile
```

### Frontend Pages Structure

#### Teacher Pages
- **Dashboard.vue**: Overview with stats and recent activities
- **Activities.vue**: Browse and register for activities
- **Registrations.vue**: Manage registered activities and submit feedback
- **Credits.vue**: View credit statistics with charts
- **Achievements.vue**: Manage academic achievements

#### Admin Pages (Coming Soon)
- Admin dashboard
- Activity management
- User management
- Statistics and reports

### Authentication Flow

1. User submits login credentials
2. Backend validates credentials and returns JWT token
3. Frontend stores token in localStorage and Pinia store
4. All subsequent API requests include Authorization header
5. Route guards check authentication status before navigation

### File Upload System

- **Backend**: Multer middleware for handling multipart/form-data
- **Storage**: Local filesystem with unique filename generation
- **Database**: File metadata stored in files table
- **Security**: File type validation and size limits

### Error Handling

- **Backend**: Centralized error handling middleware
- **Frontend**: Axios interceptors for global error handling
- **User Feedback**: Element Plus message components for user notifications

## Code Style Guidelines

### Backend (Node.js)
- ES6+ syntax with async/await
- Consistent error handling with try-catch blocks
- RESTful API design principles
- Input validation and sanitization

### Frontend (Vue 3)
- Composition API with `<script setup>`
- TypeScript-style prop definitions
- Consistent component naming (PascalCase)
- Element Plus design system compliance

### Database
- Snake_case for table and column names
- Proper foreign key relationships
- Indexed columns for performance
- Data validation at database level

## Development Guidelines

1. **API First**: Design API contracts before implementation
2. **Component Reusability**: Create reusable Vue components
3. **Error Handling**: Always handle errors gracefully
4. **Security**: Validate all inputs and use parameterized queries
5. **Performance**: Implement pagination for large datasets
6. **Responsive Design**: Ensure mobile compatibility