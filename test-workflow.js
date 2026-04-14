async function testAll() {
    try {
        console.log("1. Testing Login...");
        const loginRes = await fetch('http://localhost:3000/api/auth/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email: 'innovativekrish07@gmail.com', password: 'Krish@123' })
        });
        if (!loginRes.ok) throw new Error(await loginRes.text());
        const loginData = await loginRes.json();
        const token = loginData.token;
        const userId = loginData._id; // Fixed!
        const username = loginData.username;
        console.log("Login Success! User Id:", userId, username);

        /*
        console.log("2. Testing Profile Fetching...");
        const profileRes = await fetch(`http://localhost:3000/api/users/${userId}`, {
            headers: { Authorization: `Bearer ${token}` }
        });
        if (!profileRes.ok) throw new Error(await profileRes.text());
        const profileData = await profileRes.json();
        console.log("Profile Fetch Success:", profileData.username);
        */

        console.log("3. Testing Post Creation...");
        const postRes = await fetch('http://localhost:3000/api/posts', {
            method: 'POST',
            headers: { 
                'Content-Type': 'application/json',
                Authorization: `Bearer ${token}` 
            },
            body: JSON.stringify({
                title: 'Test Post via Script',
                content: '<p>This is a test post to ensure the post-service is functional.</p>',
                tags: ['test'],
                status: 'published'
            })
        });
        if (!postRes.ok) throw new Error(await postRes.text());
        const postData = await postRes.json();
        console.log("Post Creation Success, Post ID:", postData._id);

        console.log("4. Testing Fetching Notifications...");
        const notifRes = await fetch('http://localhost:3000/api/notifications', {
            headers: { Authorization: `Bearer ${token}` }
        });
        if (!notifRes.ok) throw new Error(await notifRes.text());
        const notifData = await notifRes.json();
        console.log("Notifications Fetched, count:", notifData.length);

        console.log("All tests completed successfully.");
    } catch (error) {
        console.error("Test failed!");
        console.error(error.message);
    }
}

testAll();
