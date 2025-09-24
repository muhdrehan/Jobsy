// src/sites/linkedin.js
const fs = require('fs');
const path = require('path');
const { pickResume } = require('../utils/resumePicker');

// === Scrape job links from LinkedIn search results ===
async function getJobLinks(page, config) {
  await page.waitForTimeout(5000); // wait for jobs to load
  const links = await page.$$eval('a[href*="/jobs/view/"]', links =>
    links.map(link => link.href)
  );
  // Deduplicate and limit
  return [...new Set(links)].slice(0, config.maxApplicationsPerRun || 5);
}

// === Apply to a job given its link ===
async function applyToJob(page, jobUrl, config) {
  await page.goto(jobUrl, { waitUntil: 'networkidle' });
  await page.waitForTimeout(2000);

  // Try to grab job title safely
  const jobTitle = await page.$eval('h1', el => el.innerText).catch(() => 'Unknown');

  try {
    // Easy Apply button check
    const applyBtn = await page.$('button:has-text("Easy Apply")');
    if (!applyBtn) {
      console.log(`Skipped job: ${jobTitle} (no Easy Apply button)`);
      return;
    }
    await applyBtn.click();

    // Fill phone if asked
    const phoneField = await page.$('input[aria-label="Mobile phone number*"]');
    if (phoneField) {
      await phoneField.fill(config.user.phone);
    }

    // Upload resume
    const resumePath = pickResume(jobTitle, config);
    if (resumePath && fs.existsSync(resumePath)) {
      await page.setInputFiles('input[type="file"]', resumePath);
      console.log(`Uploaded resume: ${resumePath}`);
    } else {
      console.log(`Resume not found for ${jobTitle}, skipped.`);
      return;
    }

    // Submit application
    const submitBtn = await page.$('button:has-text("Submit application")');
    if (submitBtn) {
      await submitBtn.click();
      console.log(`Applied to ${jobTitle}`);
    } else {
      console.log(`No submit button for ${jobTitle}`);
    }

  } catch (err) {
    console.log(`Error applying to ${jobTitle}:`, err.message);
  }
}

// === Exports ===
module.exports = {
  getJobLinks,
  applyToJob
};
