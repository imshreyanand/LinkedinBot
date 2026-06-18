const puppeteer = require('puppeteer-extra');
const StealthPlugin = require('puppeteer-extra-plugin-stealth');
puppeteer.use(StealthPlugin());
require('dotenv').config();
const readline = require('readline');

const TARGET_COMPANIES = process.env.TARGET_COMPANIES.split(',').map(c => c.trim());
const TARGET_TITLES = process.env.TARGET_TITLES.split(',').map(t => t.trim().toLowerCase());
const CONNECTIONS_PER_COMPANY = parseInt(process.env.CONNECTIONS_PER_COMPANY, 10);
const MAX_TOTAL_CONNECTIONS = parseInt(process.env.MAX_TOTAL_CONNECTIONS, 10);

const messageTemplate = `Hi, I'm Shreya, a final-year BITS Pilani student. Do you have any full-time SDE-1 openings? I'm available to join within 15 days. Here's my resume:

https://drive.google.com/file/d/1zhysmbYNmOz3Z-2pMyfYQMnH5HkvviVQ/view?usp=sharing

Would love to connect if there's a fit. Thanks!`;

let totalConnections = 0;

function sleep(min, max) {
    const ms = Math.floor(Math.random() * (max - min + 1) + min) * 1000;
    console.log(`Waiting for ${ms/1000} seconds...`);
    return new Promise(resolve => setTimeout(resolve, ms));
}

function getTemplate(firstName, companyName) {
    return messageTemplate;
}

function waitForUserInput(promptText) {
    const rl = readline.createInterface({
        input: process.stdin,
        output: process.stdout
    });
    return new Promise(resolve => {
        rl.question(promptText, (answer) => {
            rl.close();
            resolve(answer);
        });
    });
}

async function run() {
    console.log("Launching browser...");
    const browser = await puppeteer.launch({ 
        executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
        headless: false, 
        defaultViewport: null,
        protocolTimeout: 3600000
    });
    const page = await browser.newPage();
    
    console.log("Navigating to LinkedIn...");
    await page.goto('https://www.linkedin.com/', { waitUntil: 'domcontentloaded' });
    
    console.log("Please log in to LinkedIn in the opened browser window.");
    console.log("Waiting indefinitely until you complete the login...");
    
    let loggedIn = false;
    while (!loggedIn) {
        await sleep(5, 5);
        try {
            const url = page.url();
            if (url.includes('/feed') || url.includes('linkedin.com/in/')) {
                loggedIn = true;
            }
        } catch (e) {
            // Ignore errors if page is navigating
        }
    }
    
    console.log("Login successful! Starting automation...");
    
    for (const company of TARGET_COMPANIES) {
        if (totalConnections >= MAX_TOTAL_CONNECTIONS) break;
        
        console.log(`\nSearching for ${company} leadership via Google...`);
        const query = `site:linkedin.com/in "Founder" OR "CTO" OR "Engineering" "${company}"`;
        const searchUrl = `https://www.google.com/search?q=${encodeURIComponent(query)}`;
        
        let profiles = [];
        try {
            await page.goto(searchUrl, { waitUntil: 'domcontentloaded', timeout: 60000 });
            console.log("Waiting for Google search results to load...");
            await sleep(3, 5);
            
            profiles = await page.evaluate(() => {
                const links = Array.from(document.querySelectorAll('a'));
                return links
                    .map(a => a.href.split('#')[0].split('?')[0])
                    .filter(href => href.includes('linkedin.com/in/') && !href.includes('/dir/'))
                    .filter((v, i, a) => a.indexOf(v) === i); // Ensure unique links
            });
            
            console.log(`Found ${profiles.length} matching profiles on Google for ${company}.`);
            
            let companyConnections = 0;
            for (const profileUrl of profiles) {
                if (companyConnections >= CONNECTIONS_PER_COMPANY) break;
                if (totalConnections >= MAX_TOTAL_CONNECTIONS) break;
                
                console.log(`\nVisiting profile: ${profileUrl.split('?')[0]}`);
                try {
                    await page.goto(profileUrl, { waitUntil: 'domcontentloaded', timeout: 60000 });
                    await sleep(5, 10); // Wait for page to render fully
                } catch (navError) {
                    console.log(`Failed to navigate to profile: ${navError.message}`);
                    continue;
                }
            
            // Check for CAPTCHA or Email Verification
            if (await page.$('#captcha-internal') || await page.$('.challenge-dialog')) {
                console.error("CAPTCHA detected! Pausing script indefinitely for manual intervention.");
                await sleep(3600, 3600); 
            }
            
            // Extract First Name from H1
            const nameEl = await page.$('h1');
            let firstName = "there";
            if (nameEl) {
                const fullName = await page.evaluate(el => el.innerText.trim(), nameEl);
                firstName = fullName.split(' ')[0];
            }
            
            // Inject click logic directly into the browser to bypass any Node/Puppeteer serialization issues
            const result = await page.evaluate(async () => {
                const sleep = ms => new Promise(r => setTimeout(r, ms));
                
                let connectBtn = Array.from(document.querySelectorAll('button')).find(b => b.innerText.toLowerCase().trim() === 'connect');
                
                if (!connectBtn) {
                    const moreBtn = Array.from(document.querySelectorAll('button')).find(b => {
                        const txt = b.innerText.toLowerCase().trim();
                        const aria = (b.getAttribute('aria-label') || '').toLowerCase();
                        return txt === 'more' || aria.includes('more actions');
                    });
                    
                    if (moreBtn) {
                        moreBtn.click();
                        await sleep(2000);
                        
                        const items = Array.from(document.querySelectorAll('.artdeco-dropdown__item, .pvs-profile-actions__action, div[role="button"], span'));
                        connectBtn = items.find(b => {
                            const txt = b.innerText.toLowerCase();
                            return txt.includes('connect') && !txt.includes('follow');
                        });
                    }
                }
                
                if (!connectBtn) return "Failed: No Connect button found (even under More)";
                
                connectBtn.click();
                await sleep(3000);
                
                const noteBtn = Array.from(document.querySelectorAll('button')).find(b => b.innerText.toLowerCase().includes('note'));
                if (!noteBtn) return "Failed: No Add a note button found";
                
                noteBtn.click();
                return "Ready to type";
            });
            
            if (result === "Ready to type") {
                console.log(`Clicked Connect and Add a note...`);
                await sleep(2, 4);
                
                const message = getTemplate(firstName, company);
                await page.keyboard.type(message, { delay: 10 });
                console.log(`Typed personalized message.`);
                
                await sleep(2, 4);
                
                const sendResult = await page.evaluate(async () => {
                    const sendBtn = Array.from(document.querySelectorAll('button')).find(b => {
                        const txt = b.innerText.toLowerCase().trim();
                        return txt === 'send' || txt.includes('send without');
                    });
                    if (sendBtn) {
                        sendBtn.click();
                        return "Success";
                    }
                    return "Failed: No Send button found";
                });
                
                console.log(`Send Result: ${sendResult}`);
                if (sendResult === "Success") {
                    console.log(`Connection request sent to ${profileUrl}!`);
                    companyConnections++;
                    totalConnections++;
                }
            } else {
                console.log(result);
            }
            
            console.log(`Waiting between 5 to 10 seconds before next profile...`);
            await sleep(5, 10);
        }
        } catch (searchError) {
            console.log(`Failed to perform search for ${company}: ${searchError.message}`);
        }
    }
    
    console.log(`\nAutomation completed. Total connections sent: ${totalConnections}`);
    await browser.disconnect();
}

run().catch(console.error);
