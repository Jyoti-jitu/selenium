const { Builder, By, until } = require('selenium-webdriver');
const { expect } = require('chai');
const path = require('path');

/**
 * --- SELENIUM DEMO CONFIGURATION ---
 * This script automates a student registration and login portal demo.
 * It features a single user persona "Sarah Jenkins" to make the flow easy to follow.
 */

// Helper: Pause execution for a set duration (visual effect)
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// Helper: Types text character-by-character to simulate a human user
async function slowType(element, text, delay = 100) {
    for (let i = 0; i < text.length; i++) {
        await element.sendKeys(text[i]);
        await sleep(delay);
    }
}

// Helper: Silently inject a user into the webpage's mock database
// This avoids having to manually register a user before every login test.
async function injectUser(driver, user) {
    await driver.executeScript(`
        window.mockDatabase = window.mockDatabase || {};
        mockDatabase['${user.email}'] = { 
            name: '${user.name}', 
            password: '${user.password}' 
        };
    `);
}

describe('Student Registration and Login Demo', function () {
    // Large timeout allows the presenter to pause indefinitely during Step-by-Step mode
    this.timeout(3600000);
    let driver;
    const localUrl = 'file://' + path.join(__dirname, 'student_portal.html');

    // The demo's main persona
    const studentUser = {
        name: 'Sarah Jenkins',
        email: 'sarah@university.edu',
        password: 'securepassword123'
    };

    /**
     * SETUP: Initialize browser and show the Mode Selection Bar
     */
    before(async function () {
        driver = await new Builder().forBrowser('chrome').build();
        await driver.manage().window().maximize();

        // Inject the Demo Mode Bar into the portal page
        await driver.get(localUrl);
        await driver.executeScript(`
            const bar = document.createElement('div');
            bar.id = 'demo-mode-bar';
            bar.style.cssText = 'position:fixed; top:0; left:0; width:100%; height:70px; background:#2c3e50; z-index:999999; display:flex; justify-content:center; align-items:center; box-shadow:0 2px 5px rgba(0,0,0,0.3); font-family:sans-serif;';

            const title = document.createElement('span');
            title.innerText = 'SELECT DEMO MODE: ';
            title.style.cssText = 'color:white; font-weight:bold; margin-right:20px;';
            bar.appendChild(title);

            const createBtn = (text, bg, mode) => {
                const btn = document.createElement('button');
                btn.innerText = text;
                btn.style.cssText = \`margin:0 10px; padding:10px 20px; font-size:14px; cursor:pointer; background:\${bg}; color:white; border:none; border-radius:4px;\`;
                btn.onclick = () => { window.demoModeSelected = mode; bar.remove(); };
                return btn;
            };

            bar.appendChild(createBtn('1. Step-by-Step', '#3498db', 'step'));
            bar.appendChild(createBtn('2. Auto-Run All', '#27ae60', 'auto'));
            document.body.appendChild(bar);
        `);

        // Pause mocha execution until the presenter clicks a button
        global.demoMode = await driver.wait(async () => {
            return await driver.executeScript('return window.demoModeSelected;');
        }, 3600000);
    });

    after(async function () {
        if (driver) await driver.quit();
    });

    /**
     * PAUSE LOGIC: After each test, decide whether to wait for "Next" or just pause
     */
    afterEach(async function () {
        if (global.demoMode === 'step') {
            await driver.executeScript(`
                const btn = document.createElement('button');
                btn.innerHTML = 'Continue to Next Test &#9658;';
                btn.style.cssText = 'position:fixed; top:20px; right:20px; padding:15px 25px; font-size:18px; font-weight:bold; background:#28a745; color:white; border:none; border-radius:5px; cursor:pointer; box-shadow:0 4px 6px rgba(0,0,0,0.3); z-index:99999;';
                btn.onclick = () => { window.demoUserClickedNext = true; btn.innerHTML = 'Loading...'; btn.style.background = '#6c757d'; };
                document.body.appendChild(btn);
            `);

            // Wait for the manual click
            await driver.wait(async () => {
                return await driver.executeScript('return window.demoUserClickedNext === true;');
            }, 3600000);

            await driver.executeScript('window.demoUserClickedNext = false;');
        } else {
            // In Auto-Run mode, just pause for 2 seconds for visibility
            await sleep(2000);
        }
    });

    /** --- TEST CASES --- **/

    it('1️⃣ should fail registration if fields are missing', async function () {
        await driver.get(localUrl);
        await sleep(1500);

        // Demonstrate validation: user forgets email and password
        const nameField = await driver.findElement(By.id('regName'));
        await slowType(nameField, studentUser.name);
        await sleep(1000);

        await driver.findElement(By.id('registerBtn')).click();

        const msgText = await driver.findElement(By.id('registerMessage')).getText();
        expect(msgText).to.equal('All fields are required!');
    });

    it('2️⃣ should fail registration if email format is invalid', async function () {
        await driver.get(localUrl);
        await sleep(1500);

        // Demonstrate email regex validation: user forgets '@' symbol
        await slowType(await driver.findElement(By.id('regName')), studentUser.name);
        await slowType(await driver.findElement(By.id('regEmail')), 'sarah.juniversity.edu');
        await slowType(await driver.findElement(By.id('regPassword')), studentUser.password);
        await sleep(1000);

        await driver.findElement(By.id('registerBtn')).click();

        const msgText = await driver.findElement(By.id('registerMessage')).getText();
        expect(msgText).to.equal('Please enter a valid email address!');
    });

    it('3️⃣ should successfully register a new student', async function () {
        await driver.get(localUrl);
        await sleep(1500);

        // SETUP: Clear database for a clean registration demo
        await driver.executeScript(`for (let key in mockDatabase) delete mockDatabase[key];`);

        await slowType(await driver.findElement(By.id('regName')), studentUser.name);
        await slowType(await driver.findElement(By.id('regEmail')), studentUser.email);
        await slowType(await driver.findElement(By.id('regPassword')), studentUser.password);
        await sleep(1000);

        await driver.findElement(By.id('registerBtn')).click();

        // Verify success and automatic redirect to login
        const msgEl = await driver.wait(until.elementLocated(By.id('registerMessage')), 5000);
        await driver.wait(until.elementTextContains(msgEl, 'Registration successful!'), 5000);

        const loginSection = await driver.findElement(By.id('loginSection'));
        await driver.wait(async () => {
            return !(await loginSection.getAttribute('class')).includes('hidden');
        }, 5000);
    });

    it('4️⃣ should fail registration if email is already used', async function () {
        await driver.get(localUrl);
        await sleep(1000);

        // SETUP: Pre-fill database so Sarah already "exists"
        await injectUser(driver, studentUser);

        // Attempt to register again
        await slowType(await driver.findElement(By.id('regName')), studentUser.name);
        await slowType(await driver.findElement(By.id('regEmail')), studentUser.email);
        await slowType(await driver.findElement(By.id('regPassword')), studentUser.password);
        await sleep(1000);

        await driver.findElement(By.id('registerBtn')).click();

        const msgStatus = await driver.wait(until.elementLocated(By.id('registerMessage')), 5000);
        await driver.wait(until.elementTextContains(msgStatus, 'Email already registered!'), 5000);
    });

    it('5️⃣ should fail login with wrong password', async function () {
        await driver.get(localUrl);
        await sleep(1000);

        // SETUP: Inject user so they can login
        await injectUser(driver, studentUser);

        // Navigate to Login section
        await driver.findElement(By.id('goToLogin')).click();
        await sleep(1000);

        await slowType(await driver.findElement(By.id('loginEmail')), studentUser.email);
        await slowType(await driver.findElement(By.id('loginPassword')), 'wrong_password_demo');
        await sleep(1000);

        await driver.findElement(By.id('loginBtn')).click();

        const msgText = await driver.findElement(By.id('loginMessage')).getText();
        expect(msgText).to.equal('Incorrect password!');
    });

    it('6️⃣ should successfully login with correct credentials', async function () {
        await driver.get(localUrl);
        await sleep(1000);

        await injectUser(driver, studentUser);

        await driver.findElement(By.id('goToLogin')).click();
        await sleep(1000);

        await slowType(await driver.findElement(By.id('loginEmail')), studentUser.email);
        await slowType(await driver.findElement(By.id('loginPassword')), studentUser.password);
        await sleep(1000);

        await driver.findElement(By.id('loginBtn')).click();

        const msgEl = await driver.wait(until.elementLocated(By.id('loginMessage')), 5000);
        await driver.wait(until.elementTextContains(msgEl, `Welcome, ${studentUser.name}!`), 5000);
    });
});
