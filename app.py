from flask import Flask, request, jsonify
from flask_cors import CORS
from pymongo import MongoClient
from werkzeug.security import generate_password_hash, check_password_hash
from functools import wraps
import jwt
import os
from datetime import datetime, timedelta
from dotenv import load_dotenv
from bson.objectid import ObjectId

load_dotenv()

app = Flask(__name__)
CORS(app)

# Configuration
app.config['SECRET_KEY'] = os.getenv('SECRET_KEY', 'your-secret-key-here')
MONGODB_URI = os.getenv('MONGODB_URI', 'mongodb://localhost:27017/')
DATABASE_NAME = 'lms_system'

# MongoDB Connection
try:
    client = MongoClient(MONGODB_URI)
    db = client[DATABASE_NAME]
    print("✓ Connected to MongoDB")
except Exception as e:
    print(f"✗ MongoDB connection failed: {e}")

# Collections
users_collection = db['users']
courses_collection = db['courses']
lessons_collection = db['lessons']
enrollments_collection = db['enrollments']
progress_collection = db['progress']

# === Authentication Middleware ===
def token_required(f):
    @wraps(f)
    def decorated(*args, **kwargs):
        token = request.headers.get('Authorization')
        if not token:
            return jsonify({'message': 'Token is missing'}), 401
        
        try:
            token = token.split(' ')[1]
            data = jwt.decode(token, app.config['SECRET_KEY'], algorithms=['HS256'])
            current_user = users_collection.find_one({'_id': ObjectId(data['user_id'])})
        except:
            return jsonify({'message': 'Token is invalid'}), 401
        
        return f(current_user, *args, **kwargs)
    return decorated

# === User Routes ===
@app.route('/api/auth/register', methods=['POST'])
def register():
    """Register a new user"""
    data = request.get_json()
    
    if not data or not data.get('email') or not data.get('password') or not data.get('name'):
        return jsonify({'message': 'Missing required fields'}), 400
    
    if users_collection.find_one({'email': data['email']}):
        return jsonify({'message': 'Email already exists'}), 400
    
    user = {
        'name': data['name'],
        'email': data['email'],
        'password': generate_password_hash(data['password']),
        'role': data.get('role', 'student'),  # student, instructor, admin
        'created_at': datetime.utcnow(),
        'updated_at': datetime.utcnow()
    }
    
    result = users_collection.insert_one(user)
    
    return jsonify({
        'message': 'User registered successfully',
        'user_id': str(result.inserted_id)
    }), 201

@app.route('/api/auth/login', methods=['POST'])
def login():
    """User login"""
    data = request.get_json()
    
    if not data or not data.get('email') or not data.get('password'):
        return jsonify({'message': 'Missing email or password'}), 400
    
    user = users_collection.find_one({'email': data['email']})
    
    if not user or not check_password_hash(user['password'], data['password']):
        return jsonify({'message': 'Invalid email or password'}), 401
    
    token = jwt.encode({
        'user_id': str(user['_id']),
        'exp': datetime.utcnow() + timedelta(days=30)
    }, app.config['SECRET_KEY'], algorithm='HS256')
    
    return jsonify({
        'message': 'Login successful',
        'token': token,
        'user': {
            'id': str(user['_id']),
            'name': user['name'],
            'email': user['email'],
            'role': user['role']
        }
    }), 200

@app.route('/api/users/profile', methods=['GET'])
@token_required
def get_profile(current_user):
    """Get user profile"""
    return jsonify({
        'id': str(current_user['_id']),
        'name': current_user['name'],
        'email': current_user['email'],
        'role': current_user['role'],
        'created_at': current_user['created_at']
    }), 200

# === Course Routes ===
@app.route('/api/courses', methods=['GET'])
def get_courses():
    """Get all courses"""
    courses = list(courses_collection.find({}, {'_id': 1, 'title': 1, 'description': 1, 'instructor': 1, 'thumbnail': 1}))
    
    for course in courses:
        course['_id'] = str(course['_id'])
    
    return jsonify(courses), 200

@app.route('/api/courses/<course_id>', methods=['GET'])
def get_course(course_id):
    """Get specific course details"""
    try:
        course = courses_collection.find_one({'_id': ObjectId(course_id)})
        if not course:
            return jsonify({'message': 'Course not found'}), 404
        
        course['_id'] = str(course['_id'])
        return jsonify(course), 200
    except:
        return jsonify({'message': 'Invalid course ID'}), 400

@app.route('/api/courses', methods=['POST'])
@token_required
def create_course(current_user):
    """Create a new course (instructor only)"""
    if current_user['role'] != 'instructor' and current_user['role'] != 'admin':
        return jsonify({'message': 'Unauthorized'}), 403
    
    data = request.get_json()
    
    if not data or not data.get('title') or not data.get('description'):
        return jsonify({'message': 'Missing required fields'}), 400
    
    course = {
        'title': data['title'],
        'description': data['description'],
        'instructor': str(current_user['_id']),
        'thumbnail': data.get('thumbnail', ''),
        'lessons': [],
        'students': [],
        'created_at': datetime.utcnow(),
        'updated_at': datetime.utcnow()
    }
    
    result = courses_collection.insert_one(course)
    
    return jsonify({
        'message': 'Course created successfully',
        'course_id': str(result.inserted_id)
    }), 201

# === Lesson Routes ===
@app.route('/api/courses/<course_id>/lessons', methods=['GET'])
def get_lessons(course_id):
    """Get all lessons for a course"""
    try:
        lessons = list(lessons_collection.find({'course_id': ObjectId(course_id)}))
        
        for lesson in lessons:
            lesson['_id'] = str(lesson['_id'])
            lesson['course_id'] = str(lesson['course_id'])
        
        return jsonify(lessons), 200
    except:
        return jsonify({'message': 'Invalid course ID'}), 400

@app.route('/api/courses/<course_id>/lessons', methods=['POST'])
@token_required
def create_lesson(current_user, course_id):
    """Create a new lesson"""
    try:
        course = courses_collection.find_one({'_id': ObjectId(course_id)})
        if not course:
            return jsonify({'message': 'Course not found'}), 404
        
        if str(course['instructor']) != str(current_user['_id']):
            return jsonify({'message': 'Unauthorized'}), 403
        
        data = request.get_json()
        
        if not data or not data.get('title') or not data.get('content'):
            return jsonify({'message': 'Missing required fields'}), 400
        
        lesson = {
            'course_id': ObjectId(course_id),
            'title': data['title'],
            'content': data['content'],
            'video_url': data.get('video_url', ''),
            'order': data.get('order', 0),
            'created_at': datetime.utcnow(),
            'updated_at': datetime.utcnow()
        }
        
        result = lessons_collection.insert_one(lesson)
        
        return jsonify({
            'message': 'Lesson created successfully',
            'lesson_id': str(result.inserted_id)
        }), 201
    except:
        return jsonify({'message': 'Invalid course ID'}), 400

# === Enrollment Routes ===
@app.route('/api/enroll/<course_id>', methods=['POST'])
@token_required
def enroll_course(current_user, course_id):
    """Enroll student in a course"""
    try:
        course = courses_collection.find_one({'_id': ObjectId(course_id)})
        if not course:
            return jsonify({'message': 'Course not found'}), 404
        
        # Check if already enrolled
        existing = enrollments_collection.find_one({
            'student_id': current_user['_id'],
            'course_id': ObjectId(course_id)
        })
        
        if existing:
            return jsonify({'message': 'Already enrolled in this course'}), 400
        
        enrollment = {
            'student_id': current_user['_id'],
            'course_id': ObjectId(course_id),
            'enrolled_at': datetime.utcnow(),
            'completed': False
        }
        
        result = enrollments_collection.insert_one(enrollment)
        
        return jsonify({
            'message': 'Enrollment successful',
            'enrollment_id': str(result.inserted_id)
        }), 201
    except:
        return jsonify({'message': 'Invalid course ID'}), 400

@app.route('/api/my-courses', methods=['GET'])
@token_required
def my_courses(current_user):
    """Get all enrolled courses for the student"""
    enrollments = list(enrollments_collection.find({'student_id': current_user['_id']}))
    
    courses = []
    for enrollment in enrollments:
        course = courses_collection.find_one({'_id': enrollment['course_id']})
        if course:
            course['_id'] = str(course['_id'])
            course['enrolled_at'] = enrollment['enrolled_at']
            courses.append(course)
    
    return jsonify(courses), 200

# === Progress Routes ===
@app.route('/api/progress/<lesson_id>', methods=['POST'])
@token_required
def update_progress(current_user, lesson_id):
    """Update lesson progress"""
    try:
        data = request.get_json()
        
        progress_record = {
            'student_id': current_user['_id'],
            'lesson_id': ObjectId(lesson_id),
            'completed': data.get('completed', False),
            'updated_at': datetime.utcnow()
        }
        
        # Update or insert
        result = progress_collection.update_one(
            {'student_id': current_user['_id'], 'lesson_id': ObjectId(lesson_id)},
            {'$set': progress_record},
            upsert=True
        )
        
        return jsonify({'message': 'Progress updated'}), 200
    except:
        return jsonify({'message': 'Invalid lesson ID'}), 400

@app.route('/api/progress/<course_id>', methods=['GET'])
@token_required
def get_progress(current_user, course_id):
    """Get student progress for a course"""
    try:
        lessons = list(lessons_collection.find({'course_id': ObjectId(course_id)}))
        
        completed = 0
        total = len(lessons)
        
        for lesson in lessons:
            progress = progress_collection.find_one({
                'student_id': current_user['_id'],
                'lesson_id': lesson['_id']
            })
            if progress and progress['completed']:
                completed += 1
        
        percentage = (completed / total * 100) if total > 0 else 0
        
        return jsonify({
            'course_id': course_id,
            'completed': completed,
            'total': total,
            'percentage': round(percentage, 2)
        }), 200
    except:
        return jsonify({'message': 'Invalid course ID'}), 400

# === Health Check ===
@app.route('/api/health', methods=['GET'])
def health_check():
    """Health check endpoint"""
    return jsonify({'status': 'OK', 'message': 'LMS Backend is running'}), 200

# === Error Handlers ===
@app.errorhandler(404)
def not_found(error):
    return jsonify({'message': 'Endpoint not found'}), 404

@app.errorhandler(500)
def internal_error(error):
    return jsonify({'message': 'Internal server error'}), 500

if __name__ == '__main__':
    app.run(debug=True, host='0.0.0.0', port=5000)
