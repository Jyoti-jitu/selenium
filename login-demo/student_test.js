const { Builder, By, until } = require('selenium-webdriver');
const { expect } = require('chai');
const path = require('path');

// Helper function to slow down the demo so it's easy to watch
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// Helper function to type characters one by one slowly
async function slowType(element, text, delay = 100) {
    for (let i = 0; i < text.length; i++) {
        await element.sendKeys(text[i]);
        await sleep(delay);
    }
}

describe('Student Registration and Login Demo', function () {
    this.timeout(3600000); // 1 hour timeout per test to allow for indefinite pauses
    let driver;
    const localUrl = 'file://' + path.join(__dirname, 'student_portal.html');

    // Test data - Now using just ONE realistic demo user
    const studentUser = {
        name: 'Sarah Jenkins',
        email: 'sarah@university.edu',
        password: 'securepassword123'
    };

    before(async function () {
        driver = await new Builder().forBrowser('chrome').build();
        await driver.manage().window().maximize();

        // Let user select mode before tests begin
        await driver.get(localUrl);
        await driver.executeScript(`
            const bar = document.createElement('div');
            bar.id = 'demo-mode-bar';
            bar.style.position = 'fixed';
            bar.style.top = '0'; bar.style.left = '0';
            bar.style.width = '100%'; bar.style.height = '70px';
            bar.style.backgroundColor = '#2c3e50';
            bar.style.zIndex = '999999';
            bar.style.display = 'flex';
            bar.style.justifyContent = 'center';
            bar.style.alignItems = 'center';
            bar.style.boxShadow = '0 2px 5px rgba(0,0,0,0.3)';
            bar.style.fontFamily = 'Arial, sans-serif';

            const title = document.createElement('span');
            title.innerText = 'SELECT DEMO MODE: ';
            title.style.color = 'white';
            title.style.fontWeight = 'bold';
            title.style.marginRight = '20px';
            bar.appendChild(title);

            const stepBtn = document.createElement('button');
            stepBtn.innerText = '1. Step-by-Step';
            stepBtn.style.margin = '0 10px'; stepBtn.style.padding = '10px 20px'; stepBtn.style.fontSize = '14px';
            stepBtn.style.cursor = 'pointer'; stepBtn.style.backgroundColor = '#3498db'; stepBtn.style.color = 'white'; stepBtn.style.border = 'none'; stepBtn.style.borderRadius = '4px';
            stepBtn.onclick = () => { 
                window.demoModeSelected = 'step'; 
                bar.remove();
            };
            bar.appendChild(stepBtn);

            const autoBtn = document.createElement('button');
            autoBtn.innerText = '2. Auto-Run All';
            autoBtn.style.margin = '0 10px'; autoBtn.style.padding = '10px 20px'; autoBtn.style.fontSize = '14px';
            autoBtn.style.cursor = 'pointer'; autoBtn.style.backgroundColor = '#27ae60'; autoBtn.style.color = 'white'; autoBtn.style.border = 'none'; autoBtn.style.borderRadius = '4px';
            autoBtn.onclick = () => { 
                window.demoModeSelected = 'auto'; 
                bar.remove();
            };
            bar.appendChild(autoBtn);

            document.body.appendChild(bar);
        `);

        // Wait for selection
        global.demoMode = await driver.wait(async function () {
            return await driver.executeScript('return window.demoModeSelected;');
        }, 3600000); // 1 hour timeout
    });

    after(async function () {
        if (driver) {
            await driver.quit();
        }
    });

    afterEach(async function () {
        if (global.demoMode === 'step') {
            await driver.executeScript(`
                const btn = document.createElement('button');
                btn.id = 'demo-next-btn';
                btn.innerHTML = 'Continue to Next Test &#9658;';
                btn.style.position = 'fixed';
                btn.style.top = '20px';
                btn.style.right = '20px';
                btn.style.padding = '15px 25px';
                btn.style.fontSize = '18px';
                btn.style.fontWeight = 'bold';
                btn.style.backgroundColor = '#28a745';
                btn.style.color = 'white';
                btn.style.border = 'none';
                btn.style.borderRadius = '5px';
                btn.style.cursor = 'pointer';
                btn.style.boxShadow = '0 4px 6px rgba(0,0,0,0.3)';
                btn.style.zIndex = '99999';

                btn.onmouseover = () => btn.style.backgroundColor = '#218838';
                btn.onmouseout = () => btn.style.backgroundColor = '#28a745';

                btn.onclick = function() {
                    window.demoUserClickedNext = true;
                    btn.innerHTML = 'Loading...';
                    btn.style.backgroundColor = '#6c757d';
                };
                document.body.appendChild(btn);
            `);

            console.log('Test finished. Waiting for manual continuation...');

            // Wait until the button is clicked!
            await driver.wait(async function () {
                let clicked = await driver.executeScript('return window.demoUserClickedNext === true;');
                return clicked;
            }, 3600000); // Wait up to an hour

            await driver.executeScript('window.demoUserClickedNext = false;');
        } else {
            // Auto mode: just pause briefly so it's not a jarring jump
            await sleep(2000);
        }
    });

    it('1️⃣ should fail registration if fields are missing', async function () {
        await driver.get(localUrl);
        await sleep(1500);

        // Fill only name slowly
        const nameField = await driver.findElement(By.id('regName'));
        await slowType(nameField, studentUser.name);
        await sleep(1000);

        await driver.findElement(By.id('registerBtn')).click();

        let msgEl = await driver.wait(until.elementLocated(By.id('registerMessage')), 5000);
        await driver.wait(until.elementIsVisible(msgEl), 5000);
        let msgText = await msgEl.getText();

        expect(msgText).to.equal('All fields are required!');
    });

    it('2️⃣ should fail registration if email is missing @ symbol', async function () {
        await driver.get(localUrl);
        await sleep(1500);

        const nameField = await driver.findElement(By.id('regName'));
        await slowType(nameField, studentUser.name);
        await sleep(500);

        const emailField = await driver.findElement(By.id('regEmail'));
        await slowType(emailField, 'sarah.juniversity.edu'); // Missing @ symbol
        await sleep(500);

        const passField = await driver.findElement(By.id('regPassword'));
        await slowType(passField, studentUser.password);
        await sleep(500);

        await driver.findElement(By.id('registerBtn')).click();

        let msgEl = await driver.wait(until.elementLocated(By.id('registerMessage')), 5000);
        await driver.wait(until.elementIsVisible(msgEl), 5000);
        let msgText = await msgEl.getText();

        expect(msgText).to.equal('Please enter a valid email address!');
    });

    it('3️⃣ should fail registration if email is already used', async function () {
        await driver.get(localUrl);
        await sleep(1000);

        // Silently prepopulate the mock database so the user exists
        await driver.executeScript(`
            mockDatabase['${studentUser.email}'] = { 
                name: '${studentUser.name}', 
                password: '${studentUser.password}' 
            };
        `);

        const nameField = await driver.findElement(By.id('regName'));
        await slowType(nameField, studentUser.name);
        await sleep(500);

        const emailField = await driver.findElement(By.id('regEmail'));
        await slowType(emailField, studentUser.email);
        await sleep(500);

        const passField = await driver.findElement(By.id('regPassword'));
        await slowType(passField, studentUser.password);
        await sleep(1000);

        await driver.findElement(By.id('registerBtn')).click();

        let msgEl = await driver.wait(until.elementLocated(By.id('registerMessage')), 5000);
        await driver.wait(until.elementTextContains(msgEl, 'Email already registered!'), 5000);
    });

    it('4️⃣ should successfully register a new student', async function () {
        await driver.get(localUrl);
        await sleep(1500);

        // Clear mock database to ensure clean state
        await driver.executeScript(`for (let key in mockDatabase) delete mockDatabase[key];`);

        const nameField = await driver.findElement(By.id('regName'));
        await slowType(nameField, studentUser.name);
        await sleep(500);

        const emailField = await driver.findElement(By.id('regEmail'));
        await slowType(emailField, studentUser.email);
        await sleep(500);

        const passField = await driver.findElement(By.id('regPassword'));
        await slowType(passField, studentUser.password);
        await sleep(1000);

        await driver.findElement(By.id('registerBtn')).click();

        let msgEl = await driver.wait(until.elementLocated(By.id('registerMessage')), 5000);
        await driver.wait(until.elementTextContains(msgEl, 'Registration successful!'), 5000);

        // Wait for redirect to Login
        let loginSection = await driver.findElement(By.id('loginSection'));
        await driver.wait(async () => {
            const cls = await loginSection.getAttribute('class');
            return !cls.includes('hidden');
        }, 3000);
    });

    it('5️⃣ should fail login with wrong password', async function () {
        await driver.get(localUrl);
        await sleep(1000);

        // Silently inject user into database
        await driver.executeScript(`
            mockDatabase['${studentUser.email}'] = { 
                name: '${studentUser.name}', 
                password: '${studentUser.password}' 
            };
        `);

        // Switch to Login section
        await driver.findElement(By.id('goToLogin')).click();
        await sleep(1000);

        const emailField = await driver.findElement(By.id('loginEmail'));
        await slowType(emailField, studentUser.email);
        await sleep(500);

        const passField = await driver.findElement(By.id('loginPassword'));
        await slowType(passField, 'wrongpassword123'); // Wrong password
        await sleep(1000);

        await driver.findElement(By.id('loginBtn')).click();

        let msgEl = await driver.wait(until.elementLocated(By.id('loginMessage')), 5000);
        await driver.wait(until.elementTextContains(msgEl, 'Incorrect password!'), 5000);
    });

    it('6️⃣ should successfully login with correct credentials', async function () {
        await driver.get(localUrl);
        await sleep(1000);

        // Silently inject user into database
        await driver.executeScript(`
            mockDatabase['${studentUser.email}'] = { 
                name: '${studentUser.name}', 
                password: '${studentUser.password}' 
            };
        `);

        // Switch to Login section
        await driver.findElement(By.id('goToLogin')).click();
        await sleep(1000);

        const emailField = await driver.findElement(By.id('loginEmail'));
        await slowType(emailField, studentUser.email);
        await sleep(500);

        const passField = await driver.findElement(By.id('loginPassword'));
        await slowType(passField, studentUser.password); // Correct password
        await sleep(1000);

        await driver.findElement(By.id('loginBtn')).click();

        let msgEl = await driver.wait(until.elementLocated(By.id('loginMessage')), 5000);
        await driver.wait(until.elementTextContains(msgEl, `Welcome, ${studentUser.name}!`), 5000);
        await sleep(1000);
    });
});
