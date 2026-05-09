// ===========================
// Learning Management System
// ===========================

class LMS {
    constructor() {
        this.courses = JSON.parse(localStorage.getItem('lms_courses')) || [];
        this.currentCourseId = null;
        this.editingCourseId = null;
        this.moduleCount = 0;
        this.init();
    }

    // Initialize the LMS
    init() {
        this.setupEventListeners();
        this.renderDashboard();
        this.updateStats();
    }

    // ===========================
    // Event Listeners Setup
    // ===========================
    setupEventListeners() {
        // Navigation
        document.querySelectorAll('.nav-link, [data-section]').forEach(link => {
            link.addEventListener('click', (e) => {
                e.preventDefault();
                const section = e.currentTarget.dataset.section;
                this.switchSection(section);
            });
        });

        // Add Course Buttons
        document.getElementById('addCourseBtn').addEventListener('click', () => this.openAddCourseModal());
        document.getElementById('dashboardAddBtn').addEventListener('click', () => this.openAddCourseModal());
        document.getElementById('coursesAddBtn').addEventListener('click', () => this.openAddCourseModal());

        // Modal Controls
        document.getElementById('closeModalBtn').addEventListener('click', () => this.closeModal());
        document.getElementById('cancelBtn').addEventListener('click', () => this.closeModal());
        document.getElementById('closeDetailsBtn').addEventListener('click', () => this.closeDetailsModal());

        // Form Submission
        document.getElementById('courseForm').addEventListener('submit', (e) => this.handleCourseSubmit(e));

        // Module Management
        document.getElementById('addModuleBtn').addEventListener('click', () => this.addModuleInput());

        // Delete Confirmation
        document.getElementById('confirmDeleteBtn').addEventListener('click', () => this.confirmDelete());
        document.getElementById('cancelDeleteBtn').addEventListener('click', () => this.closeDeleteModal());

        // Search and Filter
        document.getElementById('searchInput').addEventListener('input', () => this.filterCourses());
        document.querySelectorAll('input[name="filter"]').forEach(radio => {
            radio.addEventListener('change', () => this.filterCourses());
        });

        // Sort
        document.getElementById('sortBy').addEventListener('change', () => this.renderCourses());
    }

    // ===========================
    // Section Navigation
    // ===========================
    switchSection(sectionName) {
        // Remove active class from all sections and nav links
        document.querySelectorAll('.section').forEach(s => s.classList.remove('active'));
        document.querySelectorAll('.nav-link').forEach(l => l.classList.remove('active'));

        // Add active class to selected section and nav link
        const sectionId = `${sectionName}-section`;
        document.getElementById(sectionId)?.classList.add('active');

        // Mark nav link as active
        document.querySelector(`[data-section="${sectionName}"]`)?.classList.add('active');

        // Handle section-specific rendering
        switch (sectionName) {
            case 'dashboard':
                this.renderDashboard();
                break;
            case 'courses':
                this.renderCourses();
                break;
            case 'modules':
                this.renderModulesSection();
                break;
        }
    }

    // ===========================
    // Dashboard Rendering
    // ===========================
    renderDashboard() {
        const recentCourses = this.courses.slice(0, 3);
        const coursesHtml = recentCourses.length > 0
            ? recentCourses.map(course => this.createCourseCardHTML(course)).join('')
            : '<div class="empty-state"><i class="fas fa-inbox"></i><h3>No Courses Yet</h3><p>Start by creating your first course</p></div>';

        document.getElementById('recentCourses').innerHTML = coursesHtml;

        // Add event listeners to course cards
        this.attachCourseCardListeners();
    }

    // ===========================
    // Courses Rendering
    // ===========================
    renderCourses() {
        const filteredCourses = this.getFilteredAndSortedCourses();

        if (filteredCourses.length === 0) {
            document.getElementById('coursesList').innerHTML = `
                <div class="empty-state" style="grid-column: 1/-1;">
                    <i class="fas fa-search"></i>
                    <h3>No Courses Found</h3>
                    <p>Try adjusting your filters or create a new course</p>
                </div>
            `;
            return;
        }

        document.getElementById('coursesList').innerHTML = filteredCourses
            .map(course => this.createCourseCardHTML(course))
            .join('');

        this.attachCourseCardListeners();
    }

    // ===========================
    // Modules Section Rendering
    // ===========================
    renderModulesSection() {
        if (this.courses.length === 0) {
            document.getElementById('modulesContent').innerHTML = `
                <div class="empty-state" style="width: 100%;">
                    <i class="fas fa-layer-group"></i>
                    <h3>No Modules Available</h3>
                    <p>Create courses to add modules</p>
                </div>
            `;
            return;
        }

        let modulesHTML = '';
        this.courses.forEach(course => {
            if (course.modules && course.modules.length > 0) {
                course.modules.forEach((module, index) => {
                    modulesHTML += `
                        <div class="module-card">
                            <div style="display: flex; justify-content: space-between; align-items: start;">
                                <div>
                                    <h3>${module.title}</h3>
                                    <p><strong>Course:</strong> ${course.title}</p>
                                    <p><strong>Instructor:</strong> ${course.instructor}</p>
                                </div>
                                <span style="background: rgba(255,255,255,0.2); padding: 0.3rem 0.6rem; border-radius: 0.3rem; font-size: 0.8rem;">Module ${index + 1}</span>
                            </div>
                        </div>
                    `;
                });
            }
        });

        document.getElementById('modulesContent').innerHTML = modulesHTML || `
            <div class="empty-state" style="width: 100%;">
                <i class="fas fa-inbox"></i>
                <h3>No Modules Created</h3>
                <p>Add modules to your courses to get started</p>
            </div>
        `;
    }

    // ===========================
    // Course Card Creation
    // ===========================
    createCourseCardHTML(course) {
        const modulesHTML = course.modules && course.modules.length > 0
            ? `<div class="course-modules">
                <h4>Modules (${course.modules.length})</h4>
                <div class="modules-tags">
                    ${course.modules.slice(0, 3).map(m => `<span class="module-tag">${m.title}</span>`).join('')}
                    ${course.modules.length > 3 ? `<span class="module-tag">+${course.modules.length - 3} more</span>` : ''}
                </div>
            </div>`
            : '';

        return `
            <div class="course-card" data-course-id="${course.id}">
                <div class="course-header">
                    <span class="course-category">${course.category || 'General'}</span>
                    <h3 class="course-title">${course.title}</h3>
                    <div class="course-instructor">
                        <i class="fas fa-user"></i>
                        ${course.instructor}
                    </div>
                </div>
                <div class="course-body">
                    <p class="course-description">${course.description}</p>
                    <div class="course-meta">
                        <div class="meta-item">
                            <i class="fas fa-clock"></i>
                            ${course.duration} hours
                        </div>
                        <div class="meta-item">
                            <i class="fas fa-layer-group"></i>
                            ${course.modules ? course.modules.length : 0} modules
                        </div>
                    </div>
                    ${modulesHTML}
                    <div class="course-footer">
                        <button class="btn-view" data-action="view">
                            <i class="fas fa-eye"></i> View
                        </button>
                        <button class="btn-edit" data-action="edit">
                            <i class="fas fa-edit"></i> Edit
                        </button>
                        <button class="btn-delete" data-action="delete">
                            <i class="fas fa-trash"></i> Delete
                        </button>
                    </div>
                </div>
            </div>
        `;
    }

    // ===========================
    // Course Card Event Listeners
    // ===========================
    attachCourseCardListeners() {
        document.querySelectorAll('.course-card').forEach(card => {
            const courseId = card.dataset.courseId;

            card.querySelectorAll('.btn-view, .btn-edit, .btn-delete').forEach(btn => {
                btn.addEventListener('click', (e) => {
                    e.stopPropagation();
                    const action = btn.dataset.action;

                    if (action === 'view') {
                        this.showCourseDetails(courseId);
                    } else if (action === 'edit') {
                        this.openEditCourseModal(courseId);
                    } else if (action === 'delete') {
                        this.openDeleteModal(courseId);
                    }
                });
            });

            // Also allow clicking on the card to view details
            card.addEventListener('click', (e) => {
                if (!e.target.closest('button')) {
                    this.showCourseDetails(courseId);
                }
            });
        });
    }

    // ===========================
    // Modal Management
    // ===========================
    openAddCourseModal() {
        this.editingCourseId = null;
        document.getElementById('modalTitle').textContent = 'Add New Course';
        document.getElementById('courseForm').reset();
        document.getElementById('modulesList').innerHTML = '';
        this.moduleCount = 0;
        this.addModuleInput();
        document.getElementById('courseModal').classList.add('active');
    }

    openEditCourseModal(courseId) {
        const course = this.courses.find(c => c.id === courseId);
        if (!course) return;

        this.editingCourseId = courseId;
        document.getElementById('modalTitle').textContent = 'Edit Course';

        // Fill form with course data
        document.getElementById('courseTitle').value = course.title;
        document.getElementById('instructorName').value = course.instructor;
        document.getElementById('courseDuration').value = course.duration;
        document.getElementById('courseDescription').value = course.description;
        document.getElementById('courseCategory').value = course.category || 'Technology';

        // Populate modules
        document.getElementById('modulesList').innerHTML = '';
        this.moduleCount = 0;
        if (course.modules) {
            course.modules.forEach(module => {
                this.addModuleInput(module.title);
            });
        } else {
            this.addModuleInput();
        }

        document.getElementById('courseModal').classList.add('active');
    }

    closeModal() {
        document.getElementById('courseModal').classList.remove('active');
        document.getElementById('courseForm').reset();
    }

    closeDetailsModal() {
        document.getElementById('courseDetailsModal').classList.remove('active');
    }

    // ===========================
    // Module Input Management
    // ===========================
    addModuleInput(moduleTitle = '') {
        const modulesList = document.getElementById('modulesList');
        const moduleId = this.moduleCount++;

        const moduleInput = document.createElement('div');
        moduleInput.className = 'module-input-group';
        moduleInput.dataset.moduleId = moduleId;
        moduleInput.innerHTML = `
            <input type="text" 
                   placeholder="Module title (e.g., Introduction, Basics, Advanced Topics)"
                   value="${moduleTitle}"
                   data-module-input>
            <button type="button" class="remove-module-btn" data-module-id="${moduleId}">
                <i class="fas fa-times"></i>
            </button>
        `;

        moduleInput.querySelector('.remove-module-btn').addEventListener('click', (e) => {
            e.preventDefault();
            moduleInput.remove();
        });

        modulesList.appendChild(moduleInput);
    }

    // ===========================
    // Form Submission
    // ===========================
    async handleCourseSubmit(e) {
    e.preventDefault();
    
    // Purana code jo form se value nikalta hai (ise rehne dein)
    const title = document.getElementById('courseTitle').value;
    const instructor = document.getElementById('courseInstructor').value;
    const duration = document.getElementById('courseDuration').value;
    const description = document.getElementById('courseDescription').value;
    const category = document.getElementById('courseCategory').value;
    
    // Modules nikalne ka logic
    const modules = [];
    document.querySelectorAll('.module-item span').forEach(span => {
        modules.push({ title: span.textContent });
    });

    const courseData = { title, instructor, duration, description, category, modules };

    // Ab API Call karein
    try {
        if (this.editingCourseId) {
            await fetch(`${API_URL}/${this.editingCourseId}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(courseData)
            });
            this.showNotification('Course updated successfully!');
        } else {
            await fetch(API_URL, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(courseData)
            });
            this.showNotification('Course added successfully!');
        }

        this.closeModal();
        await this.loadCourses(); // Refresh list from MongoDB
        this.updateStats();
    } catch (err) {
        this.showNotification('Error saving course', 'danger');
    }
}
    handleCourseSubmit(e) {
        e.preventDefault();

        // Get form data
        const title = document.getElementById('courseTitle').value.trim();
        const instructor = document.getElementById('instructorName').value.trim();
        const duration = parseInt(document.getElementById('courseDuration').value);
        const description = document.getElementById('courseDescription').value.trim();
        const category = document.getElementById('courseCategory').value;

        // Validate
        if (!title || !instructor || !duration || !description) {
            this.showNotification('Please fill in all required fields', 'warning');
            return;
        }

        // Get modules
        const modules = Array.from(document.querySelectorAll('[data-module-input]'))
            .map((input, index) => ({
                id: index,
                title: input.value.trim() || `Module ${index + 1}`
            }))
            .filter(m => m.title);

        if (modules.length === 0) {
            this.showNotification('Please add at least one module', 'warning');
            return;
        }

        if (this.editingCourseId) {
            // Update existing course
            const courseIndex = this.courses.findIndex(c => c.id === this.editingCourseId);
            if (courseIndex !== -1) {
                this.courses[courseIndex] = {
                    id: this.editingCourseId,
                    title,
                    instructor,
                    duration,
                    description,
                    category,
                    modules,
                    createdAt: this.courses[courseIndex].createdAt,
                    updatedAt: new Date().toISOString()
                };
                this.showNotification('Course updated successfully!', 'success');
            }
        } else {
            // Add new course
            const newCourse = {
                id: Date.now().toString(),
                title,
                instructor,
                duration,
                description,
                category,
                modules,
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString()
            };
            this.courses.unshift(newCourse);
            this.showNotification('Course created successfully!', 'success');
        }

        this.saveCourses();
        this.closeModal();
        this.renderDashboard();
        this.renderCourses();
        this.updateStats();
    }

    // ===========================
    // Course Details Display
    // ===========================
    showCourseDetails(courseId) {
        const course = this.courses.find(c => c.id === courseId);
        if (!course) return;

        this.currentCourseId = courseId;

        // Populate modal
        document.getElementById('detailsCourseTitle').textContent = course.title;
        document.getElementById('detailsInstructor').textContent = `👨‍🏫 ${course.instructor}`;
        document.getElementById('detailsCategory').textContent = course.category || 'General';
        document.getElementById('detailsDuration').textContent = `⏱️ ${course.duration} hours`;
        document.getElementById('detailsDescription').textContent = course.description;

        // Populate modules
        const modulesList = document.getElementById('detailsModulesList');
        if (course.modules && course.modules.length > 0) {
            modulesList.innerHTML = course.modules.map((module, index) => `
                <div class="module-item">
                    <i class="fas fa-book"></i>
                    <div>
                        <strong>${index + 1}. ${module.title}</strong>
                    </div>
                </div>
            `).join('');
        } else {
            modulesList.innerHTML = '<p>No modules added yet</p>';
        }

        // Set up action buttons
        document.getElementById('editCourseBtn').onclick = () => {
            this.closeDetailsModal();
            this.openEditCourseModal(courseId);
        };

        document.getElementById('deleteCourseBtn').onclick = () => {
            this.closeDetailsModal();
            this.openDeleteModal(courseId);
        };

        document.getElementById('courseDetailsModal').classList.add('active');
    }

    // ===========================
    // Delete Confirmation
    // ===========================
    openDeleteModal(courseId) {
        const course = this.courses.find(c => c.id === courseId);
        if (!course) return;

        this.currentCourseId = courseId;
        document.getElementById('deleteMessage').textContent =
            `Are you sure you want to delete "${course.title}"? This action cannot be undone.`;
        document.getElementById('confirmDeleteModal').classList.add('active');
    }

    closeDeleteModal() {
        document.getElementById('confirmDeleteModal').classList.remove('active');
    }

    confirmDelete() {
        if (!this.currentCourseId) return;

        const course = this.courses.find(c => c.id === this.currentCourseId);
        this.courses = this.courses.filter(c => c.id !== this.currentCourseId);

        this.saveCourses();
        this.closeDeleteModal();
        this.closeDetailsModal();
        this.renderDashboard();
        this.renderCourses();
        this.updateStats();
        this.showNotification(`"${course.title}" deleted successfully!`, 'success');
    }

    // ===========================
    // Filtering and Sorting
    // ===========================
    getFilteredAndSortedCourses() {
        let filtered = this.courses;

        // Apply search filter
        const searchTerm = document.getElementById('searchInput').value.toLowerCase();
        if (searchTerm) {
            filtered = filtered.filter(course =>
                course.title.toLowerCase().includes(searchTerm) ||
                course.instructor.toLowerCase().includes(searchTerm) ||
                course.description.toLowerCase().includes(searchTerm)
            );
        }

        // Apply status filter
        const statusFilter = document.querySelector('input[name="filter"]:checked').value;
        if (statusFilter === 'active') {
            filtered = filtered.filter(c => !c.archived);
        } else if (statusFilter === 'archived') {
            filtered = filtered.filter(c => c.archived);
        }

        // Apply sorting
        const sortBy = document.getElementById('sortBy').value;
        const sorted = [...filtered];

        switch (sortBy) {
            case 'name':
                sorted.sort((a, b) => a.title.localeCompare(b.title));
                break;
            case 'duration':
                sorted.sort((a, b) => b.duration - a.duration);
                break;
            case 'recent':
            default:
                sorted.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
        }

        return sorted;
    }

    filterCourses() {
        this.renderCourses();
    }

    // ===========================
    // Statistics Update
    // ===========================
    updateStats() {
        document.getElementById('totalCourses').textContent = this.courses.length;

        const totalModules = this.courses.reduce((sum, course) => {
            return sum + (course.modules ? course.modules.length : 0);
        }, 0);

        document.getElementById('totalModules').textContent = totalModules;
    }

    // ===========================
    // Storage Management
    // ===========================
    saveCourses() {
        localStorage.setItem('lms_courses', JSON.stringify(this.courses));
    }

    // ===========================
    // Notifications
    // ===========================
    showNotification(message, type = 'info') {
        const notification = document.getElementById('notification');
        const alertDiv = document.createElement('div');
        alertDiv.className = `alert ${type}`;
        alertDiv.innerHTML = `
            <i class="fas fa-${type === 'success' ? 'check-circle' : type === 'danger' ? 'exclamation-circle' : 'info-circle'}"></i>
            <span>${message}</span>
        `;

        notification.appendChild(alertDiv);

        // Remove notification after animation
        setTimeout(() => {
            alertDiv.remove();
        }, 5000);
    }
}

// ===========================
// Initialize LMS on Page Load
// ===========================
document.addEventListener('DOMContentLoaded', () => {
    window.lms = new LMS();

    // Add sample data on first load (optional)
    const hasSampleData = localStorage.getItem('lms_has_sample_data');
    if (!hasSampleData && window.lms.courses.length === 0) {
        const sampleCourses = [
            {
                id: '1001',
                title: 'Introduction to Web Development',
                instructor: 'Dr. Sarah Johnson',
                duration: 40,
                description: 'Learn the fundamentals of HTML, CSS, and JavaScript. This course covers basic web development concepts and best practices for building responsive websites.',
                category: 'Technology',
                modules: [
                    { id: 0, title: 'HTML Basics' },
                    { id: 1, title: 'CSS Styling' },
                    { id: 2, title: 'JavaScript Fundamentals' },
                    { id: 3, title: 'Responsive Design' }
                ],
                createdAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(),
                updatedAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString()
            },
            {
                id: '1002',
                title: 'Digital Marketing Mastery',
                instructor: 'Prof. Michael Chen',
                duration: 35,
                description: 'Master the art of digital marketing including SEO, content marketing, social media, and email campaigns. Learn strategies to grow your online presence.',
                category: 'Business',
                modules: [
                    { id: 0, title: 'SEO Fundamentals' },
                    { id: 1, title: 'Content Marketing Strategy' },
                    { id: 2, title: 'Social Media Marketing' },
                    { id: 3, title: 'Email Marketing Campaigns' }
                ],
                createdAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(),
                updatedAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString()
            },
            {
                id: '1003',
                title: 'UI/UX Design Principles',
                instructor: 'Emma Wilson',
                duration: 32,
                description: 'Discover the principles of user interface and user experience design. Create beautiful and functional digital products using design thinking methodology.',
                category: 'Design',
                modules: [
                    { id: 0, title: 'Design Thinking' },
                    { id: 1, title: 'User Research' },
                    { id: 2, title: 'Wireframing & Prototyping' },
                    { id: 3, title: 'Visual Design' }
                ],
                createdAt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString(),
                updatedAt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString()
            }
        ];

        window.lms.courses = sampleCourses;
        window.lms.saveCourses();
        window.lms.updateStats();
        window.lms.renderDashboard();
        localStorage.setItem('lms_has_sample_data', 'true');
    }
});
