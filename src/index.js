// src/index.js
require('dotenv').config();
const path = require('path');
const fs = require('fs');
const { chromium } = require('playwright');
const config = require('../config.json');
const { getJobLinks, applyToJob } = require('./sites/linkedin');
const { log } = require('./utils/logger');

function rand(min, max) {
  return min + Math.floor(Math.random() * (max - min));
}

(async () => {
  const userDataDir = path.join(__dirname, '..', 'user-data');
  if (!fs.existsSync(userDataDir)) fs.mkdirSync(userDataDir, { recursive: true });

  console.log('🚀 Launching browser...');
  const context = await chromium.launchPersistentContext(userDataDir, { headless: false });
  const page = await context.newPage();

  // Go to LinkedIn homepage
  await page.goto('https://www.linkedin.com/', { waitUntil: 'domcontentloaded', timeout: 60000 });

  // If login page shows up → login automatically
  if (page.url().includes('/login')) {
    console.log('🔑 Logging in with LinkedIn credentials...');
    await page.fill('#username', process.env.LINKEDIN_EMAIL);
    await page.fill('#password', process.env.LINKEDIN_PASSWORD);
    await Promise.all([
      page.click('button[type="submit"]'),
      page.waitForNavigation({ waitUntil: 'domcontentloaded', timeout: 60000 })
    ]);
    console.log('✅ Logged in successfully');
  } else {
    console.log('✅ Already logged in (session restored).');
  }

  // Support multiple search URLs from config.json
  const searchUrls = Array.isArray(config.search[config.site])
    ? config.search[config.site]
    : [config.search[config.site]];

  for (const searchUrl of searchUrls) {
    console.log(`🔍 Navigating to job search: ${searchUrl}`);
    await page.goto(searchUrl, { waitUntil: 'domcontentloaded', timeout: 60000 });

    // Get job links
    const links = await getJobLinks(page, config);
    console.log(`📌 Found ${links.length} jobs for: ${searchUrl}`);

    for (const link of links) {
      try {
        console.log('⚡ Processing:', link);
        await applyToJob(page, link, config);

        // Wait random delay to look human
        await page.waitForTimeout(rand(config.delayMsMin || 3000, config.delayMsMax || 7000));
      } catch (err) {
        console.error('❌ Error processing link:', err);
        log({
          site: config.site,
          jobTitle: link,
          resumePath: '',
          status: 'ERROR',
          message: err.message
        });
      }
    }
  }

  console.log('🎉 Done. Closing browser.');
  await context.close();
})();
