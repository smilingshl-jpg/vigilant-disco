// Document.js — Document model
// Fields: id, user_id, name, file_path, status ('pending'|'processing'|'done'|'error'), created_at
// Methods:
//   create(data)         — inserts document record
//   findByUser(userId)   — returns all documents for user
//   updateStatus(id, s)  — updates status field
//   remove(id)           — deletes record
