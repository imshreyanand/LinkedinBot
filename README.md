# LinkedIn Outreach Bot 🚀

Hey everyone! 👋 

This is a simple LinkedIn automation bot I put together to help with my job hunt. As a final-year BITS Pilani student, manually sending connection requests to founders and engineering leaders was taking up way too much of my time, so I built this script to automate the boring parts.

It uses Puppeteer to automatically navigate LinkedIn, bypass the usual "automated browser" security blocks, and send a personalized outreach message with my resume attached to targeted decision-makers.

## Features
- 🤖 **Automated Connections:** Automatically clicks through "More" -> "Connect" -> "Add a note" -> "Send".
- 🕵️ **Stealth Mode:** Uses `puppeteer-extra-plugin-stealth` to bypass LinkedIn's anti-bot detection.
- 🎯 **Targeted Search:** Bypasses LinkedIn's flaky internal search by scraping profiles directly from Google Search results.
- ⏱️ **Human-like Delays:** Includes randomized wait times so the account doesn't get flagged.

## How to use
1. Clone the repo
2. Run `npm install`
3. Create a `.env` file with your target companies and job titles.
4. Run `node index.js`
5. The script will open a Chrome window. Log in to LinkedIn manually, and the bot will take over from there!

*Note: LinkedIn frequently changes its UI (button texts, dropdowns, etc.), so the CSS selectors might need occasional tweaking!*

Hope this helps someone else in their job hunt! Feel free to fork and improve it.
