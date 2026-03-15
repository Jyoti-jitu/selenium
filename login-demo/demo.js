const { Builder, By, until } = require('selenium-webdriver');

(async function loginDemo() {
    // Initialize the Chrome browser open
    let driver = await new Builder().forBrowser('chrome').build();

    try {
        console.log('Navigating to login page...');
        // We'll use a public test site for this demo
        await driver.get('https://the-internet.herokuapp.com/login');

        console.log('Entering username...');
        // Find the username input field and type the username
        await driver.findElement(By.id('username')).sendKeys('tomsmith');

        console.log('Entering password...');
        // Find the password input field and type the password
        await driver.findElement(By.id('password')).sendKeys('SuperSecretPassword!');

        console.log('Clicking the login button...');
        // Find the login button using CSS selector and click it
        await driver.findElement(By.css('button[type="submit"]')).click();

        console.log('Waiting for the flash message to appear...');
        // Wait until the flash message (success/failure) is displayed
        let flashMessage = await driver.wait(until.elementLocated(By.id('flash')), 5000);

        // Get the text from the flash message
        let text = await flashMessage.getText();
        
        if (text.includes('You logged into a secure area!')) {
            console.log('✅ Login successful!');
        } else {
            console.log('❌ Login failed or unexpected message: ' + text);
        }

        // Just pausing a bit so you can see the result before the browser closes
        await driver.sleep(3000);
        
    } catch (error) {
        console.error('An error occurred:', error);
    } finally {
        console.log('Closing the browser...');
        // Close the browser
        await driver.quit();
    }
})();
