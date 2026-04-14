const Profile = require('../models/Profile');
const User = require('../models/User');
const { getChannel, publishToExchange } = require('../../shared/utils/rabbitmq');

// Generate DiceBear avatar URL
const generateAvatarUrl = (username) => {
  return `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(username)}&scale=80`;
};

// Internal helper to ensure profile exists
const ensureProfile = async (userId, userData = {}) => {
  let profile = await Profile.findOne({ userId: userId.toString() });
  
  if (profile) {
    if (profile.username.startsWith('user_') && userData?.username && !userData.username.startsWith('user_')) {
      profile.username = userData.username;
      profile.email = userData.email || profile.email;
      if (userData.role) profile.role = userData.role;
      if (!profile.avatar || profile.avatar.includes('initials')) {
        profile.avatar = generateAvatarUrl(profile.username);
      }
      await profile.save();
    }
    return profile;
  }

  // Create profile if missing
  const username = userData?.username || `user_${userId.toString().substring(0, 6)}`;
  const email = userData?.email || `${username}@bloggs.local`;
  const role = userData?.role || 'Reader';
  const avatar = generateAvatarUrl(username);
  
  profile = await Profile.create({
    userId: userId.toString(),
    email,
    username,
    role,
    avatar,
    bio: ''
  });
  
  return profile;
};

const getMyProfile = async (req, res) => {
  try {
    const userId = req.user.id;
    const profile = await ensureProfile(userId, req.user);
    res.json(profile);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const createProfileIfNotExists = async (req, res) => {
  try {
    const userId = req.user.id;
    const username = req.body.username || req.user?.username || `user_${userId.substring(0, 6)}`;
    const email = req.body.email || req.user?.email || '';
    const role = req.body.role || req.user?.role || 'Reader';
    
    let profile = await Profile.findOne({ userId });
    if (profile) {
      if (!profile.role && role) {
        profile.role = role;
        await profile.save();
      }
      return res.json({ message: 'Profile already exists', profile });
    }

    const avatar = generateAvatarUrl(username);
    profile = await Profile.create({
      userId,
      email,
      username,
      role,
      avatar,
      bio: ''
    });

    res.status(201).json(profile);
  } catch (error) {
    console.error("[User Service] Error in createProfileIfNotExists:", error);
    res.status(500).json({ message: error.message });
  }
};

const getProfile = async (req, res) => {
  try {
    const { userId } = req.params;
    let profile = await Profile.findOne({ userId });
    
    // If not found by userId, try other methods
    if (!profile) {
      // Try by MongoDB _id
      profile = await Profile.findById(userId);
    }
    
    // If still not found, try by username
    if (!profile) {
      const user = await User.findOne({ username: userId });
      if (user) {
        profile = await Profile.findOne({ userId: user._id.toString() });
      }
    }
    
    if (!profile) {
      return res.status(404).json({ message: 'Profile not found' });
    }
    
    res.json(profile);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const setupProfile = async (req, res) => {
    try {
        const userId = req.user.id;
        const { username, bio, email, role } = req.body;
        let profile = await Profile.findOne({ userId });
        
        if(!profile) {
            const avatar = generateAvatarUrl(username);
            profile = await Profile.create({ 
              userId, 
              username, 
              bio: bio !== undefined ? bio : '',
              email: email || '',
              role: role || 'Reader',
              avatar 
            });
        } else {
            profile.username = username || profile.username;
            if (bio !== undefined) profile.bio = bio;
            if (role !== undefined) profile.role = role;
            if (email) profile.email = email;
            if (!profile.avatar) {
              profile.avatar = generateAvatarUrl(profile.username);
            }
            await profile.save();
        }
        res.json(profile);
    } catch(error) {
        res.status(500).json({ message: error.message });
    }
};

const getUsersList = async (req, res) => {
  try {
    const profiles = await Profile.find().select('-followers -following');
    res.json(profiles);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const followUser = async (req, res) => {
  try {
    const followerId = req.user.id;
    const targetUserId = req.params.userId;

    if (followerId === targetUserId) {
      return res.status(400).json({ message: 'Cannot follow yourself' });
    }

    const targetProfile = await Profile.findOne({ userId: targetUserId });
    const followerProfile = await ensureProfile(followerId, req.user);

    if (!targetProfile) {
      return res.status(404).json({ message: 'Target profile not found' });
    }

    if (!targetProfile.followers.includes(followerId)) {
      targetProfile.followers.push(followerId);
      followerProfile.following.push(targetUserId);

      await targetProfile.save();
      await followerProfile.save();

      // Publish event
      await publishToExchange('domain_events', 'user.followed', {
        type: 'USER_FOLLOWED',
        targetUserId,
        actorId: followerId,
        actorName: followerProfile.username,
        timestamp: new Date()
      });
      
      return res.json({ message: 'User followed successfully', followed: true });
    } else {
      // Unfollow logic
      targetProfile.followers = targetProfile.followers.filter(id => id !== followerId);
      followerProfile.following = followerProfile.following.filter(id => id !== targetUserId);
      
      await targetProfile.save();
      await followerProfile.save();
      
      return res.json({ message: 'User unfollowed successfully', followed: false });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const getFollowingProfiles = async (req, res) => {
  try {
    const userId = req.user.id;
    const profile = await ensureProfile(userId, req.user);
    
    // Find all profiles whose userId is in the following list
    const followingProfiles = await Profile.find({ 
      userId: { $in: profile.following } 
    }).select('userId username avatar bio followers');

    res.json(followingProfiles);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = { getMyProfile, createProfileIfNotExists, getProfile, setupProfile, followUser, getUsersList, getFollowingProfiles };
