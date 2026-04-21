const { javascriptCourse, expressCourse } = require('./curriculum');

class MockDb {
  constructor() {
    this.users = [];
    this._courses = [javascriptCourse, expressCourse];
    this._exerciseMap = {};
    this._buildExerciseMap();
  }

  _buildExerciseMap() {
    for (const course of this._courses) {
      for (const chapter of course.chapters) {
        for (const ex of chapter.exercises) {
          this._exerciseMap[ex.id] = { ...ex, courseId: course.id, chapterId: chapter.id, chapterTitle: chapter.title, chapterOrder: chapter.order };
        }
      }
    }
  }

  getCourses() {
    return this._courses.map(c => ({ id: c.id, title: c.title, description: c.description, icon: c.icon, color: c.color, totalExercises: c.chapters.reduce((n, ch) => n + ch.exercises.length, 0), chapterCount: c.chapters.length }));
  }

  getCourse(courseId) { return this._courses.find(c => c.id === courseId) || null; }

  getChaptersForCourse(courseId) {
    const course = this.getCourse(courseId);
    if (!course) return null;
    return course.chapters.map(ch => ({ id: ch.id, order: ch.order, title: ch.title, description: ch.description, exercises: ch.exercises.map(ex => ({ id: ex.id, order: ex.order, title: ex.title, description: ex.description })) }));
  }

  getExercise(exerciseId) { return this._exerciseMap[exerciseId] || null; }

  addUser(userData) {
    const user = { id: Date.now().toString(), ...userData, createdAt: new Date().toISOString() };
    this.users.push(user);
    return user;
  }

  findUserByEmail(email) { return this.users.find(u => u.email === email) || null; }
  findUserById(id) { return this.users.find(u => u.id === id) || null; }
}

let instance = null;
function getDb() { if (!instance) instance = new MockDb(); return instance; }
module.exports = { getDb };
