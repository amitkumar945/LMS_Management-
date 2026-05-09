<<<<<<< HEAD
# LMS System - Backend API

A Flask-based Learning Management System with MongoDB integration.

## Setup Instructions

### 1. Install Dependencies
```bash
pip install -r requirements.txt
```

### 2. Configure MongoDB
Update `.env` file with your MongoDB connection string:
```
MONGODB_URI=mongodb://localhost:27017/
```

For MongoDB Atlas (Cloud):
```
MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/
```

### 3. Run the Application
```bash
python app.py
```

The API will run on `http://localhost:5000`

## API Endpoints

### Authentication
- **POST** `/api/auth/register` - Register new user
- **POST** `/api/auth/login` - Login user

### User
- **GET** `/api/users/profile` - Get user profile (requires token)

### Courses
- **GET** `/api/courses` - Get all courses
- **GET** `/api/courses/<course_id>` - Get course details
- **POST** `/api/courses` - Create course (instructor only)

### Lessons
- **GET** `/api/courses/<course_id>/lessons` - Get course lessons
- **POST** `/api/courses/<course_id>/lessons` - Create lesson (instructor only)

### Enrollment
- **POST** `/api/enroll/<course_id>` - Enroll in course
- **GET** `/api/my-courses` - Get enrolled courses

### Progress
- **POST** `/api/progress/<lesson_id>` - Update lesson progress
- **GET** `/api/progress/<course_id>` - Get course progress

## Database Schema

### Users
```json
{
  "_id": ObjectId,
  "name": String,
  "email": String,
  "password": String (hashed),
  "role": String (student, instructor, admin),
  "created_at": DateTime,
  "updated_at": DateTime
}
```

### Courses
```json
{
  "_id": ObjectId,
  "title": String,
  "description": String,
  "instructor": ObjectId,
  "thumbnail": String,
  "lessons": Array,
  "students": Array,
  "created_at": DateTime,
  "updated_at": DateTime
}
```

### Lessons
```json
{
  "_id": ObjectId,
  "course_id": ObjectId,
  "title": String,
  "content": String,
  "video_url": String,
  "order": Number,
  "created_at": DateTime,
  "updated_at": DateTime
}
```

### Enrollments
```json
{
  "_id": ObjectId,
  "student_id": ObjectId,
  "course_id": ObjectId,
  "enrolled_at": DateTime,
  "completed": Boolean
}
```

### Progress
```json
{
  "_id": ObjectId,
  "student_id": ObjectId,
  "lesson_id": ObjectId,
  "completed": Boolean,
  "updated_at": DateTime
}
```

## Authentication

All protected endpoints require an `Authorization` header:
```
Authorization: Bearer <token>
```

Tokens are valid for 30 days.

## Example Requests

### Register
```bash
curl -X POST http://localhost:5000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "name": "John Doe",
    "email": "john@example.com",
    "password": "password123"
  }'
```

### Login
```bash
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "john@example.com",
    "password": "password123"
  }'
```

### Get Profile
```bash
curl http://localhost:5000/api/users/profile \
  -H "Authorization: Bearer <token>"
```
=======
# LMS_Management-
LMS_Management  system
>>>>>>> fbc5fb820409fc520b391baea091fabbf2ceb2d6
