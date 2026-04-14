const mongoose = require('mongoose');
const { createClient } = require('redis');

async function seed() {
    console.log("Connecting to databases...");
    const authConn = await mongoose.createConnection('mongodb://localhost:27017/authDB', { useNewUrlParser: true, useUnifiedTopology: true });
    const postConn = await mongoose.createConnection('mongodb://localhost:27017/postDB', { useNewUrlParser: true, useUnifiedTopology: true });
    
    const redisClient = createClient({ url: 'redis://localhost:6379' });
    await redisClient.connect();

    const UserSchema = new mongoose.Schema({
        username: String,
        email: String,
        role: String
    }, { strict: false });
    const User = authConn.model('User', UserSchema);

    const PostSchema = new mongoose.Schema({
        title: String,
        content: String,
        authorId: String,
        authorName: String,
        status: String,
        coverImage: String,
        tags: [String],
        likesCount: { type: Number, default: 0 },
        createdAt: { type: Date, default: Date.now },
        updatedAt: { type: Date, default: Date.now }
    }, { strict: false });
    const Post = postConn.model('Post', PostSchema);

    console.log("Cleaning databases...");
    await Post.deleteMany({});
    // We keep existing users to avoid breaking authentication for the current session user
    // but we'll fetch existing authors or promote all readers to authors for this test.
    
    let users = await User.find({});
    console.log(`Found ${users.length} existing users`);

    if (users.length === 0) {
        console.log("No users found. Creating a default author...");
        const defaultUser = await User.create({
            username: 'kishan',
            email: 'kishan@bloggs.local',
            password: 'password123', // Note: This isn't hashed by seed, but fine for local testing
            role: 'Author'
        });
        users = [defaultUser];
    } else {
        for (let user of users) {
            if(user.role !== 'Author') {
                user.role = 'Author';
                await user.save();
            }
        }
    }

    const topics = [
        { title: "The Future of Artificial Intelligence", tags: ["AI", "Tech"], coverImage: "https://images.unsplash.com/photo-1677442136019-21780ecad995" },
        { title: "Mastering React 19", tags: ["React", "Web Dev"], coverImage: "https://images.unsplash.com/photo-1633356122544-f134324a6cee" },
        { title: "Microservices Architecture", tags: ["Architecture", "Backend"], coverImage: "https://images.unsplash.com/photo-1558494949-ef010cbdcc31" },
        { title: "Remote Work Essentials", tags: ["Lifestyle", "Productivity"], coverImage: "https://images.unsplash.com/photo-1593642532744-d377ab507dc8" },
        { title: "Why Startups Love MERN", tags: ["Startups", "MERN"], coverImage: "https://images.unsplash.com/photo-1555066931-4365d14bab8c" },
        { title: "The Rise of TypeScript", tags: ["TypeScript", "Programming"], coverImage: "https://images.unsplash.com/photo-1555099962-4199c345e5dd" },
        { title: "Web3 and Decentralization", tags: ["Web3", "Crypto"], coverImage: "https://plus.unsplash.com/premium_photo-1681400678259-255b10890b08" },
        { title: "Docker Containerization", tags: ["DevOps", "Docker"], coverImage: "https://images.unsplash.com/photo-1605745341112-85968b19335b" },
        { title: "Vite vs Webpack", tags: ["Frontend", "Tools"], coverImage: "https://images.unsplash.com/photo-1526498460520-4c246339dccb" },
        { title: "GraphQL Best Practices", tags: ["GraphQL", "API"], coverImage: "https://images.unsplash.com/photo-1516259762381-22954d7d3ad2" },
        { title: "Serverless Computing", tags: ["AWS", "Serverless"], coverImage: "https://images.unsplash.com/photo-1451187580459-43490279c0fa" },
        { title: "Next.js App Router", tags: ["Next.js", "React"], coverImage: "https://images.unsplash.com/photo-1551033406-611cf9a28f67" }
    ];

    const getLongContent = (topicTitle) => {
        return `<h2>Introduction to ${topicTitle}</h2>
        <p>In today's fast-paced digital world, the importance of ${topicTitle} cannot be overstated. From the bustling tech hubs of Silicon Valley to remote workspaces globally, professionals are increasingly focusing on mastering this domain.</p>
        <p>As we examine the historical context, it becomes evident that the foundational principles were laid decades ago. Yet, recent breakthroughs have accelerated adoption rates exceptionally. Companies that hesitate to integrate these advancements risk falling behind in a highly competitive market.</p>
        <h3>Core Mechanics and Best Practices</h3>
        <p>Implementing effective strategies requires a deep understanding of core mechanics. It's not just about adopting new tools; it's about fundamentally reshaping how teams collaborate and deliver value. This paradigm shift demands continuous learning and adaptation from both individual contributors and leadership teams.</p>
        <p>Consider the architectural implications: modern systems rely heavily on distributed networks, robust security protocols, and seamless user experiences. Ensuring resilience at every layer of the stack is paramount. Developers must prioritize scalability without compromising on performance, a balancing act that takes significant expertise to master.</p>
        <h3>Real World Applications</h3>
        <p>Looking closely at industry leaders, we see targeted implementations of these principles. For example, large-scale e-commerce platforms utilize advanced caching and microservices to handle millions of concurrent users during peak events. Streaming services leverage intelligent edge routing to deliver content with zero latency. Every sector has unique requirements, but the underlying drive for efficiency remains constant.</p>
        <p>Startup culture particularly thrives on the agility these modern stacks provide. Being able to iterate quickly over MVP features allows companies to find product-market fit faster. When your codebase supports rapid deployments and rollback mechanisms, the fear of releasing new features significantly diminishes.</p>
        <h3>The Road Ahead</h3>
        <p>Looking towards the future, experts predict a convergence of emerging technologies. The synergy between different fields will likely spawn entirely new industries and job roles. Staying ahead of the curve means actively participating in communities, contributing to open-source software, and maintaining an insatiable curiosity.</p>
        <p>In conclusion, while the challenges are non-trivial, the rewards for those who navigate the complexities successfully are immense. The journey is continuous, and the learning never stops. I hope this deep dive provides a solid framework for your upcoming projects.</p>`;
    };

    let blogs = [];
    const totalBlogsToGenerate = users.length * 2;
    for (let i = 0; i < totalBlogsToGenerate; i++) {
        const topic = topics[i % topics.length];
        blogs.push({
            title: i >= topics.length ? `${topic.title} (Part 2)` : topic.title,
            content: getLongContent(topic.title),
            tags: topic.tags,
            coverImage: topic.coverImage
        });
    }

    let blogIndex = 0;
    
    for (let blog of blogs) {
        const user = users[blogIndex % users.length];
        await Post.create({
            title: blog.title,
            content: blog.content,
            authorId: user._id.toString(),
            authorName: user.username,
            status: 'published',
            coverImage: blog.coverImage,
            tags: blog.tags,
            likesCount: 0,
            createdAt: new Date(Date.now() - Math.random() * 100000000)
        });
        
        console.log(`Seeded "${blog.title}" mapping to author ${user.username}`);
        blogIndex++;
    }

    console.log('Seeding complete. Wiping redis cache globally...');
    await redisClient.flushAll();
    console.log('Cache cleared!');
    
    process.exit(0);
}

seed().catch(err => {
    console.error(err);
    process.exit(1);
});
