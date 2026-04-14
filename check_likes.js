const mongoose = require('mongoose');

async function check() {
  try {
    await mongoose.connect('mongodb://localhost:27017/postDB');
    const Post = mongoose.model('Post', new mongoose.Schema({
        title: String,
        likesCount: { type: Number, default: 0 }
    }));

    const posts = await Post.find({ likesCount: { $gt: 0 } }).sort({ likesCount: -1 });
    console.log(`Found ${posts.length} posts with likes:`);
    posts.forEach(p => {
        console.log(`- ${p.title}: ${p.likesCount} likes`);
    });

    if (posts.length === 0) {
        console.log('No posts found with likesCount > 0 in DB.');
        const all = await Post.find().limit(5);
        console.log('Sample posts (first 5):');
        all.forEach(p => console.log(`- ${p.title}: ${p.likesCount}`));
    }
    
    process.exit(0);
  } catch (e) {
    console.error(e);
    process.exit(1);
  }
}

check();
