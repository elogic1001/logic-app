// Logic Simulator Pro - Offline Database (SAMPLE)
// This file is a placeholder for GitHub.
// The real file (offline_db.js) contains the actual hashed keys and is ignored by git.

const OFFLINE_DB = [
    // Example Hash (SHA-256):
    "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855" 
];

// Export
if (typeof module !== 'undefined') {
    module.exports = OFFLINE_DB;
} else {
    window.OFFLINE_DB = OFFLINE_DB;
}
