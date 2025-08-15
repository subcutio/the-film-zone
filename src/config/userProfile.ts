// Shared user profile configuration
export const USER_PROFILE = {
  username: '@christian',
  displayName: 'Christian Dwarica',
  bio: 'Film enthusiast and movie tracker. Always on the hunt for the next great story.',
  avatar: 'green', // Using green color instead of external image
  followers: 1247,
  following: 892,
  joinDate: 'January 2024',
  location: 'San Francisco, CA',
  verified: false
};

// Helper function to get user activity data for social feed
export const getUserActivityData = () => ({
  name: USER_PROFILE.displayName,
  username: USER_PROFILE.username,
  verified: USER_PROFILE.verified,
  photo: USER_PROFILE.avatar,
}); 