// src/utils/resumePicker.js
const path = require('path');
const fs = require('fs');

/**
 * Pick a resume file path based on the job title and config.json mapping.
 * @param {string} jobTitle - The job title text scraped from LinkedIn.
 * @param {Object} config - The full config.json object.
 * @returns {string|null} - Absolute path to the chosen resume, or null if not found.
 */
function pickResume(jobTitle, config) {
  const title = (jobTitle || '').toLowerCase();

  // Search through mappings
  for (const entry of config.mapping) {
    if (entry.keywords.some(kw => title.includes(kw.toLowerCase()))) {
      const resumePath = path.resolve(entry.resume);
      if (fs.existsSync(resumePath)) return resumePath;
    }
  }

  // Default resume fallback
  const defaultPath = path.resolve(config.defaultResume);
  return fs.existsSync(defaultPath) ? defaultPath : null;
}

module.exports = { pickResume };
